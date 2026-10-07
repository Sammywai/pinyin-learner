import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.resetModules(); });
type MockVoice = string | { lang: string; name?: string; default?: boolean };
function mockSpeech(languages: MockVoice[]) {
  const speak = vi.fn();
  const cancel = vi.fn();
  const events = new EventTarget();
  vi.stubGlobal("window", { speechSynthesis: {
    getVoices: () => languages.map((voice) => typeof voice === "string" ? { lang: voice } : voice), speak, cancel,
    addEventListener: events.addEventListener.bind(events), removeEventListener: events.removeEventListener.bind(events),
  } });
  vi.stubGlobal("SpeechSynthesisUtterance", class {
    text: string; lang = ""; voice = null; rate = 1;
    onstart: (() => void) | null = null; onend: (() => void) | null = null; onerror: (() => void) | null = null;
    constructor(text: string) { this.text = text; }
  });
  return { speak, cancel, setVoices(next: MockVoice[]) { languages = next; events.dispatchEvent(new Event("voiceschanged")); } };
}
function mockAudio(playback: () => Promise<void> = () => Promise.resolve()) {
  const recordings: MockAudio[] = [];
  class MockAudio {
    src: string; playbackRate = 1; preservesPitch = false; preload = ""; currentTime = 0;
    onplaying: (() => void) | null = null; onended: (() => void) | null = null; onerror: (() => void) | null = null;
    play = vi.fn(playback); pause = vi.fn();
    constructor(src: string) { this.src = src; recordings.push(this); }
  }
  vi.stubGlobal("Audio", MockAudio);
  return recordings;
}
describe("bundled pronunciation recordings", () => {
  it("plays the supplied recording without requiring native speech", async () => {
    vi.stubGlobal("window", {});
    const recordings = mockAudio(); const status = vi.fn();
    const { speakText, audioSupported } = await import("./speech");
    expect(audioSupported("/audio/mo1.mp3")).toBe(true);
    speakText("摸", { recording: "/audio/mo1.mp3", rate: 0.72, onStatus: status });
    expect(recordings).toHaveLength(1);
    expect(recordings[0]).toMatchObject({ src: "/audio/mo1.mp3", playbackRate: 0.72, preservesPitch: true });
    expect(recordings[0].play).toHaveBeenCalledOnce();
    await Promise.resolve();
    expect(status.mock.calls.map(([value]) => value)).toEqual(["loading"]);
    recordings[0].onplaying?.(); recordings[0].onended?.();
    expect(status.mock.calls.map(([value]) => value)).toEqual(["loading", "playing", "ended"]);
  });
  it("does not invoke native speech when a recording is provided", async () => {
    const { speak } = mockSpeech(["zh-CN"]); const recordings = mockAudio();
    const { speakText } = await import("./speech");
    speakText("摸", { recording: "/audio/mo1.mp3" });
    expect(speak).not.toHaveBeenCalled();
    expect(recordings[0].play).toHaveBeenCalledOnce();
  });
  it("reports rejected playback without falling back to stalled speech", async () => {
    const { speak } = mockSpeech(["zh-CN"]);
    const status = vi.fn(); const { speakText } = await import("./speech");
    mockAudio(() => Promise.reject(new Error("playback denied")));
    expect(() => speakText("摸", { recording: "/audio/mo1.mp3", onStatus: status })).not.toThrow();
    await Promise.resolve();
    expect(status.mock.calls.map(([value]) => value)).toEqual(["loading", "error"]);
    expect(speak).not.toHaveBeenCalled();
  });
  it("reports a media error and bounds silent startup", async () => {
    vi.useFakeTimers(); vi.stubGlobal("window", {});
    const recordings = mockAudio(); const failed = vi.fn(); const stalled = vi.fn();
    const { speakText } = await import("./speech");
    speakText("摸", { recording: "/audio/mo1.mp3", onStatus: failed });
    recordings[0].onerror?.();
    expect(failed.mock.calls.map(([value]) => value)).toEqual(["loading", "error"]);
    speakText("你", { recording: "/audio/ni3.mp3", onStatus: stalled });
    const lateStart = recordings[1].onplaying;
    vi.advanceTimersByTime(5000); lateStart?.();
    expect(stalled.mock.calls.map(([value]) => value)).toEqual(["loading", "error"]);
    expect(recordings[1].pause).toHaveBeenCalledOnce();
  });
  it("stops only its owner and ignores old events after replacement or cleanup", async () => {
    vi.stubGlobal("window", {});
    const recordings = mockAudio(); const first = vi.fn(); const second = vi.fn();
    const { speakText } = await import("./speech");
    const stopFirst = speakText("摸", { recording: "/audio/mo1.mp3", onStatus: first });
    recordings[0].onplaying?.();
    const oldStart = recordings[0].onplaying; const oldEnd = recordings[0].onended; const oldError = recordings[0].onerror;
    const stopSecond = speakText("摸", { recording: "/audio/mo1.mp3", onStatus: second });
    stopFirst(); oldStart?.(); oldEnd?.(); oldError?.();
    expect(recordings[0].pause).toHaveBeenCalledOnce();
    expect(recordings[1].pause).not.toHaveBeenCalled();
    expect(first.mock.calls.map(([value]) => value)).toEqual(["loading", "playing", "ended"]);
    expect(second.mock.calls.map(([value]) => value)).toEqual(["loading"]);
    recordings[1].onplaying?.(); const lateEnd = recordings[1].onended;
    stopSecond(); lateEnd?.();
    expect(recordings[1].pause).toHaveBeenCalledOnce();
    expect(second.mock.calls.map(([value]) => value)).toEqual(["loading", "playing"]);
  });
  it("ignores a late playback rejection after a newer request owns the speaker", async () => {
    vi.stubGlobal("window", {});
    let rejectFirst!: (reason: Error) => void;
    const pending = new Promise<void>((_, reject) => { rejectFirst = reject; });
    let requests = 0;
    const recordings = mockAudio(() => requests++ === 0 ? pending : Promise.resolve());
    const first = vi.fn(); const second = vi.fn(); const { speakText } = await import("./speech");
    speakText("摸", { recording: "/audio/mo1.mp3", onStatus: first });
    speakText("你", { recording: "/audio/ni3.mp3", onStatus: second });
    rejectFirst(new Error("previous playback stopped")); await Promise.resolve();
    expect(first.mock.calls.map(([value]) => value)).toEqual(["loading", "ended"]);
    expect(second.mock.calls.map(([value]) => value)).toEqual(["loading"]);
    expect(recordings[1].pause).not.toHaveBeenCalled();
  });
  it("lets a started recording finish after the startup deadline", async () => {
    vi.useFakeTimers(); vi.stubGlobal("window", {});
    const recordings = mockAudio(); const status = vi.fn(); const { speakText } = await import("./speech");
    speakText("你好", { recording: "/audio/ni3hao3.mp3", onStatus: status });
    recordings[0].onplaying?.(); vi.advanceTimersByTime(8000);
    expect(status.mock.calls.map(([value]) => value)).toEqual(["loading", "playing"]);
    expect(recordings[0].pause).not.toHaveBeenCalled();
    recordings[0].onended?.();
    expect(status.mock.calls.map(([value]) => value)).toEqual(["loading", "playing", "ended"]);
  });
  it("shares playback ownership between recordings and legacy speech callers", async () => {
    const { speak, cancel } = mockSpeech(["zh-CN"]); const recordings = mockAudio();
    const spoken = vi.fn(); const recorded = vi.fn(); const { speakText } = await import("./speech");
    const stopSpeech = speakText("你好", { onStatus: spoken }); speak.mock.calls[0][0].onstart();
    const stopRecording = speakText("摸", { recording: "/audio/mo1.mp3", onStatus: recorded });
    expect(cancel).toHaveBeenCalledOnce();
    expect(spoken.mock.calls.map(([value]) => value)).toEqual(["loading", "playing", "ended"]);
    recordings[0].onplaying?.(); speakText("你好"); stopSpeech(); stopRecording();
    expect(recordings[0].pause).toHaveBeenCalledOnce();
    expect(recorded.mock.calls.map(([value]) => value)).toEqual(["loading", "playing", "ended"]);
    expect(cancel).toHaveBeenCalledOnce();
    expect(speak).toHaveBeenCalledTimes(2);
  });
  it("reports unavailable media support instead of invoking native speech for a recording", async () => {
    const { speak } = mockSpeech(["zh-CN"]); vi.stubGlobal("Audio", undefined);
    const status = vi.fn(); const { speakText } = await import("./speech");
    speakText("摸", { recording: "/audio/mo1.mp3", onStatus: status });
    expect(status).toHaveBeenCalledWith("unsupported"); expect(speak).not.toHaveBeenCalled();
  });
});
describe("optional Mandarin audio", () => {
  it("speaks familiar Chinese text using Mandarin before other Chinese voices", async () => {
    const { speak } = mockSpeech(["en-US", "zh-HK", "zh-TW", "zh-CN"]);
    const { speakText } = await import("./speech");
    speakText("你好");
    expect(speak.mock.calls[0][0]).toMatchObject({ text: "你好", lang: "zh-CN" });
  });
  it("accepts normalized Mandarin voice language names", async () => {
    const { speak } = mockSpeech(["zh_TW"]);
    const { speakText } = await import("./speech");
    speakText("綠");
    expect(speak.mock.calls[0][0].text).toBe("綠");
  });
  it("stays silent without a Mandarin voice", async () => {
    vi.useFakeTimers();
    const { speak, setVoices } = mockSpeech(["en-US", "zh-HK"]);
    const status = vi.fn();
    const { speakText } = await import("./speech");
    speakText("你", { onStatus: status });
    vi.advanceTimersByTime(1500);
    expect(speak).not.toHaveBeenCalled();
    expect(status.mock.calls.map(([value]) => value)).toEqual(["loading", "no-voice"]);
    setVoices(["zh-CN"]);
    expect(speak).not.toHaveBeenCalled();
  });
  it("survives browsers without speech synthesis", async () => {
    vi.stubGlobal("window", {});
    const status = vi.fn();
    const { speakText } = await import("./speech");
    const cancel = speakText("你", { onStatus: status });
    expect(status).toHaveBeenCalledWith("unsupported");
    expect(cancel).toBeTypeOf("function");
    expect(() => cancel()).not.toThrow();
  });
  it("plays the first click when Mandarin voices load later", async () => {
    vi.useFakeTimers();
    const { speak, setVoices } = mockSpeech([]);
    const { speakText } = await import("./speech");
    speakText("摸");
    expect(speak).not.toHaveBeenCalled();
    vi.advanceTimersByTime(400);
    setVoices(["en-US", "zh-CN"]);
    expect(speak).toHaveBeenCalledOnce();
    expect(speak.mock.calls[0][0]).toMatchObject({ text: "摸", lang: "zh-CN" });
  });
  it("uses requested slower rate and reports actual start and end events", async () => {
    const { speak } = mockSpeech(["zh-CN"]);
    const status = vi.fn();
    const { speakText } = await import("./speech");
    speakText("摸", { rate: 0.72, onStatus: status });
    const utterance = speak.mock.calls[0][0];
    expect(utterance.rate).toBe(0.72);
    expect(status.mock.calls.map(([value]) => value)).toEqual(["loading"]);
    utterance.onstart();
    utterance.onend();
    expect(status.mock.calls.map(([value]) => value)).toEqual(["loading", "playing", "ended"]);
  });
  it("preserves normal pacing for existing audio callers", async () => {
    const { speak } = mockSpeech(["zh-CN"]);
    const { speakText } = await import("./speech");
    speakText("你好");
    expect(speak.mock.calls[0][0].rate).toBe(1);
  });
  it("reports speech errors instead of leaving playback active", async () => {
    const { speak, cancel } = mockSpeech(["zh-CN"]);
    const status = vi.fn();
    const { speakText } = await import("./speech");
    const stop = speakText("摸", { onStatus: status });
    speak.mock.calls[0][0].onerror();
    expect(status.mock.calls.map(([value]) => value)).toEqual(["loading", "error"]);
    const cancellations = cancel.mock.calls.length;
    stop();
    expect(cancel).toHaveBeenCalledTimes(cancellations);
  });
  it("reports native synthesis exceptions without throwing", async () => {
    const { speak } = mockSpeech(["zh-CN"]);
    speak.mockImplementation(() => { throw new Error("synthesis failed"); });
    const status = vi.fn();
    const { speakText } = await import("./speech");
    expect(() => speakText("摸", { onStatus: status })).not.toThrow();
    expect(status.mock.calls.map(([value]) => value)).toEqual(["loading", "error"]);
  });
  it("does not let a previous owner cancel or update its replacement", async () => {
    const { speak, cancel } = mockSpeech(["zh-CN"]);
    const firstStatus = vi.fn(); const secondStatus = vi.fn();
    const { speakText } = await import("./speech");
    const stopFirst = speakText("你", { onStatus: firstStatus });
    speak.mock.calls[0][0].onstart();
    const oldStart = speak.mock.calls[0][0].onstart;
    const oldEnd = speak.mock.calls[0][0].onend;
    const oldError = speak.mock.calls[0][0].onerror;
    const stopSecond = speakText("摸", { onStatus: secondStatus });
    const cancellations = cancel.mock.calls.length;
    stopFirst(); oldStart(); oldEnd(); oldError();
    expect(cancel).toHaveBeenCalledTimes(cancellations);
    expect(firstStatus.mock.calls.map(([value]) => value)).toEqual(["loading", "playing", "ended"]);
    expect(secondStatus.mock.calls.map(([value]) => value)).toEqual(["loading"]);
    const current = speak.mock.calls[1][0];
    const staleStart = current.onstart; const staleEnd = current.onend;
    current.onstart(); stopSecond(); staleStart(); staleEnd();
    expect(cancel).toHaveBeenCalledTimes(cancellations + 1);
    expect(secondStatus.mock.calls.map(([value]) => value)).toEqual(["loading", "playing"]);
  });
  it("only plays the latest pending request when voices become ready", async () => {
    vi.useFakeTimers();
    const { speak, setVoices } = mockSpeech([]);
    const status = vi.fn();
    const { speakText } = await import("./speech");
    const stopFirst = speakText("你", { onStatus: status });
    speakText("摸");
    stopFirst();
    setVoices(["zh-CN"]);
    expect(speak).toHaveBeenCalledOnce();
    expect(speak.mock.calls[0][0].text).toBe("摸");
    vi.advanceTimersByTime(1500);
    expect(status.mock.calls.map(([value]) => value)).toEqual(["loading", "ended"]);
  });
  it("cancel stops a pending request before its voices arrive", async () => {
    vi.useFakeTimers();
    const { speak, setVoices } = mockSpeech([]);
    const status = vi.fn();
    const { speakText } = await import("./speech");
    const stop = speakText("摸", { onStatus: status });
    stop(); setVoices(["zh-CN"]);
    vi.advanceTimersByTime(1500);
    expect(speak).not.toHaveBeenCalled();
    expect(status.mock.calls.map(([value]) => value)).toEqual(["loading"]);
  });
  it("reports stalled speech startup but lets started speech run to its end", async () => {
    vi.useFakeTimers();
    const { speak, cancel } = mockSpeech(["zh-CN"]);
    const stalled = vi.fn(); const playing = vi.fn();
    const { speakText } = await import("./speech");
    speakText("摸", { onStatus: stalled });
    const staleStart = speak.mock.calls[0][0].onstart;
    vi.advanceTimersByTime(5000);
    expect(stalled.mock.calls.map(([value]) => value)).toEqual(["loading", "error"]);
    expect(cancel).toHaveBeenCalledOnce();
    staleStart();
    expect(stalled).toHaveBeenCalledTimes(2);
    speakText("你好", { onStatus: playing });
    const utterance = speak.mock.calls[1][0];
    utterance.onstart();
    vi.advanceTimersByTime(8000);
    expect(playing.mock.calls.map(([value]) => value)).toEqual(["loading", "playing"]);
    utterance.onend();
    expect(playing.mock.calls.map(([value]) => value)).toEqual(["loading", "playing", "ended"]);
  });
  it("prefers dedicated Mandarin voices over same-language novelty voices", async () => {
    const { speak } = mockSpeech([
      { lang: "zh-CN", name: "Eddy (Chinese (China mainland))", default: true },
      { lang: "zh-TW", name: "Meijia" },
      { lang: "zh-CN", name: "Ting- ting" },
    ]);
    const { speakText } = await import("./speech");
    speakText("摸");
    expect(speak.mock.calls[0][0].voice.name).toBe("Ting- ting");
    expect(speak.mock.calls[0][0].lang).toBe("zh-CN");
  });
  it("does not cancel an idle engine before the first request", async () => {
    const { speak, cancel } = mockSpeech(["zh-CN"]);
    const { speakText } = await import("./speech");
    speakText("摸");
    expect(speak).toHaveBeenCalledOnce();
    expect(cancel).not.toHaveBeenCalled();
  });
  it("prefers Meijia within Taiwan voices when mainland voices are unavailable", async () => {
    const { speak } = mockSpeech([
      { lang: "zh-TW", name: "Eddy (Chinese (Taiwan))", default: true },
      { lang: "zh_TW", name: "Mei Jia" },
    ]);
    const { speakText } = await import("./speech");
    speakText("摸");
    expect(speak.mock.calls[0][0].voice.name).toBe("Mei Jia");
  });
  it("uses same-language default before first voice when no dedicated name exists", async () => {
    const { speak } = mockSpeech([
      { lang: "zh-CN", name: "First voice" },
      { lang: "zh-CN", name: "Default voice", default: true },
      { lang: "zh-TW", name: "Meijia" },
    ]);
    const { speakText } = await import("./speech");
    speakText("摸");
    expect(speak.mock.calls[0][0].voice.name).toBe("Default voice");
    expect(speak.mock.calls[0][0].lang).toBe("zh-CN");
  });
  it("cancels the previous shared request once when replacing playback", async () => {
    const { speak, cancel } = mockSpeech(["zh-CN"]);
    const { speakText } = await import("./speech");
    speakText("你");
    speak.mock.calls[0][0].onstart();
    speakText("摸");
    expect(speak).toHaveBeenCalledTimes(2);
    expect(cancel).toHaveBeenCalledOnce();
  });
});
