import type { CharCandidate, Dict, WordCandidate, WordEntry } from "../types";

/**
 * Build the candidate dictionary from hand-curated data.
 * charEntries: toneless pinyin → ordered char candidates (order = display order,
 * freq only used to sort — data order is the source of truth when freqs tie).
 * words: curriculum WordEntries; keyed by joined toneless pinyin.
 */
export function buildDict(
  charEntries: Record<string, CharCandidate[]>,
  words: WordEntry[],
): Dict {
  const charDict = new Map<string, CharCandidate[]>();
  for (const [syllable, chars] of Object.entries(charEntries)) {
    charDict.set(syllable, [...chars].sort((a, b) => b.freq - a.freq));
  }
  const wordDict = new Map<string, WordCandidate[]>();
  for (const word of words) {
    const key = word.syllables.join("");
    const list = wordDict.get(key) ?? [];
    list.push({ word, freq: 100 }); // curriculum words rank above any char
    wordDict.set(key, list);
  }
  return { charDict, wordDict };
}
