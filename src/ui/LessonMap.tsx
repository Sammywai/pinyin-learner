import type { LessonId } from "../types";
import { LESSONS, STAGES } from "../data/lessons";
import { nextLessonIndex } from "../state/progress";
import { useProgress } from "../state/ProgressContext";

interface Props { onStartLesson: (id: LessonId) => void }
export default function LessonMap({ onStartLesson }: Props) {
  const { progress } = useProgress();
  const next = LESSONS[nextLessonIndex(progress, LESSONS.map((l) => l.id))];
  const complete = Object.keys(progress.completedLessons).length;
  const resume = progress.resumeLessons[next.id];
  return <main className="studio-home">
    <section className="home-hero"><div className="hero-copy"><span className="course-meta">繁體中文 · {LESSONS.length} 堂短課</span><h1>拼音打字</h1><p>從聲母、韻母，到完整句子。<br />看示範，再用鍵盤練習。</p></div>
      <div className="hero-illustration" aria-label="n 聲母加 i 韻母，拼成 ni，輸入你"><span className="illustration-label">聲音的拆解</span><div className="hero-equation"><div className="letter-tile initial"><span className="tile-letter">n</span><span className="tile-role">聲母</span></div><span>+</span><div className="letter-tile final"><span className="tile-letter">i</span><span className="tile-role">韻母</span></div><span>→</span><strong className="hero-character">你</strong></div><div className="hero-result"><span>讀音 <code>nǐ</code></span><span>鍵盤 <code>ni</code></span></div></div>
    </section>
    <section className="continue-card"><div><span className="eyebrow">{resume ? "從上次的位置繼續" : complete ? "接著學這一課" : "你的第一步"}</span><h2>{next.title}</h2><p>{next.objective}</p></div><button className="primary-button" data-continue-lesson={next.id} onClick={() => onStartLesson(next.id)}>{resume ? "繼續學習" : "開始學習"} →</button></section>
    <div className="course-heading"><h2>課程</h2><span className="progress-count">{complete} / {LESSONS.length} 課完成</span></div>
    <div className="course-progress" aria-label={`課程完成 ${complete} / ${LESSONS.length}`}><span style={{ width: `${complete / LESSONS.length * 100}%` }} /></div>
    {Object.keys(progress.legacyCompletedLessons).length > 0 && <p className="legacy-note">舊版 {Object.keys(progress.legacyCompletedLessons).length} 課紀錄已保留。新版內容重新記錄；累計輸入 {progress.totals.charsCommitted} 字。</p>}
    <p className="course-note">按順序學會更容易銜接。所有課程都可以自由打開、重看。</p>
    <div className="stage-grid">{STAGES.map((stage, index) => {
      const lessons = LESSONS.filter((l) => l.stage === stage.id);
      const completed = lessons.filter((l) => progress.completedLessons[l.id]).length;
      return <details key={stage.id} className="stage-card" open={stage.id === next.stage} data-stage={stage.id}>
        <summary><span className="stage-number">{String(index + 1).padStart(2, "0")}</span><div><h3>{stage.title}</h3><p>{stage.subtitle}</p></div><span className="stage-count">{completed}/{lessons.length}<span>⌄</span></span></summary>
        <div className="stage-lessons">{lessons.map((lesson, i) => {
          const record = progress.completedLessons[lesson.id];
          const resuming = !!progress.resumeLessons[lesson.id];
          return <button key={lesson.id} data-lesson-id={lesson.id} className={`lesson-row ${lesson.id === next.id ? "recommended" : ""}`} onClick={() => onStartLesson(lesson.id)}>
            <span className="lesson-number">{record ? "✓" : i + 1}</span><div><strong>{lesson.title}</strong><span>約 {lesson.minutes} 分鐘 · {lesson.objective}</span></div><span className="lesson-status">{record ? record.independent ? "獨立完成" : "有提示完成" : resuming ? "繼續" : "開始"}</span>
          </button>;
        })}</div>
      </details>;
    })}</div>
    <footer className="home-footer"><span>進度儲存在這個瀏覽器</span><span>累計輸入 {progress.totals.charsCommitted} 字</span></footer>
  </main>;
}
