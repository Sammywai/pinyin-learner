import { afterEach, describe, expect, it, vi } from "vitest";
import { selectPracticeTargets } from "../data/practice";
import { PROGRESS_KEY, freshProgress } from "./progress";
import { createPracticeSession, loadPracticeHistory, parsePracticeHistory, practiceReducer, PRACTICE_HISTORY_KEY, savePracticeRecord, summarizePractice, type PracticeSession } from "./practice";

const targets = selectPracticeTargets("start");
const ni = targets.find((target) => target.text === "你")!;
const hello = targets.find((target) => target.text === "你好")!;
const ma = targets.find((target) => target.text === "媽")!;
const commitChar = (session: PracticeSession, char: string) => practiceReducer(session, { type: "commit", commit: { kind: "char", char } });
const commitWord = (session: PracticeSession, trad: string) => practiceReducer(session, { type: "commit", commit: { kind: "word", word: { word: { trad } } } });
afterEach(() => vi.unstubAllGlobals());
function storage() {
  const entries = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (key: string) => entries.get(key) ?? null, setItem: (key: string, value: string) => entries.set(key, value) });
  return entries;
}

describe("real candidate commits advance practice", () => {
  it("moves to the next target immediately after a correct whole word", () => {
    const session = commitWord(createPracticeSession("start", [hello, ma], "mastery"), "你好");
    expect(session.index).toBe(1);
    expect(session.queue[session.index].text).toBe("媽");
    expect(session.partial).toBe("");
    expect(summarizePractice(session)).toMatchObject({ completed: 1, independent: 1, chars: 2, accuracy: 100 });
  });
  it("accepts sequential characters without treating a correct partial prefix as an error", () => {
    const partial = commitChar(createPracticeSession("start", [hello]), "你");
    expect(partial).toMatchObject({ index: 0, partial: "你", errors: 0 });
    const complete = commitChar(partial, "好");
    expect(complete.phase).toBe("done");
    expect(summarizePractice(complete)).toMatchObject({ completed: 1, independent: 1, errors: 0, chars: 2, selectionAccuracy: 100 });
  });
  it("allows an exact full phrase after a partial prefix instead of entering a dead end", () => {
    const partial = commitChar(createPracticeSession("start", [hello, ma]), "你");
    const complete = commitWord(partial, "你好");
    expect(complete).toMatchObject({ index: 1, partial: "", errors: 0 });
    expect(complete.outcome).toEqual({ kind: "correct", targetId: hello.id, text: "你好" });
  });
  it("retains the correct partial prefix after a wrong homophone and records corrected performance", () => {
    let session = commitChar(createPracticeSession("start", [hello]), "你");
    session = commitChar(session, "號");
    expect(session).toMatchObject({ index: 0, partial: "你", errors: 1, currentErrors: 1 });
    expect(session.outcome?.kind).toBe("wrong");
    session = commitChar(session, "好");
    expect(summarizePractice(session)).toMatchObject({ independent: 0, corrected: 1, errors: 1, accuracy: 0, selectionAccuracy: 67, retryTargetIds: [hello.id] });
  });
  it("does not award Chinese typing credit for raw pinyin or English Enter commits", () => {
    const original = createPracticeSession("start", [hello]);
    for (const text of ["nihao", "你好", "Email3"]) {
      const session = practiceReducer(original, { type: "commit", commit: { kind: "text", text } });
      expect(session).toMatchObject({ index: 0, chars: 0, errors: 0, attempts: [] });
      expect(session.outcome?.kind).toBe("ignored");
    }
  });
  it("does not silently accept extra punctuation as an exact word", () => {
    const session = practiceReducer(createPracticeSession("start", [ni]), { type: "commit", commit: { kind: "char", char: "你", punct: "。" } });
    expect(session).toMatchObject({ index: 0, chars: 0, errors: 1 });
    expect(session.outcome?.text).toBe("你。");
  });
  it("does not process stale commits after completion", () => {
    const done = commitChar(createPracticeSession("start", [ni]), "你");
    expect(commitChar(done, "你")).toBe(done);
  });
  it("resetting a partial prefix preserves prior errors and hint evidence", () => {
    let session = commitChar(createPracticeSession("start", [hello]), "你");
    session = commitChar(session, "號");
    session = practiceReducer(session, { type: "hint" });
    session = practiceReducer(session, { type: "reset-partial" });
    expect(session).toMatchObject({ partial: "", currentHinted: true, currentErrors: 1, errors: 1, outcome: null });
    session = commitWord(session, "你好");
    expect(summarizePractice(session)).toMatchObject({ independent: 0, assisted: 1, errors: 1 });
  });
});

describe("support fades in a distinct review lap", () => {
  it("marks hint use separately, resets help for review, and preserves first-pass evidence", () => {
    let session = practiceReducer(createPracticeSession("start", [hello, ma]), { type: "hint" });
    session = commitWord(session, "你好");
    expect(session.currentHinted).toBe(false);
    session = commitChar(session, "媽");
    const before = summarizePractice(session);
    expect(before).toMatchObject({ completed: 2, independent: 1, assisted: 1, accuracy: 50, retryTargetIds: [hello.id] });
    session = practiceReducer(session, { type: "retry" });
    expect(session).toMatchObject({ phase: "review", index: 0, partial: "", currentHinted: false, currentErrors: 0 });
    expect(session.queue).toEqual([hello]);
    session = commitWord(session, "你好");
    expect(session.phase).toBe("done");
    expect(summarizePractice(session)).toMatchObject({ completed: 2, independent: 1, assisted: 1, accuracy: 50, reviewCompleted: 1, chars: 5 });
  });
  it("does not interrupt an active primary run or invent a retry after an independent run", () => {
    const active = commitChar(createPracticeSession("start", [ni, ma]), "你");
    expect(practiceReducer(active, { type: "retry" })).toBe(active);
    const done = commitChar(active, "媽");
    expect(practiceReducer(done, { type: "retry" })).toBe(done);
  });
  it("timed finish preserves partial-session evidence without claiming unfinished targets", () => {
    let session = commitChar(createPracticeSession("start", [ni, ma], "speed"), "你");
    session = practiceReducer(session, { type: "hint" });
    session = practiceReducer(session, { type: "finish" });
    expect(session.phase).toBe("done");
    expect(summarizePractice(session)).toMatchObject({ total: 2, completed: 1, independent: 1, assisted: 0, chars: 1, retryTargetIds: [ma.id] });
  });
});

describe("local practice records stay separate from lessons", () => {
  it("persists real results while leaving course completions and totals untouched", () => {
    const entries = storage();
    entries.set(PROGRESS_KEY, JSON.stringify(freshProgress()));
    const course = entries.get(PROGRESS_KEY);
    const session = commitChar(createPracticeSession("start", [ni], "mastery"), "你");
    savePracticeRecord(session, 100);
    expect(loadPracticeHistory().records[0]).toMatchObject({ chapterId: "start", mode: "mastery", doneAt: 100, summary: { completed: 1, independent: 1, chars: 1 } });
    expect(entries.get(PROGRESS_KEY)).toBe(course);
  });
  it("does not save an unfinished session and bounds history to the newest50 results", () => {
    storage();
    const active = createPracticeSession("start", [ni]);
    expect(savePracticeRecord(active, 1).records).toEqual([]);
    const done = commitChar(active, "你");
    for (let index = 0; index < 55; index++) savePracticeRecord(done, index);
    expect(loadPracticeHistory().records).toHaveLength(50);
    expect(loadPracticeHistory().records[0].doneAt).toBe(5);
    expect(loadPracticeHistory().records.at(-1)?.doneAt).toBe(54);
  });
  it("updates the same session record after review without duplicating StrictMode saves", () => {
    storage();
    let session = practiceReducer(createPracticeSession("start", [ni]), { type: "hint" });
    session = commitChar(session, "你");
    savePracticeRecord(session, 100);
    savePracticeRecord(session, 100);
    expect(loadPracticeHistory().records).toHaveLength(1);
    session = practiceReducer(session, { type: "retry" });
    session = commitChar(session, "你");
    savePracticeRecord(session, 100);
    expect(loadPracticeHistory().records).toHaveLength(1);
    expect(loadPracticeHistory().records[0].summary).toMatchObject({ assisted: 1, independent: 0, reviewCompleted: 1, chars: 2 });
  });
  it("rejects malformed nested records and unknown curriculum targets while keeping valid history", () => {
    const summary = summarizePractice(commitChar(createPracticeSession("start", [ni]), "你"));
    const row = { chapterId: "start", mode: "recall", doneAt: 1, summary };
    const invalid = [null, { ...row, chapterId: "alien" }, { ...row, mode: "fake" }, { ...row, doneAt: -1 },
      { ...row, summary: { ...summary, chars: "2" } }, { ...row, summary: { ...summary, accuracy: 101 } },
      { ...row, summary: { ...summary, independent: 2 } }, { ...row, summary: { ...summary, retryTargetIds: ["alien"] } }];
    expect(parsePracticeHistory({ version: 1, records: [...invalid, row] }).records).toEqual([row]);
    expect(parsePracticeHistory({ version: 2, records: [row] }).records).toEqual([]);
  });
  it("survives corrupt JSON and unavailable storage", () => {
    const entries = storage();
    entries.set(PRACTICE_HISTORY_KEY, "{broken");
    expect(loadPracticeHistory().records).toEqual([]);
    vi.stubGlobal("localStorage", { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } });
    expect(() => savePracticeRecord(commitChar(createPracticeSession("start", [ni]), "你"))).not.toThrow();
  });
});
