import { describe, expect, it } from "vitest";
import { PRACTICE_CHAPTERS, selectPracticeTargets } from "./practice";
import { LESSONS, STAGES } from "./lessons";
import { DICT } from "./dict";
import { lookup, normalizeInput } from "../engine/ime";

describe("course-linked practice chapters", () => {
  it("covers all six stages and keeps every target tied to its exact worked example", () => {
    expect(PRACTICE_CHAPTERS.map((chapter) => chapter.id)).toEqual(STAGES.map((stage) => stage.id));
    const ids = new Set<string>();
    for (const chapter of PRACTICE_CHAPTERS) {
      expect(chapter.targets.length).toBeGreaterThan(0);
      expect(new Set(chapter.targets.map((target) => `${target.text}:${target.example.code}`)).size).toBe(chapter.targets.length);
      for (const target of chapter.targets) {
        const lesson = LESSONS.find((lesson) => lesson.id === target.lessonId)!;
        expect(lesson.stage).toBe(chapter.id);
        expect(lesson.steps.some((step) => step.kind === "visual" && step.examples.includes(target.example)), target.id).toBe(true);
        expect(target.text).toBe(target.example.char);
        expect(target.text).toMatch(/^[\p{Script=Han}]+$/u);
        expect(target.id).toMatch(/^[a-z0-9-]+$/);
        expect(ids.has(target.id), target.id).toBe(false);
        ids.add(target.id);
      }
    }
  });
  it("all Chinese targets are reachable through the real candidate dictionary", () => {
    for (const chapter of PRACTICE_CHAPTERS) for (const target of chapter.targets) {
      const result = lookup(normalizeInput(target.example.code), DICT, { allowPhrase: true });
      if ([...target.text].length > 1) expect(result.groups[0]?.words.some((word) => word.word.trad === target.text), target.id).toBe(true);
      else expect(DICT.charDict.get(target.example.syllables[0])?.some((candidate) => candidate.char === target.text), target.id).toBe(true);
    }
  });
  it("preserves explicit v, apostrophe and shortened-spelling teaching examples", () => {
    const spelling = PRACTICE_CHAPTERS.find((chapter) => chapter.id === "spelling")!.targets;
    for (const [text, code] of [["女", "nv"], ["綠", "lv"], ["六", "liu"], ["西安", "xi'an"]]) {
      expect(spelling.find((target) => target.text === text)?.example.code).toBe(code);
    }
  });
  it("uses a short deterministic rotated set, with recent trouble first and no duplicates", () => {
    const chapter = PRACTICE_CHAPTERS.find((chapter) => chapter.id === "letters")!;
    const first = selectPracticeTargets("letters", 0);
    expect(first).toEqual(selectPracticeTargets("letters", 0));
    expect(first).toHaveLength(8);
    expect(selectPracticeTargets("letters", 1)).not.toEqual(first);
    const recent = chapter.targets.at(-1)!;
    const next = selectPracticeTargets("letters", 1, [recent.id, recent.id, "unknown"]);
    expect(next[0]).toBe(recent);
    expect(new Set(next.map((target) => target.id)).size).toBe(next.length);
    expect(selectPracticeTargets("letters", 0, [], 99)).toHaveLength(10);
  });
  it("keeps foundation limited to its five taught examples rather than inventing targets", () => {
    expect(selectPracticeTargets("start").map((target) => target.text)).toEqual(["你", "媽", "八", "好", "你好"]);
    expect(selectPracticeTargets("start", 1)[0].text).toBe("媽");
  });
});
