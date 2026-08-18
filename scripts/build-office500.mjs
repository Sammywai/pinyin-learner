#!/usr/bin/env node
/**
 * docs/phase1/hk-office-500.tsv → src/data/generated/office500.ts
 * Pinyin tone numbers are split into toneless syllables + tones arrays
 * (typing never uses tones; dictation and speed mode display them).
 * Re-run: node scripts/build-office500.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const TSV = join(ROOT, "docs", "phase1", "hk-office-500.tsv");
const OUT = join(ROOT, "src", "data", "generated", "office500.ts");

const rows = [];
for (const raw of readFileSync(TSV, "utf8").split("\n")) {
  const line = raw.replace(/\r$/, "");
  if (!line || line.startsWith("#")) continue;
  const [trad, pinyin, gloss, drill] = line.split("\t");
  if (!trad || !pinyin) continue;
  const syllables = pinyin.split(" ").map((s) => {
    const m = s.match(/^([a-züv]+)([1-5])$/);
    if (!m) throw new Error(`bad pinyin syllable ${s} in ${trad}`);
    return { base: m[1].replace(/v/g, "ü"), tone: Number(m[2]) };
  });
  rows.push({
    trad,
    syllables: syllables.map((s) => s.base),
    tones: syllables.map((s) => s.tone),
    gloss,
    drill: drill === "1",
  });
}

const header = `// GENERATED from docs/phase1/hk-office-500.tsv by scripts/build-office500.mjs — do not edit.
// CC BY-SA 4.0 word list (see THIRD_PARTY_NOTICES.md); pinyin verified against CC-CEDICT.
import type { WordEntry } from "../../types";

export interface OfficeRow extends WordEntry {
  drill: boolean;
}

export const OFFICE500: OfficeRow[] = [
${rows
  .map(
    (r) =>
      `  { id: ${JSON.stringify(r.trad + "-" + r.syllables.join("-"))}, trad: ${JSON.stringify(
        r.trad,
      )}, syllables: ${JSON.stringify(r.syllables)}, tones: ${JSON.stringify(r.tones)}, gloss: ${JSON.stringify(
        r.gloss,
      )}, drill: ${r.drill} },`,
  )
  .join("\n")}
];
`;

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, header);
console.log(`wrote ${OUT}: ${rows.length} rows`);
