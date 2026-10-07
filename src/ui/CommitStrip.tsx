import { syllableDisplay } from "../data/tonemarks";
import { speakText } from "../audio/speech";

export interface CommittedChar {
  char: string;
  base: string; // toneless pinyin
  tone: number;
  gloss: string;
}

export interface CommittedItem {
  id: number;
  chars: CommittedChar[];
  correct?: boolean; // graded modes; undefined = free typing
}

/**
 * The committed text strip: every typed character shows its pinyin + tone
 * underneath, gloss on the side, audio on tap — the learner always knows
 * exactly what each typed character is.
 */
export default function CommitStrip({ items }: { items: CommittedItem[] }) {
  if (items.length === 0) return null;
  return (
    <div className="commit-strip" aria-label="已輸入的文字" aria-live="polite">
      {items.map((item) => (
        <div
          key={item.id}
          data-chars={item.chars.map((c) => c.char).join("")}
          className={
            "commit-item rounded-lg border p-2 " +
            (item.correct === undefined
              ? "border-slate-200 bg-white"
              : item.correct
                ? "border-green-300 bg-green-50"
                : "border-red-300 bg-red-50")
          }
        >
          <div className="flex">
            {item.chars.map((c, i) => (
              <div key={i} className="flex flex-col items-center">
                <button
                  onClick={() => speakText(c.char)}
                  title={`${c.base} — ${c.gloss}`}
                  className="text-2xl leading-tight hover:text-blue-600"
                >
                  {c.char}
                </button>
                <span className="pinyin-mono text-xs text-slate-500">
                  {syllableDisplay(c.base, c.tone)}
                </span>
              </div>
            ))}
          </div>
          {item.chars.some((c) => c.gloss) && (
            <div className="mt-1 max-w-40 text-xs text-slate-600">
              {item.chars.map((c) => c.gloss).join(" / ")}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
