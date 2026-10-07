import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { partPronunciation } from "../audio/parts";
import type { FullDictData } from "../types";
import { CHAR_ENTRIES } from "./distractors";
import { LESSONS } from "./lessons";
import { SYLLABLES } from "./syllables";
import { teachingParts } from "./teachingParts";
import { syllableDisplay } from "./tonemarks";
import { SOUND_LIBRARY_ENTRIES, SOUND_LIBRARY_GROUPS } from "./soundLibrary";

const fullDict: FullDictData = JSON.parse(readFileSync(new URL("../../public/fullDict.json", import.meta.url), "utf8"));
const courseExamples = LESSONS.flatMap((lesson) => lesson.steps.flatMap((step) => step.kind === "visual" ? step.examples : []));

describe("sound library", () => {
  it("covers the engine's 21 initials and every canonical final without duplicate spelling aliases", () => {
    const expectedInitials = new Set([...SYLLABLES.values()].map((syllable) => syllable.initial).filter(Boolean));
    const expectedFinals = new Set([...SYLLABLES.keys()].flatMap((base) => teachingParts(base)
      .filter((part) => part.role === "final").map((part) => part.text)));
    const initials = SOUND_LIBRARY_ENTRIES.filter((entry) => entry.part.role === "initial").map((entry) => entry.part.text);
    const finals = SOUND_LIBRARY_ENTRIES.filter((entry) => entry.part.role === "final").map((entry) => entry.part.text);
    expect(new Set(initials)).toEqual(expectedInitials);
    expect(new Set(finals)).toEqual(expectedFinals);
    expect(initials).toHaveLength(21);
    expect(finals).toHaveLength(36);
    expect(new Set(SOUND_LIBRARY_ENTRIES.map((entry) => entry.id)).size).toBe(SOUND_LIBRARY_ENTRIES.length);
    expect(new Set(SOUND_LIBRARY_GROUPS.map((section) => section.id)).size).toBe(SOUND_LIBRARY_GROUPS.length);
    for (const alias of ["iu", "ui", "un", "y", "w"]) expect(finals).not.toContain(alias);
    for (const spelling of ["y", "w", ""]) expect(initials).not.toContain(spelling);
  });

  it("uses valid single-character examples whose teaching decomposition contains the referenced sound", () => {
    for (const section of SOUND_LIBRARY_GROUPS) for (const entry of section.entries) {
      const { part, example } = entry;
      expect(part.role, entry.id).toBe(section.kind);
      expect([...example.char], entry.id).toHaveLength(1);
      expect(example.syllables, entry.id).toHaveLength(1);
      const base = example.syllables[0];
      expect(SYLLABLES.has(base), entry.id).toBe(true);
      expect(example.code, entry.id).toBe(base.replace(/ü/g, "v"));
      expect(example.parts, entry.id).toEqual(teachingParts(base));
      expect(example.parts, entry.id).toContainEqual(part);
      const reading = fullDict.chars[base]?.find(([char]) => char === example.char);
      if (reading) {
        expect(reading[1].map((tone) => syllableDisplay(base, tone)), `${entry.id}: ${example.char}`).toContain(example.reading);
      } else {
        expect(CHAR_ENTRIES[base]?.map((candidate) => candidate.char), `${entry.id}: ${example.char}`).toContain(example.char);
        expect(courseExamples.some((item) => item.char === example.char && item.reading === example.reading), entry.id).toBe(true);
      }
    }
  });

  it("resolves every entry to bundled pronunciation audio and an articulation diagram", () => {
    for (const entry of SOUND_LIBRARY_ENTRIES) {
      const sound = partPronunciation(entry.part, entry.example);
      expect(sound, entry.id).toBeDefined();
      expect(sound?.cue, entry.id).toBeTruthy();
      expect(sound?.articulation?.steps.length, entry.id).toBeGreaterThan(0);
      const filename = sound!.recording.split("/").at(-1)!;
      expect(readFileSync(new URL(`../../public/audio/parts/${filename}`, import.meta.url)).length, entry.id).toBeGreaterThan(0);
    }
  });

  it("retains existing lesson readings and codes when the same example is already taught", () => {
    for (const entry of SOUND_LIBRARY_ENTRIES) {
      const existing = courseExamples.find((example) => example.char === entry.example.char && example.syllables.length === 1 && example.syllables[0] === entry.example.syllables[0]);
      if (existing) {
        expect(entry.example.code, entry.id).toBe(existing.code);
        expect(entry.example.reading, entry.id).toBe(existing.reading);
        expect(entry.example.note, entry.id).toBe(existing.note);
      }
    }
  });

  it("keeps full shortened forms and dotted vowels separate from the actual keyboard code", () => {
    for (const [text, code] of [["iou", "liu"], ["uei", "shui"], ["uen", "wen"], ["ü", "nv"], ["üe", "yue"], ["ün", "yun"], ["üan", "yuan"]]) {
      const entry = SOUND_LIBRARY_ENTRIES.find((item) => item.id === `final:${text}`)!;
      expect(entry.example.code, text).toBe(code);
      expect(entry.example.parts).toContainEqual({ text, role: "final" });
    }
    const u = SOUND_LIBRARY_ENTRIES.find((item) => item.id === "final:u")!;
    const umlaut = SOUND_LIBRARY_ENTRIES.find((item) => item.id === "final:ü")!;
    expect(partPronunciation(u.part, u.example)?.recording).not.toBe(partPronunciation(umlaut.part, umlaut.example)?.recording);
    expect(partPronunciation(u.part, u.example)?.articulation?.id).not.toBe(partPronunciation(umlaut.part, umlaut.example)?.articulation?.id);
  });

  it("uses ordinary i in its final entry and contextual i in the sibilant examples", () => {
    const ordinary = SOUND_LIBRARY_ENTRIES.find((entry) => entry.id === "final:i")!;
    const ordinarySound = partPronunciation(ordinary.part, ordinary.example)!;
    expect(ordinary.example.code).toBe("ni");
    for (const initial of ["z", "c", "s", "zh", "ch", "sh", "r"]) {
      const entry = SOUND_LIBRARY_ENTRIES.find((item) => item.id === `initial:${initial}`)!;
      const final = entry.example.parts.find((part) => part.role === "final")!;
      const contextualSound = partPronunciation(final, entry.example)!;
      expect(contextualSound.recording, initial).not.toBe(ordinarySound.recording);
      expect(contextualSound.articulation?.id, initial).not.toBe(ordinarySound.articulation?.id);
      expect(contextualSound.detail, initial).toContain("不是「衣」的 i");
    }
  });
});
