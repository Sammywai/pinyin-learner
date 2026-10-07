import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { LearningStats, LessonId, Progress } from "../types";
import { freshProgress, loadProgress, saveProgress } from "./progress";

export type ProgressAction =
  | { type: "completeLesson"; lessonId: LessonId; errors: number; chars: number; firstPickCorrect: number; keystrokes: number; assisted: boolean }
  | { type: "resumeLesson"; lessonId: LessonId; stepId: string; stats: LearningStats }
  | { type: "reset" };

export function reduceProgress(progress: Progress, action: ProgressAction): Progress {
  if (action.type === "reset") return { ...freshProgress(), legacyCompletedLessons: progress.legacyCompletedLessons };
  if (action.type === "resumeLesson") return {
    ...progress, lastLesson: action.lessonId,
    resumeLessons: { ...progress.resumeLessons, [action.lessonId]: { stepId: action.stepId, stats: { ...action.stats } } },
  };
  const previous = progress.completedLessons[action.lessonId];
  const resumes = { ...progress.resumeLessons };
  delete resumes[action.lessonId];
  return {
    ...progress, resumeLessons: resumes, lastLesson: undefined,
    completedLessons: { ...progress.completedLessons, [action.lessonId]: {
      doneAt: previous?.doneAt ?? Date.now(), errors: action.errors,
      independent: previous?.independent === true || !action.assisted,
    } },
    totals: {
      charsCommitted: progress.totals.charsCommitted + action.chars,
      firstPickCorrect: progress.totals.firstPickCorrect + action.firstPickCorrect,
      pinyinKeystrokes: progress.totals.pinyinKeystrokes + action.keystrokes,
    },
  };
}
interface Value { progress: Progress; dispatch: (action: ProgressAction) => void }
const Context = createContext<Value | null>(null);
export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState(loadProgress);
  const ref = useRef(progress);
  useEffect(() => { saveProgress(ref.current); }, []);
  const dispatch = useCallback((action: ProgressAction) => {
    const next = reduceProgress(ref.current, action);
    ref.current = next;
    saveProgress(next);
    setProgress(next);
  }, []);
  const value = useMemo(() => ({ progress, dispatch }), [progress, dispatch]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useProgress(): Value {
  const value = useContext(Context);
  if (!value) throw new Error("useProgress must be used inside ProgressProvider");
  return value;
}
