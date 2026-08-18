import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { LessonId, Progress } from "../types";
import { DEFAULT_PROGRESS, loadProgress, saveProgress } from "./progress";

export type ProgressAction =
  | {
      type: "completeLesson";
      lessonId: LessonId;
      errors: number;
      chars: number;
      firstPickCorrect: number;
      keystrokes: number;
    }
  | { type: "reset" };

function reducer(progress: Progress, action: ProgressAction): Progress {
  switch (action.type) {
    case "completeLesson": {
      const prev = progress.completedLessons[action.lessonId];
      const next: Progress = {
        ...progress,
        completedLessons: {
          ...progress.completedLessons,
          [action.lessonId]: { doneAt: Date.now(), errors: action.errors },
        },
        totals: {
          charsCommitted: progress.totals.charsCommitted + action.chars,
          firstPickCorrect: progress.totals.firstPickCorrect + action.firstPickCorrect,
          pinyinKeystrokes: progress.totals.pinyinKeystrokes + action.keystrokes,
        },
      };
      // Re-complete keeps the first timestamp.
      if (prev) {
        next.completedLessons[action.lessonId] = { doneAt: prev.doneAt, errors: action.errors };
      }
      return next;
    }
    case "reset":
      return { ...DEFAULT_PROGRESS, lastVisit: new Date().toISOString() };
  }
}

interface ProgressContextValue {
  progress: Progress;
  dispatch: (action: ProgressAction) => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const dispatch = useCallback((action: ProgressAction) => {
    // Synchronous persist: dispatch fires only at lesson completion, and a
    // learner closing the tab right after finishing must not lose progress.
    const next = reducer(progressRef.current, action);
    progressRef.current = next;
    setProgress(next);
    saveProgress(next);
  }, []);

  const value = useMemo(() => ({ progress, dispatch }), [progress, dispatch]);
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error("useProgress must be used inside ProgressProvider");
  return ctx;
}
