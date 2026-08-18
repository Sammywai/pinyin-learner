import type { LessonId, Progress } from "../types";

export const PROGRESS_KEY = "pinyin-learner:v1";

export const DEFAULT_PROGRESS: Progress = {
  version: 1,
  completedLessons: {},
  totals: { charsCommitted: 0, firstPickCorrect: 0, pinyinKeystrokes: 0 },
  lastVisit: new Date().toISOString(),
};

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Progress;
    if (parsed.version !== 1) return DEFAULT_PROGRESS; // migration story: reset
    return parsed;
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: Progress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // storage full/blocked: progress is best-effort
  }
}

/** Lesson i is unlocked when every earlier lesson is completed. */
export function isLessonUnlocked(progress: Progress, lessons: LessonId[], index: number): boolean {
  if (index === 0) return true;
  return lessons.slice(0, index).every((id) => progress.completedLessons[id] !== undefined);
}

export function nextUnlockedIndex(progress: Progress, lessons: LessonId[]): number {
  for (let i = 0; i < lessons.length; i++) {
    if (!progress.completedLessons[lessons[i]]) return i;
  }
  return lessons.length - 1;
}
