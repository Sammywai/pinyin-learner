import { LESSON_IDS, type LessonId, type LearningStats, type Progress } from "../types";

export const PROGRESS_KEY = "pinyin-learner:v2";
export const LEGACY_PROGRESS_KEY = "pinyin-learner:v1";
export const EMPTY_STATS = { errors: 0, chars: 0, firstPick: 0, keystrokes: 0, assisted: false };

export function freshProgress(): Progress {
  return {
    version: 2, curriculumVersion: 2, completedLessons: {}, resumeLessons: {},
    legacyCompletedLessons: {},
    totals: { charsCommitted: 0, firstPickCorrect: 0, pinyinKeystrokes: 0 },
    lastVisit: new Date().toISOString(),
  };
}
export const DEFAULT_PROGRESS = freshProgress();
const object = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const count = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
const isLessonId = (id: string): id is LessonId => (LESSON_IDS as readonly string[]).includes(id);
const validTotals = (v: unknown): v is Progress["totals"] => object(v) && [v.charsCommitted, v.firstPickCorrect, v.pinyinKeystrokes].every(count);
const validStats = (v: unknown): v is LearningStats => object(v) && [v.errors, v.chars, v.firstPick, v.keystrokes].every(count) && typeof v.assisted === "boolean";
function historyRows(value: unknown): Progress["legacyCompletedLessons"] {
  const history: Progress["legacyCompletedLessons"] = {};
  if (object(value)) for (const [id, row] of Object.entries(value)) {
    if (object(row) && count(row.doneAt) && count(row.errors)) history[id] = { doneAt: row.doneAt, errors: row.errors };
  }
  return history;
}

/** Migration never changes the v1 storage entry or credits new lessons. */
export function migrateProgress(value: unknown): Progress {
  const fresh = freshProgress();
  if (!object(value) || !validTotals(value.totals)) return fresh;
  const common = {
    totals: { ...value.totals },
    lastVisit: typeof value.lastVisit === "string" ? value.lastVisit : fresh.lastVisit,
  };
  if (value.version === 2 && value.curriculumVersion === 2 && object(value.completedLessons) && object(value.resumeLessons) && object(value.legacyCompletedLessons)) {
    const completedLessons: Progress["completedLessons"] = {};
    const resumeLessons: Progress["resumeLessons"] = {};
    for (const [id, row] of Object.entries(value.completedLessons)) {
      if (isLessonId(id) && object(row) && count(row.doneAt) && count(row.errors) && typeof row.independent === "boolean") {
        completedLessons[id] = { doneAt: row.doneAt, errors: row.errors, independent: row.independent };
      }
    }
    for (const [id, row] of Object.entries(value.resumeLessons)) {
      if (isLessonId(id) && object(row) && typeof row.stepId === "string" && row.stepId.length > 0 && validStats(row.stats)) {
        resumeLessons[id] = { stepId: row.stepId, stats: { ...row.stats } };
      }
    }
    const lastLesson = typeof value.lastLesson === "string" && isLessonId(value.lastLesson) && resumeLessons[value.lastLesson] ? value.lastLesson : undefined;
    return { ...fresh, ...common, completedLessons, resumeLessons, lastLesson, legacyCompletedLessons: historyRows(value.legacyCompletedLessons) };
  }
  if (value.version !== 1 || !object(value.completedLessons)) return fresh;
  return { ...fresh, ...common, legacyCompletedLessons: historyRows(value.completedLessons) };
}

export function loadProgress(): Progress {
  for (const key of [PROGRESS_KEY, LEGACY_PROGRESS_KEY]) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (object(parsed) && validTotals(parsed.totals) && ((key === PROGRESS_KEY && parsed.version === 2 && parsed.curriculumVersion === 2 && object(parsed.completedLessons) && object(parsed.resumeLessons) && object(parsed.legacyCompletedLessons)) || (key === LEGACY_PROGRESS_KEY && parsed.version === 1 && object(parsed.completedLessons)))) return migrateProgress(parsed);
      }
    } catch { /* Try the preserved legacy snapshot if the new entry is damaged. */ }
  }
  return freshProgress();
}
export function saveProgress(progress: Progress): void {
  try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch { /* Browser storage can be unavailable. */ }
}
export function nextLessonIndex(progress: Progress, lessons: LessonId[]): number {
  if (progress.lastLesson && progress.resumeLessons[progress.lastLesson]) {
    const index = lessons.indexOf(progress.lastLesson);
    if (index >= 0) return index;
  }
  const first = lessons.findIndex((id) => !progress.completedLessons[id]);
  return first < 0 ? 0 : first;
}
