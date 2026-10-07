import { useCallback, useEffect, useRef, useState } from "react";
import type { ExerciseDef, SentencePart } from "../../types";
import { VOCAB } from "../../data/vocab";
import { UI } from "../../data/uiStrings";
import TypingArea, { type Commit } from "../TypingArea";
import ExerciseCompletion from "./ExerciseCompletion";

interface Props {
  def: Extract<ExerciseDef, { kind: "sentence" }>;
  onDone: (stats: { errors: number; chars: number; firstPick: number; keystrokes: number }) => void;
  onAssistance?: () => void;
}

/** Expected committed string of a part (for grading). */
function partText(part: SentencePart): string {
  if (part.kind === "word") return VOCAB.find((w) => w.id === part.wordId)?.trad ?? "";
  if (part.kind === "char") return part.char;
  return part.text;
}

const isPunct = (t: string) => /^[，。！？；：、]$/.test(t);

/**
 * Sentence typing: word/char parts via pinyin, punctuation parts via the
 * punctuation keys (CN commits top candidate first), English runs via the
 * EN/中 toggle (Shift). Each part must match exactly; wrong commits retry.
 */
export default function SentenceExercise({ def, onDone, onAssistance }: Props) {
  const [idx, setIdx] = useState(0);
  const [flash, setFlash] = useState<"wrong" | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const stats = useRef({ errors: 0, chars: 0, firstPick: 0, keystrokes: 0 });
  const attempted = useRef(false);

  const parts = def.parts;
  const current = parts[idx];

  const finish = useCallback(() => {
    onDone(stats.current);
  }, [onDone]);

  useEffect(() => {
    if (idx >= parts.length) {
      const t = window.setTimeout(finish, 700);
      return () => window.clearTimeout(t);
    }
  }, [idx, parts.length, finish]);

  useEffect(() => {
    if (!flash) return;
    const t = window.setTimeout(() => setFlash(null), 700);
    return () => window.clearTimeout(t);
  }, [flash]);

  const onCommit = useCallback(
    (commit: Commit) => {
      if (idx >= parts.length) return;
      const part = parts[idx];
      const expected = partText(part);
      let ok = false;
      let advance = 1;

      if (part.kind === "word") {
        ok = commit.kind === "word" && commit.word.word.trad === expected;
        if (ok) stats.current.chars += expected.length;
      } else if (part.kind === "char") {
        ok =
          commit.kind === "char" &&
          commit.char === part.char &&
          commit.syllable === part.pinyin;
        if (ok) stats.current.chars += 1;
      } else {
        // text part: literal text, or the punctuation that rides a commit
        ok =
          (commit.kind === "text" && commit.text === expected) ||
          (commit.kind !== "text" && commit.punct === expected);
        if (ok && !isPunct(expected)) stats.current.chars += expected.length;
      }

      // A commit carrying punctuation also fulfils a following punct part.
      if (ok && commit.kind !== "text" && commit.punct) {
        const next = parts[idx + 1];
        if (next && next.kind === "text" && next.text === commit.punct) advance = 2;
        else ok = false; // stray punctuation: reject the whole commit
      }

      if (ok) {
        if (!attempted.current) stats.current.firstPick += 1;
        attempted.current = false;
        setMsg(null);
        setIdx((i) => i + advance);
      } else {
        attempted.current = true;
        stats.current.errors += 1;
        setFlash("wrong");
        setMsg(part.kind === "text" ? "文字不對，試多一次" : UI.typing.wrongChar);
      }
    },
    [idx, parts],
  );

  if (idx >= parts.length) {
    return <ExerciseCompletion kind="sentence" text={parts.map(partText).join("")} parts={parts.length} errors={stats.current.errors} />;
  }

  const hint =
    current.kind === "text" && !isPunct(current.text)
      ? "🔤 英文模式：按 Shift 切換，打完按 Enter"
      : current.kind === "text"
        ? "按對應的標點鍵"
        : undefined;

  return (
    <div>
      <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-2xl leading-loose">
        {parts.map((p, i) => (
          <span
            key={i}
            className={
              "rounded px-1 " +
              (i < idx
                ? "text-slate-400"
                : i === idx
                  ? "bg-yellow-100 text-yellow-800 ring-1 ring-yellow-400"
                  : "text-slate-300")
            }
          >
            {partText(p)}
          </span>
        ))}
      </div>
      {hint && (def.support === "guided" || showHint) && <p className="mb-3 text-sm font-medium text-indigo-700">{hint}</p>}
      {def.support === "independent" && !showHint && <button className="quiet-button" onClick={() => { setShowHint(true); onAssistance?.(); }}>需要提示</button>}
      {(def.support === "guided" || showHint) && <p className="hint-box">{def.hint}</p>}
      {!hint && (
        <p className="mb-3 text-sm text-slate-600">
          第 {idx + 1} / {parts.length} 部分
        </p>
      )}
      <TypingArea
        enabled
        allowPhrase
        onCommit={onCommit}
        flash={flash}
        onKeystroke={() => {
          stats.current.keystrokes += 1;
        }}
      />
      {msg && <p className="mt-2 font-medium text-red-600">{msg}</p>}
    </div>
  );
}
