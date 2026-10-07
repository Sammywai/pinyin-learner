import { describe, expect, it } from "vitest";
import type { CharCandidate, WordEntry } from "../types";
import { buildDict } from "./dict";
import {
  commitTop,
  createImeState,
  lookup,
  mapPunctuation,
  normalizeInput,
  reduceIme,
} from "./ime";
import { segment } from "./segment";

const TEST_CHARS: Record<string, CharCandidate[]> = {
  ni: [
    { char: "你", freq: 100 },
    { char: "尼", freq: 90 },
  ],
  hao: [
    { char: "好", freq: 100 },
    { char: "號", freq: 80 },
    { char: "浩", freq: 70 },
  ],
  shi: [
    { char: "是", freq: 100 },
    { char: "事", freq: 90 },
    { char: "市", freq: 80 },
    { char: "室", freq: 70 },
    { char: "士", freq: 60 },
    { char: "史", freq: 50 },
    { char: "師", freq: 40 },
    { char: "十", freq: 30 },
    { char: "石", freq: 20 },
    { char: "時", freq: 15 },
  ],
  gong: [
    { char: "工", freq: 100 },
    { char: "公", freq: 90 },
    { char: "共", freq: 80 },
  ],
};

const TEST_WORDS: WordEntry[] = [
  { id: "ni-hao", trad: "你好", syllables: ["ni", "hao"], tones: [3, 3], gloss: "hello" },
];

const dict = buildDict(TEST_CHARS, TEST_WORDS);

describe("normalizeInput", () => {
  it("maps v to ü", () => {
    expect(normalizeInput("lv")).toBe("lü");
    expect(normalizeInput("lvan")).toBe("lüan");
  });
  it("strips tone digits and spaces", () => {
    expect(normalizeInput("ni3")).toBe("ni");
    expect(normalizeInput("ni hao")).toBe("nihao");
    expect(normalizeInput("Ni3")).toBe("ni");
  });
  it("drops non-pinyin characters", () => {
    expect(normalizeInput("ni-hao!")).toBe("nihao");
  });
  it("keeps the apostrophe as a syllable separator", () => {
    expect(normalizeInput("xi'an")).toBe("xi'an");
    expect(normalizeInput("Xī'ān")).toBe("xi'an");
    expect(normalizeInput("chang'an")).toBe("chang'an");
  });
});

describe("segment", () => {
  it("greedy longest match", () => {
    expect(segment("nihao")).toEqual({ segments: ["ni", "hao"], pending: "" });
    expect(segment("xian")).toEqual({ segments: ["xian"], pending: "" });
    expect(segment("lüan")).toEqual({ segments: ["lüan"], pending: "" });
  });
  it("leaves unparseable tails pending", () => {
    expect(segment("nih")).toEqual({ segments: ["ni"], pending: "h" });
    expect(segment("")).toEqual({ segments: [], pending: "" });
  });
  it("splits on apostrophe, greedy within each chunk", () => {
    expect(segment("xi'an")).toEqual({ segments: ["xi", "an"], pending: "" });
    expect(segment("chang'an")).toEqual({ segments: ["chang", "an"], pending: "" });
    expect(segment("jiang'an")).toEqual({ segments: ["jiang", "an"], pending: "" });
  });
  it("without apostrophe, stays greedy (xian, not xi+an)", () => {
    expect(segment("xian")).toEqual({ segments: ["xian"], pending: "" });
  });
  it("trailing apostrophe stays pending", () => {
    expect(segment("xi'")).toEqual({ segments: ["xi"], pending: "'" });
  });
});

describe("lookup", () => {
  it("returns ordered candidate groups for parsed segments", () => {
    const r = lookup("nihao", dict);
    expect(r.segments).toEqual(["ni", "hao"]);
    expect(r.groups).toHaveLength(2);
    expect(r.groups[0].candidates.map((c) => c.char)).toEqual(["你", "尼"]);
    expect(r.groups[1].candidates.map((c) => c.char)).toEqual(["好", "號", "浩"]);
  });

  it("prepends phrase candidates to the first group when allowPhrase", () => {
    const r = lookup("nihao", dict, { allowPhrase: true });
    expect(r.groups[0].words.map((w) => w.word.trad)).toEqual(["你好"]);
    expect(r.groups[1].words).toHaveLength(0);
  });

  it("uses the complete spelling when greedy segmentation leaves a valid word pending", () => {
    const office = buildDict({}, [{ id: "office", trad: "辦公室", syllables: ["ban", "gong", "shi"], tones: [4, 1, 4], gloss: "office" }]);
    expect(lookup("bangongshi", office, { allowPhrase: true }).groups[0].words[0].word.trad).toBe("辦公室");
    expect(commitTop("bangongshi", office, { allowPhrase: true })).toEqual({ kind: "word", wordId: "office", trad: "辦公室" });
  });

  it("does not offer a prefix word when extra letters remain", () => {
    expect(lookup("nihaoz", dict, { allowPhrase: true }).groups[0].words).toEqual([]);
  });

  it("pages candidates", () => {
    const r = lookup("shi", dict, { pageSize: 4, page: 1 });
    expect(r.groups[0].candidates.map((c) => c.char)).toEqual(["士", "史", "師", "十"]);
    expect(r.groups[0].totalPages).toBe(3);
  });

  it("clamps page beyond last", () => {
    const r = lookup("shi", dict, { pageSize: 4, page: 99 });
    expect(r.groups[0].page).toBe(2);
    expect(r.groups[0].candidates).toHaveLength(2); // last page: 石 時
  });

  it("forcePage2 demotes target char to page 2", () => {
    const r = lookup("shi", dict, {
      pageSize: 4,
      page: 1,
      forcePage2: { syllable: "shi", char: "事" },
    });
    const page1 = r.groups[0].candidates.map((c) => c.char);
    expect(page1).toContain("事");
    const page0 = lookup("shi", dict, { pageSize: 4, forcePage2: { syllable: "shi", char: "事" } })
      .groups[0].candidates.map((c) => c.char);
    expect(page0).not.toContain("事");
  });
});

describe("reduceIme", () => {
  it("types, backspaces, clears, pages", () => {
    let s = createImeState();
    s = reduceIme(s, { type: "type", ch: "n" });
    s = reduceIme(s, { type: "type", ch: "i" });
    expect(s.buffer).toBe("ni");
    s = reduceIme(s, { type: "backspace" });
    expect(s.buffer).toBe("n");
    s = reduceIme(s, { type: "page", dir: 1 });
    s = reduceIme(s, { type: "page", dir: 1 });
    s = reduceIme(s, { type: "page", dir: -1 });
    expect(s.page).toBe(1);
    s = reduceIme(s, { type: "clear" });
    expect(s).toEqual(createImeState());
  });
});

describe("commitTop", () => {
  it("commits word candidate when present", () => {
    const r = commitTop("nihao", dict, { allowPhrase: true });
    expect(r).toEqual({ kind: "word", wordId: "ni-hao", trad: "你好" });
  });
  it("commits top char otherwise", () => {
    const r = commitTop("ni", dict);
    expect(r).toEqual({ kind: "char", char: "你", syllable: "ni" });
  });
  it("EN mode commits the raw buffer as text", () => {
    const r = commitTop("hello", dict, {}, "en");
    expect(r).toEqual({ kind: "text", text: "hello" });
  });
});

describe("reduceIme mode", () => {
  it("toggles cn/en; clear keeps mode", () => {
    let s = createImeState();
    expect(s.mode).toBe("cn");
    s = reduceIme(s, { type: "toggleMode" });
    expect(s.mode).toBe("en");
    s = reduceIme(s, { type: "type", ch: "v" }); // en: v stays v
    expect(s.buffer).toBe("v");
    s = reduceIme(s, { type: "clear" });
    s = reduceIme(s, { type: "type", ch: "E" }); // en: case preserved
    expect(s.buffer).toBe("E");
    s = reduceIme(s, { type: "clear" });
    expect(s.buffer).toBe("");
    expect(s.mode).toBe("en");
    s = reduceIme(s, { type: "toggleMode" });
    expect(s.mode).toBe("cn");
  });
});

describe("mapPunctuation", () => {
  it("maps half-width to full-width in cn mode", () => {
    expect(mapPunctuation(",", "cn")).toBe("，");
    expect(mapPunctuation(".", "cn")).toBe("。");
    expect(mapPunctuation("!", "cn")).toBe("！");
    expect(mapPunctuation("?", "cn")).toBe("？");
    expect(mapPunctuation(";", "cn")).toBe("；");
    expect(mapPunctuation(":", "cn")).toBe("：");
  });
  it("keeps half-width in en mode", () => {
    expect(mapPunctuation(",", "en")).toBe(",");
    expect(mapPunctuation(".", "en")).toBe(".");
  });
  it("returns null for non-punctuation keys", () => {
    expect(mapPunctuation("a", "cn")).toBeNull();
  });
});
