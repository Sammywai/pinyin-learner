import { useEffect, useMemo, useState } from "react";
import type { ExerciseDef } from "../../types";
import { DICT } from "../../data/dict";
import { UI } from "../../data/uiStrings";
import { lookup, normalizeInput } from "../../engine/ime";
import { segment } from "../../engine/segment";
import CandidatePopup from "../CandidatePopup";

interface Props {
  def: Extract<ExerciseDef, { kind: "keypress" }>;
  onDone: () => void;
}

const ROWS = [
  ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
  ["a", "s", "d", "f", "g", "h", "j", "k", "l"],
  ["z", "x", "c", "v", "b", "n", "m"],
];

/** Guided keypress with virtual keyboard highlight. Cannot fail. */
export default function KeyPressExercise({ def, onDone }: Props) {
  const [typed, setTyped] = useState<string[]>([]);
  const [wrongFlash, setWrongFlash] = useState(false);

  const finished = useMemo(() => {
    if (def.finishOnFirstSyllable) {
      // v→ü normalize: 'lv' forms the syllable lü.
      const { segments: s, pending } = segment(normalizeInput(typed.join("")));
      return s.length > 0 && pending === "";
    }
    return typed.length >= def.sequence.length;
  }, [typed, def]);

  // No auto-advance: absolute beginners control their own pace. The done
  // button appears once the syllable is complete.

  useEffect(() => {
    if (finished) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Backspace") {
        e.preventDefault();
        setTyped((t) => t.slice(0, -1));
        return;
      }
      const expected = def.sequence[typed.length];
      if (e.key.toLowerCase() === expected) {
        e.preventDefault();
        setTyped((t) => [...t, expected]);
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        setWrongFlash(true);
        window.setTimeout(() => setWrongFlash(false), 400);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [typed, finished, def.sequence]);

  const preview = useMemo(
    () => (finished ? lookup(normalizeInput(typed.join("")), DICT, {}) : null),
    [finished, typed],
  );

  return (
    <div>
      {!finished && (
        <p className="mb-4 text-lg">
          {UI.exercises.keypressIntro.replace("{key}", String(def.sequence[typed.length] ?? ""))}
        </p>
      )}
      <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
        {ROWS.map((row, ri) => (
          <div key={ri} className="mb-2 flex justify-center gap-2 last:mb-0">
            {row.map((key) => {
              const isNext = !finished && key === def.sequence[typed.length];
              const alreadyTyped = typed.includes(key);
              return (
                <div
                  key={key}
                  className={
                    "flex h-12 w-12 items-center justify-center rounded border text-lg uppercase " +
                    (isNext
                      ? "border-blue-500 bg-blue-100 text-blue-800 ring-2 ring-blue-300 "
                      : alreadyTyped
                        ? "border-green-300 bg-green-50 text-green-700 "
                        : "border-slate-300 bg-white ")
                  }
                >
                  {key}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className={"text-xl " + (wrongFlash ? "text-red-600" : "text-slate-600")}>
        <span className="pinyin-mono text-3xl tracking-widest">
          {typed.map((k, i) => (
            <span key={i}>{k}</span>
          ))}
          {wrongFlash && " ✗"}
        </span>
      </div>
      {finished && preview && (
        <CandidatePopup result={preview} onPickChar={() => {}} onPickWord={() => {}} />
      )}
      {finished && (
        <div className="mt-3">
          <p className="mb-3 text-emerald-700">{UI.exercises.keypressDone}</p>
          <button
            onClick={onDone}
            className="rounded-lg bg-blue-600 px-6 py-2.5 text-lg text-white hover:bg-blue-700"
          >
            {UI.lesson.next}
          </button>
        </div>
      )}
    </div>
  );
}
