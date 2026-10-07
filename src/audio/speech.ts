import { VOCAB } from "../data/vocab";
let cachedVoice: SpeechSynthesisVoice | null = null;
let warmedUp = false;
let activeCancel: ((notifyEnd?: boolean) => void) | null = null;
export type SpeechStatus = "loading" | "playing" | "ended" | "unsupported" | "no-voice" | "error";
export interface SpeechOptions { rate?: number; recording?: string; onStatus?: (status: SpeechStatus) => void }
export function audioSupported(recording?: string): boolean {
  return recording !== undefined ? typeof Audio !== "undefined" : typeof window !== "undefined" && "speechSynthesis" in window;
}
function pickVoice(): SpeechSynthesisVoice | null {
  if (!audioSupported()) return null;
  if (cachedVoice) return cachedVoice;
  const voices = window.speechSynthesis.getVoices();
  for (const lang of ["zh-cn", "zh-tw", "zh-sg"]) {
    const matches = voices.filter((v) => v.lang.replace(/_/g, "-").toLowerCase() === lang);
    const voice = matches.find((v) => ["tingting", "meijia"].includes((v.name ?? "").replace(/[\s-]/g, "").toLowerCase()))
      ?? matches.find((v) => v.default) ?? matches[0];
    if (voice) { cachedVoice = voice; return voice; }
  }
  return null;
}
export function warmUpVoices(): void {
  if (!audioSupported()) return;
  try {
    const synthesis = window.speechSynthesis;
    synthesis.getVoices();
    if (!warmedUp) {
      synthesis.addEventListener("voiceschanged", () => { cachedVoice = null; });
      warmedUp = true;
    }
  } catch { /* Optional browser audio. */ }
}
function playRecording(recording: string, options: SpeechOptions): () => void {
  let stopped = false;
  let started = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let audio: HTMLAudioElement | null = null;
  const ownsPlayback = () => !stopped && activeCancel === cancel;
  const clearTimer = () => { if (timer !== undefined) { clearTimeout(timer); timer = undefined; } };
  function settle(status: SpeechStatus | null, stopPlayback = false) {
    if (!ownsPlayback()) return;
    stopped = true; activeCancel = null; clearTimer();
    const current = audio; audio = null;
    if (current) {
      current.onplaying = null; current.onended = null; current.onerror = null;
      if (stopPlayback) { try { current.pause(); current.currentTime = 0; } catch { /* Optional browser audio. */ } }
    }
    if (status) options.onStatus?.(status);
  }
  function cancel(notifyEnd = false) { settle(notifyEnd ? "ended" : null, true); }
  activeCancel = cancel;
  options.onStatus?.("loading");
  try {
    audio = new Audio(recording);
    audio.preload = "auto"; audio.playbackRate = options.rate ?? 1; audio.preservesPitch = true;
    audio.onplaying = () => {
      if (!ownsPlayback() || started) return;
      started = true; clearTimer(); options.onStatus?.("playing");
    };
    audio.onended = () => settle("ended");
    audio.onerror = () => settle("error", true);
    timer = setTimeout(() => settle("error", true), 5000);
    audio.play()?.catch(() => settle("error", true));
  } catch { settle("error", true); }
  return cancel;
}
/** Play authored recordings when supplied; otherwise use an optional Mandarin voice. */
export function speakText(text: string, options: SpeechOptions = {}): () => void {
  activeCancel?.(true);
  if (!audioSupported(options.recording)) { options.onStatus?.("unsupported"); return () => {}; }
  if (options.recording !== undefined) return playRecording(options.recording, options);
  const synthesis = window.speechSynthesis;
  let stopped = false;
  let waiting = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Retain the utterance until its events finish; some browser engines need this.
  let utterance: SpeechSynthesisUtterance | null = null;
  const ownsPlayback = () => !stopped && activeCancel === cancel;
  const clearWait = () => {
    if (timer !== undefined) { clearTimeout(timer); timer = undefined; }
    if (waiting) { synthesis.removeEventListener("voiceschanged", voicesReady); waiting = false; }
  };
  const cleanUp = () => {
    clearWait();
    if (utterance) { utterance.onstart = null; utterance.onend = null; utterance.onerror = null; }
  };
  const finish = (status: SpeechStatus, cancelPlayback = false) => {
    if (!ownsPlayback()) return;
    cleanUp(); stopped = true; utterance = null; activeCancel = null;
    if (cancelPlayback) { try { synthesis.cancel(); } catch { /* Optional browser audio. */ } }
    options.onStatus?.(status);
  };
  function cancel(notifyEnd = false) {
    if (!ownsPlayback()) return;
    stopped = true; activeCancel = null;
    const started = utterance !== null;
    cleanUp(); utterance = null;
    if (started) { try { synthesis.cancel(); } catch { /* Optional browser audio. */ } }
    if (notifyEnd) options.onStatus?.("ended");
  }
  function trySpeak(): boolean {
    if (!ownsPlayback()) return false;
    const voice = pickVoice();
    if (!voice) return false;
    clearWait();
    utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voice.lang; utterance.voice = voice;
    utterance.rate = options.rate ?? 1;
    utterance.onstart = () => {
      if (!ownsPlayback()) return;
      clearWait(); options.onStatus?.("playing");
    };
    utterance.onend = () => finish("ended");
    utterance.onerror = () => finish("error");
    // A silent/stalled browser must not leave the speaker in loading forever.
    timer = setTimeout(() => finish("error", true), 5000);
    synthesis.speak(utterance);
    return true;
  }
  function voicesReady() {
    cachedVoice = null;
    try { trySpeak(); } catch { finish("error"); }
  }
  activeCancel = cancel;
  options.onStatus?.("loading");
  try {
    if (!trySpeak()) {
      waiting = true;
      synthesis.addEventListener("voiceschanged", voicesReady);
      timer = setTimeout(() => finish("no-voice"), 1500);
    }
  } catch { finish("error"); }
  return cancel;
}
/** Compatibility for syllable prompts: speak a known Chinese example, never ma1. */
export function speakSyllable(base: string, tone = 0): void {
  for (const word of VOCAB) {
    const index = word.syllables.findIndex((s, i) => s === base && (tone === 0 || word.tones[i] === tone));
    if (index >= 0) { speakText([...word.trad][index]); return; }
  }
}
