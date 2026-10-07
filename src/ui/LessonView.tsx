import { useCallback, useEffect, useRef, useState } from "react";
import type { LearningStats, Lesson, LessonPhase } from "../types";
import { UI } from "../data/uiStrings";
import { useProgress } from "../state/ProgressContext";
import { EMPTY_STATS } from "../state/progress";
import ClickMatchExercise from "./exercises/ClickMatchExercise";
import KeyPressExercise from "./exercises/KeyPressExercise";
import SentenceExercise from "./exercises/SentenceExercise";
import TypeExercise from "./exercises/TypeExercise";
import AssembleExercise from "./exercises/AssembleExercise";
import VisualLesson from "./VisualLesson";

export type LessonStats = LearningStats;
const PHASES: { id: LessonPhase; title: string }[] = [
  { id: "goal", title: "今天學什麼" }, { id: "demo", title: "看示範" }, { id: "guided", title: "跟著做" }, { id: "recall", title: "自己試" }, { id: "recap", title: "重點回顧" },
];
export default function LessonView({ lesson, onFinish, onExit }: { lesson: Lesson; onFinish: (stats: LessonStats) => void; onExit: () => void }) {
  const { progress, dispatch } = useProgress();
  const resume = progress.resumeLessons[lesson.id];
  const [stepIdx, setStepIdx] = useState(() => Math.max(0, lesson.steps.findIndex((s) => s.id === resume?.stepId)));
  const stats = useRef<LessonStats>({ ...EMPTY_STATS, ...resume?.stats });
  const [ready, setReady] = useState(false);
  const [finished, setFinished] = useState(false);
  const [replay, setReplay] = useState(false);
  const reported = useRef(false);
  const navigationLock = useRef(false);
  const finishLock = useRef(false);
  const nextRef = useRef<HTMLButtonElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const replayRef = useRef<HTMLDialogElement>(null);
  const replayTriggerRef = useRef<HTMLButtonElement>(null);
  const step = lesson.steps[stepIdx];
  const independent = step.kind === "exercise" && step.def.support === "independent";
  const demo = lesson.steps.find((s) => s.kind === "visual");
  const canAdvance = step.kind === "reading" || ready;
  useEffect(() => { dispatch({ type: "resumeLesson", lessonId: lesson.id, stepId: step.id, stats: stats.current }); }, [lesson.id, dispatch]);
  useEffect(() => { navigationLock.current = false; titleRef.current?.focus({ preventScroll: true }); }, [stepIdx, finished]);
  useEffect(() => {
    if (!replay) return;
    if (replayRef.current && !replayRef.current.open) replayRef.current.showModal();
    return () => replayTriggerRef.current?.focus({ preventScroll: true });
  }, [replay]);
  const onReady = useCallback(() => setReady(true), []);
  const assist = useCallback(() => {
    stats.current.assisted = true;
    dispatch({ type: "resumeLesson", lessonId: lesson.id, stepId: step.id, stats: stats.current });
  }, [dispatch, lesson.id, step.id]);
  const done = useCallback((s: Partial<LessonStats> = {}) => {
    if (reported.current) return;
    reported.current = true;
    stats.current = {
      errors: stats.current.errors + (s.errors ?? 0), chars: stats.current.chars + (s.chars ?? 0),
      firstPick: stats.current.firstPick + (s.firstPick ?? 0), keystrokes: stats.current.keystrokes + (s.keystrokes ?? 0),
      assisted: stats.current.assisted || s.assisted === true,
    };
    setReady(true);
  }, []);
  const advance = () => {
    if (!canAdvance || navigationLock.current) return;
    navigationLock.current = true;
    if (stepIdx + 1 >= lesson.steps.length) { setFinished(true); return; }
    const index = stepIdx + 1;
    dispatch({ type: "resumeLesson", lessonId: lesson.id, stepId: lesson.steps[index].id, stats: stats.current });
    reported.current = false;
    setReady(false); setReplay(false); setStepIdx(index);
  };
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (e.key !== "Enter" || e.defaultPrevented || e.isComposing || replay || target?.matches("input, textarea, select") || (target?.closest("button") && target !== nextRef.current)) return;
      if (nextRef.current && !nextRef.current.disabled) { e.preventDefault(); nextRef.current.click(); }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [stepIdx, finished, ready, replay]);
  return <main className="lesson-shell">
    <div className="lesson-breadcrumb"><button className="quiet-button" onClick={onExit}>← {UI.nav.backToMap}</button><span>{independent ? "獨立練習" : "課程"} · {stepIdx + 1} / {lesson.steps.length}</span></div>
    <div className="lesson-heading"><h1 ref={titleRef} tabIndex={-1}>{independent ? "自己試" : lesson.title}</h1>{independent ? <p>回想剛才的例子。需要時可以打開提示。</p> : <div className="lesson-objective"><span>本課目標</span><p>{lesson.objective}</p></div>}</div>
    <nav className="phase-track" aria-label="學習階段">{PHASES.map((phase, i) => <div key={phase.id} className={phase.id === step.phase && !finished ? "active" : PHASES.findIndex((p) => p.id === step.phase) > i || finished ? "passed" : ""} aria-current={phase.id === step.phase ? "step" : undefined}><span>{i + 1}</span>{phase.title}</div>)}</nav>
    <div className="lesson-layout" data-paused={replay}>
      <section className="activity-card" data-step-id={step.id} data-phase={step.phase}>
        {finished ? <div className="completion-panel"><span className="completion-symbol">✓</span><h2>課程完成</h2><p>{stats.current.assisted ? "有提示完成。可以重試，練到不需要提示。" : "這次自己完成了。下次再回來試，看看還記得多少。"}</p><div className="completion-stats"><span><strong>{stats.current.chars}</strong>輸入字數</span><span><strong>{stats.current.errors}</strong>修正次數</span></div></div>
          : step.kind === "reading" ? <div><span className="eyebrow">{step.phase === "recap" ? "把學會的帶走" : "這一課，你會學到"}</span><h2 className="activity-title">{step.title}</h2><div className="reading-points">{step.body.map((p, i) => <div key={p}><span>{String(i + 1).padStart(2, "0")}</span><p>{p}</p></div>)}</div></div>
            : step.kind === "visual" ? <VisualLesson key={step.id} step={step} onReady={onReady} showTitle={step.title !== lesson.title} />
              : <div key={step.id}>
                {step.def.kind === "click-match" && <ClickMatchExercise def={step.def} onDone={done} onAssistance={assist} />}
                {step.def.kind === "assemble-syllable" && <AssembleExercise def={step.def} onDone={done} onAssistance={assist} />}
                {step.def.kind === "keypress" && <KeyPressExercise def={step.def} onDone={done} />}
                {step.def.kind === "type-chars" && <TypeExercise def={step.def} onDone={done} onAssistance={assist} />}
                {step.def.kind === "sentence" && <SentenceExercise def={step.def} onDone={done} onAssistance={assist} />}
              </div>}
        <footer className="lesson-footer">
          <button ref={nextRef} className="primary-button" disabled={!finished && !canAdvance} onClick={finished ? () => { if (!finishLock.current) { finishLock.current = true; onFinish(stats.current); } } : advance}>{finished ? UI.lesson.finish : UI.lesson.next}<span aria-hidden> →</span></button></footer>
      </section>
      <aside className="memory-rail"><h2>{independent ? "回想重點" : "本課重點"}</h2>
        {!independent && <ul>{lesson.memory.map((p) => <li key={p}>{p}</li>)}</ul>}
        {independent && !replay && <p>提示先收起來。回想剛才的零件和步驟；卡住時再看示範。</p>}
        {demo?.kind === "visual" && !finished && <button ref={replayTriggerRef} className="secondary-button" aria-haspopup="dialog" onClick={() => { if (independent) assist(); setReplay(true); }}><span aria-hidden>↻</span> 重看示範</button>}
        {independent && <div className="rail-note">使用提示或示範，會記作「有提示完成」。</div>}
      </aside>
    </div>
    {replay && demo?.kind === "visual" && <dialog ref={replayRef} className="replay-panel" aria-labelledby="replay-title" onCancel={() => setReplay(false)} onKeyDown={(e) => {
      if (e.key !== "Tab") return;
      const buttons = e.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)");
      const edge = e.shiftKey ? buttons[0] : buttons[buttons.length - 1];
      if (document.activeElement === edge) { e.preventDefault(); (e.shiftKey ? buttons[buttons.length - 1] : buttons[0])?.focus(); }
    }}>
      <div className="replay-header"><h2 id="replay-title">重看示範</h2><button className="secondary-button" onClick={() => setReplay(false)}>返回練習 <span aria-hidden>×</span></button></div>
      <VisualLesson key={`replay-${step.id}`} step={demo} />
    </dialog>}
  </main>;
}
