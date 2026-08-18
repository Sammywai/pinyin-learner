import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Dict, FullDictData, WordEntry } from "../../types";
import { OFFICE500 } from "../../data/generated/office500";
import { loadFullDict } from "../../engine/fullDict";
import TypingArea, { type Commit } from "../TypingArea";
import CommitStrip, { type CommittedItem } from "../CommitStrip";

interface Props {
  onExit: () => void;
}

const DURATION_S = 60;
const TARGET_CPM = 20; // 字/分鐘 job target

/**
 * 速度模式: 60-second sprint over the HK office 500 list, whole-word
 * commits via the full dictionary. Reports 字/分鐘 and pick accuracy vs the
 * 20 字/分鐘 job target.
 */
export default function SpeedScreen({ onExit }: Props) {
  const [data, setData] = useState<FullDictData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [idx, setIdx] = useState(0);
  const [partial, setPartial] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [flash, setFlash] = useState<"wrong" | null>(null);
  const [chars, setChars] = useState(0);
  const [firstPick, setFirstPick] = useState(0);
  const [wordsDone, setWordsDone] = useState(0);
  const [items, setItems] = useState<CommittedItem[]>([]);
  const [timeLeft, setTimeLeft] = useState(DURATION_S);
  const [finished, setFinished] = useState(false);
  const nextId = useRef(1);
  const target = OFFICE500[idx % OFFICE500.length];

  useEffect(() => {
    let alive = true;
    loadFullDict()
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(String(e)));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!running || finished) return;
    const t = window.setInterval(() => {
      setTimeLeft((s) => {
        if (s <= 1) {
          setFinished(true);
          setRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [running, finished]);

  useEffect(() => {
    if (!flash) return;
    const t = window.setTimeout(() => setFlash(null), 700);
    return () => window.clearTimeout(t);
  }, [flash]);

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
          return { word: { id: `${trad}-${pinyin}`, trad, syllables: syls, tones, gloss }, freq: score };
        }),
      );
    }
    return { charDict, wordDict };
  }, [data]);

  const onCommit = useCallback(
    (commit: Commit) => {
      if (!running || finished) return;
      const typed = commit.kind === "word" ? commit.word.word.trad : commit.kind === "char" ? commit.char : "";
      const now = partial + typed;
      if (now === target.trad) {
        setChars((c) => c + target.trad.length);
        setWordsDone((w) => w + 1);
        if (!attempted) setFirstPick((f) => f + 1);
        setItems((xs) => [
          ...xs,
          {
            id: nextId.current++,
            correct: true,
            chars: [...target.trad].map((char, i) => ({
              char,
              base: target.syllables[i],
              tone: target.tones[i],
              gloss: target.gloss,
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
        setAttempted(true);
        setFlash("wrong");
      }
    },
    [running, finished, partial, attempted, target],
  );

  const cpm = finished ? Math.round((chars / DURATION_S) * 60) : 0;
  const accuracy = wordsDone > 0 ? Math.round((firstPick / wordsDone) * 100) : 0;

  const start = () => {
    setRunning(true);
    setFinished(false);
    setTimeLeft(DURATION_S);
    setIdx(0);
    setPartial("");
    setChars(0);
    setFirstPick(0);
    setWordsDone(0);
    setItems([]);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <button onClick={onExit} className="text-sm text-slate-500 hover:text-slate-700">
          ← 返回
        </button>
        <h2 className="text-xl font-bold">速度模式</h2>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-red-700">字典載入失敗：{error}</p>}

      {finished ? (
        <div className="rounded-xl border border-blue-300 bg-blue-50 p-8 text-center">
          <h2 className="mb-2 text-2xl font-bold text-blue-800">時間到！</h2>
          <p className="mb-1 text-lg">
            速度：<span className="font-bold">{cpm} 字/分鐘</span>
          </p>
          <p className="mb-1 text-lg">
            一揀即中：<span className="font-bold">{accuracy}%</span>（{wordsDone} 詞）
          </p>
          <p className={"mb-4 text-lg font-bold " + (cpm >= TARGET_CPM && accuracy >= 90 ? "text-emerald-700" : "text-blue-800")}>
            {cpm >= TARGET_CPM && accuracy >= 90
              ? `達成目標！目標是 ${TARGET_CPM} 字/分鐘、90% 一揀即中`
              : `目標：${TARGET_CPM} 字/分鐘、90% 一揀即中，繼續練習！`}
          </p>
          <div className="flex justify-center gap-3">
            <button
              onClick={start}
              className="rounded-lg bg-blue-600 px-6 py-3 text-lg text-white hover:bg-blue-700"
            >
              再來一次
            </button>
            <button
              onClick={onExit}
              className="rounded-lg border border-blue-400 px-6 py-3 text-lg text-blue-700 hover:bg-blue-100"
            >
              完成
            </button>
          </div>
        </div>
      ) : running && dict ? (
        <>
          <div className="mb-4 flex items-center justify-between">
            <div className="text-3xl font-bold tabular-nums text-blue-800">
              ⏱ {timeLeft}
            </div>
            <div className="text-lg">
              <span className="font-bold">{wordsDone}</span> 詞 · <span className="font-bold">{chars}</span> 字
            </div>
          </div>
          <div className="mb-4 rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm">
            <p className="text-3xl font-bold">{target.trad}</p>
            <p className="mt-1 text-sm text-slate-500">{target.gloss}</p>
            {partial && (
              <p className="mt-2 text-xl text-slate-600">
                已輸入：{partial}
                <span className="ml-2 text-slate-400">（共 {target.trad.length} 字）</span>
              </p>
            )}
          </div>
          <TypingArea enabled dict={dict} allowPhrase onCommit={onCommit} flash={flash} />
          <CommitStrip items={items} />
        </>
      ) : dict ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="mb-4 text-lg">
            60 秒內盡量多打辦公室詞語。
            <br />
            目標：{TARGET_CPM} 字/分鐘，九成詞語一揀即中。
          </p>
          <button
            onClick={start}
            className="rounded-lg bg-blue-600 px-8 py-3 text-xl text-white hover:bg-blue-700"
          >
            開始
          </button>
        </div>
      ) : (
        <p className="text-slate-500">正在載入字典（約 10 MB）…</p>
      )}
    </div>
  );
}
