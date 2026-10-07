export interface MasteryAttempt {
  partial: string;
  attempted: boolean;
}

export type MasteryPick = MasteryAttempt & {
  status: "complete" | "partial" | "wrong" | "ignored";
  firstTry: boolean;
};

/** Timed assessments score Chinese candidate selection, preserving commit provenance. */
export function evaluateMasteryCommit(target: string, state: MasteryAttempt, commit: Commit): MasteryPick {
  if (commit.kind === "text" || commit.punct) return { ...state, status: "ignored", firstTry: false };
  return evaluateMasteryPick(target, state, commit.kind === "word" ? commit.word.word.trad : commit.char);
}

/** Judge committed Chinese text. Correct character-by-character input is valid. */
export function evaluateMasteryPick(target: string, state: MasteryAttempt, typed: string): MasteryPick {
  if (!typed) return { ...state, status: "ignored", firstTry: false };
  const now = state.partial + typed;
  if (typed === target || now === target) {
    return { partial: "", attempted: false, status: "complete", firstTry: !state.attempted };
  }
  if (target.startsWith(now)) {
    return { partial: now, attempted: state.attempted, status: "partial", firstTry: false };
  }
  return { ...state, attempted: true, status: "wrong", firstTry: false };
}
import type { Commit } from "../ui/TypingArea";
