import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LESSONS, exampleConcepts } from "./lessons";
import { INITIALS } from "./initials";
import { FINALS } from "./finals";
import { VOCAB } from "./vocab";
import { SYLLABLES } from "./syllables";
import { syllableDisplay } from "./tonemarks";
import { DICT } from "./dict";
import { lookup, normalizeInput } from "../engine/ime";
import type { FullDictData, PinyinExample } from "../types";

const examples = LESSONS.flatMap((l) => l.steps.flatMap((s) => s.kind === "visual" ? s.examples : []));
const findExample = (code: string): PinyinExample => examples.find((e) => e.code === code)!;

describe("teaching before assessment", () => {
  it("every lesson has ordered goals, demos, support, recall and recap", () => {
    const order = ["goal", "demo", "guided", "recall", "recap"];
    for (const lesson of LESSONS) {
      const phases = lesson.steps.map((s) => s.phase);
      expect([...new Set(phases)], lesson.id).toEqual(order);
      expect(phases.map((p) => order.indexOf(p)), lesson.id).toEqual(phases.map((p) => order.indexOf(p)).sort());
      expect(lesson.memory.length, lesson.id).toBeGreaterThan(0);
      expect(new Set(lesson.steps.map((s) => s.id)).size, lesson.id).toBe(lesson.steps.length);
    }
  });

  it("all declared prerequisites and content-derived targets were introduced earlier", () => {
    const taught = new Set<string>();
    for (const lesson of LESSONS) for (const step of lesson.steps) {
      if (step.kind === "exercise") {
        const def = step.def;
        const required = [...def.requires];
        if (def.kind === "type-chars") {
          for (const item of def.items) required.push(`syllable:${item.syllable}`, `word:${item.char}:${item.syllable}`);
        } else if (def.kind === "assemble-syllable") {
          required.push(...exampleConcepts(def.example), ...def.options.map((option) => `${def.example.parts[def.missing].role}:${option}`));
        } else if (def.kind === "sentence") {
          for (const part of def.parts) {
            if (part.kind === "word") {
              const word = VOCAB.find((w) => w.id === part.wordId)!;
              required.push(`word:${word.trad}:${word.syllables.join("+")}`);
            } else if (part.kind === "char") required.push(`word:${part.char}:${part.pinyin}`);
            else if (part.text === "。") required.push("rule:punctuation");
            else required.push("rule:english");
          }
        } else if (def.kind === "click-match") {
          for (const option of def.options.filter((o) => /^[a-zü']+$/.test(o))) {
            expect([`initial:${option}`, `final:${option}`, `code:${option}`, `syllable:${option}`].some((c) => taught.has(c)), `${step.id}: unseen option ${option}`).toBe(true);
          }
        }
        for (const concept of required) expect(taught.has(concept), `${step.id}: missing ${concept}`).toBe(true);
      }
      for (const concept of step.teaches) taught.add(concept);
    }
  });

  it("introduces all 21 initials and every supported final", () => {
    const taught = new Set(LESSONS.flatMap((l) => l.steps.flatMap((s) => s.teaches)));
    for (const initial of INITIALS.filter((i) => i.id)) expect(taught.has(`initial:${initial.id}`), initial.id).toBe(true);
    for (const final of FINALS) expect(taught.has(`final:${final.id}`), final.id).toBe(true);
  });

  it("first four lessons build parts before asking for Chinese input", () => {
    expect(LESSONS.slice(0, 4).map((l) => l.id)).toEqual(["intro", "parts", "blend", "hello"]);
    expect(LESSONS[0].steps.some((s) => s.kind === "exercise" && s.def.kind === "type-chars")).toBe(false);
    const foundation = new Set(LESSONS[1].steps.flatMap((s) => s.teaches));
    for (const c of ["initial:n", "initial:m", "initial:b", "final:i", "final:a"]) expect(foundation.has(c)).toBe(true);
    const blendExercises = LESSONS[2].steps.filter((s) => s.kind === "exercise");
    expect(blendExercises[0].def.kind).toBe("assemble-syllable");
    expect(blendExercises[1].def.support).toBe("guided");
    const hello = LESSONS[3].steps.find((s) => s.kind === "visual")!;
    expect(hello.teaches).toContain("final:ao");
    expect(hello.teaches).toContain("word:你好:ni+hao");
  });
});

describe("worked spelling examples", () => {
  it("all demonstrated whole words are reachable from their keyboard code", () => {
    for (const e of examples.filter((e) => [...e.char].length > 1)) {
      expect(lookup(normalizeInput(e.code), DICT, { allowPhrase: true }).groups[0]?.words.some((w) => w.word.trad === e.char), `${e.char}: ${e.code}`).toBe(true);
    }
  });
  it("keeps multi-letter initials and finals together", () => {
    expect(findExample("zhi").parts).toEqual([{ text: "zh", role: "initial" }, { text: "i", role: "final" }]);
    expect(findExample("hao").parts).toEqual([{ text: "h", role: "initial" }, { text: "ao", role: "final" }]);
  });

  it("separates pronunciation parts from exceptional keyboard spelling", () => {
    const fixtures = [
      ["yi", ["i"], "rule:yw"], ["wo", ["uo"], "rule:yw"], ["wen", ["uen"], "rule:yw"],
      ["nv", ["n", "ü"], "rule:v"], ["lv", ["l", "ü"], "rule:v"],
      ["ju", ["j", "ü"], "rule:umlaut"], ["qu", ["q", "ü"], "rule:umlaut"], ["xu", ["x", "ü"], "rule:umlaut"],
      ["yu", ["ü"], "rule:umlaut"], ["yue", ["üe"], "rule:umlaut"], ["yuan", ["üan"], "rule:umlaut"], ["yun", ["ün"], "rule:umlaut"],
      ["liu", ["l", "iou"], "rule:short"], ["shui", ["sh", "uei"], "rule:short"], ["chun", ["ch", "uen"], "rule:short"],
    ] as const;
    for (const [code, parts, rule] of fixtures) {
      const e = findExample(code);
      expect(e.parts.map((p) => p.text), code).toEqual(parts);
      expect(e.rule, code).toBe(rule);
      expect(e.note, code).toBeTruthy();
    }
    expect(findExample("lv").reading).toBe("lǜ");
    expect(findExample("xi'an").syllables).toEqual(["xi", "an"]);
  });

  it("every example uses valid syllables, keyboard code and dictionary-supported character readings", () => {
    const dict = JSON.parse(readFileSync(new URL("../../public/fullDict.json", import.meta.url), "utf8")) as FullDictData;
    for (const e of examples) {
      expect([...e.char].length, e.char).toBe(e.syllables.length);
      expect(e.code, e.char).toBe(e.syllables.map((s, i) => `${i && /^[aoe]/.test(s) ? "'" : ""}${s.replace(/ü/g, "v")}`).join(""));
      e.syllables.forEach((s, i) => {
        expect(SYLLABLES.has(s), `${e.char}: ${s}`).toBe(true);
        const char = [...e.char][i];
        const row = dict.chars[s]?.find((row) => row[0] === char);
        expect(row, `${char}: ${s}`).toBeTruthy();
        expect(row![1].some((tone) => syllableDisplay(s, tone) === e.reading.split(" ")[i]), `${char}: ${e.reading}`).toBe(true);
      });
    }
  });
});
