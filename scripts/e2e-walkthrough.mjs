#!/usr/bin/env node
/** Mechanical browser checks, not evidence of learner mastery.
 * Run against Vite source: BASE_URL=http://127.0.0.1:5199 node scripts/e2e-walkthrough.mjs
 * Without BASE_URL this starts its own server. Uses cached Chromium, no downloads.
 */
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';
import { writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import assert from 'node:assert/strict';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = process.env.CHECK_OUTPUT || join(ROOT, '.cache/checks/walkthrough');
const PORT = process.env.CHECK_PORT || '5200';
const BASE = process.env.BASE_URL || `http://127.0.0.1:${PORT}`;
const caches = join(homedir(), 'Library/Caches/ms-playwright');
const EXE = process.env.CHROMIUM_PATH || readdirSync(caches).filter((p) => p.startsWith('chromium-')).sort().reverse().map((p) => join(caches, p, 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing')).find(existsSync);
const report = { observedAt: new Date().toISOString(), environment: 'macOS / headless Chromium / Vite development server', method: 'Actual UI clicks and keyboard events with audio disabled; mastery timer uses Playwright clock', lessons: [], layouts: [], checks: [], practice: {}, errors: [] };
let browser, server, page, lessons, vocab, office, chapters;
mkdirSync(OUT, { recursive: true });
const check = (name, condition) => { assert.ok(condition, name); report.checks.push(name); };
const next = () => page.locator('.lesson-footer .primary-button');
const text = () => page.locator('body').innerText();
const press = async (key) => { await page.keyboard.press(key); };
const loadMap = async () => { await page.goto(BASE); await page.locator('.studio-home').waitFor(); };
const loadPractice = async () => { await loadMap(); await page.locator('.studio-header nav').getByRole('button', { name: '練習', exact: true }).click(); await page.locator('.practice-hub').waitFor(); };
const start = async (id) => {
  await loadMap();
  const lesson = lessons.find((l) => l.id === id);
  const stage = page.locator(`[data-stage="${lesson.stage}"]`);
  if (await stage.getAttribute('open') === null) await stage.locator('summary').click();
  await page.locator(`[data-lesson-id="${id}"]`).click();
  await page.locator('.activity-card').waitFor();
};
const overflow = async (label) => {
  const dims = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth }));
  assert.ok(dims.scroll <= dims.width + 1, `${label}: ${dims.scroll} > ${dims.width}`);
};
const pick = async (target, how = 'number') => {
  const buttons = page.locator('[data-mode] button').filter({ hasText: new RegExp(`^${target}\\s*(?:[1-9]|·|點選)?$`) });
  await buttons.first().waitFor();
  const label = (await buttons.first().innerText()).trim();
  const digit = label.match(/([1-9])$/)?.[1];
  if (how === 'enter') { await buttons.first().focus(); await press('Enter'); }
  else if (how === 'number' && digit) { await page.getByRole('textbox', { name: '拼音輸入' }).focus(); await press(digit); }
  else await buttons.first().click();
};
const type = async (code) => {
  await page.getByRole('textbox', { name: '拼音輸入' }).focus();
  await page.keyboard.type(code.replace(/ü/g, 'v'), { delay: 3 });
};
const advance = async () => {
  await page.waitForFunction(() => !document.querySelector('.lesson-footer .primary-button')?.disabled);
  await next().click();
};
const solve = async (step) => {
  const def = step.def;
  if (def.kind === 'keypress') {
    for (const key of def.sequence) await press(key);
  } else if (def.kind === 'click-match') {
    await page.locator('[data-answer-option]').nth(def.answer).click();
  } else if (def.kind === 'assemble-syllable') {
    if (def.support === 'independent') assert.equal(await page.locator('.exercise-assembly .tile-role').count(), 0, 'recall role labels hidden');
    await page.locator('[data-answer-option]').filter({ hasText: new RegExp(`^${def.example.parts[def.missing].text}$`) }).click();
  } else if (def.kind === 'type-chars') {
    if (def.support === 'independent') assert.equal(await page.locator('.typing-guide').count(), 0, 'recall key hints hidden');
    let i = 0;
    while (i < def.items.length) {
      const item = def.items[i];
      if (def.allowPhrase && item.word) {
        let end = i + 1;
        while (end < def.items.length && def.items[end].word === item.word) end++;
        const code = def.items.slice(i, end).map((v, j) => `${j > 0 && /^[aoe]/.test(v.syllable) ? "'" : ''}${v.syllable}`).join('');
        await type(code); await pick(item.word); i = end;
      } else {
        await type(item.syllable);
        if (item.forcePage2) await press('PageDown');
        await pick(item.char); i++;
      }
    }
  } else if (def.kind === 'sentence') {
    let mode = 'cn';
    for (const part of def.parts) {
      const want = part.kind === 'text' && !/^[，。！？；：、]$/.test(part.text) ? 'en' : 'cn';
      if (want !== mode) { await page.getByRole('textbox', { name: '拼音輸入' }).focus(); await press('Shift'); mode = want; }
      if (part.kind === 'word') {
        const w = vocab.find((w) => w.id === part.wordId);
        await type(w.syllables.join('')); await pick(w.trad);
      } else if (part.kind === 'char') { await type(part.pinyin); await pick(part.char); }
      else if (want === 'cn') {
        await page.getByRole('textbox', { name: '拼音輸入' }).focus();
        await press(({ '，': ',', '。': '.', '！': '!', '？': '?', '；': ';', '：': ':' })[part.text] || part.text);
      } else { await type(part.text); await press('Enter'); }
    }
  }
};
async function main() {
  if (!process.env.BASE_URL) {
    server = spawn(join(ROOT, 'node_modules/.bin/vite'), ['--host', '127.0.0.1', '--port', PORT, '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
  }
  browser = await chromium.launch({ executablePath: EXE, headless: true });
  page = await browser.newPage({ viewport: { width: 1440, height: 1024 } });
  page.setDefaultTimeout(10000);
  page.on('pageerror', (e) => report.errors.push(e.message));
  page.on('console', (e) => { if (e.type() === 'error') report.errors.push(e.text()); });
  // No speech calls needed anywhere in this walkthrough.
  await page.addInitScript(() => { window.speechSynthesis.speak = () => { throw new Error('Unexpected automatic audio'); }; });
  for (let tries = 0; ; tries++) {
    try { await loadMap(); break; } catch (e) { if (tries > 30) throw e; await new Promise((r) => setTimeout(r, 200)); }
  }
  ({ lessons, vocab, office, chapters } = await page.evaluate(async () => ({
    lessons: (await import('/src/data/lessons.ts')).LESSONS,
    vocab: (await import('/src/data/vocab.ts')).VOCAB,
    office: (await import('/src/data/generated/office500.ts')).OFFICE500,
    chapters: (await import('/src/data/practice.ts')).PRACTICE_CHAPTERS,
  })));
  check('all lessons enabled', await page.locator('[data-lesson-id]:disabled').count() === 0);
  await loadPractice();
  check('four practice modes open', await page.locator('[data-practice]').count() === 4 && await page.locator('[data-practice]:disabled').count() === 0);
  await loadMap();
  await page.screenshot({ path: join(OUT, 'home-desktop.png'), fullPage: true });
  for (const lesson of process.env.SKIP_COURSE ? [] : lessons) {
    await start(lesson.id);
    for (const step of lesson.steps) {
      assert.equal(await page.locator('.activity-card').getAttribute('data-step-id'), step.id);
      if (step.kind === 'visual') {
        if (step.examples.length > 1) assert.ok(await next().isDisabled(), `${step.id}: must view examples`);
        for (let i = 1; i < step.examples.length; i++) await page.locator(`[data-example-index="${i}"]`).click();
      } else if (step.kind === 'exercise') {
        if (step.def.support === 'independent') assert.ok((await page.locator('.lesson-heading p').innerText()).startsWith('回想'), 'recall header hides answer-bearing goals');
        assert.ok(await next().isDisabled(), `${step.id}: not yet completed`);
        await solve(step);
        await page.waitForFunction(() => !document.querySelector('.lesson-footer .primary-button')?.disabled);
        assert.equal(await page.locator('.activity-card').getAttribute('data-step-id'), step.id, 'no automatic continuation');
      }
      await overflow(`${step.id} desktop`);
      await page.setViewportSize({ width: 768, height: 1024 }); await overflow(`${step.id} tablet`);
      await page.setViewportSize({ width: 375, height: 812 }); await overflow(`${step.id} phone`);
      await page.setViewportSize({ width: 1440, height: 1024 });
      await advance();
    }
    check(`${lesson.id} completion`, (await text()).includes('課程完成'));
    await next().click();
    const completion = await page.evaluate((id) => JSON.parse(localStorage.getItem('pinyin-learner:v2')).completedLessons[id], lesson.id);
    check(`${lesson.id} independent record`, completion?.independent === true && completion.errors === 0);
    report.lessons.push({ id: lesson.id, steps: lesson.steps.length, completed: true, errors: 0, independent: true });
    console.log(`lesson ${lesson.id}: PASS`);
  }
  if (!process.env.SKIP_COURSE) {
    report.layouts = ['1440px desktop', '768px tablet', '375px phone: every course step, no horizontal overflow'];
    check('all new lessons persisted', await page.evaluate((n) => Object.keys(JSON.parse(localStorage.getItem('pinyin-learner:v2')).completedLessons).length === n, lessons.length));
    writeFileSync(join(OUT, 'course-report.json'), JSON.stringify({ ...report, scope: 'Course phase only; interaction checks follow separately' }, null, 2));
  }
  if (process.env.COURSE_ONLY) return;

  // Migration, hint/retry, refresh/resume, replay pause, and native keyboard buttons.
  const legacy = { version: 1, completedLessons: { l1: { doneAt: 100, errors: 0 }, l2: { doneAt: 200, errors: 2 } }, totals: { charsCommitted: 42, firstPickCorrect: 38, pinyinKeystrokes: 96 }, lastVisit: '2026-10-01' };
  await page.evaluate((old) => { localStorage.removeItem('pinyin-learner:v2'); localStorage.setItem('pinyin-learner:v1', JSON.stringify(old)); }, legacy);
  await start('parts');
  check('migration old history preserved, new completion empty', await page.evaluate(() => { const p = JSON.parse(localStorage.getItem('pinyin-learner:v2')); return Object.keys(p.legacyCompletedLessons).length === 2 && Object.keys(p.completedLessons).length === 0 && p.totals.charsCommitted === 42; }));
  await advance();
  for (let i = 1; i < 3; i++) await page.locator(`[data-example-index="${i}"]`).click();
  await advance(); await solve(lessons[1].steps[2]); await advance();
  await page.locator('[data-answer-option]').nth(1).focus(); await press('Enter');
  check('wrong answer keeps same step and allows retry', await next().isDisabled() && (await text()).includes('再想一下'));
  await page.getByRole('button', { name: '需要提示', exact: true }).focus(); await press('Enter');
  check('hint saved immediately', await page.evaluate(() => JSON.parse(localStorage.getItem('pinyin-learner:v2')).resumeLessons.parts.stats.assisted));
  await page.reload();
  await page.locator('[data-continue-lesson="parts"]').click();
  check('refresh restores exact lesson step', await page.locator('.activity-card').getAttribute('data-step-id') === 'parts-exercise-1');
  await page.getByRole('button', { name: '重看示範', exact: true }).click();
  check('replay pauses exercise', await page.locator('.lesson-layout').getAttribute('data-paused') === 'true');
  check('replay opens in viewport as modal', await page.locator('.replay-panel').evaluate((el) => el.open && el.matches(':modal') && el.getBoundingClientRect().top >= 0));
  await page.getByRole('button', { name: '返回練習' }).click();
  await solve(lessons[1].steps[3]); await advance(); await solve(lessons[1].steps[4]); await advance(); await advance(); await next().click();
  check('hinted completion remains assisted after reload', await page.evaluate(() => JSON.parse(localStorage.getItem('pinyin-learner:v2')).completedLessons.parts.independent === false));
  check('legacy key remains untouched', await page.evaluate((old) => localStorage.getItem('pinyin-learner:v1') === JSON.stringify(old), legacy));

  // Reduced motion and narrow screenshots.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await start('hello'); await advance();
  check('reduced motion disables tile animation', await page.locator('.assembly-part').first().evaluate((el) => getComputedStyle(el).animationName === 'none'));
  await page.getByRole('button', { name: /重播組合/ }).click();
  await page.screenshot({ path: join(OUT, 'lesson-desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 768, height: 1024 }); await page.screenshot({ path: join(OUT, 'lesson-tablet.png'), fullPage: true });
  await page.setViewportSize({ width: 375, height: 812 }); await page.screenshot({ path: join(OUT, 'lesson-phone.png'), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1024 });

  // Touch-style input, pasted runs, editing, and focused candidate Enter.
  await loadPractice(); await page.locator('[data-practice="playground"]').click();
  await page.getByRole('textbox', { name: '拼音輸入' }).waitFor();
  await page.getByRole('textbox', { name: '拼音輸入' }).fill('ni');
  check('input event retains all letters', await page.locator('[data-buffer]').getAttribute('data-buffer') === 'ni');
  await pick('你', 'enter');
  await type('hao'); await pick('好', 'enter');
  await type('lv'); await press('Backspace');
  check('Backspace edits buffer', await page.locator('[data-buffer]').getAttribute('data-buffer') === 'l');
  await press('Escape');
  await type('gong');
  for (let i = 0; i < 20; i++) await press('PageDown');
  check('paging stays within candidate limits', await page.getByRole('button', { name: '候選字下一頁，Page Down', exact: true }).isDisabled() && await page.locator('.candidate-group').first().evaluate((el) => { const match = el.innerText.match(/(\d+) \/ (\d+) 頁/); return !!match && Number(match[1]) <= Number(match[2]); }));
  await press('PageUp');
  check('paging returns immediately from last page', await page.getByRole('button', { name: '候選字下一頁，Page Down', exact: true }).isEnabled());
  await press('Escape');
  await page.getByRole('button', { name: '切換英文，Shift', exact: true }).click();
  await page.getByRole('textbox', { name: '拼音輸入' }).fill('Email3');
  check('touch English buffer keeps case and digits', await page.locator('[data-buffer]').getAttribute('data-buffer') === 'Email3');
  await page.getByRole('button', { name: '英文上屏，Enter', exact: true }).click();
  report.practice.playground = { pastedInput: true, candidateKeyboardActivation: true, editing: true, englishTouchControls: true };

  const touchContext = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const touch = await touchContext.newPage();
  await touch.goto(BASE); await touch.locator('[data-lesson-id="intro"]').tap();
  await touch.locator('.lesson-footer .primary-button').tap();
  await touch.locator('.lesson-footer .primary-button').tap();
  await touch.getByRole('button', { name: '按 n 鍵', exact: true }).tap();
  await touch.getByRole('button', { name: '按 i 鍵', exact: true }).tap();
  await touch.waitForFunction(() => !document.querySelector('.lesson-footer .primary-button')?.disabled);
  check('touch virtual keyboard completes guided sequence', await touch.locator('.lesson-footer .primary-button').isEnabled());
  await touch.locator('.studio-header nav').getByRole('button', { name: '練習', exact: true }).tap();
  await touch.locator('[data-practice="playground"]').tap();
  await touch.getByRole('textbox', { name: '拼音輸入' }).fill('nihao');
  await touch.locator('[data-mode] button').filter({ hasText: /^你好\s*[1-9]$/ }).first().tap();
  check('375px touch input commits Chinese word', await touch.locator('[data-chars="你好"]').count() === 1);
  await touchContext.close();

  // Dictionary forward/reverse.
  await page.locator('.studio-header').getByRole('button', { name: '字典', exact: true }).click();
  await page.getByPlaceholder('例如：香港').fill('香港'); await page.getByRole('button', { name: '查', exact: true }).click();
  await page.waitForFunction(() => document.body.innerText.includes('xiāng') && document.body.innerText.includes('gǎng'));
  await page.getByPlaceholder('ni3 hao3').fill('ni3 hao3'); await page.getByRole('button', { name: '搵', exact: true }).click();
  check('dictionary forward and reverse', (await text()).includes('你好'));
  report.practice.dictionary = { forward: true, reverse: true };

  // Current foundation chapter dictation; explicit reveal counts as assisted.
  await loadPractice(); await page.locator('[data-practice="dictation"]').click();
  let dictationWords = 0;
  while (await page.locator('[data-practice-target]').count()) {
    const id = await page.locator('[data-practice-target]').getAttribute('data-practice-target');
    const target = chapters.flatMap((c) => c.targets).find((t) => t.id === id);
    assert.ok(target, id);
    await type(target.example.code); await pick(target.text); dictationWords++;
    assert.ok(dictationWords <= 8, 'dictation terminates within chapter queue');
  }
  check('dictation completion', (await text()).includes('練習完成'));
  report.practice.dictation = { words: dictationWords, automaticAudioDisabled: true };

  // Real 60-second speed round, automated expert input (not learner evidence).
  await loadPractice(); await page.locator('[data-practice="speed"]').click();
  await page.getByRole('button', { name: '開始 60 秒練習', exact: true }).click();
  const speedStart = Date.now(); let wordsTyped = 0;
  while (Date.now() - speedStart < 50000) {
    if (await page.locator('.practice-result').count() > 0) break;
    const target = await page.locator('.practice-target').first().innerText();
    const row = office.find((w) => w.trad === target); assert.ok(row, target);
    await type(row.syllables.join('')); await pick(target); wordsTyped++;
  }
  await page.locator('.practice-result').waitFor({ timeout: 15000 });
  
  const cpm = Number(await page.locator('.practice-score-grid strong').nth(0).innerText());
  const accuracy = Number((await page.locator('.practice-score-grid strong').nth(1).innerText()).replace('%', ''));
  check('speed mechanics meet benchmark under automated input', cpm >= 20 && accuracy >= 90);
  report.practice.speed = { duration: 'real 60 seconds', automatedInput: true, wordsTyped, cpm, accuracy };
  console.log(`speed: PASS ${cpm} 字/分鐘 ${accuracy}%`);

  // Three mastery rounds; accelerate timer only, never skip UI input or scoring.
  await page.clock.install(); await page.clock.pauseAt(new Date());
  await loadPractice(); await page.locator('[data-practice="mastery"]').click();
  await page.getByRole('button', { name: '開始測試', exact: true }).click();
  for (let round = 1; round <= 3; round++) {
    for (let i = 0; i < 12; i++) {
      const target = await page.locator('.practice-target').first().innerText();
      const row = office.find((w) => w.trad === target);
      await type(row.syllables.join('')); await pick(target);
    }
    await page.clock.runFor(60000);
    await page.getByRole('heading', { name: `第 ${round} 輪完成` }).waitFor();
    await page.getByRole('button', { name: round === 3 ? '查看打字結果' : `開始第 ${round + 1} 輪`, exact: true }).click();
  }
  check('mastery typing-only result saved', (await text()).includes('達到參考目標') && await page.evaluate(() => JSON.parse(localStorage.getItem('pinyin-learner:mastery')).curriculumVersion === 2));
  report.practice.mastery = { rounds: 3, wordsPerRound: 12, timer: 'Playwright clock', passed: true, stored: true, englishOrToneQuizRequired: false };
  console.log(process.env.SKIP_COURSE ? 'interaction checks: PASS; course verified separately' : `course ${report.lessons.length}/${lessons.length}: PASS; practice modes: PASS`);
}
try { await main(); } catch (error) {
  report.errors.push(error.stack || String(error));
  console.error(error);
  await page?.screenshot({ path: join(OUT, 'failure.png'), fullPage: true }).catch(() => {});
} finally {
  writeFileSync(join(OUT, process.env.SKIP_COURSE ? 'interaction-report.json' : process.env.COURSE_ONLY ? 'course-report.json' : 'e2e-report.json'), JSON.stringify(report, null, 2));
  await browser?.close(); server?.kill();
}
process.exitCode = report.errors.length ? 1 : 0;
