import { afterEach, describe, expect, it, vi } from "vitest";
import { EMPTY_STATS, freshProgress, LEGACY_PROGRESS_KEY, loadProgress, migrateProgress, nextLessonIndex, PROGRESS_KEY, saveProgress } from "./progress";
import { reduceProgress } from "./ProgressContext";
import { LESSON_IDS } from "../types";

const legacy = { version: 1, completedLessons: { l1: { doneAt: 100, errors: 2 }, l3: { doneAt: 200, errors: 0 } }, totals: { charsCommitted: 42, firstPickCorrect: 38, pinyinKeystrokes: 96 }, lastVisit: "2026-10-01" };
const complete = { type: "completeLesson" as const, lessonId: "hello" as const, errors: 1, chars: 2, firstPickCorrect: 1, keystrokes: 5, assisted: true };
afterEach(() => vi.unstubAllGlobals());
function storage() {
  const entries = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => entries.get(k) ?? null, setItem: (k: string, v: string) => entries.set(k, v) });
  return entries;
}

describe("curriculum progress migration", () => {
  it("preserves old totals and history without crediting new lessons", () => {
    const p = migrateProgress(legacy);
    expect(p.version).toBe(2);
    expect(p.curriculumVersion).toBe(2);
    expect(p.completedLessons).toEqual({});
    expect(p.legacyCompletedLessons).toEqual(legacy.completedLessons);
    expect(p.totals).toEqual(legacy.totals);
    expect(p.lastVisit).toBe(legacy.lastVisit);
    expect(nextLessonIndex(p, [...LESSON_IDS])).toBe(0);
  });
  it("writes migrated v2 to a separate key, leaving v1 untouched", () => {
    const entries = storage();
    entries.set(LEGACY_PROGRESS_KEY, JSON.stringify(legacy));
    const original = entries.get(LEGACY_PROGRESS_KEY);
    saveProgress(loadProgress());
    expect(entries.get(LEGACY_PROGRESS_KEY)).toBe(original);
    expect(JSON.parse(entries.get(PROGRESS_KEY)!)).toMatchObject({ curriculumVersion: 2, totals: legacy.totals });
  });
  it.each(["{broken", JSON.stringify({ version: 2, curriculumVersion: 2, totals: { charsCommitted: -1 } })])("recovers legacy history if the v2 snapshot is damaged", (bad) => {
    const entries = storage();
    entries.set(PROGRESS_KEY, bad);
    entries.set(LEGACY_PROGRESS_KEY, JSON.stringify(legacy));
    expect(loadProgress().legacyCompletedLessons).toEqual(legacy.completedLessons);
  });
  it("drops corrupt nested rows while retaining valid rows and totals", () => {
    const p = migrateProgress({ ...freshProgress(), totals: legacy.totals,
      completedLessons: { intro: { doneAt: 100, errors: 0, independent: false }, parts: null, alien: { doneAt: 100, errors: 0, independent: true } },
      resumeLessons: { hello: { stepId: "hello-exercise-2", stats: { ...EMPTY_STATS, assisted: true } }, blend: { stepId: "x", stats: { errors: "bad" } } }, lastLesson: "hello" });
    expect(Object.keys(p.completedLessons)).toEqual(["intro"]);
    expect(Object.keys(p.resumeLessons)).toEqual(["hello"]);
    expect(p.totals).toEqual(legacy.totals);
    expect(p.lastLesson).toBe("hello");
  });
  it("survives unavailable browser storage", () => {
    vi.stubGlobal("localStorage", { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } });
    expect(loadProgress().completedLessons).toEqual({});
    expect(() => saveProgress(freshProgress())).not.toThrow();
  });
});

describe("resume and independent performance", () => {
  it("saves a stable step, copies stats, and restores the recommendation", () => {
    storage();
    const stats = { ...EMPTY_STATS, chars: 3, assisted: true };
    const p = reduceProgress(freshProgress(), { type: "resumeLesson", lessonId: "hello", stepId: "hello-exercise-2", stats });
    stats.chars = 999;
    saveProgress(p);
    const loaded = loadProgress();
    expect(loaded.resumeLessons.hello).toEqual({ stepId: "hello-exercise-2", stats: { ...EMPTY_STATS, chars: 3, assisted: true } });
    expect(nextLessonIndex(loaded, [...LESSON_IDS])).toBe(3);
  });
  it("records assisted completion separately, removes resume, adds totals once", () => {
    const p = reduceProgress(reduceProgress(migrateProgress(legacy), { type: "resumeLesson", lessonId: "hello", stepId: "hello-recap", stats: EMPTY_STATS }), complete);
    expect(p.completedLessons.hello?.independent).toBe(false);
    expect(p.resumeLessons.hello).toBeUndefined();
    expect(p.totals).toEqual({ charsCommitted: 44, firstPickCorrect: 39, pinyinKeystrokes: 101 });
    expect(p.legacyCompletedLessons).toEqual(legacy.completedLessons);
  });
  it("allows an independent retry and retains the first completion date", () => {
    const p = reduceProgress(freshProgress(), complete);
    const again = reduceProgress(p, { ...complete, assisted: false, errors: 0 });
    expect(again.completedLessons.hello?.independent).toBe(true);
    expect(again.completedLessons.hello?.doneAt).toBe(p.completedLessons.hello?.doneAt);
    expect(reduceProgress(again, complete).completedLessons.hello?.independent).toBe(true);
  });
});
