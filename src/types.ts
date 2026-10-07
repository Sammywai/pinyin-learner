// Shared types for the whole app. Data-heavy app: keep schemas strict.

/** One toneless pinyin syllable. `base` is the written form (ju not jü, lü keeps umlaut). */
export interface Syllable {
  initial: string; // "" = zero initial
  final: string; // written form: 'ao', 'iu', 'ue' (jue), 'üe' (lüe) …
  base: string; // initial + final, written form
}

export type Tone = 0 | 1 | 2 | 3 | 4 | 5; // 0 = unknown, 5 = neutral

/** A curriculum word. `syllables[i]` is the toneless pinyin of `trad[i]`. */
export interface WordEntry {
  id: string; // 'ni-hao'
  trad: string; // '你好' — Traditional only, enforced by data test
  syllables: string[]; // ['ni','hao']
  tones: number[]; // [3,3]
  gloss: string; // English gloss, e.g. 'hello'
  charGloss?: string[]; // per-char gloss for the lookup tool, len = trad.length
}

/** One entry in the candidate list for a toneless pinyin. Order = display order. */
export interface CharCandidate {
  char: string;
  freq: number; // higher ranks first; ties keep data order
}

export interface WordCandidate {
  word: WordEntry;
  freq: number;
}

export interface Dict {
  charDict: Map<string, CharCandidate[]>; // toneless pinyin → ordered chars
  wordDict: Map<string, WordCandidate[]>; // joined toneless pinyin → phrase candidates
}

export interface ImeState {
  buffer: string; // raw typed letters, normalized (v→ü, tones/spaces stripped)
  page: number; // 0-based candidate page
  mode: "cn" | "en"; // EN/中 toggle; en letters commit literally (Shift in real IMEs)
}

export type ImeAction =
  | { type: "type"; ch: string } // one letter a-z
  | { type: "backspace" }
  | { type: "clear" }
  | { type: "page"; dir: 1 | -1 }
  | { type: "toggleMode" };

/** One syllable's worth of candidates as shown in the popup. */
export interface CandidateGroup {
  syllable: string; // toneless pinyin of this segment
  words: WordCandidate[]; // phrase candidates, shown before char candidates, unpaged
  candidates: CharCandidate[]; // chars on the current page
  totalPages: number;
  page: number; // current page, 0-based
}

export interface LookupResult {
  groups: CandidateGroup[];
  segments: string[]; // complete toneless syllables parsed from buffer
  pending: string; // leftover letters that do not form a syllable yet
  joined: string; // segments joined, e.g. 'nihao'
}

// ---- Full dictionary (generated) ----

/** Parsed fullDict.json shape: compact tuples, lazy-loaded from /fullDict.json. */
export interface FullDictData {
  v: 1;
  // toneless → [char, tones, gloss, kFrequency, primaryReadingIdx]
  chars: Record<string, [string, number[], string, number, number][]>;
  // joined toneless → [trad, "ni3 hao3", gloss, freqScore, entryOrder]
  words: Record<string, [string, string, string, number, number][]>;
}

/** Per-char breakdown for the lookup tool. */
export interface CharBreakdown {
  char: string;
  base: string; // toneless pinyin
  tones: number[]; // readings
  initial: string;
  final: string;
  gloss: string;
  display: string; // primary toned form, e.g. 'nǐ'
}

export interface WordHit {
  trad: string;
  pinyin: string; // 'ni3 hao3'
  tones: number[];
  gloss: string;
}

// ---- Lessons ----

export const LESSON_IDS = [
  "intro", "parts", "blend", "hello", "vowels",
  "bpmf", "dtnl", "gkh", "jqx", "zcs", "retroflex",
  "diphthongs", "front-nasal", "back-nasal", "medials",
  "zero", "yw", "umlaut", "short", "boundaries",
  "phrases", "homophones", "paging", "tones",
  "office", "sentences", "review",
] as const;
export type LessonId = typeof LESSON_IDS[number];

export type LessonStage = "start" | "letters" | "finals" | "spelling" | "words" | "practice";
export type LessonPhase = "goal" | "demo" | "guided" | "recall" | "recap";
export type ConceptId = string;
export interface PinyinPart {
  text: string;
  role: "initial" | "final" | "medial" | "spelling";
}
/** Authored teaching parts may differ from the engine's written syllable split. */
export interface PinyinExample {
  char: string;
  syllables: string[];
  reading: string;
  code: string;
  parts: PinyinPart[];
  note?: string;
  rule?: ConceptId;
}

interface StepMeta {
  id: string;
  phase: LessonPhase;
  teaches: ConceptId[];
}

export type LessonStep = StepMeta & (
  | { kind: "reading"; title: string; body: string[] }
  | { kind: "visual"; title: string; body: string[]; tiles?: PinyinPart[]; examples: PinyinExample[]; flow?: boolean }
  | { kind: "exercise"; def: ExerciseDef }
);

export interface ExerciseMeta {
  support: "guided" | "independent";
  requires: ConceptId[];
  hint: string;
  explanation: string;
}

export type ExerciseDef = ExerciseMeta & (
  | {
      kind: "keypress";
      intro: string;
      sequence: string[]; // letters to press, e.g. ['n','i','h','a','o']
      finishOnFirstSyllable?: boolean; // true: stop early when buffer forms a syllable
    }
  | {
      kind: "click-match";
      prompt: string;
      options: string[];
      answer: number;
      audioKey?: string; // pinyin syllable to speak, optional
      audioTone?: number; // tone of audioKey
    }
  | {
      kind: "assemble-syllable";
      example: PinyinExample;
      options: string[];
      missing: number;
    }
  | {
      kind: "type-chars";
      intro?: string;
      /** Items to type. syllable = toneless pinyin target; char = char to pick. */
      items: {
        syllable: string;
        char: string;
        gloss?: string; // shown in the target slot (homophone lessons)
        tone?: number; // display tone on the target slot (tone lesson)
        reading?: string;
        word?: string;
        forcePage2?: boolean; // demote this char to page 2 (paging lesson)
      }[];
      markCorrectChar: boolean; // highlight correct candidate (mechanics-only mode)
      allowPhrase?: boolean; // prepend phrase candidate when whole buffer matches
    }
  | { kind: "sentence"; parts: SentencePart[] }
);

export type SentencePart =
  | { kind: "word"; wordId: string }
  | { kind: "char"; char: string; pinyin: string }
  | { kind: "text"; text: string } // typed verbatim: punctuation, numbers, English runs

export interface Lesson {
  id: LessonId;
  title: string;
  objective: string;
  minutes: number;
  stage: LessonStage;
  memory: string[];
  steps: LessonStep[];
}

// ---- Progress ----

export interface LearningStats {
  errors: number;
  chars: number;
  firstPick: number;
  keystrokes: number;
  assisted: boolean;
}

export interface Progress {
  version: 2;
  curriculumVersion: 2;
  completedLessons: Partial<Record<LessonId, { doneAt: number; errors: number; independent: boolean }>>;
  resumeLessons: Partial<Record<LessonId, { stepId: string; stats: LearningStats }>>;
  lastLesson?: LessonId;
  legacyCompletedLessons: Record<string, { doneAt: number; errors: number }>;
  totals: {
    charsCommitted: number;
    firstPickCorrect: number;
    pinyinKeystrokes: number;
  };
  lastVisit: string;
}
