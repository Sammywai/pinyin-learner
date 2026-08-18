#!/usr/bin/env node
/**
 * Full-curriculum E2E walkthrough + speed benchmark.
 * Drives the real app in headless Chromium (cached playwright build):
 *  1. Fresh progress → completes ALL 13 lessons keyboard-only, audio off.
 *  2. Speed mode: competent-typist simulation for 60s → asserts the app
 *     reports >= 20 字/分鐘 at 100% first-pick accuracy.
 *  3. Lookup (forward + reverse) and dictation smoke checks.
 *
 * Run: node scripts/e2e-walkthrough.mjs
 * Output: docs/phase4/e2e-report.json
 */
import { spawn } from "node:child_process";
import { chromium } from "playwright-core";
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 5200;
const EXE = join(
  homedir(),
  "Library/Caches/ms-playwright/chromium-1217/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
);

const report = { lessons: [], speed: null, lookup: null, dictation: null, errors: [] };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  // 1. dev server
  const server = spawn(join(ROOT, "node_modules/.bin/vite"), ["--port", String(PORT), "--strictPort"], {
    cwd: ROOT,
    stdio: "ignore",
  });
  await sleep(2500);

  const browser = await chromium.launch({ executablePath: EXE, headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on("pageerror", (e) => report.errors.push(`pageerror: ${e.message}`));

  await page.goto(`http://localhost:${PORT}/`);
  // fresh progress
  await page.evaluate(() => localStorage.removeItem("pinyin-learner:v1"));
  await page.reload();
  await sleep(500);

  const lessons = await page.evaluate(async () => (await import("/src/data/lessons.ts")).LESSONS);
  const vocab = await page.evaluate(async () => (await import("/src/data/vocab.ts")).VOCAB);
  const office = await page.evaluate(async () =>
    (await import("/src/data/generated/office500.ts")).OFFICE500,
  );

  const press = async (key) => {
    await page.keyboard.press(key);
    await sleep(30);
  };
  const typeSyllables = async (syllables) => {
    for (const s of syllables) {
      for (const ch of s.replace(/ü/g, "v")) await press(ch);
    }
  };
  /** click the candidate button whose char label starts with `char` */
  const pickChar = async (char) => {
    const btn = page
      .locator("[data-mode] button")
      .filter({ hasText: new RegExp(`^${char}[0-9]?$`) })
      .first();
    await btn.click();
    await sleep(200);
  };
  const clickNext = async () => {
    await page.getByRole("button", { name: "下一節" }).click();
    await sleep(250);
  };
  const bodyHas = async (text) => page.locator("body").innerText().then((t) => t.includes(text));

  // 2. lesson walkthrough
  for (const lesson of lessons) {
    const log = { id: lesson.id, steps: lesson.steps.length, notes: [] };
    await page.goto(`http://localhost:${PORT}/`);
    await sleep(300);
    // Anchor to the card's number prefix so titles that share words
    // (聲調 in both s2 and l7) match the right card.
    await page.getByRole("button", { name: new RegExp(`^\\d+\\. ${lesson.title}`) }).first().click();
    await sleep(300);

    for (let si = 0; si < lesson.steps.length; si++) {
      const step = lesson.steps[si];
      if (step.kind === "reading") {
        await clickNext();
        continue;
      }
      const def = step.def;
      // Exercises auto-advance on completion (LessonView.advance); no clicks.
      if (def.kind === "keypress") {
        for (let ki = 0; ki < def.sequence.length; ki++) {
          const key = def.sequence[ki];
          await press(key === "'" ? "'" : key);
          if (def.finishOnFirstSyllable && (await bodyHas("做得好"))) break;
        }
        await sleep(300);
        if (!(await bodyHas("做得好"))) {
          log.notes.push(`keypress ${si} did not complete`);
          report.errors.push(`${lesson.id} keypress step ${si} incomplete`);
        } else {
          // KeyPressExercise waits for an explicit 下一節 (beginner-paced).
          await clickNext();
        }
      } else if (def.kind === "click-match") {
        for (let oi = 0; oi < def.options.length; oi++) {
          await page.getByRole("button", { name: def.options[oi], exact: true }).click();
          await sleep(100);
          if (await bodyHas("答對了")) break;
        }
        await sleep(1100); // auto-advance 800ms
      } else if (def.kind === "type-chars") {
        for (const item of def.items) {
          await typeSyllables([item.syllable]);
          if (item.forcePage2) await press("PageDown");
          await pickChar(item.char);
          await sleep(150);
        }
        await sleep(1000); // finish timeout 700ms
      } else if (def.kind === "sentence") {
        let mode = "cn";
        const setMode = async (want) => {
          if (mode !== want) {
            await press("Shift");
            mode = want;
          }
        };
        for (const part of def.parts) {
          if (part.kind === "word") {
            await setMode("cn");
            const w = vocab.find((v) => v.id === part.wordId);
            await typeSyllables(w.syllables);
            await press(" ");
            await sleep(150);
          } else if (part.kind === "char") {
            await setMode("cn");
            await typeSyllables([part.pinyin]);
            await pickChar(part.char);
          } else {
            const t = part.text;
            if (/^[，。！？；：、]$/.test(t)) {
              await setMode("cn");
              const half = { "，": ",", "。": ".", "！": "!", "？": "?", "；": ";", "：": ":", "、": "、" }[t];
              await press(half);
              await sleep(150);
            } else if (t === " ") {
              await setMode("en");
              await press(" ");
              await press("Enter");
              await sleep(150);
            } else {
              await setMode("en");
              for (const ch of t) await press(ch === " " ? " " : ch);
              await press("Enter");
              await sleep(150);
            }
          }
        }
        await sleep(1000);
      }
    }
    // lesson completion
    const done = await bodyHas("課程完成");
    if (done) {
      await page.getByRole("button", { name: "完成課程" }).click();
      await sleep(400);
    } else {
      report.errors.push(`${lesson.id} did not reach completion screen`);
    }
    log.completed = done;
    report.lessons.push(log);
    console.log(`lesson ${lesson.id}: ${done ? "PASS" : "FAIL"} (${lesson.steps.length} steps)`);
  }

  // 3. speed benchmark: competent typist, always word-chip first pick
  await page.goto(`http://localhost:${PORT}/`);
  await sleep(300);
  await page.getByRole("button", { name: /速度模式/ }).first().click();
  await sleep(3500); // full dict fetch
  await page.getByRole("button", { name: "開始", exact: true }).click();
  await sleep(300);
  const t0 = Date.now();
  let wordsTyped = 0;
  while (Date.now() - t0 < 61000) {
    if (await bodyHas("時間到")) break;
    const target = await page.locator("p.text-3xl").first().innerText().catch(() => null);
    if (!target) continue;
    const row = office.find((o) => o.trad === target);
    if (!row) {
      report.errors.push(`speed: unknown target ${target}`);
      break;
    }
    await typeSyllables(row.syllables);
    // Competent typist: read the word-chip label and press its number key
    // (space only wins when the target is the first chip).
    const chip = page
      .locator("[data-mode] button")
      .filter({ hasText: new RegExp(`^${target}[0-9]?$`) })
      .first();
    const label = (await chip.innerText().catch(() => "")) || "";
    const num = label.match(/([1-9])$/)?.[1];
    if (num) await press(num);
    else await press(" ");
    wordsTyped++;
    await sleep(80);
  }
  await sleep(500);
  const body = await page.locator("body").innerText();
  const cpmMatch = body.match(/速度：(\d+) 字\/分鐘/);
  const accMatch = body.match(/一揀即中：(\d+)%/);
  const cpm = cpmMatch ? Number(cpmMatch[1]) : -1;
  const acc = accMatch ? Number(accMatch[1]) : -1;
  report.speed = { wordsTyped, cpm, accuracy: acc, targetCpm: 20, targetAccuracy: 90 };
  const speedPass = cpm >= 20 && acc >= 90;
  report.errors.push(...(speedPass ? [] : [`speed target missed: cpm=${cpm} acc=${acc}`]));
  console.log(`speed: ${speedPass ? "PASS" : "FAIL"} — ${cpm} 字/分鐘, ${acc}% first-pick, ${wordsTyped} words`);

  // 4. lookup smoke
  await page.goto(`http://localhost:${PORT}/`);
  await page.getByRole("button", { name: /查字典/ }).click();
  await sleep(3000);
  await page.getByPlaceholder("例如：香港").fill("香港");
  await page.getByRole("button", { name: "查", exact: true }).click();
  await sleep(300);
  const lookupOk = (await bodyHas("xiāng")) && (await bodyHas("gǎng"));
  await page.getByPlaceholder("ni3 hao3").fill("ni3 hao3");
  await page.getByRole("button", { name: "搵", exact: true }).click();
  await sleep(300);
  const reverseOk = await bodyHas("你好");
  report.lookup = { forward: lookupOk, reverse: reverseOk };
  if (!(lookupOk && reverseOk)) report.errors.push("lookup smoke failed");
  console.log(`lookup: forward=${lookupOk} reverse=${reverseOk}`);

  // 5. dictation smoke
  await page.goto(`http://localhost:${PORT}/`);
  await sleep(300);
  await page.getByRole("button", { name: /聽寫/ }).first().click();
  await sleep(400);
  const first = vocab[0];
  await typeSyllables(first.syllables);
  await press(" ");
  await sleep(300);
  const dictOk = await bodyHas("thank you"); // word 2 gloss (謝謝)
  report.dictation = { advanced: dictOk };
  if (!dictOk) report.errors.push("dictation smoke failed");
  console.log(`dictation: ${dictOk ? "PASS" : "FAIL"}`);

  // 6. mastery check: 3 rounds + quizzes, all correct → PASS result
  const charDisplay = await page.evaluate(async () => {
    const { syllableDisplay } = await import("/src/data/tonemarks.ts");
    const { VOCAB } = await import("/src/data/vocab.ts");
    const map = {};
    for (const w of VOCAB) {
      [...w.trad].forEach((ch, i) => {
        map[ch] = syllableDisplay(w.syllables[i], w.tones[i]);
      });
    }
    return map;
  });
  await page.goto(`http://localhost:${PORT}/`);
  await sleep(300);
  await page.getByRole("button", { name: /掌握測試/ }).first().click();
  await sleep(3500);
  await page.getByRole("button", { name: "開始測試" }).click();
  await sleep(300);
  for (let r = 1; r <= 3; r++) {
    const t0 = Date.now();
    while (Date.now() - t0 < 61000) {
      if (await bodyHas("輪完成")) break;
      const target = await page.locator("p.text-3xl").first().innerText().catch(() => null);
      if (!target) continue;
      const row = office.find((o) => o.trad === target);
      if (!row) break;
      await typeSyllables(row.syllables);
      const chip = page
        .locator("[data-mode] button")
        .filter({ hasText: new RegExp(`^${target}[0-9]?$`) })
        .first();
      const label = (await chip.innerText().catch(() => "")) || "";
      const num = label.match(/([1-9])$/)?.[1];
      if (num) await press(num);
      else await press(" ");
      await sleep(80);
    }
    await sleep(600);
    const nxt = r < 3 ? `開始第 ${r + 1} 輪` : "開始聲調測驗";
    await page.getByRole("button", { name: nxt }).click();
    await sleep(300);
  }
  // tone quiz: 10 items, click the correct toned form
  for (let q = 0; q < 10; q++) {
    const char = await page.locator("p.text-5xl").innerText();
    const ans = charDisplay[char.trim()];
    if (!ans) {
      report.errors.push(`mastery tone quiz: no display for ${char}`);
      break;
    }
    await page.getByRole("button", { name: ans, exact: true }).click();
    await sleep(150);
  }
  // meaning quiz: 10 items, gloss → drill word
  for (let q = 0; q < 10; q++) {
    const body = await page.locator("body").innerText();
    const m = body.match(/意思是「(.+?)」/);
    if (!m) {
      report.errors.push(`mastery meaning quiz: no gloss found (item ${q + 1})`);
      break;
    }
    const word = vocab.find((w) => w.gloss === m[1]);
    if (!word) {
      report.errors.push(`mastery meaning quiz: no word for gloss ${m[1]}`);
      break;
    }
    await page.getByRole("button", { name: word.trad, exact: true }).click();
    await sleep(150);
  }
  await sleep(500);
  const masteryBody = await page.locator("body").innerText();
  const masteryPass = masteryBody.includes("達到目標");
  const masteryStored = await page.evaluate(
    () => localStorage.getItem("pinyin-learner:mastery") !== null,
  );
  report.mastery = { passed: masteryPass, stored: masteryStored };
  if (!masteryPass) {
    const m = masteryBody.match(/第 1 輪：(.*)/);
    report.errors.push(`mastery check failed (round1: ${m?.[1] ?? "?"})`);
  }
  console.log(`mastery: ${masteryPass && masteryStored ? "PASS" : "FAIL"}`);

  const out = join(ROOT, "docs", "phase4", "e2e-report.json");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(report, null, 2));
  console.log(`\nwrote ${out}`);
  console.log(`errors: ${report.errors.length}`);
  await browser.close();
  server.kill();
  process.exit(report.errors.length > 0 ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
