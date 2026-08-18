import { describe, expect, it } from "vitest";
import { OFFICE500 } from "./generated/office500";
import { isValidSyllable } from "./syllables";
import { loadFullDict, resetFullDictCache, setFullDictLoaderForTests } from "../engine/fullDict";
import type { FullDictData } from "../types";

// Same conservative denylist as integrity.test.ts — simplified-only forms.
const SIMPLIFIED_DENYLIST = new Set(
  "汉书马门龙万习与们办发头车国见说时对会电邮请传记报录议档输开关东风线号单双众实业无为区处点后从图网样银财会员计划组织话复间体长学当应还进这个听丽声数变让亲师财访责问间宝机职认议论试误码吗们决乐门务".split(""),
);

describe("office 500 list", () => {
  it("has at least 500 rows and exactly 20 drill words", () => {
    expect(OFFICE500.length).toBeGreaterThanOrEqual(500);
    expect(OFFICE500.filter((w) => w.drill).length).toBe(20);
  });

  it("no duplicate trad, all syllables valid, lengths match", () => {
    const seen = new Set<string>();
    for (const w of OFFICE500) {
      expect(seen.has(w.trad), `duplicate trad ${w.trad}`).toBe(false);
      seen.add(w.trad);
      expect(w.syllables.length === w.trad.length, `length mismatch ${w.trad}`).toBe(true);
      expect(w.tones.length === w.trad.length, `tone length mismatch ${w.trad}`).toBe(true);
      for (const s of w.syllables) {
        expect(isValidSyllable(s), `invalid syllable ${s} in ${w.trad}`).toBe(true);
      }
    }
  });

  it("Traditional-only: no simplified chars anywhere", () => {
    const bad = new Set<string>();
    for (const w of OFFICE500) {
      for (const ch of w.trad) {
        if (SIMPLIFIED_DENYLIST.has(ch)) bad.add(ch);
      }
    }
    expect([...bad], `simplified chars in office list: ${[...bad].join(" ")}`).toEqual([]);
  });

  it("every office word resolves in the full dictionary", async () => {
    resetFullDictCache();
    setFullDictLoaderForTests(async () => {
      const { readFile } = await import("node:fs/promises");
      const text = await readFile(new URL("../../public/fullDict.json", import.meta.url), "utf8");
      return JSON.parse(text) as FullDictData;
    });
    const dict = await loadFullDict();
    const missing: string[] = [];
    for (const w of OFFICE500) {
      const key = w.syllables.join("");
      const rows = dict.words[key] ?? [];
      if (!rows.some((r) => r[0] === w.trad)) missing.push(`${w.trad}(${key})`);
    }
    expect(missing, `office words missing from full dict: ${missing.join(" ")}`).toEqual([]);
  }, 30000);

  it("every office word is within the first candidate page under its key", async () => {
    resetFullDictCache();
    setFullDictLoaderForTests(async () => {
      const { readFile } = await import("node:fs/promises");
      const text = await readFile(new URL("../../public/fullDict.json", import.meta.url), "utf8");
      return JSON.parse(text) as FullDictData;
    });
    const dict = await loadFullDict();
    const notTop: string[] = [];
    for (const w of OFFICE500) {
      const key = w.syllables.join("");
      const rows = dict.words[key] ?? [];
      const rank = rows.findIndex((r) => r[0] === w.trad);
      // word chips + 9 char slots: rank < 9 keeps the word reachable on page 1
      if (rank < 0 || rank >= 9) notTop.push(`${w.trad}(${key}) rank=${rank}`);
    }
    expect(notTop, `office words not on first page: ${notTop.join(" ")}`).toEqual([]);
  }, 30000);
});
