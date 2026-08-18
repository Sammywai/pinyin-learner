import { useEffect, useRef, useState } from "react";
import { VOCAB } from "../../data/vocab";
import { speakSyllable } from "../../audio/speech";
import TypingArea, { type Commit } from "../TypingArea";
import CommitStrip, { type CommittedItem } from "../CommitStrip";

interface Props {
  onExit: () => void;
}

const ROUND_WORDS = 10;

/**
 * 聽寫: gloss + audio → type the word. Audio optional (button), gloss always
 * shown, so the drill is completable with sound off. Curated dict keeps
 * grading deterministic. Word must be typed as a whole-word commit.
 */
export default function DictationScreen({ onExit }: Props) {
  const words = VOCAB.slice(0, ROUND_WORDS);
  const [idx, setIdx] = useState(0);
  const [partial, setPartial] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [flash, setFlash] = useState<"wrong" | null>(null);
  const [items, setItems] = useState<CommittedItem[]>([]);
  const [errors, setErrors] = useState(0);
  const nextId = useRef(1);
  const target = words[idx];

  useEffect(() => {
    if (!flash) return;
    const t = window.setTimeout(() => setFlash(null), 700);
    return () => window.clearTimeout(t);
  }, [flash]);

  const onCommit = (commit: Commit) => {
    if (idx >= words.length) return;
    const typed = commit.kind === "word" ? commit.word.word.trad : commit.kind === "char" ? commit.char : "";
    const now = partial + typed;
    if (now === target.trad) {
      setItems((xs) => [
        ...xs,
        {
          id: nextId.current++,
          correct: true,
          chars: [...target.trad].map((char, i) => ({
            char,
            base: target.syllables[i],
            tone: target.tones[i],
            gloss: target.charGloss?.[i] ?? target.gloss,
          })),
        },
      ]);
      setPartial("");
      setAttempted(false);
      setIdx((i) => i + 1);
    } else if (target.trad.startsWith(now)) {
      setPartial(now);
      setAttempted(true);
    } else {
      setErrors((e) => e + 1);
      setAttempted(true);
      setFlash("wrong");
    }
  };

  const done = idx >= words.length;

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <button onClick={onExit} className="text-sm text-slate-500 hover:text-slate-700">
          ← 返回
        </button>
        <h2 className="text-xl font-bold">聽寫</h2>
      </div>

      {!done && (
        <>
          <div className="mb-4 rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm">
            <p className="mb-2 text-sm text-slate-500">
              詞語 {idx + 1} / {words.length} — 看意思，打拼音
            </p>
            <p className="text-2xl font-bold text-slate-800">{target.gloss}</p>
            <button
              onClick={() =>
                target.syllables.forEach((s, i) => speakSyllable(s, target.tones[i]))
              }
              className="mt-3 rounded-full border border-slate-300 px-4 py-1.5 text-sm hover:bg-slate-50"
            >
              🔊 播放讀音
            </button>
            {partial && (
              <p className="mt-3 text-xl">
                已輸入：<span className="font-bold">{partial}</span>
                <span className="ml-2 text-slate-400">（共 {target.trad.length} 字）</span>
              </p>
            )}
          </div>
          <TypingArea enabled allowPhrase onCommit={onCommit} flash={flash} />
          {attempted && !flash && (
            <p className="mt-2 text-sm text-slate-500">不對？試多次，或者逐個字慢慢打</p>
          )}
        </>
      )}

      {done && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-8 text-center">
          <h2 className="mb-2 text-2xl font-bold text-emerald-800">聽寫完成！</h2>
          <p className="mb-4 text-emerald-700">
            詞語：{words.length} · 出錯：{errors} 次
          </p>
          <button
            onClick={onExit}
            className="rounded-lg bg-emerald-600 px-6 py-3 text-lg text-white hover:bg-emerald-700"
          >
            完成
          </button>
        </div>
      )}

      <CommitStrip items={items} />
      {items.length > 0 && !done && (
        <p className="mt-3 text-xs text-slate-400">點已輸入的字可以聽讀音</p>
      )}
    </div>
  );
}
