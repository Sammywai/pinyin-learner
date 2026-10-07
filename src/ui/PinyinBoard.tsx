import { useState } from "react";
import type { PinyinExample, PinyinPart } from "../types";
import { partPronunciation, type PartPronunciation } from "../audio/parts";
import PronunciationGuide, { usePartPronunciation } from "./PronunciationGuide";
import PronunciationButton from "./PronunciationButton";

export const ROLE_LABELS = { initial: "聲母", final: "韻母", medial: "介音", spelling: "拼寫字母" };
export function LetterTile({ part, neutral = false, blank = false, sound, onPlay, playing = false, descriptionId }: { part: PinyinPart; neutral?: boolean; blank?: boolean; sound?: PartPronunciation; onPlay?: () => void; playing?: boolean; descriptionId?: string }) {
  const content = <>
    <span className="tile-letter">{blank ? "?" : part.text}</span>
    {!neutral && <span className="tile-role">{ROLE_LABELS[part.role]}{sound && onPlay && !blank && <svg className="tile-speaker" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z" /><path d="M15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14" /></svg>}</span>}
  </>;
  const className = `letter-tile ${neutral ? "neutral" : part.role} ${blank ? "blank" : ""}`;
  if (sound && onPlay && !neutral && !blank) return <button type="button" className={`${className} sound-tile`} onClick={onPlay} aria-pressed={playing} aria-describedby={descriptionId} aria-label={`${playing ? "停止播放" : "播放"}${ROLE_LABELS[part.role]} ${part.text} 的${sound.label}`} title={`點擊聽${sound.label}`} data-part-sound={part.text}>{content}</button>;
  return <div className={className}>{content}</div>;
}
export default function PinyinBoard({ example, flow = false, partAudio: sharedPartAudio }: { example: PinyinExample; flow?: boolean; partAudio?: ReturnType<typeof usePartPronunciation> }) {
  const [replay, setReplay] = useState(0);
  const ownPartAudio = usePartPronunciation();
  const partAudio = sharedPartAudio ?? ownPartAudio;
  return <div className="pinyin-board" data-example-code={example.code}>
    <div className="board-top"><div><span className="eyebrow">從熟悉的字，看懂讀音</span><span className="example-character">{example.char}</span></div>
      <PronunciationButton text={example.char} reading={example.reading} /></div>
    <div className="assembly-line" key={replay}>
      {example.parts.map((part, i) => {
        const sound = partPronunciation(part, example);
        return <div className="assembly-part" key={`${i}-${part.text}`} style={{ animationDelay: `${i * 60}ms` }}>
          {i > 0 && <span className="math-symbol" aria-hidden>+</span>}<LetterTile part={part} sound={sound} onPlay={sound ? () => partAudio.play(sound) : undefined} playing={partAudio.active && partAudio.isSelected(sound)} descriptionId={partAudio.isSelected(sound) ? partAudio.id : undefined} />
        </div>;
      })}
      <span className="math-symbol arrow" aria-hidden>→</span>
      <div className="reading-result" style={{ animationDelay: `${example.parts.length * 60 + 120}ms` }}><span className="pinyin-mono">{example.reading}</span><span>讀音提示</span></div>
    </div>
    <PronunciationGuide audio={partAudio} />
    {example.note && <p className="example-note">{example.note}</p>}
    <div className="keyboard-code"><span>鍵盤輸入</span><strong className="pinyin-mono">{example.code}</strong><span className="code-note">不用打聲調符號</span></div>
    {flow && <div className="typing-flow" key={`flow-${replay}`}>
      <div><span className="flow-number">1</span><strong>打拼音</strong><code>{example.code}</code></div><span aria-hidden>→</span>
      <div><span className="flow-number">2</span><strong>看候選字</strong><span className="demo-candidates">1 你 · 2 尼 · 3 妳</span></div><span aria-hidden>→</span>
      <div><span className="flow-number">3</span><strong>揀選目標字</strong><span className="committed-example">{example.char} ✓</span></div>
    </div>}
    <button className="replay-button" onClick={() => setReplay((n) => n + 1)}>↻ 重播組合</button>
  </div>;
}
