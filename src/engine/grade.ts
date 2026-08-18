import type { Dict } from "../types";
import { lookup } from "./ime";

export interface GradeInput {
  target: { syllable: string; char: string };
  buffer: string; // normalized buffer at pick time
  pickedChar: string;
  dict: Dict;
}

export interface GradeResult {
  /** Buffer's parsed syllables contain the target's pinyin. */
  pinyinCorrect: boolean;
  /** The picked candidate is the target character. */
  charCorrect: boolean;
}

/**
 * The didactic split: wrong letters vs right letters, wrong pick.
 * Wrong letters → learner needs spelling help ("拼錯拼音").
 * Right letters, wrong char → learner needs candidate-selection help ("同音字選錯").
 */
export function analyzePick(input: GradeInput): GradeResult {
  const { segments } = lookup(input.buffer, input.dict);
  // Target pinyin counts as typed only once it forms a complete segment.
  const pinyinCorrect = segments.includes(input.target.syllable);
  const charCorrect = input.pickedChar === input.target.char;
  return { pinyinCorrect, charCorrect };
}

/** Is the target char reachable in its candidate list? (hint level 3 precondition) */
export function charInCandidates(dict: Dict, syllable: string, char: string): boolean {
  const list = dict.charDict.get(syllable);
  return list ? list.some((c) => c.char === char) : false;
}
