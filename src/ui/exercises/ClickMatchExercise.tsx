import { useState } from "react";
import type { ExerciseDef } from "../../types";
import { speakSyllable } from "../../audio/speech";

interface Props {
  def: Extract<ExerciseDef, { kind: "click-match" }>;
  onDone: (result: { errors: number }) => void;
  onAssistance: () => void;
}
export default function ClickMatchExercise({ def, onDone, onAssistance }: Props) {
  const [wrong, setWrong] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState(0);
  const [hint, setHint] = useState(false);
  const pick = (i: number) => {
    if (done) return;
    if (i === def.answer) { setDone(true); setWrong(null); onDone({ errors }); }
    else { setWrong(i); setErrors((n) => n + 1); }
  };
  return <div>
    <span className="eyebrow">已學過，現在自己試</span><h2 className="activity-title">{def.prompt}</h2>
    {def.audioKey && <button className="quiet-button" onClick={() => speakSyllable(def.audioKey!, def.audioTone ?? 0)}>播放讀音</button>}
    <div className="answer-options">{def.options.map((option, i) => <button key={option} data-answer-option={option} disabled={done} onClick={() => pick(i)} className={done && i === def.answer ? "correct" : wrong === i ? "wrong" : ""}>{option}</button>)}</div>
    <div className="feedback" aria-live="polite">{done ? `答對了！${def.explanation}` : wrong !== null ? "再想一下。需要時可以重看示範或打開提示。" : "先回想，再選擇。"}</div>
    {!done && <button className="quiet-button" onClick={() => { setHint(true); onAssistance(); }}>需要提示</button>}
    {hint && <p className="hint-box">{def.hint}</p>}
  </div>;
}
