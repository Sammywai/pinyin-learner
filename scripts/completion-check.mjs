#!/usr/bin/env node
/** Completion feedback through real input events in isolated browser storage. */
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:5201';
const OUT = process.env.CHECK_OUTPUT || join(process.cwd(), '.cache/checks/completion');
const caches = join(homedir(), 'Library/Caches/ms-playwright');
const executablePath = process.env.CHROMIUM_PATH || readdirSync(caches).filter((p) => p.startsWith('chromium-')).sort().reverse()
  .map((p) => join(caches, p, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing')).find(existsSync);
const report = { observedAt: new Date().toISOString(), baseUrl: BASE, environment: 'macOS / production preview / headless Chromium / viewport and touch emulation', method: 'Real keyboard, numbered candidate, Enter and touch input; isolated storage; audio disabled', checks: [], errors: [] };
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath, headless: true });
const page = await browser.newPage({ viewport: { width: 923, height: 700 }, hasTouch: true });
page.on('pageerror', (e) => report.errors.push(e.message));
page.on('console', (e) => { if (e.type() === 'error') report.errors.push(e.text()); });
await page.addInitScript(() => { window.speechSynthesis.speak = () => { throw new Error('Unexpected automatic audio'); }; });
const check = (label, condition) => { assert.ok(condition, label); report.checks.push(label); };
const next = () => page.locator('.lesson-footer .primary-button');
const advance = async () => { await page.waitForFunction(() => !document.querySelector('.lesson-footer .primary-button')?.disabled); await next().click(); };
const input = () => page.getByRole('textbox', { name: '拼音輸入' });
const type = async (code) => { await input().focus(); await page.keyboard.type(code); };
const pick = async (text, how = 'number') => {
  const button = page.locator('.candidate-button').filter({ hasText: new RegExp(`^${text}\\s*[1-9]$`) }).first();
  await button.waitFor();
  if (how === 'enter') { await button.focus(); await page.keyboard.press('Enter'); }
  else if (how === 'touch') await button.tap();
  else { const digit = (await button.innerText()).match(/([1-9])$/)[1]; await input().focus(); await page.keyboard.press(digit); }
};
const start = async (id, assembly) => {
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.locator('.studio-home').waitFor();
  await page.evaluate(() => localStorage.removeItem('pinyin-learner:v2'));
  await page.reload({ waitUntil: 'domcontentloaded' });
  const lesson = page.locator(`[data-lesson-id="${id}"]`);
  if (!(await lesson.isVisible())) await lesson.locator('xpath=ancestor::details').locator('summary').click();
  await lesson.click(); await advance();
  const examples = await page.locator('[data-example-index]').count();
  for (let i = 1; i < examples; i++) await page.locator(`[data-example-index="${i}"]`).click();
  await advance();
  if (assembly) { await page.locator(`[data-answer-option="${assembly}"]`).click(); await advance(); }
};
const blend = async () => { for (const [code, char] of [['ni', '你'], ['ma', '媽'], ['ba', '八']]) { await type(code); await pick(char, char === '八' ? 'enter' : 'number'); } };

try {
  await start('blend', 'a'); await blend();
  check('completion check animates', await page.locator('.finish-check path').evaluate((el) => el.getAnimations().length > 0));
  check('typed characters arrive with motion', await page.locator('.finish-output li').last().evaluate((el) => el.getAnimations().length > 0));
  check('completed output and keyboard codes match input', (await page.locator('.finish-output').innerText()).replace(/\s/g, '') === '你ni媽ma八ba');
  check('completion announces status; decorative check hidden', await page.getByRole('status').count() === 1 && await page.locator('.finish-check').getAttribute('aria-hidden') === 'true');
  await page.waitForFunction(() => !document.querySelector('.lesson-footer .primary-button')?.disabled);
  check('candidate Enter and completion delay preserve manual continuation', await page.locator('.activity-card').getAttribute('data-step-id') === 'blend-exercise-1');
  check('success shows actual complete count', await page.locator('.finish-count').innerText() === '3 / 3' && (await page.locator('.finish-summary').innerText()).includes('揀字無誤'));
  for (const [name, width, height] of [['desktop', 923, 519], ['tablet', 768, 1024], ['phone', 375, 812], ['landscape', 812, 375]]) {
    await page.setViewportSize({ width, height });
    check(`${name} completion has no horizontal overflow`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.locator('.activity-card').screenshot({ animations: 'disabled', path: join(OUT, `completion-${name}.png`) });
  }
  await next().tap();
  check('touch Next explicitly advances after completion', await page.locator('.activity-card').getAttribute('data-step-id') === 'blend-exercise-2');

  await start('blend', 'a'); await type('ni'); await pick('尼'); await blend();
  check('wrong candidate then retry shows one correction', (await page.locator('.finish-summary').innerText()).includes('修正 1 次'));
  check('retry keeps only correct final output', (await page.locator('.finish-output').innerText()).replace(/\s/g, '') === '你ni媽ma八ba');

  await start('hello', 'ao');
  await type('ni'); await pick('你'); await type('hao'); await pick('好'); await advance();
  await page.getByRole('button', { name: '需要提示', exact: true }).click();
  await type('nihao'); await pick('你好', 'touch');
  check('whole word completion shows both characters', await page.locator('.finish-output li').count() === 2 && await page.locator('.finish-count').innerText() === '2 / 2');
  await advance(); await advance(); await next().click();
  check('completion reward preserves assisted record', await page.evaluate(() => JSON.parse(localStorage.getItem('pinyin-learner:v2')).completedLessons.hello.independent === false));

  await page.setViewportSize({ width: 375, height: 812 });
  await start('sentences');
  for (const [code, word] of [['jintian', '今天'], ['xiawu', '下午'], ['kaihui', '開會']]) { await type(code); await pick(word); }
  await input().focus(); await page.keyboard.press('.');
  await input().focus(); await page.keyboard.press('Shift'); await page.keyboard.type('Email3'); await page.keyboard.press('Enter');
  check('sentence output preserves punctuation, case and digits', await page.locator('.finish-sentence').innerText() === '今天下午開會。Email3');
  check('sentence uses parts count, not first-pick percentage', await page.locator('.finish-count').innerText() === '5 / 5');
  check('phone sentence wraps without overflow', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await page.waitForFunction(() => !document.querySelector('.lesson-footer .primary-button')?.disabled);
  await page.locator('.activity-card').screenshot({ animations: 'disabled', path: join(OUT, 'sentence-phone.png') });

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await start('blend', 'a'); await blend();
  check('reduced motion keeps static check and output', await page.locator('.finish-check path').evaluate((el) => getComputedStyle(el).animationName === 'none') && await page.locator('.finish-output li').last().evaluate((el) => getComputedStyle(el).animationName === 'none' && getComputedStyle(el).opacity === '1'));
  await page.waitForFunction(() => !document.querySelector('.lesson-footer .primary-button')?.disabled);
  check('reduced motion completion remains usable', await page.locator('.finish-output li').count() === 3 && await next().isEnabled());
  check('no console, runtime or automatic audio errors', report.errors.length === 0);
  report.result = 'passed';
} catch (error) {
  report.result = 'failed'; report.failure = error.stack;
  await page.screenshot({ path: join(OUT, 'failure.png'), fullPage: true }).catch(() => {});
  process.exitCode = 1;
} finally {
  writeFileSync(join(OUT, 'completion-report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close();
}
console.log(`${report.result}: ${report.checks.length} completion checks; ${report.errors.length} browser errors`);
if (report.failure) console.error(report.failure);
