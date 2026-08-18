import { describe, expect, it } from "vitest";
import { SYLLABLES, allSyllables, isValidSyllable } from "./syllables";

describe("syllable table", () => {
  it("has a sane syllable count", () => {
    const n = SYLLABLES.size;
    // Standard toneless inventory ~380–410; interjections excluded.
    expect(n).toBeGreaterThanOrEqual(370);
    expect(n).toBeLessThanOrEqual(420);
  });

  it("contains every curriculum-critical syllable", () => {
    for (const s of [
      "ni", "hao", "gong", "wen", "jian", "dian", "ba", "ma",
      "ju", "qu", "xu", "jue", "juan", "jun",
      "lü", "nü", "lüe", "nüe",
      "er", "yi", "wu", "yong", "weng", "yo",
      "den", "tei", "kei", "lo",
    ]) {
      expect(isValidSyllable(s), `expected valid syllable: ${s}`).toBe(true);
    }
  });

  it("rejects classic invalid forms", () => {
    for (const s of [
      "buo", "puo", "muo", "fuo", "bong", "biu", "fai", "fia",
      "shong", "chei", "jü", "bün", "giu", "kiu", "hiu",
    ]) {
      expect(isValidSyllable(s), `expected invalid syllable: ${s}`).toBe(false);
    }
  });

  it("writes ju-family without umlaut and lü-family with umlaut", () => {
    const written = new Set(allSyllables());
    expect(written.has("ju")).toBe(true);
    expect(written.has("lü")).toBe(true);
    // no duplicate with umlaut for j q x
    for (const s of written) {
      expect(/^[jqx]ü/.test(s), `j/q/x + ü should be written with u: ${s}`).toBe(false);
    }
  });

  it("every syllable is lowercase pinyin letters or ü", () => {
    for (const s of allSyllables()) {
      expect(/^[a-zü]+$/.test(s), `bad syllable form: ${s}`).toBe(true);
    }
  });
});
