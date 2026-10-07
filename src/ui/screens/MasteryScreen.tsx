import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Dict, FullDictData, WordEntry } from "../../types";
import { OFFICE500 } from "../../data/generated/office500";
import { loadFullDict } from "../../engine/fullDict";
import TypingArea, { type Commit } from "../TypingArea";
import CommitStrip, { type CommittedItem } from "../CommitStrip";
import { evaluateMasteryCommit } from "../../state/masteryAttempt";
import { remainingRoundSeconds } from "../../state/masteryTimer";
import PracticeIcon from "../PracticeIcon";

interface Props {
  onExit: () => void;
}

const TARGET_CPM = 20;
const TARGET_ACC = 90;
const ROUND_S = 60;
const ROUNDS = 3;
const MASTERY_KEY = "pinyin-learner:mastery";

type Stage =
  | { kind: "intro" }
  | { kind: "round"; round: number } // 1..ROUNDS
  | { kind: "between"; round: number; result: RoundResult }
  | { kind: "result" };

interface RoundResult {
  cpm: number;
  accuracy: number;
  words: number;
  chars: number;
}

/** Three timed typing rounds. Results describe this sample, not overall language mastery. */
export default function MasteryScreen({ onExit }: Props) {
  const [data, setData] = useState<FullDictData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>({ kind: "intro" });
  const [timeLeft, setTimeLeft] = useState(ROUND_S);
  const [idx, setIdx] = useState(0);
  const [partial, setPartial] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [flash, setFlash] = useState<"wrong" | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "wrong" | "correct" | "partial"; text: string } | null>(null);
  const [chars, setChars] = useState(0);
  const [firstPick, setFirstPick] = useState(0);
  const [wordsDone, setWordsDone] = useState(0);
  const [items, setItems] = useState<CommittedItem[]>([]);
  const [rounds, setRounds] = useState<RoundResult[]>([]);
  const [saved, setSaved] = useState<"pending" | "saved" | "error">("pending");
  const nextId = useRef(1);
  const deadline = useRef(0);
  const capturedRound = useRef(0);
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
    const update = () => setTimeLeft(remainingRoundSeconds(deadline.current, Date.now()));
    const t = window.setInterval(update, 250);
    update();
    return () => window.clearInterval(t);
  }, [stage]);

  // Round over: capture result, show the between-stage.
  useEffect(() => {
    if (stage.kind !== "round" || timeLeft > 0 || capturedRound.current === stage.round) return;
    capturedRound.current = stage.round;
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
    if (!dict) return;
    setIdx(0);
    setPartial("");
    setAttempted(false);
    setFeedback(null);
    setFlash(null);
    setChars(0);
    setFirstPick(0);
    setWordsDone(0);
    setItems([]);
    setTimeLeft(ROUND_S);
    deadline.current = Date.now() + ROUND_S * 1000;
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
      if (stage.kind !== "round" || remainingRoundSeconds(deadline.current, Date.now()) <= 0) return;
      const text = commit.kind === "word" ? commit.word.word.trad : commit.kind === "char" ? commit.char : commit.text;
      const typed = text + (commit.kind === "text" ? "" : commit.punct ?? "");
      const pick = evaluateMasteryCommit(target.trad, { partial, attempted }, commit);
      if (pick.status === "ignored") {
        setFeedback({ kind: "partial", text: "請輸入拼音，再用 Space／Enter 或候選字數字鍵揀選目標詞語。這題不需要標點。" });
        return;
      }
      setPartial(pick.partial);
      setAttempted(pick.attempted);
      if (pick.status === "complete") {
        setChars((c) => c + [...target.trad].length);
        setWordsDone((w) => w + 1);
        if (pick.firstTry) setFirstPick((f) => f + 1);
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
        setFeedback({ kind: "correct", text: `「${target.trad}」輸入正確。繼續下一個詞。` });
        setIdx((i) => i + 1);
      } else if (pick.status === "partial") {
        setFeedback({ kind: "partial", text: `已輸入「${pick.partial}」，接著輸入「${target.trad.slice(pick.partial.length)}」。` });
      } else {
        setFeedback({ kind: "wrong", text: `揀了「${typed}」。目標是「${target.trad}」；重新輸入拼音，再揀選目標字。` });
        setFlash("wrong");
      }
    },
    [stage, partial, attempted, target],
  );

  const passed = rounds.some((r) => r.cpm >= TARGET_CPM && r.accuracy >= TARGET_ACC);

  const summary = () => {
    const lines = [
      `掌握測試 ${new Date().toLocaleDateString("zh-HK")} ${new Date().toLocaleTimeString("zh-HK")}`,
      ...rounds.map((r, i) => `第${i + 1}輪：${r.cpm} 字/分鐘，一揀即中 ${r.accuracy}%（${r.words} 詞）`),
      `目標：≥${TARGET_CPM} 字/分鐘、≥${TARGET_ACC}% 一揀即中 → ${passed ? "PASS" : "FAIL"}`,
    ];
    return lines.join("\n");
  };

  useEffect(() => {
    if (stage.kind === "result" && saved === "pending" && rounds.length >= ROUNDS) {
      try {
        localStorage.setItem(
          MASTERY_KEY,
          JSON.stringify({ curriculumVersion: 2, date: new Date().toISOString(), rounds, passed }),
        );
        setSaved("saved");
      } catch {
        setSaved("error");
      }
    }
  }, [stage, saved, rounds, passed]);

  return (
    <main className="practice-session">
      <header className="practice-session-header">
        <h1><PracticeIcon kind="target" />掌握測試</h1>
        <p>三輪實際打字，記錄完成字數與選字表現。</p>
      </header>

      {error && <p role="alert" className="practice-status" data-kind="wrong">字典載入失敗：{error}</p>}

      {stage.kind === "intro" && (
        <section className="practice-task-card">
          <div className="practice-round-meta"><span>辦公室詞語</span><span>{ROUNDS} 輪 · 每輪 {ROUND_S} 秒</span></div>
          <h2>把看到的詞，打成中文字。</h2>
          <p className="practice-rule">輸入拼音，再按 Space／Enter 或候選字數字鍵揀字。可以整詞輸入，也可以逐字完成。</p>
          <div className="practice-score-grid">
            <div><strong>{TARGET_CPM}</strong><span>字／分鐘參考目標</span></div>
            <div><strong>{TARGET_ACC}%</strong><span>完成詞語一揀即中</span></div>
            <div><strong>{ROUNDS}</strong><span>輪實際輸入</span></div>
          </div>
          <p className="practice-rule">先打準，再打快。同一輪達到兩項參考目標才計達標；結果只反映這次打字。</p>
          <div className="practice-actions">
          <button
            onClick={startRound}
            disabled={!dict}
            className="primary-button"
          >
            {dict ? "開始測試" : "正在載入字典…"}
          </button>
          </div>
        </section>
      )}

      {stage.kind === "between" && (
        <section className="practice-result">
          <div className="practice-round-meta"><span>第 {stage.round} / {ROUNDS} 輪</span><span>60 秒結束</span></div>
          <h2>第 {stage.round} 輪完成</h2>
          <div className="practice-score-grid">
            <div><strong>{stage.result.cpm}</strong><span>字／分鐘</span></div>
            <div><strong>{stage.result.accuracy}%</strong><span>完成詞語一揀即中</span></div>
            <div><strong>{stage.result.words}</strong><span>詞 · {stage.result.chars} 字</span></div>
          </div>
          <p className="practice-rule">正確逐字完成和整詞輸入都計分；選錯後修正的詞不算一揀即中。</p>
          <div className="practice-actions">
          <button
            onClick={() => {
              if (stage.round >= ROUNDS) setStage({ kind: "result" });
              else startRound();
            }}
            className="primary-button"
          >
            {stage.round >= ROUNDS ? "查看打字結果" : `開始第 ${stage.round + 1} 輪`}
          </button>
          </div>
        </section>
      )}

      {stage.kind === "round" && dict && (
        <>
          <div className="practice-round-meta">
            <span>第 {stage.round} / {ROUNDS} 輪</span>
            <strong aria-label={`剩餘 ${timeLeft} 秒`}>{timeLeft} 秒</strong>
            <div className="practice-stats-inline">
              <span className="font-bold">{wordsDone}</span> 詞 · <span className="font-bold">{chars}</span> 字
            </div>
          </div>
          <section className="practice-task-card">
            <span className="practice-rule">請輸入這個詞</span>
            <p className="practice-target">{target.trad}</p>
            {partial && (
              <p className="practice-rule">
                已輸入「{partial}」 · 還需輸入「{target.trad.slice(partial.length)}」
              </p>
            )}
            {partial && <button className="secondary-button" type="button" onClick={() => { setPartial(""); setFeedback({ kind: "partial", text: "已清除完成的部分，重新輸入整個詞。" }); }}>重新輸入這個詞</button>}
            <p className="practice-rule">打拼音 → 揀選中文字。揀對整個詞才會換下一題。</p>
            {feedback && <p role="status" className="practice-status" data-kind={feedback.kind}>{feedback.text}</p>}
          </section>
          <TypingArea enabled={timeLeft > 0} showKeyboard dict={dict} allowPhrase onCommit={onCommit} flash={flash} />
          <CommitStrip items={items} />
        </>
      )}
      {stage.kind === "round" && !dict && <p role="status">正在載入字典…</p>}

      {stage.kind === "result" && (
        <section className="practice-result">
          <div className="practice-round-meta"><span>三輪結果</span><span>{saved === "saved" ? "已記錄在這個瀏覽器" : saved === "error" ? "無法儲存，請複製結果保留" : "正在儲存結果…"}</span></div>
          <h2>
            {passed ? "這次打字達到參考目標" : "這次打字結果"}
          </h2>
          {rounds.map((r, i) => (
            <div key={i} className="practice-score-grid" aria-label={`第 ${i + 1} 輪結果`}>
              <div><strong>{r.cpm}</strong><span>第 {i + 1} 輪 · 字／分鐘</span></div>
              <div><strong>{r.accuracy}%</strong><span>完成詞語一揀即中</span></div>
              <div><strong>{r.words}</strong><span>詞 · {r.chars} 字</span></div>
            </div>
          ))}
          <p className="practice-rule">
            目標：{TARGET_CPM} 字/分鐘、≥{TARGET_ACC}% 一揀即中
          </p>
          <p className="practice-rule">結果不代表整套拼音已掌握。回到章節練習，把不熟的聲韻再練一次。</p>
          <div className="practice-actions">
            <button
              onClick={() => navigator.clipboard?.writeText(summary()).catch(() => {})}
              className="secondary-button"
            >
              複製結果
            </button>
            <button
              onClick={onExit}
              className="primary-button"
            >
              回到練習
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
