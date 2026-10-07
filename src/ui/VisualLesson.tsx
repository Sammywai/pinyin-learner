import { useEffect, useState } from "react";
import type { LessonStep } from "../types";
import PinyinBoard, { LetterTile } from "./PinyinBoard";
import { partPronunciation } from "../audio/parts";
import { usePartPronunciation } from "./PronunciationGuide";

type Visual = Extract<LessonStep, { kind: "visual" }>;
export default function VisualLesson({ step, onReady, showTitle = true }: { step: Visual; onReady?: () => void; showTitle?: boolean }) {
  const [active, setActive] = useState(0);
  const [seen, setSeen] = useState(new Set([0]));
  const partAudio = usePartPronunciation();
  useEffect(() => { if (seen.size >= step.examples.length) onReady?.(); }, [seen, step.examples.length, onReady]);
  const choose = (index: number) => { partAudio.clear(); setActive(index); setSeen((previous) => new Set([...previous, index])); };
  return <div>
    {showTitle && <h2 className="activity-title">{step.title}</h2>}
    <div className="short-copy">{step.body.map((p) => <p key={p}>{p}</p>)}</div>
    {step.tiles && <div className="family-tiles" aria-label="本課字母零件">{step.tiles.map((p) => {
      const sound = partPronunciation(p);
      return <LetterTile key={`${p.role}:${p.text}`} part={p} sound={sound} onPlay={sound ? () => partAudio.play(sound) : undefined} playing={partAudio.active && partAudio.isSelected(sound)} descriptionId={partAudio.isSelected(sound) ? partAudio.id : undefined} />;
    })}</div>}
    {step.examples.length > 1 && <div className="example-tabs" aria-label="示範例子">
      {step.examples.map((e, i) => <button key={`${e.char}-${i}`} data-example-index={i} aria-pressed={active === i} onClick={() => choose(i)}>
        {e.char}<span>{seen.has(i) ? "✓" : `${i + 1}`}</span>
      </button>)}
    </div>}
    {step.examples[active] && <PinyinBoard key={active} example={step.examples[active]} flow={step.flow} partAudio={partAudio} />}
    {step.examples.length > 1 && <div className="example-navigation"><span>已看 {seen.size} / {step.examples.length} 個例子</span>
      <button className="quiet-button" onClick={() => choose((active + 1) % step.examples.length)}>下一個例子 →</button></div>}
  </div>;
}
