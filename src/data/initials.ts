// Standard Hanyu Pinyin initials (聲母). "" = zero initial (零聲母).
// Display names in Traditional Chinese for the lesson UI.

export interface Initial {
  id: string; // pinyin letters, '' for zero initial
  display: string; // how it is written in the UI, e.g. 'b', 'zh'
}

export const INITIALS: Initial[] = [
  { id: "", display: "" },
  { id: "b", display: "b" },
  { id: "p", display: "p" },
  { id: "m", display: "m" },
  { id: "f", display: "f" },
  { id: "d", display: "d" },
  { id: "t", display: "t" },
  { id: "n", display: "n" },
  { id: "l", display: "l" },
  { id: "g", display: "g" },
  { id: "k", display: "k" },
  { id: "h", display: "h" },
  { id: "j", display: "j" },
  { id: "q", display: "q" },
  { id: "x", display: "x" },
  { id: "zh", display: "zh" },
  { id: "ch", display: "ch" },
  { id: "sh", display: "sh" },
  { id: "r", display: "r" },
  { id: "z", display: "z" },
  { id: "c", display: "c" },
  { id: "s", display: "s" },
];
