import { useEffect, useMemo, useRef, useState } from "react";
import type { ExerciseDef } from "../../types";
import { DICT } from "../../data/dict";
import { lookup, normalizeInput } from "../../engine/ime";

const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
export default function KeyPressExercise({ def, onDone }: { def: Extract<ExerciseDef, { kind: "keypress" }>; onDone: () => void }) {
  const [typed, setTyped] = useState<string[]>([]);
  const [wrong, setWrong] = useState(false);
  const [pressed, setPressed] = useState<{ key: string; id: number } | null>(null);
  const pressId = useRef(0);
  const reported = useRef(false);
  const finished = typed.length === def.sequence.length;
  const press = (key: string) => {
    if (finished) return;
    setPressed({ key, id: ++pressId.current });
    if (key === "Backspace") { setTyped((t) => t.slice(0, -1)); setWrong(false); }
    else if (key === def.sequence[typed.length]) { setTyped((t) => [...t, key]); setWrong(false); }
    else setWrong(true);
  };
  useEffect(() => {
    if (!pressed) return;
    const timer = window.setTimeout(() => setPressed(null), 220);
    return () => window.clearTimeout(timer);
  }, [pressed]);
  useEffect(() => { if (finished && !reported.current) { reported.current = true; onDone(); } }, [finished, onDone]);
  useEffect(() => {
    if (finished) return;
    const listener = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('.lesson-layout[data-paused="true"]')) return;
      if (/^[a-z']$/i.test(e.key) || e.key === "Backspace") { e.preventDefault(); press(e.key === "Backspace" ? e.key : e.key.toLowerCase()); }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [typed, finished, def.sequence]);
  const result = useMemo(() => finished ? lookup(normalizeInput(typed.join("")), DICT, {}) : null, [finished, typed]);
  return <div>
    <span className="eyebrow">跟著做 · 鍵盤或點擊都可以</span><h2 className="activity-title">{def.intro}</h2>
    <div className="key-sequence">{def.sequence.map((key, i) => <span key={i} className={i < typed.length ? "key-done" : i === typed.length ? "key-next" : ""}>{key}</span>)}</div>
    <div className="virtual-keyboard">{ROWS.map((row) => <div key={row} className="keyboard-row">{[...row].map((key) => <button key={key} data-key={key} data-pressed={pressed?.key === key} disabled={finished} onClick={() => press(key)} className={key === def.sequence[typed.length] ? "key-next" : typed.includes(key) ? "key-done" : ""} aria-label={`按 ${key} 鍵`}><span key={pressed?.key === key ? pressed.id : "rest"} className={pressed?.key === key ? "key-strike" : undefined}>{key.toUpperCase()}</span></button>)}</div>)}
      <div className="keyboard-row"><button data-key="'" data-pressed={pressed?.key === "'"} disabled={finished} onClick={() => press("'")} aria-label="按一撇鍵">'</button><button data-key="Backspace" data-pressed={pressed?.key === "Backspace"} disabled={finished} onClick={() => press("Backspace")} className="wide-key">Backspace</button></div>
    </div>
    <div className="feedback" aria-live="polite">{finished ? "完成！拼音已輸入。看完候選例子後，按下一節繼續。" : wrong ? `這次先按 ${def.sequence[typed.length]}。不用趕，再試一次。` : `下一個鍵：${def.sequence[typed.length]}`}</div>
    {result?.groups[0] && <div className="readonly-candidates" aria-label="候選字示範">{result.groups[0].candidates.map((c, i) => <span key={c.char}><small>{i + 1}</small>{c.char}</span>)}</div>}
  </div>;
}
