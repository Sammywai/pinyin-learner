// Syllable table: generated from per-initial valid-final lists (standard
// Hanyu Pinyin, GB/T 16159). Facts, not copyrightable expression — cross-checked
// against pinyin.info table during data review.
//
// Classic traps handled here:
//  - bo/po/mo/fo (not buo/puo/muo/fuo)
//  - ju/qu/xu family written WITHOUT umlaut; lü/nü family WITH umlaut
//  - f takes ei/ou but not ai/ao; b takes no ou; biu/bong/fai/fia invalid
//  - rare-but-real: den (扽), tei (忒), kei (剋), lo (咯), yo (喲)
//  - interjection syllables (m, n, ng, hm, hng, ê) excluded for MVP

import type { Syllable } from "../types";

const FINAL_LISTS: Record<string, string> = {
  // b p m f: u-final written as o (bo, not buo)
  b: "a o ai ei ao an en ang eng i ie iao ian in ing u",
  p: "a o ai ei ao ou an en ang eng i ie iao ian in ing u",
  m: "a o e ai ei ao ou an en ang eng i ie iao iu ian in ing u",
  f: "a o ei ou an en ang eng u",
  d: "a e ai ei ao ou an en ang eng ong i ie iao iu ian ing u uo ui uan un",
  t: "a e ai ei ao ou an en ang eng ong i ie iao iu ian ing u uo ui uan un",
  n: "a e ai ei ao ou an en ang eng ong i ie iao iu ian in iang ing u uo uan ü üe üan",
  l: "a o e ai ei ao ou an en ang eng ong i ia ie iao iu ian in iang ing u uo uan un ü üe üan",
  g: "a e ai ei ao ou an en ang eng ong u ua uo uai ui uan un uang",
  k: "a e ai ei ao ou an en ang eng ong u ua uo uai ui uan un uang",
  h: "a e ai ei ao ou an en ang eng ong u ua uo uai ui uan un uang",
  // j q x: ü-family finals written with plain u (ju, jue, juan, jun)
  j: "i ia ie iao iu ian in iang ing iong u ue uan un",
  q: "i ia ie iao iu ian in iang ing iong u ue uan un",
  x: "i ia ie iao iu ian in iang ing iong u ue uan un",
  zh: "a e i ai ei ao ou an en ang eng ong u ua uo uai ui uan un uang",
  ch: "a e i ai ao ou an en ang eng ong u ua uo uai ui uan un uang",
  sh: "a e i ai ei ao ou an en ang eng u ua uo uai ui uan un uang",
  r: "e i ao ou an en ang eng ong u ua uo ui uan un",
  z: "a e i ai ei ao ou an en ang eng ong u uo ui uan un",
  c: "a e i ai ao ou an en ang eng ong u uo ui uan un",
  s: "a e i ai ao ou an en ang eng ong u uo ui uan un",
  // zero initial (零聲母): yi/ya/… and wu/wa/… are full written syllables
  "": "a o e ai ei ao ou an en ang eng er yi ya ye yao you yan yin yang ying yo yong yu yue yuan yun wu wa wo wai wei wan wen wang weng",
};

export function buildSyllableTable(): Map<string, Syllable> {
  const table = new Map<string, Syllable>();
  for (const [initial, finals] of Object.entries(FINAL_LISTS)) {
    for (const final of finals.split(" ")) {
      const base = initial + final;
      if (table.has(base)) {
        throw new Error(`Duplicate syllable generated: ${base}`);
      }
      table.set(base, { initial, final, base });
    }
  }
  return table;
}

export const SYLLABLES: Map<string, Syllable> = buildSyllableTable();

export function isValidSyllable(base: string): boolean {
  return SYLLABLES.has(base);
}

/** All valid toneless syllables, sorted. */
export function allSyllables(): string[] {
  return [...SYLLABLES.keys()].sort();
}
