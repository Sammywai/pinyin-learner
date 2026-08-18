import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Dict, FullDictData, WordEntry } from "../../types";
import { OFFICE500 } from "../../data/generated/office500";
import { loadFullDict } from "../../engine/fullDict";
import TypingArea, { type Commit } from "../TypingArea";
import CommitStrip, { type CommittedItem } from "../CommitStrip";

interface Props {
  onExit: () => void;
}

const TARGET_CPM = 20;
const TARGET_ACC = 90;
const ROUND_S = 60;
const ROUNDS = 3;
const MASTERY_KEY = "pinyin-learner:mastery";

// Deterministic 10-item quizzes over the drill set.
// tone quiz: char → correct toned pinyin + 3 distractors
const TONE_QUIZ = [
  { char: "好", answer: "hǎo", options: ["hǎo", "háo", "hào", "hái"] },
  { char: "工", answer: "gōng", options: ["gōng", "gòng", "góng", "gāng"] },
  { char: "作", answer: "zuò", options: ["zuò", "zuō", "zuó", "zhòu"] },
  { char: "會", answer: "huì", options: ["huì", "huí", "huī", "hài"] },
  { char: "電", answer: "diàn", options: ["diàn", "diān", "dián", "dàn"] },
  { char: "話", answer: "huà", options: ["huà", "huā", "huá", "fà"] },
  { char: "文", answer: "wén", options: ["wén", "wèn", "wēn", "wán"] },
  { char: "件", answer: "jiàn", options: ["jiàn", "jiān", "jiǎn", "qiàn"] },
  { char: "香", answer: "xiāng", options: ["xiāng", "xiáng", "xiǎng", "shāng"] },
  { char: "港", answer: "gǎng", options: ["gǎng", "gāng", "gàng", "gǎn"] },
];
// meaning quiz: gloss → correct drill word + 3 drill-word distractors
const MEANING_QUIZ = [
  { gloss: "meeting", answer: "會議", options: ["會議", "開會", "工作", "報告"] },
  { gloss: "invoice", answer: "發票", options: ["發票", "收據", "訂單", "帳單"] },
  { gloss: "colleague", answer: "同事", options: ["同事", "客戶", "老闆", "員工"] },
  { gloss: "contract", answer: "合約", options: ["合約", "訂單", "條款", "報價"] },
  { gloss: "salary", answer: "薪金", options: ["薪金", "花紅", "佣金", "人工"] },
  { gloss: "bank", answer: "銀行", options: ["銀行", "戶口", "存款", "貸款"] },
  { gloss: "email", answer: "電郵", options: ["電郵", "電話", "電腦", "郵件"] },
  { gloss: "company", answer: "公司", options: ["公司", "辦公室", "企業", "部門"] },
  { gloss: "report", answer: "報告", options: ["報告", "報表", "通告", "記錄"] },
  { gloss: "to take leave", answer: "請假", options: ["請假", "放假", "病假", "年假"] },
];

type Stage =
  | { kind: "intro" }
  | { kind: "round"; round: number } // 1..ROUNDS
  | { kind: "between"; round: number; result: RoundResult }
  | { kind: "tone" }
  | { kind: "meaning" }
  | { kind: "result" };

interface RoundResult {
  cpm: number;
  accuracy: number;
  words: number;
  chars: number;
}

/**
 * 掌握測試: the formal check that a learner hits the job target
 * (≥20 字/分鐘, ≥90% first-pick over the HK office 500 list) plus a
 * pinyin/tone quiz and a meaning quiz over the 20 drill words. Results are
 * stored locally and shown as a copyable summary for the pilot observer.
 */
export default function MasteryScreen({ onExit }: Props) {
  const [data, setData] = useState<FullDictData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>({ kind: "intro" });
  const [timeLeft, setTimeLeft] = useState(ROUND_S);
  const [idx, setIdx] = useState(0);
  const [partial, setPartial] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [flash, setFlash] = useState<"wrong" | null>(null);
  const [chars, setChars] = useState(0);
  const [firstPick, setFirstPick] = useState(0);
  const [wordsDone, setWordsDone] = useState(0);
  const [items, setItems] = useState<CommittedItem[]>([]);
  const [rounds, setRounds] = useState<RoundResult[]>([]);
  const [toneScore, setToneScore] = useState<number | null>(null);
  const [meaningScore, setMeaningScore] = useState<number | null>(null);
  const [quizIdx, setQuizIdx] = useState(0);
  const [saved, setSaved] = useState(false);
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
    if (stage.kind !== "round") return;
    const t = window.setInterval(() => setTimeLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(t);
  }, [stage]);

  // Round over: capture result, show the between-stage.
  useEffect(() => {
    if (stage.kind !== "round" || timeLeft > 0) return;
    const cpm = Math.round((chars / ROUND_S) * 60);
    const accuracy = wordsDone > 0 ? Math.round((firstPick / wordsDone) * 100) : 0;
    const r: RoundResult = { cpm, accuracy, words: wordsDone, chars };
    setRounds((rs) => [...rs, r]);
    setStage({ kind: "between", round: stage.round, result: r });
  }, [stage, timeLeft, chars, wordsDone, firstPick]);

  useEffect(() => {
    if (!flash) return;
    const t = window.setTimeout(() => setFlash(null), 700);
    return () => window.clearTimeout(t);
  }, [flash]);

  const startRound = () => {
    setIdx(0);
    setPartial("");
    setAttempted(false);
    setChars(0);
    setFirstPick(0);
    setWordsDone(0);
    setItems([]);
    setTimeLeft(ROUND_S);
    setStage({ kind: "round", round: rounds.length + 1 });
  };

  const dict: Dict | null = useMemo(() => {
    if (!data) return null;
    const charDict = new Map<string, { char: string; freq: number }[]>();
    for (const [base, rows] of Object.entries(data.chars)) {
      charDict.set(base, rows.map(([char, , , freq]) => ({ char, freq: 7 - freq })));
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
      if (stage.kind !== "round") return;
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
    [stage, partial, attempted, target],
  );

  const best = rounds.reduce<RoundResult | null>(
    (b, r) => (b === null || r.cpm > b.cpm ? r : b),
    null,
  );
  const passed =
    best !== null && best.cpm >= TARGET_CPM && best.accuracy >= TARGET_ACC && (toneScore ?? 0) >= 8 && (meaningScore ?? 0) >= 8;

  const summary = () => {
    const lines = [
      `掌握測試 ${new Date().toLocaleDateString("zh-HK")} ${new Date().toLocaleTimeString("zh-HK")}`,
      ...rounds.map((r, i) => `第${i + 1}輪：${r.cpm} 字/分鐘，一揀即中 ${r.accuracy}%（${r.words} 詞）`),
      `聲調測驗：${toneScore}/10`,
      `意思測驗：${meaningScore}/10`,
      `目標：≥${TARGET_CPM} 字/分鐘、≥${TARGET_ACC}% 一揀即中、每測驗 ≥8/10 → ${passed ? "PASS" : "FAIL"}`,
    ];
    return lines.join("\n");
  };

  useEffect(() => {
    if (stage.kind === "result" && !saved && toneScore !== null && meaningScore !== null && rounds.length >= ROUNDS) {
      try {
        localStorage.setItem(
          MASTERY_KEY,
          JSON.stringify({ date: new Date().toISOString(), rounds, toneScore, meaningScore, passed }),
        );
      } catch {
        /* storage best-effort */
      }
      setSaved(true);
    }
  }, [stage, saved, toneScore, meaningScore, rounds, passed]);

  const toneItem = TONE_QUIZ[quizIdx];
  const meaningItem = MEANING_QUIZ[quizIdx];

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <button onClick={onExit} className="text-sm text-slate-500 hover:text-slate-700">
          ← 返回
        </button>
        <h2 className="text-xl font-bold">掌握測試</h2>
      </div>

      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-red-700">字典載入失敗：{error}</p>}

      {stage.kind === "intro" && (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="mb-4 text-lg">
            正式測試：{ROUNDS} 輪速度打字（每輪 {ROUND_S} 秒），再考聲調和意思。
          </p>
          <p className="mb-1 text-sm text-slate-600">速度目標：{TARGET_CPM} 字/分鐘，一揀即中 ≥{TARGET_ACC}%</p>
          <p className="mb-4 text-sm text-slate-600">聲調測驗和意思測驗：各 10 題，目標 8/10</p>
          <button
            onClick={startRound}
            className="rounded-lg bg-blue-600 px-8 py-3 text-xl text-white hover:bg-blue-700"
          >
            開始測試
          </button>
        </div>
      )}

      {stage.kind === "between" && (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h2 className="mb-2 text-xl font-bold">第 {stage.round} 輪完成</h2>
          <p className="mb-1">
            速度：<span className="font-bold">{stage.result.cpm} 字/分鐘</span>
          </p>
          <p className="mb-3">
            一揀即中：<span className="font-bold">{stage.result.accuracy}%</span>（{stage.result.words} 詞）
          </p>
          <button
            onClick={() => {
              setQuizIdx(0);
              if (stage.round >= ROUNDS) setStage({ kind: "tone" });
              else startRound();
            }}
            className="rounded-lg bg-blue-600 px-6 py-3 text-lg text-white hover:bg-blue-700"
          >
            {stage.round >= ROUNDS ? "開始聲調測驗" : `開始第 ${stage.round + 1} 輪`}
          </button>
        </div>
      )}

      {stage.kind === "round" && dict && (
        <>
          <div className="mb-4 flex items-center justify-between">
            <div className="text-3xl font-bold tabular-nums text-blue-800">
              ⏱ {timeLeft} <span className="text-lg">（第 {stage.round} / {ROUNDS} 輪）</span>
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
      )}
      {stage.kind === "round" && !dict && <p className="text-slate-500">正在載入字典…</p>}

      {stage.kind === "tone" && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="mb-1 text-sm text-slate-500">聲調測驗 {quizIdx + 1} / {TONE_QUIZ.length}：這個字的拼音是？</p>
          <p className="mb-4 text-5xl font-bold">{toneItem.char}</p>
          <div className="grid grid-cols-2 gap-3">
            {toneItem.options.map((o) => (
              <button
                key={o}
                onClick={() => {
                  setToneScore((s) => (s ?? 0) + (o === toneItem.answer ? 1 : 0));
                  if (quizIdx + 1 >= TONE_QUIZ.length) {
                    setQuizIdx(0);
                    setStage({ kind: "meaning" });
                  } else setQuizIdx((i) => i + 1);
                }}
                className="pinyin-mono rounded-lg border-2 border-slate-300 p-3 text-2xl hover:bg-blue-50"
              >
                {o}
              </button>
            ))}
          </div>
        </div>
      )}

      {stage.kind === "meaning" && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="mb-1 text-sm text-slate-500">意思測驗 {quizIdx + 1} / {MEANING_QUIZ.length}：哪個詞語的意思是「{meaningItem.gloss}」？</p>
          <div className="grid grid-cols-2 gap-3">
            {meaningItem.options.map((o) => (
              <button
                key={o}
                onClick={() => {
                  setMeaningScore((s) => (s ?? 0) + (o === meaningItem.answer ? 1 : 0));
                  if (quizIdx + 1 >= MEANING_QUIZ.length) setStage({ kind: "result" });
                  else setQuizIdx((i) => i + 1);
                }}
                className="rounded-lg border-2 border-slate-300 p-3 text-2xl hover:bg-blue-50"
              >
                {o}
              </button>
            ))}
          </div>
        </div>
      )}

      {stage.kind === "result" && (
        <div className="rounded-xl border border-blue-300 bg-blue-50 p-8 text-center">
          <h2 className="mb-3 text-2xl font-bold text-blue-800">
            {passed ? "達到目標！" : "未達標，繼續練習"}
          </h2>
          {rounds.map((r, i) => (
            <p key={i} className="mb-1">
              第 {i + 1} 輪：<span className="font-bold">{r.cpm} 字/分鐘</span>，一揀即中 {r.accuracy}%（{r.words} 詞）
            </p>
          ))}
          <p className="mb-1">
            聲調測驗：<span className="font-bold">{toneScore}/10</span>
          </p>
          <p className="mb-3">
            意思測驗：<span className="font-bold">{meaningScore}/10</span>
          </p>
          <p className="mb-3 text-sm text-slate-600">
            目標：{TARGET_CPM} 字/分鐘、≥{TARGET_ACC}% 一揀即中、每測驗 ≥8/10
          </p>
          <div className="mx-auto mb-3 max-w-md rounded-lg bg-white p-3 text-left">
            <pre className="whitespace-pre-wrap text-xs">{summary()}</pre>
          </div>
          <div className="flex justify-center gap-3">
            <button
              onClick={() => navigator.clipboard?.writeText(summary()).catch(() => {})}
              className="rounded-lg border border-blue-400 px-4 py-2 text-blue-700 hover:bg-blue-100"
            >
              複製結果
            </button>
            <button
              onClick={onExit}
              className="rounded-lg bg-blue-600 px-6 py-2 text-lg text-white hover:bg-blue-700"
            >
              完成
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
