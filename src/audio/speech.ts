// Web Speech API wrapper. Every lesson must be completable with audio off —
// this module degrades to a silent no-op and never throws.

let cachedVoice: SpeechSynthesisVoice | null = null;

export function audioSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function pickVoice(): SpeechSynthesisVoice | null {
  if (!audioSupported()) return null;
  if (cachedVoice) return cachedVoice;
  const voices = window.speechSynthesis.getVoices();
  // Mandarin pinyin audio: prefer HK/TW voices (Traditional context), then CN.
  for (const pref of ["zh-HK", "zh-TW", "zh-CN", "zh"]) {
    const v = voices.find((voice) => voice.lang.startsWith(pref));
    if (v) {
      cachedVoice = v;
      return v;
    }
  }
  return null;
}

/** Voices load async in some browsers; re-pick until found. */
export function warmUpVoices(): void {
  if (!audioSupported()) return;
  window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => {
    cachedVoice = null;
    pickVoice();
  };
}

/** Speak a pinyin syllable. Silent no-op when unsupported or no zh voice. */
export function speakSyllable(base: string, tone = 0): void {
  if (!audioSupported()) return;
  try {
    const voice = pickVoice();
    if (!voice) return;
    const utterance = new SpeechSynthesisUtterance(base + (tone >= 1 && tone <= 4 ? String(tone) : ""));
    utterance.lang = voice.lang;
    utterance.voice = voice;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  } catch {
    // audio is optional; swallow everything
  }
}
