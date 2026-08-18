import { isValidSyllable } from "../data/syllables";

export interface Segmentation {
  segments: string[]; // complete toneless syllables parsed from the left
  pending: string; // leftover letters that do not form a syllable yet
}

const MAX_SYLLABLE_LENGTH = 6; // zhuang is the longest written syllable

/**
 * Segmentation over the syllable table, apostrophe-aware.
 * 'nihao' → ['ni','hao']; 'xi'an' → ['xi','an']; 'xian' → ['xian'].
 * The apostrophe is the learner's explicit boundary: buffer splits on it
 * first, then each chunk is greedy longest-match. A trailing apostrophe
 * stays pending (learner hasn't finished the next syllable).
 */
export function segment(buffer: string): Segmentation {
  const trailing = buffer.endsWith("'");
  const chunks = trailing ? buffer.slice(0, -1).split("'") : buffer.split("'");
  const segments: string[] = [];
  let abs = 0; // absolute position of each chunk's start in buffer
  for (const chunk of chunks) {
    let i = 0;
    while (i < chunk.length) {
      const rest = chunk.slice(i);
      const windowLen = Math.min(MAX_SYLLABLE_LENGTH, rest.length);
      let matched: string | null = null;
      for (let len = windowLen; len >= 1; len--) {
        const candidate = rest.slice(0, len);
        if (isValidSyllable(candidate)) {
          matched = candidate;
          break;
        }
      }
      if (matched === null) break;
      segments.push(matched);
      i += matched.length;
    }
    if (i < chunk.length) {
      // Unparseable letters in this chunk: everything from here on is pending.
      return { segments, pending: buffer.slice(abs + i) };
    }
    abs += chunk.length + 1; // +1 for the apostrophe after this chunk
  }
  return { segments, pending: trailing ? "'" : "" };
}
