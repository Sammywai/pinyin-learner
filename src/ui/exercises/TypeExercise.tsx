import { useCallback, useEffect, useMemo, useState } from "react";
import type { ExerciseDef } from "../../types";
import { UI } from "../../data/uiStrings";
import { syllableDisplay } from "../../data/tonemarks";
import TypingArea, { type Commit } from "../TypingArea";
import TargetDisplay from "../TargetDisplay";
import ExerciseCompletion from "./ExerciseCompletion";

interface Props {
  def: Extract<ExerciseDef, { kind: "type-chars" }>;
  onDone: (stats: {
    errors: number;
    chars: number;
    firstPick: number;
    keystrokes: number;
  }) => void;
  onAssistance?: () => void;
}

/**
 * The core drill: type pinyin → pick candidate. Per-char by default;
 * allowPhrase enables committing a whole word via phrase candidate.
 */
export default function TypeExercise({ def, onDone, onAssistance }: Props) {
  const [idx, setIdx] = useState(0);
  const [attempted, setAttempted] = useState(false); // picked wrong this item?
  const [wrongSlot, setWrongSlot] = useState(false); // yellow flash on target slot
  const [flash, setFlash] = useState<"wrong" | null>(null); // red flash on buffer
  const [msg, setMsg] = useState<"wrongPinyin" | "wrongChar" | null>(null);
  const [stats, setStats] = useState({ errors: 0, chars: 0, firstPick: 0, keystrokes: 0 });
  const [hint, setHint] = useState(false);
  const [buffer, setBuffer] = useState("");

  const items = def.items;
  const current = items[idx];

  const finish = useCallback(() => {
    onDone(stats);
  }, [onDone, stats]);

  useEffect(() => {
    if (idx >= items.length) {
      const t = window.setTimeout(finish, 700);
      return () => window.clearTimeout(t);
    }
  }, [idx, items.length, finish]);

  useEffect(() => {
    if (!wrongSlot) return;
    const t = window.setTimeout(() => setWrongSlot(false), 700);
    return () => window.clearTimeout(t);
  }, [wrongSlot]);

  useEffect(() => {
    if (!flash) return;
    const t = window.setTimeout(() => setFlash(null), 700);
    return () => window.clearTimeout(t);
  }, [flash]);

  const onCommit = useCallback(
    (commit: Commit) => {
      if (idx >= items.length) return;
      const current = items[idx];
      if (commit.kind === "char") {
        if (commit.syllable === current.syllable && commit.char === current.char) {
          setStats((s) => ({
            ...s,
            chars: s.chars + 1,
            firstPick: s.firstPick + (attempted ? 0 : 1),
          }));
          setAttempted(false);
          setMsg(null);
          setHint(false);
          setIdx((i) => i + 1);
        } else if (commit.syllable === current.syllable) {
          // right letters, wrong homophone pick
          setAttempted(true);
          setStats((s) => ({ ...s, errors: s.errors + 1 }));
          setWrongSlot(true);
          setMsg("wrongChar");
        } else {
          // wrong letters: candidates come from a different syllable
          setAttempted(true);
          setStats((s) => ({ ...s, errors: s.errors + 1 }));
          setFlash("wrong");
          setMsg("wrongPinyin");
        }
        return;
      }
      if (commit.kind === "text") {
        // EN-mode or punctuation text: not a candidate pick, count as miss.
        setAttempted(true);
        setStats((s) => ({ ...s, errors: s.errors + 1 }));
        setFlash("wrong");
        setMsg("wrongPinyin");
        return;
      }
      // word commit: covers a run of remaining target chars
      const remaining = items.slice(idx).map((i) => i.char).join("");
      const wordTrad = commit.word.word.trad;
      if (remaining.startsWith(wordTrad)) {
        const covered = wordTrad.length;
        setStats((s) => ({
          ...s,
          chars: s.chars + covered,
          firstPick: s.firstPick + (attempted ? 0 : covered),
        }));
        setAttempted(false);
        setMsg(null);
        setHint(false);
        setIdx((i) => i + covered);
      } else {
        setAttempted(true);
        setStats((s) => ({ ...s, errors: s.errors + 1 }));
        setFlash("wrong");
        setMsg("wrongPinyin");
      }
    },
    [idx, items, attempted],
  );

  const slots = useMemo(() => {
    if (idx >= items.length) return [];
    return [
      {
        char: current.char,
        status: (wrongSlot ? "wrong" : "pending") as "wrong" | "pending",
      },
    ];
  }, [current, idx, items.length, wrongSlot]);

  if (idx >= items.length) {
    return <ExerciseCompletion kind="characters" items={items.map((item) => ({ char: item.char, code: item.syllable.replace(/ü/g, "v") }))} errors={stats.errors} />;
  }

  return (
    <div>
      {def.intro && <p className="mb-4 text-lg">{def.intro}</p>}
      <div className="mb-2 flex items-end justify-between">
        <div className="text-sm text-slate-500">
          字 {idx + 1} / {items.length}
        </div>
        <div className="exercise-progress-dots">
          {items.map((_, i) => (
            <div
              key={i}
              className={
                "h-2 w-2 rounded-full " +
                (i < idx ? "bg-green-500 " : i === idx ? "bg-blue-500 " : "bg-slate-300 ")
              }
            />
          ))}
        </div>
      </div>
      <TargetDisplay slots={slots} />
      {current.gloss && (
        <p className="mt-2 text-sm text-slate-600">
          {current.gloss && <span>意思：{current.gloss}</span>}
        </p>
      )}
      {def.allowPhrase && current.word && <p className="phrase-target">詞語目標：<strong>{current.word}</strong></p>}
      {(def.support === "guided" || hint) && <div className="typing-guide">
        <span>讀音 <strong className="pinyin-mono">{current.reading ?? syllableDisplay(current.syllable, current.tone ?? 0)}</strong></span>
        <div>鍵盤輸入：{[...current.syllable.replace(/ü/g, "v")].map((key, i) => <kbd key={i} className={i === buffer.length ? "key-next" : ""}>{key}</kbd>)}</div>
        <p>按順序輸入，再揀選「{current.char}」。</p>
      </div>}
      {def.support === "independent" && !hint && <button className="quiet-button" onClick={() => { setHint(true); onAssistance?.(); }}>需要提示</button>}
      {def.allowPhrase && (
        <p className="mt-2 text-sm text-emerald-700">{UI.typing.phraseShortcut}</p>
      )}
      {current.forcePage2 && (
        <p className="mt-2 text-sm font-medium text-blue-700">{UI.typing.pageHint}</p>
      )}
      <div className="mt-4">
        <TypingArea
          enabled
          allowPhrase={def.allowPhrase}
          markChar={def.markCorrectChar || hint ? current.char : undefined}
          forcePage2={current.forcePage2 ? { syllable: current.syllable, char: current.char } : undefined}
          onCommit={onCommit}
          flash={flash}
          onKeystroke={() => setStats((s) => ({ ...s, keystrokes: s.keystrokes + 1 }))}
          onBufferChange={setBuffer}
        />
      </div>
      {msg && (
        <p className={"mt-2 font-medium " + (msg === "wrongPinyin" ? "text-red-600" : "text-yellow-600")}>
          {msg === "wrongPinyin" ? UI.typing.wrongPinyin : UI.typing.wrongChar}
        </p>
      )}
    </div>
  );
}
