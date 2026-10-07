import type {
  CandidateGroup,
  Dict,
  ImeAction,
  ImeState,
  LookupResult,
  WordCandidate,
} from "../types";
import { segment } from "./segment";

export const PAGE_SIZE = 9; // real IME convention: 9 candidates per page
const MAX_BUFFER = 32; // longest sensible pinyin run: 5–6 syllable words (~6 chars each)

/**
 * Normalize raw input to the pinyin alphabet:
 *  - v → ü (real-IME convention; pinyin never uses v otherwise)
 *  - strip tone digits (typing ignores tones; engine silently accepts them)
 *  - strip spaces (beginners press space out of habit)
 *  - keep the apostrophe (syllable separator, xī'ān)
 *  - lowercase, drop everything else
 */
export function normalizeInput(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/v/g, "ü")
    .replace(/[0-5]/g, "")
    // strip tone marks but never the diaeresis: NFD decomposes ü → u + U+0308,
    // so drop only the four tone-mark codepoints, then recompose.
    .normalize("NFD")
    .replace(/[̄́̌̀]/g, "")
    .normalize("NFC")
    .replace(/[^a-zü']/g, "");
}

/** Half-width punctuation keys → what they insert, per mode. */
export function mapPunctuation(key: string, mode: "cn" | "en"): string | null {
  const TABLE: Record<string, string> = {
    ",": "，",
    ".": "。",
    "!": "！",
    "?": "？",
    ";": "；",
    ":": "：",
  };
  if (!(key in TABLE)) return null;
  return mode === "cn" ? TABLE[key] : key;
}

export function createImeState(): ImeState {
  return { buffer: "", page: 0, mode: "cn" };
}

export function reduceIme(state: ImeState, action: ImeAction): ImeState {
  switch (action.type) {
    case "type":
      // Buffer cap only guards pinyin runs; EN text can be longer.
      if (state.mode === "cn" && state.buffer.length >= MAX_BUFFER) return state;
      // EN mode: letters are literal text, no pinyin normalization.
      if (state.mode === "en") return { ...state, buffer: state.buffer + action.ch };
      return { ...state, buffer: state.buffer + action.ch, page: 0 };
    case "backspace":
      return { ...state, buffer: state.buffer.slice(0, -1), page: 0 };
    case "clear":
      return { buffer: "", page: 0, mode: state.mode };
    case "page":
      return { ...state, page: Math.max(0, state.page + action.dir) };
    case "toggleMode":
      return { ...state, buffer: "", page: 0, mode: state.mode === "cn" ? "en" : "cn" };
  }
}

export interface LookupOptions {
  allowPhrase?: boolean;
  pageSize?: number;
  page?: number; // override the state page
  /** Toneless pinyin + char to force onto page 2 (paging lesson). */
  forcePage2?: { syllable: string; char: string };
}

/**
 * Look up candidates for the current buffer.
 * One CandidateGroup per complete segment; phrase candidates for the whole
 * joined buffer are prepended to the first group (mirrors real IME behavior).
 */
export function lookup(buffer: string, dict: Dict, opts: LookupOptions = {}): LookupResult {
  const pageSize = opts.pageSize ?? PAGE_SIZE;
  const page = Math.max(0, opts.page ?? 0);
  const { segments, pending } = segment(buffer);
  const joined = segments.join("");
  // Whole words use the complete typed spelling. Greedy character segmentation
  // can leave valid words such as bangongshi partially pending (bang + o + ...).
  const wordKey = normalizeInput(buffer).replace(/'/g, "");

  const groups: CandidateGroup[] = segments.map((syllable, gi) => {
    const chars = dict.charDict.get(syllable) ?? [];
    let candidates = chars;

    // Paging lesson: deterministic demotion so the target lands on page 2.
    if (opts.forcePage2 && opts.forcePage2.syllable === syllable) {
      const idx = candidates.findIndex((c) => c.char === opts.forcePage2!.char);
      if (idx >= 0) {
        candidates = [...candidates];
        const [target] = candidates.splice(idx, 1);
        candidates.splice(Math.min(pageSize, candidates.length), 0, target);
      }
    }

    const totalPages = Math.max(1, Math.ceil(candidates.length / pageSize));
    const clampedPage = Math.min(page, totalPages - 1);
    const start = clampedPage * pageSize;

    // Phrase candidates live only in the first group (real-IME style).
    let words: WordCandidate[] = [];
    if (gi === 0 && opts.allowPhrase && wordKey.length > 0) {
      words = dict.wordDict.get(wordKey) ?? [];
    }

    return {
      syllable,
      words,
      candidates: candidates.slice(start, start + pageSize),
      totalPages,
      page: clampedPage,
    };
  });

  return { groups, segments, pending, joined };
}

export type CommitResult =
  | { kind: "char"; char: string; syllable: string }
  | { kind: "word"; wordId: string; trad: string }
  | { kind: "text"; text: string };

/**
 * Commit the top candidate of the current page — space-commit in real IMEs.
 * Word candidate wins over char candidates when present. EN mode commits
 * the raw buffer as literal text.
 */
export function commitTop(
  buffer: string,
  dict: Dict,
  opts: LookupOptions = {},
  mode: "cn" | "en" = "cn",
): CommitResult | null {
  if (mode === "en") {
    return buffer.length > 0 ? { kind: "text", text: buffer } : null;
  }
  const { groups } = lookup(buffer, dict, opts);
  const first = groups[0];
  if (!first) return null;
  if (first.words.length > 0) {
    const w = first.words[0].word;
    return { kind: "word", wordId: w.id, trad: w.trad };
  }
  const c = first.candidates[0];
  return c ? { kind: "char", char: c.char, syllable: first.syllable } : null;
}
