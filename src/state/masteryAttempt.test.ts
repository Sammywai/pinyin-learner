import { describe, expect, it } from "vitest";
import { evaluateMasteryCommit, evaluateMasteryPick } from "./masteryAttempt";

const fresh = { partial: "", attempted: false };
const hello = { word: { id: "hello", trad: "你好", syllables: ["ni", "hao"], tones: [3, 3], gloss: "hello" }, freq: 500 };

describe("timed assessment candidate commit provenance", () => {
  it.each(["你好", "nihao", "，", ""])("ignores raw English-mode text %j without awarding credit or corrupting the attempt", (text) => {
    expect(evaluateMasteryCommit("你好", fresh, { kind: "text", text })).toEqual({ ...fresh, status: "ignored", firstTry: false });
  });

  it("scores an actual whole-word candidate", () => {
    expect(evaluateMasteryCommit("你好", fresh, { kind: "word", word: hello })).toMatchObject({ status: "complete", firstTry: true });
  });

  it("scores actual character candidates and allows whole-word replacement after a prefix", () => {
    const prefix = evaluateMasteryCommit("你好", fresh, { kind: "char", char: "你", syllable: "ni" });
    expect(prefix).toMatchObject({ status: "partial", attempted: false, partial: "你" });
    expect(evaluateMasteryCommit("你好", prefix, { kind: "char", char: "好", syllable: "hao" })).toMatchObject({ status: "complete", firstTry: true });
    expect(evaluateMasteryCommit("你好", prefix, { kind: "word", word: hello })).toMatchObject({ status: "complete", firstTry: true });
  });

  it("ignores punctuation-bearing candidate commits without granting partial or whole-word credit", () => {
    expect(evaluateMasteryCommit("你好", fresh, { kind: "word", word: hello, punct: "。" })).toEqual({ ...fresh, status: "ignored", firstTry: false });
    expect(evaluateMasteryCommit("你好", fresh, { kind: "char", char: "你", syllable: "ni", punct: "，" })).toEqual({ ...fresh, status: "ignored", firstTry: false });
  });

  it("preserves an existing prefix and error history when raw text is ignored", () => {
    const state = { partial: "你", attempted: true };
    expect(evaluateMasteryCommit("你好", state, { kind: "text", text: "好" })).toEqual({ ...state, status: "ignored", firstTry: false });
  });
});

describe("mastery committed-word evaluation", () => {
  it("advances after a committed whole word, not after pinyin letters", () => {
    expect(evaluateMasteryPick("你好", fresh, "nihao").status).toBe("wrong");
    expect(evaluateMasteryPick("你好", fresh, "你好")).toMatchObject({ status: "complete", firstTry: true, partial: "" });
  });

  it("counts flawless character-by-character typing as correct on first try", () => {
    const prefix = evaluateMasteryPick("你好", fresh, "你");
    expect(prefix).toMatchObject({ status: "partial", partial: "你", attempted: false });
    expect(evaluateMasteryPick("你好", prefix, "好")).toMatchObject({ status: "complete", firstTry: true });
  });

  it("accepts restarting with the whole target after a partial selection", () => {
    const prefix = evaluateMasteryPick("你好", fresh, "你");
    expect(evaluateMasteryPick("你好", prefix, "你好")).toMatchObject({ status: "complete", firstTry: true });
  });

  it("keeps a mistaken selection visible in first-try scoring after correction", () => {
    const wrong = evaluateMasteryPick("你好", fresh, "尼");
    expect(wrong).toMatchObject({ status: "wrong", partial: "", attempted: true });
    const prefix = evaluateMasteryPick("你好", wrong, "你");
    expect(evaluateMasteryPick("你好", prefix, "好")).toMatchObject({ status: "complete", firstTry: false });
  });

  it("preserves correct prefix while allowing correction of only the next character", () => {
    const prefix = evaluateMasteryPick("你好", fresh, "你");
    const wrong = evaluateMasteryPick("你好", prefix, "豪");
    expect(wrong).toMatchObject({ status: "wrong", partial: "你", attempted: true });
    expect(evaluateMasteryPick("你好", wrong, "好")).toMatchObject({ status: "complete", firstTry: false });
  });

  it("ignores empty non-candidate commits instead of treating them as correct partials", () => {
    expect(evaluateMasteryPick("你好", fresh, "")).toMatchObject({ status: "ignored", ...fresh });
  });
});
