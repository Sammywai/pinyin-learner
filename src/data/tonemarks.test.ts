import { describe, expect, it } from "vitest";
import { applyToneMark } from "./tonemarks";

describe("applyToneMark", () => {
  it("applies the four tones to simple syllables", () => {
    expect(applyToneMark("ma", 1)).toBe("mā");
    expect(applyToneMark("ma", 2)).toBe("má");
    expect(applyToneMark("ma", 3)).toBe("mǎ");
    expect(applyToneMark("ma", 4)).toBe("mà");
  });

  it("marks the right vowel: a/e/o priority, else last vowel", () => {
    expect(applyToneMark("ni", 3)).toBe("nǐ");
    expect(applyToneMark("hao", 3)).toBe("hǎo");
    expect(applyToneMark("dui", 4)).toBe("duì"); // ui → mark i
    expect(applyToneMark("liu", 4)).toBe("liù"); // iu → mark u
    expect(applyToneMark("you", 3)).toBe("yǒu");
    expect(applyToneMark("shui", 3)).toBe("shuǐ");
    expect(applyToneMark("xue", 2)).toBe("xué");
    expect(applyToneMark("lüe", 4)).toBe("lüè"); // üe → mark e
  });

  it("handles ü-family marks", () => {
    expect(applyToneMark("lü", 4)).toBe("lǜ");
    expect(applyToneMark("nü", 3)).toBe("nǚ");
    expect(applyToneMark("ju", 3)).toBe("jǔ");
  });

  it("leaves neutral and unknown tones unmarked", () => {
    expect(applyToneMark("ni", 5)).toBe("ni");
    expect(applyToneMark("hao", 0)).toBe("hao");
  });
});
