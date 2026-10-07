import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Dict, FullDictData, WordEntry } from "../../types";
import { OFFICE500 } from "../../data/generated/office500";
import { loadFullDict } from "../../engine/fullDict";
import TypingArea, { type Commit } from "../TypingArea";
import CommitStrip, { type CommittedItem } from "../CommitStrip";
import { evaluateMasteryCommit } from "../../state/masteryAttempt";
import { remainingRoundSeconds } from "../../state/masteryTimer";
import { syllableDisplay } from "../../data/tonemarks";
import PracticeIcon from "../PracticeIcon";
import PronunciationButton from "../PronunciationButton";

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
  const [feedback, setFeedback] = useState<{ kind: "wrong" | "correct" | "partial"; text: string } | null>(null);
  const [chars, setChars] = useState(0);
  const [firstPick, setFirstPick] = useState(0);
  const [wordsDone, setWordsDone] = useState(0);
  const [items, setItems] = useState<CommittedItem[]>([]);
  const [timeLeft, setTimeLeft] = useState(DURATION_S);
  const [finished, setFinished] = useState(false);
  const nextId = useRef(1);
  const deadline = useRef(0);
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
    const update = () => setTimeLeft(remainingRoundSeconds(deadline.current, Date.now()));
    const t = window.setInterval(update, 250);
    update();
    return () => window.clearInterval(t);
  }, [running, finished]);

  useEffect(() => {
    if (!running || timeLeft > 0) return;
    setFinished(true);
    setRunning(false);
  }, [running, timeLeft]);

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
      if (!running || finished || remainingRoundSeconds(deadline.current, Date.now()) <= 0) return;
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
    [running, finished, partial, attempted, target],
  );

  const cpm = finished ? Math.round((chars / DURATION_S) * 60) : 0;
  const accuracy = wordsDone > 0 ? Math.round((firstPick / wordsDone) * 100) : 0;

  const start = () => {
    if (!dict) return;
    setRunning(true);
    setFinished(false);
    setTimeLeft(DURATION_S);
    deadline.current = Date.now() + DURATION_S * 1000;
    setIdx(0);
    setPartial("");
    setAttempted(false);
    setFlash(null);
    setFeedback(null);
    setChars(0);
    setFirstPick(0);
    setWordsDone(0);
    setItems([]);
  };

  return (
    <main className="practice-session">
      <header className="practice-session-header">
        <h1><PracticeIcon kind="timer" />速度模式</h1>
        <p>60 秒實際輸入。先打準，再練快。</p>
      </header>

      {error && <p role="alert" className="practice-status" data-kind="wrong">字典載入失敗：{error}</p>}

      {finished ? (
        <section className="practice-result">
          <div className="practice-round-meta"><span>辦公室詞語</span><span>60 秒結束</span></div>
          <h2>這 60 秒，打出了 {chars} 字。</h2>
          <div className="practice-score-grid">
            <div><strong>{cpm}</strong><span>字／分鐘</span></div>
            <div><strong>{accuracy}%</strong><span>完成詞語一揀即中</span></div>
            <div><strong>{wordsDone}</strong><span>正確完成的詞</span></div>
          </div>
          <p className="practice-status" data-kind={cpm >= TARGET_CPM && accuracy >= 90 ? "correct" : "partial"}>
            {cpm >= TARGET_CPM && accuracy >= 90
              ? `這輪達到參考目標：${TARGET_CPM} 字／分鐘、90% 一揀即中。`
              : `參考目標：${TARGET_CPM} 字／分鐘、90% 一揀即中。先回章節把不熟的拼音練準。`}
          </p>
          <p className="practice-rule">正確逐字完成和整詞輸入都計分；選錯後修正的詞不算一揀即中。</p>
          <div className="practice-actions">
            <button
              onClick={start}
              className="primary-button"
            >
              再來一次
            </button>
            <button
              onClick={onExit}
              className="secondary-button"
            >
              回到練習
            </button>
          </div>
        </section>
      ) : running && dict ? (
        <>
          <div className="practice-round-meta">
            <span>辦公室詞語</span>
            <strong aria-label={`剩餘 ${timeLeft} 秒`}>{timeLeft} 秒</strong>
            <div className="practice-stats-inline">
              <span className="font-bold">{wordsDone}</span> 詞 · <span className="font-bold">{chars}</span> 字
            </div>
          </div>
          <section className="practice-task-card">
            <div className="practice-round-meta">
              <span className="practice-rule">請輸入這個詞</span>
              <PronunciationButton key={target.id} text={target.trad} reading={target.syllables.map((base, i) => syllableDisplay(base, target.tones[i])).join(" ")} />
            </div>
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
      ) : (
        <section className="practice-task-card">
          <div className="practice-round-meta"><span>辦公室詞語</span><span>{DURATION_S} 秒</span></div>
          <h2>看詞語，輸入拼音，揀選中文字。</h2>
          <p className="practice-rule">按 Space／Enter 或候選字數字鍵揀字。可以整詞輸入，也可以逐字完成；未選中文字不會計分。</p>
          <div className="practice-score-grid">
            <div><strong>{DURATION_S}</strong><span>秒實際打字</span></div>
            <div><strong>{TARGET_CPM}</strong><span>字／分鐘參考目標</span></div>
            <div><strong>90%</strong><span>完成詞語一揀即中</span></div>
          </div>
          <div className="practice-actions">
          <button
            onClick={start}
            disabled={!dict}
            className="primary-button"
          >
            {dict ? "開始 60 秒練習" : "正在載入字典…"}
          </button>
          </div>
        </section>
      )}
    </main>
  );
}
