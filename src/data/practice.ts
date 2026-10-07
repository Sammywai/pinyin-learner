import type { LessonId, LessonStage, PinyinExample } from "../types";
import { LESSONS, STAGES } from "./lessons";

export interface PracticeTarget {
  id: string;
  text: string;
  example: PinyinExample;
  lessonId: LessonId;
}

export interface PracticeChapter {
  id: LessonStage;
  title: string;
  description: string;
  lessonIds: LessonId[];
  targets: PracticeTarget[];
}

/** Practice reuses the exact worked examples, including authored spelling exceptions. */
export const PRACTICE_CHAPTERS: PracticeChapter[] = STAGES.map((stage) => {
  const lessons = LESSONS.filter((lesson) => lesson.stage === stage.id);
  const seen = new Set<string>();
  const targets = lessons.flatMap((lesson) => lesson.steps.flatMap((step) => {
    if (step.kind !== "visual") return [];
    return step.examples.flatMap((example): PracticeTarget[] => {
      const key = `${example.char}:${example.code}`;
      if (seen.has(key)) return [];
      seen.add(key);
      const textId = [...example.char].map((char) => char.codePointAt(0)!.toString(16)).join("-");
      return [{ id: `${lesson.id}-${example.code.replace(/'/g, "-").replace(/ü/g, "v")}-${textId}`, text: example.char, example, lessonId: lesson.id }];
    });
  }));
  return { id: stage.id, title: stage.title, description: stage.subtitle, lessonIds: lessons.map((lesson) => lesson.id), targets };
});

/** Deterministic rotation changes the next short set; recent trouble gets one place first. */
export function selectPracticeTargets(chapterId: LessonStage, runIndex = 0, recentMistakeIds: string[] = [], limit = 8): PracticeTarget[] {
  const targets = PRACTICE_CHAPTERS.find((chapter) => chapter.id === chapterId)?.targets ?? [];
  if (!targets.length) return [];
  const size = Math.min(targets.length, Math.max(1, Math.min(10, Math.floor(limit) || 8)));
  const start = (Math.max(0, Math.floor(runIndex) || 0) * (size < targets.length ? size : 1)) % targets.length;
  const rotated = [...targets.slice(start), ...targets.slice(0, start)];
  const recent = recentMistakeIds.flatMap((id) => targets.find((target) => target.id === id) ?? []);
  return [...new Map([...recent, ...rotated].map((target) => [target.id, target])).values()].slice(0, size);
}
