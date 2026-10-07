import { useState } from "react";
import type { ExerciseDef } from "../../types";
import { LetterTile } from "../PinyinBoard";

type Def = Extract<ExerciseDef, { kind: "assemble-syllable" }>;
export default function AssembleExercise({ def, onDone, onAssistance }: { def: Def; onDone: (result: { errors: number }) => void; onAssistance: () => void }) {
  const [done, setDone] = useState(false);
  const [wrong, setWrong] = useState<string | null>(null);
  const [hint, setHint] = useState(false);
  const [errors, setErrors] = useState(0);
  const expected = def.example.parts[def.missing].text;
  const pick = (value: string) => {
    if (done) return;
    if (value === expected) { setDone(true); setWrong(null); onDone({ errors }); }
    else { setErrors((n) => n + 1); setWrong(value); }
  };
  return <div>
    <span className="eyebrow">{def.support === "guided" ? "跟著拼一拼" : "把已學零件連起來"}</span>
    <h2 className="activity-title">補上缺少的一塊，拼出「{def.example.char}」</h2>
    <div className="assembly-line exercise-assembly">{def.example.parts.map((part, i) => <div className="assembly-part" key={i}>
      {i > 0 && <span className="math-symbol">+</span>}<LetterTile part={part} neutral={def.support === "independent" && !done} blank={i === def.missing && !done} />
    </div>)}<span className="math-symbol">→</span><span className="assembly-target">{done || def.support === "guided" ? def.example.code : def.example.char}</span></div>
    <div className="answer-options">{def.options.map((option) => <button key={option} data-answer-option={option} disabled={done} className={done && option === expected ? "correct" : wrong === option ? "wrong" : ""} onClick={() => pick(option)}>{option}</button>)}</div>
    <div className="feedback" aria-live="polite">{done ? `答對了！${def.explanation}` : wrong ? "這塊不合適。想想剛才的例子，再試一次。" : "選擇一塊填進空位。"}</div>
    {!done && <button className="quiet-button" onClick={() => { setHint(true); if (def.support === "independent") onAssistance(); }}>需要提示</button>}
    {(hint || def.support === "guided") && <p className="hint-box">{def.hint}</p>}
  </div>;
}
