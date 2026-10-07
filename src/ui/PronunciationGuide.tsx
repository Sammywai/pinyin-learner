import { useEffect, useId, useRef, useState } from "react";
import { speakText, type SpeechStatus } from "../audio/speech";
import type { PartPronunciation } from "../audio/parts";
import ArticulationDiagram from "./ArticulationDiagram";

export function usePartPronunciation(initialSound?: PartPronunciation) {
  const [selected, setSelected] = useState<PartPronunciation | null>(initialSound ?? null);
  const [status, setStatus] = useState<SpeechStatus | null>(null);
  const cancel = useRef<(() => void) | null>(null);
  const id = useId();
  const active = status === "loading" || status === "playing";
  const isSelected = (sound?: PartPronunciation) => !!sound && selected?.recording === sound.recording && selected?.reading === sound.reading;
  useEffect(() => () => cancel.current?.(), []);
  const stop = () => { cancel.current?.(); cancel.current = null; setStatus(null); };
  const clear = () => { stop(); setSelected(null); };
  const play = (sound: PartPronunciation) => {
    if (isSelected(sound) && active) { stop(); return; }
    setSelected(sound);
    cancel.current = speakText(sound.reading, { recording: sound.recording, rate: .72, onStatus: setStatus });
  };
  return { selected, status, active, id, play, stop, clear, isSelected };
}

export default function PronunciationGuide({ audio }: { audio: ReturnType<typeof usePartPronunciation> }) {
  const { selected, status, id } = audio;
  if (!selected) return <p className="part-audio-hint">點字母聽讀音，看看嘴巴怎樣動。</p>;
  return <div className="pronunciation-guide" id={id} data-status={status ?? "idle"}>
    <div className="pronunciation-heading"><span>{selected.label}</span><strong className="pinyin-mono">{selected.reading}</strong>
      <span className="part-audio-status" role="status">{status === "loading" ? "準備讀音…" : status === "playing" ? "播放中" : status === "error" || status === "unsupported" ? "讀音未能播放，請再按字母。" : "再按字母可重聽"}</span>
    </div>
    {selected.articulation ? <ArticulationDiagram key={selected.articulation.id} sequence={selected.articulation} /> : <p>{selected.cue}</p>}
    {selected.detail && <p className="pronunciation-detail">{selected.detail}</p>}
  </div>;
}
