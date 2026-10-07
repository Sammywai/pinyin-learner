import { useEffect, useRef, useState } from "react";
import { audioSupported, speakText, type SpeechStatus } from "../audio/speech";
import { recordingFor } from "../audio/recordings";

export default function PronunciationButton({ text, reading, label }: { text: string; reading: string; label?: string }) {
  const [audioStatus, setAudioStatus] = useState<SpeechStatus | null>(null);
  const recording = recordingFor(reading);
  const stopAudio = useRef<(() => void) | null>(null);
  const audioActive = audioStatus === "loading" || audioStatus === "playing";
  useEffect(() => () => stopAudio.current?.(), []);
  const play = () => {
    if (audioActive) { stopAudio.current?.(); stopAudio.current = null; setAudioStatus(null); return; }
    stopAudio.current = speakText(text, { recording, rate: .72, onStatus: setAudioStatus });
  };
  const audioMessage = audioStatus === "loading" ? "準備讀音…" : audioStatus === "playing" ? "播放中 · 慢速"
    : audioStatus === "unsupported" ? "此瀏覽器無法播放讀音，請用 Chrome 或 Safari 再試。"
      : audioStatus === "no-voice" ? "未找到普通話語音，請在裝置加入中文語音後再試。"
        : audioStatus === "error" ? "讀音未能播放，請再試一次。" : null;
  return <div className="board-audio">
    <button className="audio-button" data-status={audioStatus ?? "idle"} data-audio-supported={audioSupported(recording)} data-audio-source={recording ? "recording" : "speech"} onClick={play} aria-pressed={audioActive} aria-label={`${audioActive ? "停止播放" : "播放"}${label ?? `${text}的普通話讀音`}`} title={audioActive ? "停止播放" : "慢速聽讀音"}>
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z" /><path className="speaker-wave wave-near" d="M15 8a6 6 0 0 1 0 8" /><path className="speaker-wave wave-far" d="M18 5a10 10 0 0 1 0 14" /></svg>
    </button>
    <span className="audio-message" role="status">{audioMessage}</span>
  </div>;
}
