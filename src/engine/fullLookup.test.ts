import { describe, expect, it, beforeAll } from "vitest";
import type { FullDictData } from "../types";
import { loadFullDict, resetFullDictCache, setFullDictLoaderForTests } from "./fullDict";
import { lookupByPinyin, lookupWord } from "./fullLookup";

let dict: FullDictData;

beforeAll(async () => {
  resetFullDictCache();
  setFullDictLoaderForTests(async () => {
    const { readFile } = await import("node:fs/promises");
    const text = await readFile(new URL("../../public/fullDict.json", import.meta.url), "utf8");
    return JSON.parse(text) as FullDictData;
  });
  dict = await loadFullDict();
}, 30000);

describe("full dictionary", () => {
  it("has the expected shape and size", () => {
    expect(dict.v).toBe(1);
    expect(Object.keys(dict.chars).length).toBeGreaterThan(390); // syllable families
    expect(Object.keys(dict.words).length).toBeGreaterThan(50000);
  });

  it("contains no simplified-only char rows (spot checks)", () => {
    for (const bad of ["马", "们", "国", "书", "电", "说", "话"]) {
      for (const rows of Object.values(dict.chars)) {
        expect(rows.some((r) => r[0] === bad), `simplified ${bad} leaked into char dict`).toBe(false);
      }
    }
  });
});

describe("lookupWord", () => {
  it("breaks 你好 into per-char pinyin + tone + initial/final + gloss", () => {
    const b = lookupWord(dict, "你好")!;
    expect(b).toHaveLength(2);
    expect(b[0]).toMatchObject({ char: "你", base: "ni", initial: "n", final: "i" });
    expect(b[0].tones).toContain(3);
    expect(b[0].display).toBe("nǐ");
    expect(b[1]).toMatchObject({ char: "好", base: "hao", initial: "h", final: "ao" });
    expect(b[1].tones).toContain(3);
    expect(b[0].gloss.length).toBeGreaterThan(0);
    expect(b[1].gloss.length).toBeGreaterThan(0);
  });

  it("resolves HK words", () => {
    const b = lookupWord(dict, "香港")!;
    expect(b).toHaveLength(2);
    expect(b[0].display).toBe("xiāng");
    expect(b[1].display).toBe("gǎng");
    const b2 = lookupWord(dict, "電郵")!;
    expect(b2).toHaveLength(2);
    expect(b2[0].base).toBe("dian");
    expect(b2[1].base).toBe("you");
  });

  it("handles ü-family (綠 lü)", () => {
    const b = lookupWord(dict, "綠")!;
    expect(b[0].base).toBe("lü");
    expect(b[0].display).toBe("lǜ");
    expect(b[0].final).toBe("ü");
  });

  it("returns null for unknown words", () => {
    expect(lookupWord(dict, "xyz")).toBeNull();
  });
});

describe("lookupByPinyin", () => {
  it("treats inherited object keys as unknown input without crashing", () => {
    for (const input of ["constructor", "__proto__", "hasownproperty", "tostring"]) {
      expect(lookupByPinyin(dict, input)).toEqual([]);
    }
  });
  it("finds words from numbered pinyin", () => {
    const hits = lookupByPinyin(dict, "ni3 hao3");
    expect(hits.some((h) => h.trad === "你好")).toBe(true);
  });

  it("finds words from toneless pinyin", () => {
    const hits = lookupByPinyin(dict, "xianggang");
    expect(hits.some((h) => h.trad === "香港")).toBe(true);
  });

  it("accepts v and u: for ü", () => {
    const hits = lookupByPinyin(dict, "lv4 shi1");
    expect(hits.some((h) => h.trad === "律師")).toBe(true);
  });
});
