import { useState } from "react";
import type { ExerciseDef } from "../../types";
import { speakSyllable } from "../../audio/speech";
import { UI } from "../../data/uiStrings";

interface Props {
  def: Extract<ExerciseDef, { kind: "click-match" }>;
  onDone: () => void;
}

/** Multiple choice with optional audio. Wrong picks retry in place. */
export default function ClickMatchExercise({ def, onDone }: Props) {
  const [wrongIndex, setWrongIndex] = useState<number | null>(null);
  const [done, setDone] = useState(false);

  const pick = (i: number) => {
    if (done) return;
    if (i === def.answer) {
      setDone(true);
      window.setTimeout(onDone, 800); // brief green confirmation
    } else {
      setWrongIndex(i);
      window.setTimeout(() => setWrongIndex(null), 600);
    }
  };

  return (
    <div>
      <p className="mb-4 text-xl font-medium">{def.prompt}</p>
      {def.audioKey && (
        <button
          onClick={() => speakSyllable(def.audioKey!, def.audioTone ?? 0)}
          className="mb-4 rounded-full border border-slate-300 px-4 py-2 hover:bg-slate-50"
        >
          🔊 播放讀音
        </button>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {def.options.map((option, i) => (
          <button
            key={option}
            onClick={() => pick(i)}
            className={
              "rounded-lg border-2 p-4 text-2xl " +
              (done && i === def.answer
                ? "border-green-500 bg-green-50 "
                : wrongIndex === i
                  ? "border-red-400 bg-red-50 "
                  : "border-slate-300 bg-white hover:bg-blue-50 ")
            }
          >
            {option}
          </button>
        ))}
      </div>
      {done && <p className="mt-3 text-emerald-700">{UI.exercises.clickMatchCorrect}</p>}
      {wrongIndex !== null && <p className="mt-3 text-red-600">{UI.exercises.clickMatchWrong}</p>}
    </div>
  );
}
