import { useCallback, useEffect, useRef, useState } from "react";
import type { Lesson } from "../types";
import { UI } from "../data/uiStrings";
import ClickMatchExercise from "./exercises/ClickMatchExercise";
import KeyPressExercise from "./exercises/KeyPressExercise";
import SentenceExercise from "./exercises/SentenceExercise";
import TypeExercise from "./exercises/TypeExercise";

export interface LessonStats {
  errors: number;
  chars: number;
  firstPick: number;
  keystrokes: number;
}

interface Props {
  lesson: Lesson;
  onFinish: (stats: LessonStats) => void;
  onExit: () => void;
}

/** Runs a lesson's steps in order: reading → exercise → next. */
export default function LessonView({ lesson, onFinish, onExit }: Props) {
  const [stepIdx, setStepIdx] = useState(0);
  const stats = useRef<LessonStats>({ errors: 0, chars: 0, firstPick: 0, keystrokes: 0 });
  const [finished, setFinished] = useState(false);

  const mergeStats = useCallback((s: LessonStats) => {
    stats.current = {
      errors: stats.current.errors + s.errors,
      chars: stats.current.chars + s.chars,
      firstPick: stats.current.firstPick + s.firstPick,
      keystrokes: stats.current.keystrokes + s.keystrokes,
    };
  }, []);

  const advance = useCallback(() => {
    setStepIdx((i) => {
      if (i + 1 >= lesson.steps.length) {
        setFinished(true);
        return i;
      }
      return i + 1;
    });
  }, [lesson.steps.length]);

  const step = lesson.steps[stepIdx];

  // Enter advances whenever a 下一節 / 完成課程 button is waiting — never
  // while a TypingArea is mid-composition (its own Enter = commit).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter") return;
      const btns = [...document.querySelectorAll("button")];
      const next = btns.find((b) => b.textContent?.trim() === UI.lesson.next);
      const finish = btns.find((b) => b.textContent?.trim() === UI.lesson.finish);
      const target = next ?? finish;
      if (target) {
        e.preventDefault();
        (target as HTMLButtonElement).click();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stepIdx, finished]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <button onClick={onExit} className="text-sm text-slate-500 hover:text-slate-700">
          ← {UI.nav.backToMap}
        </button>
        <div className="text-sm text-slate-500">
          {lesson.title} · {UI.lesson.stepOf.replace("{a}", String(stepIdx + 1)).replace("{b}", String(lesson.steps.length))}
        </div>
      </div>

      <div className="mb-2 rounded-lg bg-blue-50 p-3 text-sm text-blue-900">
        目標：{lesson.objective}
      </div>

      {finished ? (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-8 text-center">
          <h2 className="mb-2 text-2xl font-bold text-emerald-800">
            {UI.feedback.lessonComplete}
          </h2>
          <p className="mb-4 text-emerald-700">
            完成字數：{stats.current.chars} · 出錯：{stats.current.errors} 次
          </p>
          <button
            onClick={() => onFinish(stats.current)}
            className="rounded-lg bg-emerald-600 px-6 py-3 text-lg text-white hover:bg-emerald-700"
          >
            {UI.lesson.finish}
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          {step.kind === "reading" ? (
            <div>
              <h2 className="mb-4 text-xl font-bold">{step.title}</h2>
              {step.body.map((para, i) => (
                <p key={i} className="mb-3 leading-relaxed">
                  {para}
                </p>
              ))}
              <button
                onClick={advance}
                className="mt-2 rounded-lg bg-blue-600 px-6 py-2.5 text-lg text-white hover:bg-blue-700"
              >
                {UI.lesson.next}
              </button>
            </div>
          ) : (
            <div key={stepIdx}>
              {step.def.kind === "keypress" && (
                <KeyPressExercise def={step.def} onDone={advance} />
              )}
              {step.def.kind === "click-match" && (
                <ClickMatchExercise def={step.def} onDone={advance} />
              )}
              {step.def.kind === "type-chars" && (
                <TypeExercise
                  def={step.def}
                  onDone={(s) => {
                    mergeStats(s);
                    advance();
                  }}
                />
              )}
              {step.def.kind === "sentence" && (
                <SentenceExercise
                  def={step.def}
                  onDone={(s) => {
                    mergeStats(s);
                    advance();
                  }}
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
