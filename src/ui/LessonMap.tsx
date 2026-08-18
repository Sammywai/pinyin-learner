import type { Lesson, LessonId } from "../types";
import { LESSONS } from "../data/lessons";
import { UI } from "../data/uiStrings";
import { isLessonUnlocked } from "../state/progress";
import { useProgress } from "../state/ProgressContext";

interface Props {
  onStartLesson: (id: LessonId) => void;
  onOpenPlayground: () => void;
  onOpenDictation: () => void;
  onOpenSpeed: () => void;
  onOpenMastery: () => void;
}

/** Lesson grid: lock/unlock, completion checkmarks, practice modes. */
export default function LessonMap({
  onStartLesson,
  onOpenPlayground,
  onOpenDictation,
  onOpenSpeed,
  onOpenMastery,
}: Props) {
  const { progress } = useProgress();
  const ids = LESSONS.map((l) => l.id);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <h2 className="mb-4 text-2xl font-bold">{UI.lessonMap.heading}</h2>
      <p className="mb-4 text-sm text-slate-500">
        已輸入 {progress.totals.charsCommitted} 字
      </p>
      <div className="grid gap-3">
        {LESSONS.map((lesson: Lesson, i: number) => {
          const unlocked = isLessonUnlocked(progress, ids, i);
          const completed = progress.completedLessons[lesson.id] !== undefined;
          return (
            <button
              key={lesson.id}
              disabled={!unlocked}
              onClick={() => onStartLesson(lesson.id)}
              className={
                "flex items-center justify-between rounded-xl border-2 p-4 text-left " +
                (completed
                  ? "border-emerald-300 bg-emerald-50 "
                  : unlocked
                    ? "border-blue-300 bg-white hover:bg-blue-50 "
                    : "border-slate-200 bg-slate-50 opacity-60 ")
              }
            >
              <div>
                <div className="text-lg font-bold">
                  {i + 1}. {lesson.title}
                  {completed && " ✓"}
                </div>
                <div className="text-sm text-slate-600">
                  {UI.lessonMap.minutes.replace("{n}", String(lesson.minutes))} · {lesson.objective}
                </div>
              </div>
              <div className="ml-3 shrink-0 text-sm font-medium">
                {completed
                  ? UI.lessonMap.completed
                  : unlocked
                    ? UI.lessonMap.start
                    : "🔒 " + UI.lessonMap.locked}
              </div>
            </button>
          );
        })}
      </div>

      <h2 className="mb-3 mt-8 text-2xl font-bold">{UI.practice.heading}</h2>
      <div className="grid gap-3">
        {(
          [
            { key: "playground", title: UI.practice.playground, desc: UI.practice.playgroundDesc, open: onOpenPlayground },
            { key: "dictation", title: UI.practice.dictation, desc: UI.practice.dictationDesc, open: onOpenDictation },
            { key: "speed", title: UI.practice.speed, desc: UI.practice.speedDesc, open: onOpenSpeed },
            { key: "mastery", title: UI.practice.mastery, desc: UI.practice.masteryDesc, open: onOpenMastery },
          ] as const
        ).map((p) => (
          <button
            key={p.key}
            onClick={p.open}
            className="flex items-center justify-between rounded-xl border-2 border-purple-300 bg-white p-4 text-left hover:bg-purple-50"
          >
            <div>
              <div className="text-lg font-bold">{p.title}</div>
              <div className="text-sm text-slate-600">{p.desc}</div>
            </div>
            <div className="ml-3 shrink-0 text-sm font-medium">{UI.lessonMap.start}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
