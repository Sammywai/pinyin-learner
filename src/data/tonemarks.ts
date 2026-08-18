// Tone-mark conversion. Diacritics are DERIVED from base + tone number here;
// no data file may hand-type a toned syllable.

const MARKS: Record<string, string[]> = {
  a: ["a", "ā", "á", "ǎ", "à"],
  e: ["e", "ē", "é", "ě", "è"],
  i: ["i", "ī", "í", "ǐ", "ì"],
  o: ["o", "ō", "ó", "ǒ", "ò"],
  u: ["u", "ū", "ú", "ǔ", "ù"],
  ü: ["ü", "ǖ", "ǘ", "ǚ", "ǜ"],
};

/** Index of the vowel that carries the tone mark, per standard pinyin rules. */
function markIndex(base: string): number {
  // Rule: mark a if present, else e, else o; else the last vowel.
  // iu → u, ui → i fall out of "last vowel".
  for (const prefer of ["a", "e", "o"]) {
    const i = base.indexOf(prefer);
    if (i >= 0) return i;
  }
  for (let i = base.length - 1; i >= 0; i--) {
    if (base[i] in MARKS) return i;
  }
  return 0;
}

/**
 * Apply a tone to a toneless syllable base.
 * tone 0 or 5 (neutral) leaves the base unchanged.
 * Examples: applyToneMark('ni', 3) → 'nǐ'; applyToneMark('lü', 4) → 'lǜ'.
 */
export function applyToneMark(base: string, tone: number): string {
  if (tone === 0 || tone === 5) return base;
  const i = markIndex(base);
  const ch = base[i];
  const marked = MARKS[ch]?.[tone];
  if (!marked) return base; // unknown vowel: leave as-is
  return base.slice(0, i) + marked + base.slice(i + 1);
}

/** Display form for a syllable, e.g. syllableDisplay('ni', 3) → 'nǐ'. */
export function syllableDisplay(base: string, tone: number): string {
  return applyToneMark(base, tone);
}
