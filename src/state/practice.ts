import type { LessonStage } from "../types";
import { PRACTICE_CHAPTERS, type PracticeTarget } from "../data/practice";

export type PracticeMode = "recall" | "dictation" | "mastery" | "speed";
export type PracticeCommit =
  | { kind: "char"; char: string; punct?: string }
  | { kind: "word"; word: { word: { trad: string } }; punct?: string }
  | { kind: "text"; text: string };
export interface PracticeAttempt { targetId: string; errors: number; hinted: boolean; complete: boolean }
export interface PracticeOutcome { kind: "partial" | "correct" | "wrong" | "ignored"; targetId: string; text: string }
export interface PracticeSession {
  chapterId: LessonStage;
  mode: PracticeMode;
  targets: PracticeTarget[];
  queue: PracticeTarget[];
  index: number;
  phase: "practice" | "review" | "done";
  partial: string;
  attempts: PracticeAttempt[];
  currentErrors: number;
  currentHinted: boolean;
  chars: number;
  errors: number;
  acceptedCommits: number;
  reviewCompleted: number;
  outcome: PracticeOutcome | null;
}
export type PracticeAction =
  | { type: "commit"; commit: PracticeCommit }
  | { type: "hint" }
  | { type: "reset-partial" }
  | { type: "retry" }
  | { type: "finish" };

export function createPracticeSession(chapterId: LessonStage, targets: PracticeTarget[], mode: PracticeMode = "recall"): PracticeSession {
  return { chapterId, mode, targets, queue: targets, index: 0, phase: targets.length ? "practice" : "done", partial: "",
    attempts: [], currentErrors: 0, currentHinted: false, chars: 0, errors: 0, acceptedCommits: 0, reviewCompleted: 0, outcome: null };
}

export interface PracticeSummary {
  total: number;
  completed: number;
  independent: number;
  assisted: number;
  corrected: number;
  errors: number;
  chars: number;
  accuracy: number;
  selectionAccuracy: number;
  reviewCompleted: number;
  retryTargetIds: string[];
}
export function summarizePractice(session: PracticeSession): PracticeSummary {
  const completed = session.attempts.filter((attempt) => attempt.complete);
  const independent = completed.filter((attempt) => !attempt.hinted && attempt.errors === 0).length;
  return { total: session.targets.length, completed: completed.length, independent,
    assisted: completed.filter((attempt) => attempt.hinted).length,
    corrected: completed.filter((attempt) => attempt.errors > 0 && !attempt.hinted).length,
    errors: session.errors, chars: session.chars,
    accuracy: completed.length ? Math.round(independent / completed.length * 100) : 0,
    selectionAccuracy: session.acceptedCommits + session.errors ? Math.round(session.acceptedCommits / (session.acceptedCommits + session.errors) * 100) : 0,
    reviewCompleted: session.reviewCompleted,
    retryTargetIds: session.attempts.filter((attempt) => attempt.hinted || attempt.errors > 0).map((attempt) => attempt.targetId) };
}

export function practiceReducer(session: PracticeSession, action: PracticeAction): PracticeSession {
  if (action.type === "retry") {
    if (session.phase !== "done") return session;
    const ids = new Set(summarizePractice(session).retryTargetIds);
    const queue = session.targets.filter((target) => ids.has(target.id));
    return queue.length ? { ...session, queue, index: 0, phase: "review", partial: "", currentErrors: 0, currentHinted: false, outcome: null } : session;
  }
  if (session.phase === "done") return session;
  const target = session.queue[session.index];
  if (!target) return session;
  if (action.type === "hint") return { ...session, currentHinted: true };
  if (action.type === "reset-partial") return { ...session, partial: "", outcome: null };
  if (action.type === "finish") {
    const attempt = { targetId: target.id, complete: false, errors: session.currentErrors, hinted: session.currentHinted };
    return { ...session, phase: "done", attempts: session.phase === "practice" && (attempt.errors || attempt.hinted) ? [...session.attempts, attempt] : session.attempts };
  }
  const commit = action.commit;
  // Raw pinyin or English Enter commits never count as Chinese candidate selection.
  if (commit.kind === "text") return { ...session, outcome: { kind: "ignored", targetId: target.id, text: commit.text } };
  const typed = commit.kind === "char" ? commit.char : commit.word.word.trad;
  if (!typed || !/^[\p{Script=Han}]+$/u.test(typed)) return { ...session, outcome: { kind: "ignored", targetId: target.id, text: typed } };
  // A full phrase can replace a partial prefix. It must not become e.g. 你你好.
  const next = typed === target.text ? typed : session.partial + typed;
  if (!commit.punct && target.text.startsWith(next)) {
    if (next !== target.text) return { ...session, partial: next, acceptedCommits: session.acceptedCommits + 1, outcome: { kind: "partial", targetId: target.id, text: next } };
    const attempt = { targetId: target.id, complete: true, errors: session.currentErrors, hinted: session.currentHinted };
    const index = session.index + 1;
    return { ...session, index, phase: index >= session.queue.length ? "done" : session.phase, partial: "", currentErrors: 0, currentHinted: false,
      attempts: session.phase === "practice" ? [...session.attempts, attempt] : session.attempts,
      reviewCompleted: session.reviewCompleted + (session.phase === "review" ? 1 : 0),
      chars: session.chars + [...target.text].length, acceptedCommits: session.acceptedCommits + 1,
      outcome: { kind: "correct", targetId: target.id, text: target.text } };
  }
  return { ...session, errors: session.errors + 1, currentErrors: session.currentErrors + 1, outcome: { kind: "wrong", targetId: target.id, text: typed + (commit.punct ?? "") } };
}

export const PRACTICE_HISTORY_KEY = "pinyin-learner:practice:v1";
export interface PracticeRecord {
  chapterId: LessonStage;
  mode: PracticeMode;
  doneAt: number;
  summary: PracticeSummary;
}
export interface PracticeHistory { version: 1; records: PracticeRecord[] }
const object = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const count = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
const modes: PracticeMode[] = ["recall", "dictation", "mastery", "speed"];
function validRecord(value: unknown): value is PracticeRecord {
  if (!object(value) || !PRACTICE_CHAPTERS.some((chapter) => chapter.id === value.chapterId) || !modes.includes(value.mode as PracticeMode) || !count(value.doneAt) || !object(value.summary)) return false;
  const summary = value.summary;
  const counts = [summary.total, summary.completed, summary.independent, summary.assisted, summary.corrected, summary.errors, summary.chars, summary.reviewCompleted];
  if (!counts.every(count) || summary.total === 0 || (summary.total as number) > 10 || (summary.completed as number) > (summary.total as number)) return false;
  if (!count(summary.accuracy) || summary.accuracy > 100 || !count(summary.selectionAccuracy) || summary.selectionAccuracy > 100) return false;
  if ((summary.independent as number) + (summary.assisted as number) + (summary.corrected as number) !== summary.completed) return false;
  const targetIds = new Set(PRACTICE_CHAPTERS.find((chapter) => chapter.id === value.chapterId)!.targets.map((target) => target.id));
  return Array.isArray(summary.retryTargetIds) && summary.retryTargetIds.every((id) => typeof id === "string" && targetIds.has(id));
}
export function parsePracticeHistory(value: unknown): PracticeHistory {
  return object(value) && value.version === 1 && Array.isArray(value.records) ? { version: 1, records: value.records.filter(validRecord).slice(-50) } : { version: 1, records: [] };
}
export function loadPracticeHistory(): PracticeHistory {
  try { return parsePracticeHistory(JSON.parse(localStorage.getItem(PRACTICE_HISTORY_KEY) ?? "null")); }
  catch { return { version: 1, records: [] }; }
}
/** Practice writes only its own key. Completing a session never awards course credit. */
export function savePracticeRecord(session: PracticeSession, doneAt = Date.now()): PracticeHistory {
  const history = loadPracticeHistory();
  if (session.phase !== "done" || !session.targets.length) return history;
  const record = { chapterId: session.chapterId, mode: session.mode, doneAt, summary: summarizePractice(session) };
  const previous = history.records.findIndex((row) => row.chapterId === record.chapterId && row.mode === record.mode && row.doneAt === record.doneAt);
  const records = previous < 0 ? [...history.records, record] : history.records.map((row, index) => index === previous ? record : row);
  const next = parsePracticeHistory({ version: 1, records });
  try { localStorage.setItem(PRACTICE_HISTORY_KEY, JSON.stringify(next)); } catch { /* Practice remains usable if storage is unavailable. */ }
  return next;
}
