import { useEffect, useMemo, useRef, useState } from "react";
import type { Dict, FullDictData, WordEntry } from "../../types";
import { loadFullDict } from "../../engine/fullDict";
import { lookupWord } from "../../engine/fullLookup";
import TypingArea, { type Commit } from "../TypingArea";
import CommitStrip, { type CommittedChar, type CommittedItem } from "../CommitStrip";

interface Props {
  onExit: () => void;
}

/**
 * 自由練習: type anything with the full Traditional dictionary. Every
 * commit is annotated per-char (pinyin + tone + gloss), so the learner can
 * check exactly what they typed.
 */
export default function PlaygroundScreen({ onExit }: Props) {
  const [data, setData] = useState<FullDictData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<CommittedItem[]>([]);
  const nextId = useRef(1);

  useEffect(() => {
    let alive = true;
    loadFullDict()
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(String(e)));
    return () => {
      alive = false;
    };
  }, []);

  // FullDictData → engine Dict shape (once per load).
  const dict: Dict | null = useMemo(() => {
    if (!data) return null;
    const charDict = new Map<string, { char: string; freq: number }[]>();
    for (const [base, rows] of Object.entries(data.chars)) {
      charDict.set(
        base,
        rows.map(([char, , , freq]) => ({ char, freq: 7 - freq })),
      );
    }
    const wordDict = new Map<string, { word: WordEntry; freq: number }[]>();
    for (const [key, rows] of Object.entries(data.words)) {
      wordDict.set(
        key,
        rows.slice(0, 20).map(([trad, pinyin, gloss, score]) => {
          const syls = pinyin
            .split(" ")
            .map((s) => s.replace(/v/g, "ü").replace(/u:/g, "ü").replace(/[1-5]/g, "").toLowerCase());
          const tones = pinyin.split(" ").map((s) => {
            const m = s.match(/([1-5])$/);
            return m ? Number(m[1]) : 5;
          });
          const word: WordEntry = { id: `${trad}-${pinyin}`, trad, syllables: syls, tones, gloss };
          return { word, freq: score };
        }),
      );
    }
    return { charDict, wordDict };
  }, [data]);

  const annotate = (text: string): CommittedChar[] => {
    if (!data) return [...text].map((char) => ({ char, base: "", tone: 5, gloss: "" }));
    const b = lookupWord(data, text);
    if (b) return b.map((c) => ({ char: c.char, base: c.base, tone: c.tones[0] ?? 5, gloss: c.gloss }));
    return [...text].map((char) => ({ char, base: "", tone: 5, gloss: "" }));
  };

  const onCommit = (commit: Commit) => {
    if (commit.kind === "text") {
      setItems((xs) => [...xs, { id: nextId.current++, chars: annotate(commit.text) }]);
      return;
    }
    const text =
      commit.kind === "word" ? commit.word.word.trad : commit.char;
    setItems((xs) => [
      ...xs,
      { id: nextId.current++, chars: annotate(text) },
    ]);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <button onClick={onExit} className="text-sm text-slate-500 hover:text-slate-700">
          ← 返回
        </button>
        <h2 className="text-xl font-bold">自由練習</h2>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-red-700">字典載入失敗：{error}</p>}
      {!dict && !error && <p className="mb-4 text-slate-500">正在載入字典（約 10 MB）…</p>}

      {dict && (
        <>
          <p className="mb-3 text-sm text-slate-600">
            想打什麼就打什麼。每個字下方會顯示拼音和聲調，點字可以聽發音。
            空格揀第一個候選，Page Down 翻頁，Shift 切中英。
          </p>
          <TypingArea enabled dict={dict} allowPhrase onCommit={onCommit} />
          <CommitStrip items={items} />
          {items.length > 0 && (
            <button
              onClick={() => setItems([])}
              className="mt-4 rounded-lg border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50"
            >
              清空重打
            </button>
          )}
        </>
      )}
    </div>
  );
}
