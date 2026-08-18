import { useCallback, useEffect, useState } from "react";
import type { CharBreakdown, FullDictData, WordHit } from "../../types";
import { loadFullDict } from "../../engine/fullDict";
import { lookupByPinyin, lookupWord } from "../../engine/fullLookup";
import { speakSyllable } from "../../audio/speech";

interface Props {
  onExit: () => void;
}

/**
 * 查字典: type/paste any Traditional word → per-char pinyin + tone +
 * initial/final + gloss + audio; reverse lookup pinyin → words.
 */
export default function LookupScreen({ onExit }: Props) {
  const [dict, setDict] = useState<FullDictData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [wordInput, setWordInput] = useState("");
  const [pinyinInput, setPinyinInput] = useState("");
  const [breakdown, setBreakdown] = useState<CharBreakdown[] | null>(null);
  const [hits, setHits] = useState<WordHit[]>([]);

  useEffect(() => {
    let alive = true;
    loadFullDict()
      .then((d) => alive && setDict(d))
      .catch((e) => alive && setError(String(e)));
    return () => {
      alive = false;
    };
  }, []);

  const doLookup = useCallback(
    (word: string) => {
      if (!dict) return;
      const b = lookupWord(dict, word.trim());
      setBreakdown(b);
    },
    [dict],
  );

  const doReverse = useCallback(
    (pinyin: string) => {
      if (!dict) return;
      setHits(lookupByPinyin(dict, pinyin.trim()));
    },
    [dict],
  );

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <button onClick={onExit} className="text-sm text-slate-500 hover:text-slate-700">
          ← 返回
        </button>
        <h2 className="text-xl font-bold">查字典</h2>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-red-700">字典載入失敗：{error}</p>}
      {!dict && !error && <p className="mb-4 text-slate-500">正在載入字典（約 10 MB）…</p>}

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <label className="mb-1 block text-sm font-medium text-slate-700">
          查字詞（輸入或貼上繁體字）
        </label>
        <div className="flex gap-2">
          <input
            value={wordInput}
            onChange={(e) => setWordInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && doLookup(wordInput)}
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xl"
            placeholder="例如：香港"
          />
          <button
            onClick={() => doLookup(wordInput)}
            className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
          >
            查
          </button>
        </div>

        {breakdown === null && wordInput.trim() !== "" && (
          <p className="mt-2 text-sm text-slate-400">按「查」或 Enter</p>
        )}
        {breakdown && breakdown.length === 0 && (
          <p className="mt-3 text-red-600">找不到「{wordInput}」</p>
        )}
        {breakdown && breakdown.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {breakdown.map((b, i) => (
              <div key={i} className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                <button
                  onClick={() => speakSyllable(b.base, b.tones[0] ?? 5)}
                  className="text-3xl hover:text-blue-600"
                >
                  {b.char}
                </button>
                <div className="pinyin-mono text-lg text-blue-800">{b.display}</div>
                <div className="mt-1 text-xs text-slate-600">
                  聲母：{b.initial || "—"} · 韻母：{b.final}
                </div>
                <div className="text-xs text-slate-600">
                  聲調：{b.tones.join("/")}
                  {b.gloss && <div className="mt-1 max-w-40">{b.gloss}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <label className="mb-1 block text-sm font-medium text-slate-700">
          拼音搵字（打拼音搵詞語，例如 ni3 hao3 或 nihao）
        </label>
        <div className="flex gap-2">
          <input
            value={pinyinInput}
            onChange={(e) => setPinyinInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && doReverse(pinyinInput)}
            className="pinyin-mono min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-lg"
            placeholder="ni3 hao3"
          />
          <button
            onClick={() => doReverse(pinyinInput)}
            className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
          >
            搵
          </button>
        </div>
        {hits.length > 0 && (
          <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
            {hits.map((h) => (
              <div
                key={h.trad + h.pinyin}
                className="flex items-center justify-between rounded-lg border border-slate-200 p-2"
              >
                <div>
                  <span className="text-xl">{h.trad}</span>
                  <span className="pinyin-mono ml-2 text-sm text-slate-500">{h.pinyin}</span>
                  <div className="text-xs text-slate-600">{h.gloss}</div>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => speakSyllable(h.pinyin.replace(/[1-5 ]/g, ""))}
                    className="rounded-full border border-slate-300 px-2 py-1 text-sm hover:bg-slate-50"
                  >
                    🔊
                  </button>
                  <button
                    onClick={() => {
                      setWordInput(h.trad);
                      doLookup(h.trad);
                    }}
                    className="rounded-full border border-blue-300 px-2 py-1 text-sm text-blue-700 hover:bg-blue-50"
                  >
                    查
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
