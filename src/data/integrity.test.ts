import { describe, expect, it } from "vitest";
import { isValidSyllable } from "./syllables";
import { VOCAB } from "./vocab";
import { CHAR_ENTRIES } from "./distractors";
import { DICT } from "./dict";
import { LESSONS } from "./lessons";
import { UI } from "./uiStrings";
import { OFFICE_DRILL_IDS } from "./officeDrill";

// Simplified forms that must never appear in data or UI copy. Deliberately
// conservative: only unambiguous simplified-only forms (no chars shared by
// both sets like 打/印/影, and no valid Traditional variants like 台/里).
const SIMPLIFIED_DENYLIST = new Set(
  "汉书马门龙万习与们办发头车国见说时对会电邮请传记报录议档输开关东风线号单双众实业无为区处点后从图网样银财会员计划组织话复间体长学当应还进这个听丽声数变让亲师财访责问间宝机职认议论试误码吗们决乐门务".split(""),
);

function collectStrings(value: unknown, out: string[]): void {
  if (typeof value === "string") {
    out.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, out);
    return;
  }
  if (value !== null && typeof value === "object") {
    for (const item of Object.values(value)) collectStrings(item, out);
  }
}

describe("vocab integrity", () => {
  it("every word: trad length matches pinyin and tones", () => {
    for (const w of VOCAB) {
      expect(
        w.syllables.length === w.trad.length && w.tones.length === w.trad.length,
        `length mismatch in ${w.id}: ${w.trad}`,
      ).toBe(true);
    }
  });

  it("every word syllable is a valid pinyin syllable", () => {
    for (const w of VOCAB) {
      for (const s of w.syllables) {
        expect(isValidSyllable(s), `invalid syllable ${s} in ${w.id}`).toBe(true);
      }
    }
  });

  it("every vocab char is reachable in its own candidate list", () => {
    for (const w of VOCAB) {
      for (let i = 0; i < w.trad.length; i++) {
        const syllable = w.syllables[i];
        const char = w.trad[i];
        const row = DICT.charDict.get(syllable);
        expect(row?.some((c) => c.char === char), `${char}(${syllable}) not in candidate list`).toBe(
          true,
        );
      }
    }
  });

  it("every distractor row key is a valid syllable and chars are Traditional", () => {
    for (const [syllable, chars] of Object.entries(CHAR_ENTRIES)) {
      expect(isValidSyllable(syllable), `invalid distractor syllable ${syllable}`).toBe(true);
      expect(chars.length, `empty distractor row ${syllable}`).toBeGreaterThan(0);
    }
  });
});

describe("lesson integrity", () => {
  it("lesson ids unique, with the foundation before letter families", () => {
    const ids = LESSONS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.slice(0, 4)).toEqual(["intro", "parts", "blend", "hello"]);
    expect(LESSONS.slice(0, 4).every((lesson) => lesson.stage === "start")).toBe(true);
  });

  it("every lesson has steps and every step parses", () => {
    for (const l of LESSONS) {
      expect(l.steps.length, `lesson ${l.id} has no steps`).toBeGreaterThan(0);
      for (const step of l.steps) {
        if (step.kind === "exercise") {
          const def = step.def;
          if (def.kind === "type-chars") {
            for (const item of def.items) {
              expect(isValidSyllable(item.syllable), `bad syllable in ${l.id}`).toBe(true);
              const row = DICT.charDict.get(item.syllable);
              expect(
                row?.some((c) => c.char === item.char),
                `${item.char}(${item.syllable}) missing from dict (${l.id})`,
              ).toBe(true);
              if (item.forcePage2) {
                expect(
                  (row?.length ?? 0) > 9,
                  `${item.char}(${item.syllable}) forcePage2 needs >9 candidates to page (${l.id})`,
                ).toBe(true);
              }
            }
          }
          if (def.kind === "click-match") {
            expect(def.answer).toBeGreaterThanOrEqual(0);
            expect(def.answer).toBeLessThan(def.options.length);
          }
          if (def.kind === "keypress") {
            for (const key of def.sequence) {
              expect(/^[a-z']$/.test(key), `bad key ${key} in ${l.id}`).toBe(true);
            }
          }
          if (def.kind === "sentence") {
            for (const part of def.parts) {
              if (part.kind === "word") {
                const word = VOCAB.find((w) => w.id === part.wordId);
                expect(word, `sentence word ${part.wordId} missing from vocab (${l.id})`).toBeTruthy();
                for (let i = 0; i < word!.trad.length; i++) {
                  const row = DICT.charDict.get(word!.syllables[i]);
                  expect(
                    row?.some((c) => c.char === word!.trad[i]),
                    `${word!.trad[i]}(${word!.syllables[i]}) missing from dict (${l.id})`,
                  ).toBe(true);
                }
              }
              if (part.kind === "char") {
                expect(isValidSyllable(part.pinyin), `bad pinyin ${part.pinyin} in ${l.id}`).toBe(true);
                const row = DICT.charDict.get(part.pinyin);
                expect(
                  row?.some((c) => c.char === part.char),
                  `${part.char}(${part.pinyin}) missing from dict (${l.id})`,
                ).toBe(true);
              }
            }
          }
        }
      }
    }
  });
});

describe("office drill", () => {
  it("exactly 20 drill words, all resolvable in vocab", () => {
    expect(OFFICE_DRILL_IDS.length).toBe(20);
    expect(new Set(OFFICE_DRILL_IDS).size).toBe(20);
    for (const id of OFFICE_DRILL_IDS) {
      expect(VOCAB.some((w) => w.id === id), `drill word ${id} missing from vocab`).toBe(true);
    }
  });
});

describe("Traditional-only guarantee", () => {
  it("no simplified forms anywhere in data or UI copy", () => {
    const all: string[] = [];
    collectStrings(VOCAB, all);
    collectStrings(CHAR_ENTRIES, all);
    collectStrings(LESSONS, all);
    collectStrings(UI, all);
    for (const key of Object.keys(CHAR_ENTRIES)) all.push(key);
    const seen = new Set<string>();
    for (const text of all) {
      for (const ch of text) {
        if (SIMPLIFIED_DENYLIST.has(ch) && !seen.has(ch)) {
          seen.add(ch);
        }
      }
    }
    expect([...seen], `simplified characters found: ${[...seen].join(" ")}`).toEqual([]);
  });
});
