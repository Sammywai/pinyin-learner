import { useEffect, useRef, useState } from "react";
import type { LessonStage } from "../../types";
import { PRACTICE_CHAPTERS, selectPracticeTargets } from "../../data/practice";
import { createPracticeSession, loadPracticeHistory, practiceReducer, savePracticeRecord, summarizePractice, type PracticeAction } from "../../state/practice";
import TypingArea, { type Commit } from "../TypingArea";
import PinyinBoard from "../PinyinBoard";
import PracticeIcon from "../PracticeIcon";
import PronunciationButton from "../PronunciationButton";

interface Props {
  chapterId: LessonStage;
  mode: "recall" | "dictation";
  onExit: () => void;
}

function startSession(chapterId: LessonStage, mode: Props["mode"]) {
  const previous = loadPracticeHistory().records.filter((record) => record.chapterId === chapterId && record.mode === mode);
  return createPracticeSession(chapterId, selectPracticeTargets(chapterId, previous.length, previous.at(-1)?.summary.retryTargetIds), mode);
}

export default function PracticeSessionScreen({ chapterId, mode, onExit }: Props) {
  const chapter = PRACTICE_CHAPTERS.find((entry) => entry.id === chapterId)!;
  const [session, setSession] = useState(() => startSession(chapterId, mode));
  const [buffer, setBuffer] = useState("");
  const [showWord, setShowWord] = useState(mode !== "dictation");
  const [showHint, setShowHint] = useState(false);
  const [inputVersion, setInputVersion] = useState(0);
  const recordTime = useRef(Date.now());
  const heading = useRef<HTMLHeadingElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const target = session.queue[session.index];
  const summary = summarizePractice(session);
  const done = session.phase === "done";
  const dispatch = (action: PracticeAction) => setSession((current) => practiceReducer(current, action));

  useEffect(() => { heading.current?.focus(); }, []);
  useEffect(() => {
    // Isolated homophones cannot be distinguished by sound alone.
    setShowWord(mode !== "dictation" || target?.text.length === 1);
    setShowHint(false);
  }, [target?.id, session.phase, mode]);
  useEffect(() => {
    if (!done) return;
    savePracticeRecord(session, recordTime.current);
    resultHeading.current?.focus();
  }, [done, session]);

  const onCommit = (commit: Commit) => dispatch({ type: "commit", commit });
  const reveal = () => { dispatch({ type: "hint" }); setShowWord(true); };
  const hint = () => { dispatch({ type: "hint" }); setShowHint(true); };
  const restart = () => {
    recordTime.current = Date.now();
    setSession(startSession(chapterId, mode));
    setInputVersion((version) => version + 1);
  };

  return <main className="practice-session" data-practice-mode={mode}>
    <header className="practice-session-header">
      <div><span className="eyebrow">{session.phase === "review" ? "錯題再練" : mode === "dictation" ? "聽音打字" : "看字打字"}</span><h1 ref={heading} tabIndex={-1}><PracticeIcon kind={mode === "dictation" ? "headphones" : "keyboard"} />{chapter.title}</h1></div>
      {!done && <span className="practice-stats-inline">{session.index + 1} / {session.queue.length} 題</span>}
    </header>
    {!done && target ? <>
      <div className="practice-progress" aria-label={`已完成 ${session.index} / ${session.queue.length} 題`}><span style={{ width: `${session.index / session.queue.length * 100}%` }} /></div>
      <section className="practice-task-card" aria-label="目前練習題目">
        <div className="practice-prompt-top"><span className="eyebrow">{showWord ? "輸入這個字詞" : "聽讀音，輸入字詞"}</span><PronunciationButton key={target.id} text={target.text} reading={target.example.reading} label={showWord ? undefined : "本題普通話讀音"} /></div>
        <p className={`practice-target ${!showWord ? "listening-target" : ""}`} data-practice-target={target.id}>{showWord ? target.text : <PracticeIcon kind="headphones" />}</p>
        {mode === "dictation" && target.text.length === 1 && <p className="practice-rule">單字同音多，顯示字形供選字。聽讀音，再回想拼音。</p>}
        {session.partial && <div className="practice-partial"><span>已選：<strong>{session.partial}</strong> · 還有 {target.text.length - session.partial.length} 字</span><button className="quiet-button" onClick={() => { dispatch({ type: "reset-partial" }); setInputVersion((version) => version + 1); }}>清除已選部分</button></div>}
        <div className="practice-prompt-actions">{mode === "dictation" && target.text.length > 1 && <button className="secondary-button" onClick={showWord ? () => setShowWord(false) : reveal}>{showWord ? "隱藏詞語" : "顯示詞語"}</button>}<button className="secondary-button" onClick={hint}>查看拼音提示</button>{session.currentHinted && <span>本題已使用提示</span>}</div>
      </section>
      <div className="practice-status" data-kind={session.outcome?.kind ?? "ready"} role="status" aria-live="polite">
        {session.outcome?.kind === "wrong" ? <>剛才選了「{session.outcome.text}」。{showWord ? `目標是「${target.text}」，請重新選字。` : "與讀音不符，重聽或查看提示後再試。"}</>
          : session.outcome?.kind === "ignored" ? "目前還未選出中文字。請打拼音，再按候選字數字、Space 或 Enter。"
            : buffer ? "拼音已輸入；請從候選字揀字，按數字、Space 或 Enter。"
              : session.outcome?.kind === "correct" ? <>已輸入「{session.outcome.text}」✓，接著下一題。</>
                : session.partial ? "已選對這部分，繼續輸入餘下的字。" : "打拼音 → 看候選字 → 揀中文字。"}
      </div>
      {showHint && <section className="practice-hint" aria-label="本題拼音示範"><div className="practice-section-heading"><h2>看懂後，親手再輸入</h2><button className="quiet-button" onClick={() => setShowHint(false)}>收起提示</button></div><PinyinBoard key={target.id} example={target.example} /></section>}
      <TypingArea key={inputVersion} enabled showKeyboard allowPhrase onCommit={onCommit} onBufferChange={setBuffer} flash={session.outcome?.kind === "wrong" ? "wrong" : null} />
    </> : <section className="practice-result">
      <div className="finish-heading"><svg className="finish-check" viewBox="0 0 56 56" fill="none" aria-hidden><circle cx="28" cy="28" r="23" /><path d="m17 28 7 7 15-16" pathLength="1" /></svg><div><span className="eyebrow">這一組，親手打出來了</span><h2 ref={resultHeading} tabIndex={-1}>練習完成</h2></div></div>
      <div className="practice-score-grid"><div><strong>{summary.completed}/{summary.total}</strong><span>字詞已完成</span></div><div><strong>{summary.independent}</strong><span>無提示一次完成</span></div><div><strong>{summary.assisted}</strong><span>使用提示</span></div><div><strong>{summary.errors}</strong><span>選錯次數</span></div></div>
      <ol className="finish-output" aria-label="這組輸入的字詞">{session.targets.map((item) => <li key={item.id}><span>{item.text}</span><span className="pinyin-mono">{item.example.code}</span></li>)}</ol>
      <p className="practice-rule">選字正確率 {summary.selectionAccuracy}%。{summary.reviewCompleted > 0 ? `另完成 ${summary.reviewCompleted} 題複習；首次表現已保留。` : summary.retryTargetIds.length ? `${summary.retryTargetIds.length} 題值得再練。` : "下次可換一組題目，繼續回想。"}</p>
      <div className="practice-actions">{summary.retryTargetIds.length > 0 && summary.reviewCompleted === 0 && <button className="primary-button" onClick={() => { dispatch({ type: "retry" }); setInputVersion((version) => version + 1); }}>再練錯題與提示題 · {summary.retryTargetIds.length}</button>}<button className="secondary-button" onClick={restart}>再練一組</button><button className="secondary-button" onClick={onExit}>選其他章節</button></div>
    </section>}
  </main>;
}
