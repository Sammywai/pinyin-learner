#!/usr/bin/env node
/** Scoped UI feedback checks. Uses isolated browser storage, not the user's preview session. */
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = process.env.CHECK_OUTPUT || join(ROOT, '.cache/checks/ui');
const BASE = process.env.BASE_URL || 'http://localhost:5173';
const caches = join(homedir(), 'Library/Caches/ms-playwright');
const executablePath = process.env.CHROMIUM_PATH || readdirSync(caches)
  .filter((p) => p.startsWith('chromium-')).sort().reverse()
  .map((p) => join(caches, p, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing')).find(existsSync);
const report = { observedAt: new Date().toISOString(), environment: 'macOS / headless Chromium / browser viewport and touch emulation', baseUrl: BASE, method: 'Actual UI events; isolated storage; audio off; production preview when BASE_URL points to 5201', checks: [], layouts: [], errors: [] };
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath, headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.setDefaultTimeout(15000);
page.setDefaultNavigationTimeout(30000);
page.on('pageerror', (error) => report.errors.push(error.message));
page.on('console', (message) => { if (message.type() === 'error') report.errors.push(message.text()); });
await page.addInitScript(() => { window.speechSynthesis.speak = () => { throw new Error('Unexpected automatic audio'); }; });
const check = (name, condition) => { assert.ok(condition, name); report.checks.push(name); };
const next = () => page.locator('.lesson-footer .primary-button');
const start = async (id) => {
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.locator('.studio-home').waitFor();
  const lesson = page.locator(`[data-lesson-id="${id}"]`);
  if (!(await lesson.isVisible())) await lesson.locator('xpath=ancestor::details').locator('summary').click();
  await lesson.click();
};
const overflow = async (name) => {
  const dims = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth }));
  check(`${name}: no horizontal overflow`, dims.scroll <= dims.width + 1);
};
const replay = () => page.locator('.memory-rail').getByRole('button', { name: '重看示範', exact: true });
const closeReplay = () => page.getByRole('button', { name: '返回練習' });

try {
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.locator('.studio-home').waitFor();
  check('old English brand and slogan removed', !(await page.locator('body').innerText()).match(/PINYIN LEARNING STUDIO|中文你會說|一起拆開學/));
  check('27 lessons remain open', await page.locator('[data-lesson-id]').count() === 27);
  await page.locator('.studio-header nav').getByRole('button', { name: '練習', exact: true }).click();
  check('four practice modes remain open', await page.locator('[data-practice]').count() === 4);
  await page.locator('.studio-header nav').getByRole('button', { name: '課程', exact: true }).click();
  for (const [name, width, height] of [['desktop', 1440, 1000], ['tablet', 768, 1024], ['phone', 375, 812], ['landscape', 812, 375]]) {
    await page.setViewportSize({ width, height });
    await overflow(`home ${name}`);
    await page.screenshot({ animations: 'disabled', path: join(OUT, `home-${name}.png`) });
    report.layouts.push({ name, width, height });
  }

  await page.setViewportSize({ width: 1440, height: 1000 });
  await start('intro'); await next().click(); await next().click();
  check('lesson footer contains only continuation', (await page.locator('.lesson-footer').innerText()).replace(/\s+/g, ' ').trim() === '下一節 →' && await page.locator('.lesson-footer > span').count() === 0);
  await page.keyboard.press('n');
  check('physical key visibly depresses', await page.locator('[data-key="n"]').getAttribute('data-pressed') === 'true');
  check('new key ink animates', await page.locator('[data-key="n"] .key-strike').evaluate((el) => el.getAnimations().length > 0));
  await page.screenshot({ animations: 'disabled', path: join(OUT, 'keyboard-press.png') });
  await page.keyboard.press('Backspace');
  check('physical Backspace reverses guided key', await page.locator('.key-sequence .key-done').count() === 0);
  await page.getByRole('button', { name: '按 n 鍵', exact: true }).click();
  check('click key uses same visible feedback', await page.locator('[data-key="n"]').getAttribute('data-pressed') === 'true');
  await replay().click();
  check('replay visible in viewport and truly modal', await page.locator('.replay-panel').evaluate((el) => el.open && el.matches(':modal') && el.getBoundingClientRect().top >= 0));
  for (let i = 0; i < 8; i++) { await page.keyboard.press('Tab'); check(`replay retains focus ${i + 1}`, await page.locator('.replay-panel').evaluate((el) => el.contains(document.activeElement))); }
  await page.keyboard.press('i');
  check('replay pauses physical exercise keys', await page.locator('.key-sequence .key-done').count() === 1);
  await page.screenshot({ animations: 'disabled', path: join(OUT, 'replay-desktop.png') });
  await page.keyboard.press('Escape');
  check('Escape closes replay and returns focus', await page.locator('.replay-panel').count() === 0 && await replay().evaluate((el) => el === document.activeElement));
  check('partial exercise survives replay', await page.locator('.key-sequence .key-done').count() === 1);
  await page.keyboard.press('i');
  await page.waitForFunction(() => !document.querySelector('.lesson-footer .primary-button').disabled);
  await next().click();
  // Lesson 1 recalls the typing loop; actual recall typing is taught in lesson 4.
  await start('hello'); await next().click();
  for (const index of [1, 2]) await page.locator(`[data-example-index="${index}"]`).click();
  await next().click();
  await page.locator('[data-answer-option]').filter({ hasText: /^ao$/ }).click();
  await next().click();
  const input = page.getByRole('textbox', { name: '拼音輸入' });
  for (const [code, char] of [['ni', '你'], ['hao', '好']]) {
    await input.focus(); await page.keyboard.type(code);
    await page.locator('.candidate-button').filter({ hasText: new RegExp(`^${char}\\s*[1-9]$`) }).click();
  }
  await next().click();
  await input.focus(); await page.keyboard.type('n');
  check('new input letter animates', await page.locator('.buffer-letter').evaluate((el) => el.getAnimations().length > 0));
  await replay().click();
  check('recall replay immediately records assistance', await page.evaluate(() => JSON.parse(localStorage.getItem('pinyin-learner:v2')).resumeLessons.hello.stats.assisted));
  await page.keyboard.press('i');
  check('replay preserves partial IME buffer', await page.locator('[data-buffer]').getAttribute('data-buffer') === 'n');
  await closeReplay().focus(); await page.keyboard.press('Enter');
  check('native Enter closes replay without advancing', await page.locator('.replay-panel').count() === 0 && await page.locator('[data-buffer]').getAttribute('data-buffer') === 'n' && await next().isDisabled());
  await input.focus(); await page.keyboard.type('i');
  check('numbered candidates remain visible', (await page.locator('.candidate-popup').innerText()).includes('你') && (await page.locator('.candidate-number').first().innerText()) === '1');
  for (const [name, width, height] of [['desktop', 1440, 1000], ['tablet', 768, 1024], ['phone', 375, 812], ['landscape', 812, 375]]) {
    await page.setViewportSize({ width, height });
    await overflow(`input ${name}`);
    await page.screenshot({ animations: 'disabled', path: join(OUT, `typing-${name}.png`) });
    await replay().click();
    await overflow(`replay ${name}`);
    await page.screenshot({ animations: 'disabled', path: join(OUT, `replay-${name}.png`) });
    check(`replay ${name}: panel and close control remain on screen`, await page.locator('.replay-panel').evaluate((el) => {
      const panel = el.getBoundingClientRect();
      const close = el.querySelector('.replay-header button').getBoundingClientRect();
      return panel.top >= 0 && panel.bottom <= innerHeight + 1 && close.top >= 0 && close.bottom <= innerHeight && getComputedStyle(el).opacity === '1';
    }));
    await closeReplay().click();
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.locator('.candidate-button').filter({ hasText: /^你\s*[1-9]$/ }).focus(); await page.keyboard.press('Enter');
  check('native candidate Enter continues word without advancing lesson', await page.locator('.activity-card').getAttribute('data-phase') === 'recall' && (await page.locator('.activity-card').innerText()).includes('字 2 / 2'));
  await input.focus(); await page.keyboard.type('hao');
  await page.locator('.candidate-button').filter({ hasText: /^好\s*[1-9]$/ }).focus(); await page.keyboard.press('Enter');
  check('native candidate Enter commits without advancing lesson', (await page.locator('.activity-card').innerText()).includes('完成！') && await page.locator('.activity-card').getAttribute('data-phase') === 'recall');

  await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.locator('.studio-header nav').getByRole('button', { name: '練習', exact: true }).click(); await page.locator('[data-practice="playground"]').click();
  await input.waitFor(); await input.fill('nihao');
  const word = page.locator('.candidate-button').filter({ hasText: /^你好\s*1$/ });
  await word.waitFor(); await word.click();
  check('committed word animates with annotation', await page.locator('.commit-item').evaluate((el) => el.getAnimations().length > 0) && (await page.locator('.commit-strip').innerText()).includes('nǐ'));
  await page.screenshot({ animations: 'disabled', path: join(OUT, 'practice-desktop.png') });
  await input.focus(); await page.keyboard.type('n');
  await page.keyboard.press('Control+c');
  check('system shortcut does not add letters', await page.locator('[data-buffer]').getAttribute('data-buffer') === 'n');
  await page.keyboard.press('Backspace');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.keyboard.type('ni');
  check('reduced motion removes input letter animation', await page.locator('.buffer-letter').first().evaluate((el) => getComputedStyle(el).animationName === 'none'));
  await page.locator('.candidate-button').filter({ hasText: /^你\s*[1-9]$/ }).first().click();
  check('reduced motion removes commit animation', await page.locator('.commit-item').last().evaluate((el) => getComputedStyle(el).animationName === 'none'));
  await start('intro');
  check('all footer filler removed', !(await page.locator('body').innerText()).match(/準備好了，再繼續|逐個看示範，再開始練習|先自己試，也可以打開提示|跟著提示，慢慢完成/));
  await replay().click();
  check('reduced motion removes replay animation', await page.locator('.replay-panel').evaluate((el) => getComputedStyle(el).animationName === 'none'));
  await closeReplay().click();

  const touch = await browser.newPage({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  touch.on('pageerror', (error) => report.errors.push(error.message));
  await touch.goto(BASE, { waitUntil: 'domcontentloaded' }); await touch.locator('[data-lesson-id="intro"]').tap();
  await touch.locator('.lesson-footer .primary-button').tap(); await touch.locator('.lesson-footer .primary-button').tap();
  await touch.getByRole('button', { name: '按 n 鍵', exact: true }).tap();
  check('phone touch key uses same pressed state', await touch.locator('[data-key="n"]').getAttribute('data-pressed') === 'true');
  await touch.locator('.memory-rail button').tap(); await touch.getByRole('button', { name: '返回練習' }).tap();
  check('phone touch replay preserves key sequence', await touch.locator('.key-sequence .key-done').count() === 1);
  await touch.emulateMedia({ reducedMotion: 'reduce' });
  await touch.getByRole('button', { name: '按 i 鍵', exact: true }).tap();
  check('reduced motion removes key motion while retaining pressed feedback', await touch.locator('[data-key="i"]').evaluate((el) => getComputedStyle(el).transform === 'none' && getComputedStyle(el.querySelector('.key-strike')).animationName === 'none' && el.dataset.pressed === 'true'));
  await touch.close();
  check('zero browser errors', report.errors.length === 0);
} catch (error) {
  report.failure = String(error.stack || error);
  await page.screenshot({ animations: 'disabled', path: join(OUT, 'ui-failure.png'), fullPage: true });
  process.exitCode = 1;
} finally {
  writeFileSync(join(OUT, 'ui-report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ checks: report.checks.length, layouts: report.layouts, errors: report.errors, failure: report.failure }, null, 2));
  await browser.close();
}
