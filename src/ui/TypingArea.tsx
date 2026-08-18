import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Dict, WordCandidate } from "../types";
import { DICT } from "../data/dict";
import { UI } from "../data/uiStrings";
import {
  commitTop,
  createImeState,
  lookup,
  mapPunctuation,
  normalizeInput,
  reduceIme,
  type CommitResult,
  type LookupOptions,
} from "../engine/ime";
import CandidatePopup from "./CandidatePopup";

export type Commit =
  | { kind: "char"; char: string; syllable: string; punct?: string }
  | { kind: "word"; word: WordCandidate; punct?: string }
  | { kind: "text"; text: string };

interface Props {
  enabled: boolean;
  allowPhrase?: boolean;
  markChar?: string;
  forcePage2?: { syllable: string; char: string };
  /** Candidate dictionary; defaults to the curated lesson dict. */
  dict?: Dict;
  onCommit: (commit: Commit) => void;
  /** Flash the buffer red (wrong pinyin) — parent clears after timeout. */
  flash?: "wrong" | null;
  /** Called for every letter keystroke (stats). */
  onKeystroke?: () => void;
}

/**
 * The one interaction everything hangs off: keyboard capture, pinyin buffer
 * display, candidate popup host. Pure engine state mirrored in React.
 * Keyboard conventions follow real IMEs: Shift toggles EN/中, space commits,
 * PageDown/PageUp page, number keys pick, apostrophe separates syllables,
 * punctuation commits the top candidate then inserts itself.
 */
export default function TypingArea({
  enabled,
  allowPhrase,
  markChar,
  forcePage2,
  dict = DICT,
  onCommit,
  flash,
  onKeystroke,
}: Props) {
  const [ime, setIme] = useState(createImeState);
  const imeRef = useRef(ime);
  imeRef.current = ime;
  const inputRef = useRef<HTMLInputElement>(null);

  /** Event-driven reducer: the ref is the source of truth, so keystrokes
   *  never read a render-stale buffer (fast typists). */
  const applyAction = useCallback((action: Parameters<typeof reduceIme>[1]) => {
    imeRef.current = reduceIme(imeRef.current, action);
    setIme(imeRef.current);
  }, []);

  const opts: LookupOptions = useMemo(
    () => ({ allowPhrase, page: ime.page, forcePage2 }),
    [allowPhrase, ime.page, forcePage2],
  );
  const result = useMemo(() => lookup(ime.buffer, dict, opts), [ime.buffer, dict, opts]);

  const commitChar = useCallback(
    (_gi: number, char: string, syllable: string) => {
      onCommit({ kind: "char", char, syllable });
      applyAction({ type: "clear" });
    },
    [onCommit, applyAction],
  );

  const commitWord = useCallback(
    (_gi: number, word: WordCandidate) => {
      onCommit({ kind: "word", word });
      applyAction({ type: "clear" });
    },
    [onCommit, applyAction],
  );

  /** Route an engine CommitResult to onCommit, optionally with punctuation. */
  const dispatchCommit = useCallback(
    (c: CommitResult | null, punct?: string) => {
      if (!c) return;
      if (c.kind === "char") {
        onCommit({ kind: "char", char: c.char, syllable: c.syllable, punct });
      } else if (c.kind === "word") {
        const cand = [...dict.wordDict.values()].flat().find((wc) => wc.word.id === c.wordId);
        if (cand) onCommit({ kind: "word", word: cand, punct });
        else onCommit({ kind: "text", text: c.trad + (punct ?? "") });
      } else {
        onCommit({ kind: "text", text: c.text });
      }
    },
    [onCommit, dict],
  );

  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key;
      const s = imeRef.current;

      if (key === "Shift") {
        e.preventDefault();
        applyAction({ type: "toggleMode" });
        return;
      }
      if (/^[a-zA-Z]$/.test(key)) {
        e.preventDefault();
        onKeystroke?.();
        applyAction({ type: "type", ch: s.mode === "en" ? key : normalizeInput(key) });
        return;
      }
      if (key === "'") {
        e.preventDefault();
        onKeystroke?.();
        applyAction({ type: "type", ch: "'" });
        return;
      }
      if (key === "Backspace") {
        e.preventDefault();
        applyAction({ type: "backspace" });
        return;
      }
      if (key === "PageDown" || key === "ArrowDown") {
        e.preventDefault();
        applyAction({ type: "page", dir: 1 });
        return;
      }
      if (key === "PageUp" || key === "ArrowUp") {
        e.preventDefault();
        applyAction({ type: "page", dir: -1 });
        return;
      }
      if (key === "Escape") {
        e.preventDefault();
        applyAction({ type: "clear" });
        return;
      }
      // Space: CN commits top candidate; EN appends a literal space.
      if (key === " ") {
        e.preventDefault();
        if (s.mode === "en") {
          applyAction({ type: "type", ch: " " });
        } else {
          dispatchCommit(commitTop(s.buffer, dict, opts, s.mode));
          applyAction({ type: "clear" });
        }
        return;
      }
      // Enter: CN commits top candidate; EN flushes literal text.
      if (key === "Enter") {
        e.preventDefault();
        dispatchCommit(commitTop(s.buffer, dict, opts, s.mode));
        applyAction({ type: "clear" });
        return;
      }
      // Punctuation: CN commits top candidate then inserts; EN inserts literally.
      const punct = mapPunctuation(key, s.mode);
      if (punct !== null) {
        e.preventDefault();
        if (s.mode === "en") {
          onCommit({ kind: "text", text: s.buffer + punct });
        } else if (s.buffer.length > 0) {
          dispatchCommit(commitTop(s.buffer, dict, opts, s.mode), punct);
        } else {
          onCommit({ kind: "text", text: punct });
        }
        applyAction({ type: "clear" });
        return;
      }
      // Number keys 1–9 select from the first group: word chips then chars.
      if (/^[1-9]$/.test(key) && s.mode === "cn" && result.groups.length > 0) {
        e.preventDefault();
        const group = result.groups[0];
        const combined = [
          ...group.words.map((w) => ({ kind: "word" as const, word: w })),
          ...group.candidates.map((c) => ({ kind: "char" as const, char: c.char, syllable: group.syllable })),
        ];
        const pick = combined[Number(key) - 1];
        if (!pick) return;
        if (pick.kind === "word") commitWord(0, pick.word);
        else commitChar(0, pick.char, pick.syllable);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled, result.groups, commitChar, commitWord, dispatchCommit, onKeystroke, opts, applyAction]);

  // Mobile / touch fallback: hidden input delivers keystrokes.
  const onHiddenInput = (raw: string) => {
    const letters = normalizeInput(raw);
    if (letters) {
      applyAction({ type: "type", ch: letters.slice(-1) });
    }
  };

  const segments = result.segments;
  const pending = result.pending;

  return (
    <div className="select-none" data-mode={ime.mode} data-buffer={ime.buffer}>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-xs text-slate-400">
          輸入法：<span className="pinyin-mono">{ime.mode === "cn" ? "中" : "EN"}</span>
          <span className="mx-2">·</span>
          <span className="kbd">Shift</span> 切換
        </span>
        <span className="text-xs text-slate-400">
          <span className="kbd">1</span>–<span className="kbd">9</span> 揀字 ·{" "}
          <span className="kbd">Space</span> 揀第一個
        </span>
      </div>
      <div
        className={
          "flex min-h-16 items-center rounded-lg border-2 p-3 transition-shadow focus-within:ring-4 focus-within:ring-blue-200 " +
          (flash === "wrong"
            ? "border-red-400 bg-red-50 anim-redflash "
            : "border-blue-400 bg-blue-50 shadow-sm ")
        }
        onClick={() => inputRef.current?.focus()}
      >
        {ime.buffer.length === 0 ? (
          <span className="text-slate-500">⌨️ {UI.typing.placeholder}</span>
        ) : (
          <span className="pinyin-mono text-2xl tracking-wide">
            {ime.mode === "en" ? (
              <span className="text-indigo-700">{ime.buffer}</span>
            ) : (
              <>
                {segments.map((s, i) => (
                  <span key={i}>{s}</span>
                ))}
                {pending && <span className="text-slate-400">{pending}</span>}
              </>
            )}
            <span className="ml-1 inline-block h-7 w-0.5 animate-pulse bg-slate-700 align-middle" />
          </span>
        )}
      </div>
      <input
        ref={inputRef}
        className="absolute h-0 w-0 opacity-0"
        aria-hidden
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        value=""
        onChange={(e) => onHiddenInput(e.target.value)}
        onFocus={(e) => {
          // Keep value empty so repeated keys always register a change.
          e.target.value = "";
        }}
      />
      {result.groups.length > 0 && (
        <CandidatePopup
          result={result}
          markChar={markChar}
          onPickChar={commitChar}
          onPickWord={commitWord}
        />
      )}
    </div>
  );
}
