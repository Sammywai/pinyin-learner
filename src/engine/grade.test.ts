import { describe, expect, it } from "vitest";
import type { CharCandidate } from "../types";
import { buildDict } from "./dict";
import { analyzePick, charInCandidates } from "./grade";

const CHARS: Record<string, CharCandidate[]> = {
  ni: [
    { char: "你", freq: 100 },
    { char: "尼", freq: 90 },
  ],
  hao: [
    { char: "好", freq: 100 },
    { char: "號", freq: 80 },
  ],
};
const dict = buildDict(CHARS, []);

describe("analyzePick", () => {
  it("both correct", () => {
    expect(
      analyzePick({ target: { syllable: "ni", char: "你" }, buffer: "ni", pickedChar: "你", dict }),
    ).toEqual({ pinyinCorrect: true, charCorrect: true });
  });

  it("wrong letters: pinyin not typed", () => {
    const r = analyzePick({
      target: { syllable: "hao", char: "好" },
      buffer: "hao",
      pickedChar: "好",
      dict,
    });
    expect(r).toEqual({ pinyinCorrect: true, charCorrect: true });
    const wrong = analyzePick({
      target: { syllable: "hao", char: "好" },
      buffer: "hau", // 'hau' is not a valid syllable; typo path
      pickedChar: "好",
      dict,
    });
    expect(wrong.pinyinCorrect).toBe(false);
  });

  it("right letters, wrong char pick (homophone error)", () => {
    const r = analyzePick({
      target: { syllable: "ni", char: "你" },
      buffer: "ni",
      pickedChar: "尼",
      dict,
    });
    expect(r).toEqual({ pinyinCorrect: true, charCorrect: false });
  });

  it("second syllable of a multi-syllable buffer", () => {
    const r = analyzePick({
      target: { syllable: "hao", char: "好" },
      buffer: "nihao",
      pickedChar: "好",
      dict,
    });
    expect(r).toEqual({ pinyinCorrect: true, charCorrect: true });
  });
});

describe("charInCandidates", () => {
  it("detects reachable and unreachable chars", () => {
    expect(charInCandidates(dict, "ni", "你")).toBe(true);
    expect(charInCandidates(dict, "ni", "電")).toBe(false);
    expect(charInCandidates(dict, "dian", "電")).toBe(false);
  });
});
