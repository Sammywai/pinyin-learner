#!/usr/bin/env node
/**
 * Import pipeline: CC-CEDICT + Unihan → src/data/generated/fullDict.json.
 *
 * Sources:
 *  - CC-CEDICT (CC BY-SA 4.0): https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz
 *  - Unihan (Unicode License V3): https://www.unicode.org/Public/UCD/latest/ucd/Unihan_Readings.txt
 *    and Unihan_DictionaryLikeData.txt (kFrequency)
 *
 * Output (checked in):
 *  - fullDict.json  { v, chars: {toneless: [[char, tones, gloss, freq], ...]},
 *                     words: {joined: [[trad, "pinyin tones", gloss, freq], ...]} }
 *  - pinyin-report.txt  cross-check of docs/phase1/hk-office-500.tsv against CC-CEDICT
 *
 * Filtering: a char is simplified-only when Unihan gives it kTraditionalVariant
 * but no kSimplifiedVariant. Such chars are dropped from candidate lists; words
 * containing them are dropped. App stays Traditional-only (test-enforced).
 *
 * Freq heuristic (CC-CEDICT has none): chars ranked by Unihan kFrequency
 * (1 = most common, 5 = least, missing = 6); words ranked by sum of component
 * char kFrequency weights + length bonus, ties keep CC-CEDICT order.
 *
 * Re-run: node scripts/import-cedict.mjs
 */
import { createReadStream, createWriteStream, existsSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { createGunzip } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = join(ROOT, "public"); // served as static file, fetched lazily by the app
const CACHE_DIR = join(ROOT, ".cache");
const CEDICT_GZ = join(CACHE_DIR, "cedict_ts.u8.gz");
const CEDICT_TXT = join(CACHE_DIR, "cedict_ts.u8");
const UNIHAN_ZIP = join(CACHE_DIR, "Unihan.zip");
const UNIHAN_READINGS = join(CACHE_DIR, "Unihan_Readings.txt");
const UNIHAN_FREQ = join(CACHE_DIR, "Unihan_DictionaryLikeData.txt");
const UNIHAN_VARIANTS = join(CACHE_DIR, "Unihan_Variants.txt");

const URLS = {
  cedict: "https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz",
  unihan: "https://www.unicode.org/Public/UCD/latest/ucd/Unihan.zip",
};

async function download(url, dest) {
  if (existsSync(dest)) return;
  console.log(`download ${url}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(dest, buf);
}

// ---- pinyin helpers ----

const TONED_VOWELS = {
  ā: ["a", 1], á: ["a", 2], ǎ: ["a", 3], à: ["a", 4],
  ē: ["e", 1], é: ["e", 2], ě: ["e", 3], è: ["e", 4],
  ī: ["i", 1], í: ["i", 2], ǐ: ["i", 3], ì: ["i", 4],
  ō: ["o", 1], ó: ["o", 2], ǒ: ["o", 3], ò: ["o", 4],
  ū: ["u", 1], ú: ["u", 2], ǔ: ["u", 3], ù: ["u", 4],
  ǖ: ["ü", 1], ǘ: ["ü", 2], ǚ: ["ü", 3], ǜ: ["ü", 4],
};

/** 'zhōng' → { base: 'zhong', tone: 1 }. Never NFD: ü's diaeresis is not a tone mark. */
function stripToneMark(tonedIn) {
  // CC-CEDICT writes lv / lu: for lü; normalize both, then lowercase.
  let toned = tonedIn.replace(/v/g, "ü").replace(/u:/g, "ü").toLowerCase();
  let tone = 5;
  let base = "";
  for (const ch of toned) {
    const tv = TONED_VOWELS[ch];
    if (tv) {
      base += tv[0];
      tone = tv[1];
    } else {
      base += ch;
    }
  }
  // neutral: CC-CEDICT writes neutral with 5 (e.g. 'de5'); Unihan kMandarin
  // has no digits. Handle digit suffix here.
  const m = base.match(/^(.+?)([1-5])$/);
  if (m) return { base: m[1], tone: Number(m[2]) };
  return { base, tone };
}

/** 'ni3 hao3' → [['ni',3], ['hao',3]]; CC-CEDICT's erhua 'r5' → er5 */
function parsePinyin(py) {
  return py.split(/\s+/).map((s) => {
    const { base, tone } = stripToneMark(s);
    return [base === "r" ? "er" : base, tone];
  });
}

// ---- Unihan parse ----

function parseUnihanLines(file) {
  const map = new Map(); // plain-hex codepoint → Map(prop → value)
  const text = readFileSync(file, "utf8");
  for (const raw of text.split("\n")) {
    const line = raw.replace(/\r$/, "");
    if (!line || line.startsWith("#")) continue;
    const [cpRaw, prop, ...rest] = line.split("\t");
    if (!cpRaw || !prop) continue;
    const cp = cpRaw.replace(/^U\+/, "");
    let val = rest.join("\t").trim();
    // strip kDefinition comments like {IDEOGRAPH} or sources
    val = val.replace(/\{[^}]*\}/g, "");
    if (!map.has(cp)) map.set(cp, new Map());
    map.get(cp).set(prop, val);
  }
  return map;
}

// ---- CC-CEDICT parse ----

function parseCedict(file) {
  const entries = []; // { trad, simp, pinyin, defs }
  const text = readFileSync(file, "utf8");
  for (const raw of text.split("\n")) {
    const line = raw.replace(/\r$/, "");
    if (!line || line.startsWith("#")) continue;
    const m = line.match(/^(\S+) (\S+) \[([^\]]+)\] \/(.*)\/$/);
    if (!m) continue;
    entries.push({ trad: m[1], simp: m[2], pinyin: m[3], defs: m[4].split("/") });
  }
  return entries;
}

/**
 * Simplified-only test.
 *
 * Signature in Unihan_Variants: a simplified-only char has a kTraditionalVariant
 * pointing at a DIFFERENT char, and it appears in the range of
 * kSimplifiedVariant (some traditional char's simplified form is this char).
 *
 * Dual-valid chars share that signature (了: particle, yet 瞭→了; 千: thousand,
 * yet 韆→千; 佣: commission, yet 傭→佣 …). They are whitelisted here — the
 * standard 簡繁兼用 set. Conservative: when unsure, a char stays filtered,
 * because the app's guarantee is Traditional-only output.
 */
const DUAL_VALID = new Set([
  "台", "里", "后", "谷", "范", "杰", "面", "松", "才", "系", "志", "干", "只", "咸", "于", "斗",
  "了", "千", "佣", "布", "丑", "舍", "征", "御", "云", "制", "复", "出", "向", "姜", "曲", "胡",
  "表", "板", "卷", "准", "余", "夸",
  "同", "合", "伙", "回", "折", "蒙", "杯", "周", "沈", "梁", "致", "藉", "症", "郁", "别",
  "划", "喂", "弦", "朴", "克", "溪", "扎", "占", "雕", "欲", "僵", "吊", "暗", "丘", "巨",
  "奸", "剩", "游",
]);

function isSimplifiedOnly(cpHex, unihan, simplifiedRange) {
  const props = unihan.get(cpHex);
  if (!props) return false; // unknown: keep (conservative, favours coverage)
  if (!props.has("kTraditionalVariant")) return false;
  const ch = String.fromCodePoint(parseInt(cpHex, 16));
  if (DUAL_VALID.has(ch)) return false;
  // tv must point at a char other than itself
  const self = `U+${cpHex}`;
  const tvOthers = props
    .get("kTraditionalVariant")
    .split(/\s+/)
    .filter(Boolean)
    .filter((s) => s !== self);
  if (tvOthers.length === 0) return false;
  return simplifiedRange.has(self);
}

function cpHex(ch) {
  return ch.codePointAt(0).toString(16).toUpperCase().padStart(4, "0");
}

// ---- main ----

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  mkdirSync(CACHE_DIR, { recursive: true });

  await download(URLS.cedict, CEDICT_GZ);
  if (!existsSync(CEDICT_TXT)) {
    console.log("gunzip cedict");
    await new Promise((resolve, reject) => {
      const inp = createReadStream(CEDICT_GZ).pipe(createGunzip());
      const out = createWriteStream(CEDICT_TXT);
      inp.pipe(out);
      inp.on("error", reject);
      out.on("finish", resolve);
    });
  }
  await download(URLS.unihan, UNIHAN_ZIP);
  if (!existsSync(UNIHAN_READINGS) || !existsSync(UNIHAN_FREQ) || !existsSync(UNIHAN_VARIANTS)) {
    console.log("unzip unihan");
    execSync(`cd "${CACHE_DIR}" && unzip -o -j Unihan.zip Unihan_Readings.txt Unihan_DictionaryLikeData.txt Unihan_Variants.txt`);
  }

  console.log("parse unihan");
  const readings = parseUnihanLines(UNIHAN_READINGS);
  const freqData = parseUnihanLines(UNIHAN_FREQ);
  const variants = parseUnihanLines(UNIHAN_VARIANTS);
  const unihan = new Map();
  for (const [cp, props] of [...readings, ...freqData, ...variants]) {
    if (!unihan.has(cp)) unihan.set(cp, new Map());
    for (const [k, v] of props) unihan.get(cp).set(k, v);
  }

  console.log("parse cedict");
  const entries = parseCedict(CEDICT_TXT);
  console.log(`cedict entries: ${entries.length}`);

  const charGloss = new Map(); // char → gloss (first def seen)
  const charPinyin = new Map(); // char → [[base, tone], ...] from kMandarin
  const freqOf = new Map(); // char → kFrequency 1..5
  for (const [cp, props] of unihan) {
    const ch = String.fromCodePoint(parseInt(cp, 16));
    if (props.has("kFrequency")) {
      const f = parseInt(props.get("kFrequency"), 10);
      if (f >= 1 && f <= 5) freqOf.set(ch, f);
    }
    if (props.has("kMandarin")) {
      const py = props.get("kMandarin").trim();
      if (/^[a-züÜāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+$/.test(py)) {
        const { base, tone } = stripToneMark(py.toLowerCase());
        charPinyin.set(ch, [...(charPinyin.get(ch) ?? []), [base, tone]]);
      }
    }
    if (props.has("kDefinition")) {
      charGloss.set(ch, props.get("kDefinition").split(";")[0].trim());
    }
  }

  // First pass: simplified-only filter set. simplifiedRange = every char that
  // appears as someone's kSimplifiedVariant (excluding self-links).
  const simplifiedRange = new Set();
  for (const [cp, props] of unihan) {
    const sv = props.get("kSimplifiedVariant");
    if (!sv) continue;
    for (const s of sv.split(/\s+/).filter(Boolean)) {
      if (s !== `U+${cp}`) simplifiedRange.add(s);
    }
  }
  const simpOnly = new Set();
  for (const cp of unihan.keys()) {
    if (isSimplifiedOnly(cp, unihan, simplifiedRange)) {
      simpOnly.add(String.fromCodePoint(parseInt(cp, 16)));
    }
  }
  console.log(`simplified-only chars filtered: ${simpOnly.size}`);

  // char candidate rows: toneless → [[char, [tones], gloss, freq, primaryIdx], ...]
  // primaryIdx = position of this reading in Unihan kMandarin (0 = primary).
  const charRows = new Map(); // key → Map(char → row)
  const pushChar = (ch, base, tone, gloss, primaryIdx) => {
    if (simpOnly.has(ch)) return;
    if (!charRows.has(base)) charRows.set(base, new Map());
    const row = charRows.get(base);
    if (!row.has(ch)) row.set(ch, [ch, [], gloss, freqOf.get(ch) ?? 6, primaryIdx]);
    const tones = row.get(ch)[1];
    if (!tones.includes(tone)) tones.push(tone);
  };
  for (const [ch, readingsArr] of charPinyin) {
    readingsArr.forEach(([base, tone], idx) => {
      pushChar(ch, base, tone, charGloss.get(ch) ?? "", idx);
    });
  }
  for (const e of entries) {
    const charsArr = [...e.trad];
    charsArr.forEach((ch, i) => {
      const gloss = charGloss.get(ch) ?? e.defs[0] ?? "";
      const m = e.pinyin.split(" ")[i];
      if (m) {
        const { base, tone } = stripToneMark(m);
        pushChar(ch, base, tone, gloss, 9); // cedict-only readings rank below kMandarin
      }
    });
  }
  // chars in curated lessons must exist regardless of Unihan coverage:
  const chars = {};
  for (const [base, rowMap] of charRows) {
    chars[base] = [...rowMap.values()].sort(
      (a, b) => a[3] - b[3] || a[4] - b[4] || a[0].localeCompare(b[0], "zh-Hant"),
    );
  }
  console.log(`char syllables: ${Object.keys(chars).length}`);

  // word rows: joined toneless → [[trad, "ni3 hao3", gloss, freq], ...]
  const wordRows = new Map();
  const wordSeen = new Set();
  let order = 0;
  for (const e of entries) {
    order++;
    const charsArr = [...e.trad];
    if (charsArr.some((c) => simpOnly.has(c))) continue;
    const syl = parsePinyin(e.pinyin);
    if (syl.length !== charsArr.length) continue; // skip irregular entries
    if (syl.some(([b]) => !/^[a-zü]+$/.test(b))) continue; // comma phrases etc.
    // interjection syllables are not in the app's typing table (by design)
    if (syl.some(([b]) => ["m", "n", "ng", "hm", "hng"].includes(b))) continue;
    // normalized pinyin string (lowercase, erhua r→er)
    const normPinyin = syl.map(([b, t]) => `${b}${t}`).join(" ");
    const key = syl.map(([b]) => b).join("");
    const freqScore =
      charsArr.reduce((acc, c) => acc + (7 - (freqOf.get(c) ?? 6)), 0) + Math.min(charsArr.length, 4) * 2;
    if (!wordRows.has(key)) wordRows.set(key, []);
    const seenKey = `${e.trad}|${e.pinyin}`;
    if (wordSeen.has(seenKey)) continue;
    wordSeen.add(seenKey);
    const gloss = (e.defs[0] ?? "").slice(0, 80);
    wordRows.get(key).push([e.trad, normPinyin, gloss, freqScore, order]);
  }
  const words = {};
  for (const [key, rows] of wordRows) {
    rows.sort((a, b) => b[3] - a[3] || a[4] - b[4]);
    words[key] = rows.map(([trad, py, gloss, score, o]) => [trad, py, gloss, score, o]);
  }
  console.log(`word keys: ${Object.keys(words).length}`);

  // ---- HK office supplement ----
  // CC-CEDICT lacks common HK-usage words (茶餐廳, 轉帳, 佐敦, 強積金 …).
  // The curated office list (pinyin cross-checked above) is merged in with
  // top ranking so every office word is typable and rank-first.
  const tsvText = readFileSync(join(ROOT, "docs", "phase1", "hk-office-500.tsv"), "utf8");
  let supplemented = 0;
  for (const raw of tsvText.split("\n")) {
    const line = raw.replace(/\r$/, "");
    if (!line || line.startsWith("#")) continue;
    const [trad, pinyin, gloss] = line.split("\t");
    if (!trad || !pinyin) continue;
    const syls = pinyin.split(" ").map((s) => {
      const m = s.match(/^([a-zü]+)([1-5])$/i);
      return m ? [m[1].toLowerCase().replace(/v/g, "ü"), Number(m[2])] : null;
    });
    if (syls.some((s) => !s)) continue;
    const key = syls.map(([b]) => b).join("");
    if (!words[key]) words[key] = [];
    // Office words must be FIRST choice under their key even when CC-CEDICT
    // already contains them (歇歇 would otherwise outrank 謝謝 for xiexie).
    const idx = words[key].findIndex((w) => w[0] === trad);
    if (idx >= 0) {
      words[key][idx] = [trad, pinyin.toLowerCase(), gloss, 500, 0];
    } else {
      words[key].push([trad, pinyin.toLowerCase(), gloss, 500, 0]); // top rank
      supplemented++;
    }
    words[key].sort((a, b) => b[3] - a[3] || a[4] - b[4]);
    // chars reachable char-by-char too
    [...trad].forEach((ch, i) => {
      const [base, tone] = syls[i];
      if (!chars[base]) chars[base] = [];
      if (!chars[base].some((r) => r[0] === ch)) {
        chars[base].push([ch, [tone], gloss, 3, 0]);
      } else if (!chars[base].find((r) => r[0] === ch)[1].includes(tone)) {
        chars[base].find((r) => r[0] === ch)[1].push(tone);
      }
    });
  }
  console.log(`office supplement: ${supplemented} words merged`);

  const output = {
    v: 1,
    license:
      "CC-CEDICT CC BY-SA 4.0 (attribution: https://www.mdbg.net/chinese/dictionary?page=cc-cedict) + Unihan Unicode License V3 (see THIRD_PARTY_NOTICES.md)",
    chars,
    words,
  };
  const outPath = join(OUT_DIR, "fullDict.json");
  writeFileSync(outPath, JSON.stringify(output));
  const mb = (readFileSync(outPath).length / 1024 / 1024).toFixed(1);
  console.log(`wrote ${outPath} (${mb} MB)`);

  // Cross-check the HK office list against CC-CEDICT.
  // Word-level: trad → set of pinyin readings across all entries.
  // Char-level: char → set of toned syllable readings.
  const wordPinyin = new Map();
  const charReadings = new Map();
  for (const e of entries) {
    if (!wordPinyin.has(e.trad)) wordPinyin.set(e.trad, new Set());
    wordPinyin.get(e.trad).add(e.pinyin.toLowerCase());
    const chars = [...e.trad];
    const syls = parsePinyin(e.pinyin);
    chars.forEach((ch, i) => {
      const [base, tone] = syls[i] ?? [null, null];
      if (base === null) return;
      if (!charReadings.has(ch)) charReadings.set(ch, new Set());
      charReadings.get(ch).add(`${base}${tone}`);
    });
  }
  /** same base but neutral-vs-toned difference only */
  function neutralLenient(a, b) {
    const pa = parsePinyin(a);
    const pb = parsePinyin(b);
    if (pa.length !== pb.length) return false;
    return pa.every(([ba, ta], i) => {
      const [bb, tb] = pb[i];
      return ba === bb && (ta === tb || ta === 5 || tb === 5);
    });
  }
  const tsv = readFileSync(join(ROOT, "docs", "phase1", "hk-office-500.tsv"), "utf8");
  const report = [];
  let flags = 0;
  for (const line of tsv.split("\n")) {
    if (!line || line.startsWith("#")) continue;
    const [trad, pinyin, gloss] = line.split("\t");
    if (!trad || !pinyin) continue;
    const ours = pinyin.toLowerCase();
    const set = wordPinyin.get(trad);
    if (set?.has(ours)) continue;
    if (set && [...set].some((t) => neutralLenient(t, ours))) {
      report.push(`NEUTRAL: ${trad}\tours=${ours}\tcedict=[${[...set].join(" ")}]\t(${gloss})`);
      continue;
    }
    // char-level fallback: each char must carry our reading somewhere
    const chars = [...trad];
    const syls = parsePinyin(ours);
    if (syls.length !== chars.length) {
      report.push(`FLAG: ${trad}\tsyllable count mismatch (${gloss})`);
      flags++;
      continue;
    }
    const bad = chars.filter((ch, i) => {
      const [base, tone] = syls[i];
      const rs = charReadings.get(ch);
      if (!rs) return true;
      return ![`${base}${tone}`, `${base}5`].some((r) => rs.has(r));
    });
    if (bad.length === 0) {
      report.push(`VARIANT: ${trad}\tours=${ours}\t(${gloss}) — per-char readings exist in CC-CEDICT`);
    } else {
      report.push(`FLAG: ${trad}\tours=${ours}\tchars-missing=${bad.join("")}\t(${gloss})`);
      flags++;
    }
  }
  const reportPath = join(ROOT, "docs", "phase1", "pinyin-report.txt");
  writeFileSync(
    reportPath,
    report.join("\n") + (report.length ? "\n" : "ALL MATCH\n") + `\nFLAGS: ${flags}\n`,
  );
  console.log(`office list cross-check: ${report.length} notes, ${flags} flags → ${reportPath}`);
}

await main();
