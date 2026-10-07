import { useEffect, useRef, useState } from "react";
import { UI } from "../../data/uiStrings";
import type { LessonStage } from "../../types";
import { PRACTICE_CHAPTERS } from "../../data/practice";
import { loadPracticeHistory } from "../../state/practice";
import { useProgress } from "../../state/ProgressContext";
import PracticeIcon, { type PracticeIconKind } from "../PracticeIcon";

type PracticeMode = "playground" | "dictation" | "speed" | "mastery";

interface Props {
  onOpen: (mode: PracticeMode) => void;
  onStartChapter: (chapterId: LessonStage, mode: "recall" | "dictation") => void;
}

export default function PracticeScreen({ onOpen, onStartChapter }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [mode, setMode] = useState<"recall" | "dictation">("recall");
  const [history] = useState(loadPracticeHistory);
  const { progress } = useProgress();
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const modes: { key: PracticeMode; title: string; desc: string; icon: PracticeIconKind }[] = [
    { key: "playground", title: UI.practice.playground, desc: "把想說的話打出來。隨時看拼音拆解。", icon: "keyboard" },
    { key: "dictation", title: UI.practice.dictation, desc: "從第一章開始聽音打字，也可顯示詞語。", icon: "headphones" },
    { key: "speed", title: UI.practice.speed, desc: "60 秒辦公室詞語，記錄速度與正確選字。", icon: "timer" },
    { key: "mastery", title: UI.practice.mastery, desc: "三輪實際輸入，查看速度與首次選字表現。", icon: "target" },
  ];

  return (
    <main className="practice-hub">
      <div className="practice-heading">
        <h1 ref={headingRef} tabIndex={-1}>練習</h1>
        <p>把學過的拼音，親手打出來</p>
      </div>
      <section className="practice-chapters" aria-labelledby="chapter-heading">
        <div className="practice-section-heading">
          <div><h2 id="chapter-heading">按章練習</h2><p>每組 5–8 題。選對中文字才算完成；需要時可看提示。</p></div>
          <div className="practice-mode-switch" role="group" aria-label="練習方式">
            <button aria-pressed={mode === "recall"} onClick={() => setMode("recall")}><PracticeIcon kind="keyboard" />看字打字</button>
            <button aria-pressed={mode === "dictation"} onClick={() => setMode("dictation")}><PracticeIcon kind="headphones" />聽音打字</button>
          </div>
        </div>
        <div className="practice-chapter-grid">{PRACTICE_CHAPTERS.map((chapter, index) => {
          const latest = [...history.records].reverse().find((record) => record.chapterId === chapter.id && record.mode === mode);
          const learned = chapter.lessonIds.filter((id) => progress.completedLessons[id]).length;
          return <button key={chapter.id} data-practice-chapter={chapter.id} onClick={() => onStartChapter(chapter.id, mode)}>
            <span className="chapter-number">{String(index + 1).padStart(2, "0")}</span>
            <div><h3>{chapter.title}</h3><p>{chapter.description}</p><span className="chapter-sample">{chapter.targets.slice(0, 4).map((target) => target.text).join(" · ")}</span>
              <span className="chapter-history">{latest ? `上次：${latest.summary.independent}/${latest.summary.total} 題無提示一次完成` : `已學 ${learned}/${chapter.lessonIds.length} 課 · ${Math.min(8, chapter.targets.length)} 題一組`}</span>
            </div><span className="chapter-open" aria-hidden>→</span>
          </button>;
        })}</div>
      </section>
      <section aria-labelledby="practice-tools-heading">
      <div className="practice-section-heading"><h2 id="practice-tools-heading">其他練習</h2></div>
      <div className="practice-grid">
        {modes.map((mode) => (
          <button key={mode.key} data-practice={mode.key} onClick={() => onOpen(mode.key)}>
            <h3><PracticeIcon kind={mode.icon} />{mode.title}</h3>
            <p>{mode.desc}</p>
            <span className="practice-arrow" aria-hidden>↗</span>
          </button>
        ))}
      </div>
      </section>
      <p className="practice-storage-note">練習紀錄儲存在這個瀏覽器。提示完成和獨立完成分開記錄。</p>
    </main>
  );
}
