import type { CharBreakdown, FullDictData, WordHit } from "../types";
import { SYLLABLES } from "../data/syllables";
import { syllableDisplay } from "../data/tonemarks";

/**
 * Lookup tool over the generated full dictionary (CC-CEDICT + Unihan).
 * Pure functions; the UI loads fullDict.json lazily and passes it in.
 */

type CharTuple = [string, number[], string, number, number];

/** All (char, syllable-row) pairs containing this char. */
function charRows(dict: FullDictData, char: string): { base: string; row: CharTuple }[] {
  const out: { base: string; row: CharTuple }[] = [];
  for (const [base, rows] of Object.entries(dict.chars)) {
    const row = rows.find((r) => r[0] === char);
    if (row) out.push({ base, row });
  }
  return out;
}

/** Word → per-char pinyin + tone + initial/final + gloss. null when unknown. */
export function lookupWord(dict: FullDictData, word: string): CharBreakdown[] | null {
  const out: CharBreakdown[] = [];
  const chars = [...word];
  for (let ci = 0; ci < chars.length; ci++) {
    const char = chars[ci];
    const rows = charRows(dict, char);
    if (rows.length === 0) return null;

    // Primary reading preference:
    // 1. the syllable under which THIS word appears in the word dict (handles
    //    多音字 like 埔 in 大埔, where the char alone is read differently);
    // 2. the reading under which the char stands alone as a word entry;
    // 3. the most frequent row.
    let chosen: { base: string; row: CharTuple } | undefined;
    const wordKey = rows.map((r) => r.base).join("");
    const wordRows = dict.words[wordKey];
    const tradRow = wordRows?.find((w) => w[0] === word);
    if (tradRow) {
      const syls = tradRow[1]
        .split(" ")
        .map((s) => {
          const m = s.match(/^([a-zü]+)([1-5])$/i);
          return m ? { base: m[1].toLowerCase(), tone: Number(m[2]) } : { base: s.toLowerCase(), tone: 5 };
        });
      const mine = syls[ci];
      if (mine) chosen = rows.find((r) => r.base === mine.base);
    }
    if (!chosen) {
      // Prefer the reading with the highest-scored standalone word entry,
      // then the primary (earliest kMandarin) reading, then kFrequency.
      let best: { base: string; row: CharTuple } | undefined;
      let bestScore = -Infinity;
      for (const r of rows) {
        const w = (dict.words[r.base] ?? []).find((x) => x[0] === char);
        if (
          w &&
          (w[3] > bestScore || (w[3] === bestScore && r.row[4] < (best?.row[4] ?? Infinity)))
        ) {
          bestScore = w[3];
          best = r;
        }
      }
      chosen = best;
    }
    if (!chosen) {
      chosen = [...rows].sort((a, b) => a.row[4] - b.row[4] || a.row[3] - b.row[3])[0];
    }

    const syl = SYLLABLES.get(chosen.base);
    const tone = chosen.row[1][0] ?? 5;
    out.push({
      char,
      base: chosen.base,
      tones: chosen.row[1],
      initial: syl?.initial ?? "",
      final: syl?.final ?? chosen.base,
      gloss: chosen.row[2],
      display: syllableDisplay(chosen.base, tone),
    });
  }
  return out;
}

/**
 * Reverse lookup: numbered pinyin ('ni3 hao3') or toneless ('nihao') →
 * matching words, best (freq-weighted, last in tuple) first. Accepts v/u:
 * spellings for ü.
 */
export function lookupByPinyin(dict: FullDictData, input: string): WordHit[] {
  const syls = input
    .trim()
    .toLowerCase()
    .split(/[\s']+/)
    .filter(Boolean);
  if (syls.length === 0) return [];
  const key = syls
    .map((s) => s.replace(/[1-5]/g, "").replace(/v/g, "ü").replace(/u:/g, "ü"))
    .join("");
  const rows = Object.prototype.hasOwnProperty.call(dict.words, key) ? dict.words[key] : [];
  return rows.slice(0, 30).map(([trad, pinyin, gloss]) => ({
    trad,
    pinyin,
    tones: pinyin.split(" ").map((s) => {
      const m = s.match(/([1-5])$/);
      return m ? Number(m[1]) : 5;
    }),
    gloss,
  }));
}
