#!/usr/bin/env node
/**
 * Fuzz the "any Traditional word is typable" claim: samples 300 words across
 * the full dictionary (single/two/long chars), drives the playground with
 * word-chip picks, and verifies the committed strip annotates each word.
 * Deterministic LCG seed → reproducible.
 * Run: node scripts/fuzz-playground.mjs
 */
import { spawn } from "node:child_process";
import { chromium } from "playwright-core";
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 5205;
const EXE = join(
  homedir(),
  "Library/Caches/ms-playwright/chromium-1217/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
);
const N_PER_BUCKET = 100;

// LCG for reproducible sampling
let seed = 20260817;
const rand = () => {
  seed = (seed * 48271) % 2147483647;
  return seed / 2147483647;
};
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

async function main() {
  const dict = JSON.parse(readFileSync(join(ROOT, "public", "fullDict.json"), "utf8"));
  // word pool: rows ranked < 20 (word chips show the first 20) with chars
  // that all have char-dict rows (typeable char-by-char too).
  const pool = [];
  for (const [key, rows] of Object.entries(dict.words)) {
    const top = rows.slice(0, 20);
    for (const [trad, pinyin, gloss] of top) {
      if ([...trad].some((c) => !Object.values(dict.chars).some((rs) => rs.some((r) => r[0] === c)))) continue;
      pool.push({ key, trad, pinyin, gloss });
    }
  }
  const buckets = [
    pool.filter((w) => w.trad.length === 1),
    pool.filter((w) => w.trad.length === 2),
    pool.filter((w) => w.trad.length >= 3),
  ];
  const sample = [];
  for (const b of buckets) {
    const n = Math.min(N_PER_BUCKET, b.length);
    const idx = new Set();
    while (idx.size < n) idx.add(Math.floor(rand() * b.length));
    for (const i of idx) sample.push(b[i]);
  }
  console.log(`sampled ${sample.length} words (pool ${pool.length})`);

  const server = spawn(join(ROOT, "node_modules/.bin/vite"), ["--port", String(PORT), "--strictPort"], {
    cwd: ROOT,
    stdio: "ignore",
  });
  await new Promise((r) => setTimeout(r, 2500));
  const browser = await chromium.launch({ executablePath: EXE, headless: true });
  const page = await browser.newPage();
  await page.goto(`http://localhost:${PORT}/`);
  const ids = ["l1", "l2", "l3", "l4", "s1", "s2", "s3", "w1", "l5", "l6", "l7", "l8", "l9"];
  await page.evaluate((ids) => {
    localStorage.setItem(
      "pinyin-learner:v1",
      JSON.stringify({
        version: 1,
        completedLessons: Object.fromEntries(ids.map((id) => [id, { doneAt: Date.now(), errors: 0 }])),
        totals: { charsCommitted: 0, firstPickCorrect: 0, pinyinKeystrokes: 0 },
        lastVisit: new Date().toISOString(),
      }),
    );
  }, ids);
  await page.reload();
  await new Promise((r) => setTimeout(r, 400));
  await page.getByRole("button", { name: /自由練習/ }).first().click();
  await new Promise((r) => setTimeout(r, 3500));

  const failures = [];
  let n = 0;
  for (const w of sample) {
    const syls = w.pinyin
      .split(" ")
      .map((s) => s.replace(/[1-5]/g, "").replace(/v/g, "ü").replace(/u:/g, "ü").toLowerCase());
    // Apostrophes between syllables: ambiguous runs (mangu → mang+u) segment
    // greedily exactly like a real IME; the taught fix is the boundary mark.
    for (let si = 0; si < syls.length; si++) {
      for (const ch of syls[si].replace(/ü/g, "v")) {
        await page.keyboard.press(ch);
        await new Promise((r) => setTimeout(r, 12));
      }
      if (si < syls.length - 1) {
        await page.keyboard.press("'");
        await new Promise((r) => setTimeout(r, 12));
      }
    }
    // word chip: click it directly (labels beyond 9 carry two digits)
    const chip = page
      .locator("[data-mode] button")
      .filter({ hasText: new RegExp(`^${w.trad}\\d*$`) })
      .first();
    const label = (await chip.innerText().catch(() => "")) || "";
    if (label) await chip.click();
    else await page.keyboard.press(" ");
    await new Promise((r) => setTimeout(r, 120));

    // verify: the newest strip item is exactly this word, and each char
    // carries a pinyin annotation (multi-reading chars annotate with the
    // primary reading — dictionary behavior, not a defect).
    const check = await page.evaluate(({ word }) => {
      const items = [...document.querySelectorAll("[data-chars]")];
      const last = items[items.length - 1];
      const spans = last
        ? [...last.querySelectorAll(".pinyin-mono")].map((s) => s.textContent ?? "")
        : [];
      return {
        hasWord: last?.getAttribute("data-chars") === word,
        annotated: spans.length >= word.length && spans.every((s) => s.trim().length > 0),
      };
    }, { word: w.trad });
    n++;
    if (!check.hasWord || !check.annotated) {
      failures.push(`${w.trad} (${w.pinyin}) hasWord=${check.hasWord} annotated=${check.annotated}`);
      if (failures.length >= 10) break;
    }
    if (n % 50 === 0) console.log(`${n}/${sample.length} done, failures: ${failures.length}`);
  }

  const out = join(ROOT, "docs", "phase4", "fuzz-report.json");
  writeFileSync(
    out,
    JSON.stringify({ sampled: sample.length, verified: n, failures }, null, 2),
  );
  console.log(`fuzz: ${n} words, ${failures.length} failures → ${out}`);
  if (failures.length) console.log(failures.join("\n"));
  await browser.close();
  server.kill();
  process.exit(failures.length > 0 ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
