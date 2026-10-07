import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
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
import TypingKeyboard from "./TypingKeyboard";

export type Commit =
  | { kind: "char"; char: string; syllable: string; punct?: string }
  | { kind: "word"; word: WordCandidate; punct?: string }
  | { kind: "text"; text: string };

interface Props {
  enabled: boolean;
  /** Show the interactive keyboard in practice; lesson exercises opt out. */
  showKeyboard?: boolean;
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
  onBufferChange?: (buffer: string) => void;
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
  showKeyboard = false,
  allowPhrase,
  markChar,
  forcePage2,
  dict = DICT,
  onCommit,
  flash,
  onKeystroke,
  onBufferChange,
}: Props) {
  const [ime, setIme] = useState(createImeState);
  const [pressed, setPressed] = useState<{ key: string; id: number } | null>(null);
  const pressId = useRef(0);
  const imeRef = useRef(ime);
  imeRef.current = ime;
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputId = useId();
  useEffect(() => { onBufferChange?.(ime.buffer); }, [ime.buffer, onBufferChange]);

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

  const handleKey = useCallback((key: string): boolean => {
    if (!enabled || rootRef.current?.closest('[data-paused="true"]')) return false;
    const s = imeRef.current;

    if (key === "Shift") {
      applyAction({ type: "toggleMode" });
      return true;
    }
    if (/^[a-zA-Z]$/.test(key)) {
      onKeystroke?.();
      applyAction({ type: "type", ch: s.mode === "en" ? key : normalizeInput(key) });
      return true;
    }
    if (s.mode === "en" && /^[0-9]$/.test(key)) {
      applyAction({ type: "type", ch: key });
      return true;
    }
    if (key === "'") {
      onKeystroke?.();
      applyAction({ type: "type", ch: "'" });
      return true;
    }
    if (key === "Backspace") {
      applyAction({ type: "backspace" });
      return true;
    }
    if (key === "PageDown" || key === "ArrowDown") {
      if (s.page + 1 < (result.groups[0]?.totalPages ?? 1)) applyAction({ type: "page", dir: 1 });
      return true;
    }
    if (key === "PageUp" || key === "ArrowUp") {
      applyAction({ type: "page", dir: -1 });
      return true;
    }
    if (key === "Escape") {
      applyAction({ type: "clear" });
      return true;
    }
    // Space: CN commits top candidate; EN appends a literal space.
    if (key === " ") {
      if (s.mode === "en") {
        applyAction({ type: "type", ch: " " });
      } else {
        dispatchCommit(commitTop(s.buffer, dict, opts, s.mode));
        applyAction({ type: "clear" });
      }
      return true;
    }
    // Enter: CN commits top candidate; EN flushes literal text.
    if (key === "Enter") {
      dispatchCommit(commitTop(s.buffer, dict, opts, s.mode));
      applyAction({ type: "clear" });
      return true;
    }
    // Punctuation: CN commits top candidate then inserts; EN inserts literally.
    const punct = mapPunctuation(key, s.mode);
    if (punct !== null) {
      if (s.mode === "en") {
        onCommit({ kind: "text", text: s.buffer + punct });
      } else if (s.buffer.length > 0) {
        dispatchCommit(commitTop(s.buffer, dict, opts, s.mode), punct);
      } else {
        onCommit({ kind: "text", text: punct });
      }
      applyAction({ type: "clear" });
      return true;
    }
    // Number keys 1–9 select from the first group: word chips then chars.
    if (/^[1-9]$/.test(key) && s.mode === "cn" && result.groups.length > 0) {
      const group = result.groups[0];
      const combined = [
        ...group.words.map((w) => ({ kind: "word" as const, word: w })),
        ...group.candidates.map((c) => ({ kind: "char" as const, char: c.char, syllable: group.syllable })),
      ];
      const pick = combined[Number(key) - 1];
      if (!pick) return true;
      if (pick.kind === "word") commitWord(0, pick.word);
      else commitChar(0, pick.char, pick.syllable);
      return true;
    }
    return false;
  }, [enabled, result.groups, commitChar, commitWord, dispatchCommit, onKeystroke, opts, applyAction]);

  const pressKey = useCallback((key: string) => {
    const handled = handleKey(key);
    if (handled && showKeyboard) setPressed({ key: /^[a-z]$/i.test(key) ? key.toLowerCase() : key, id: ++pressId.current });
    return handled;
  }, [handleKey, showKeyboard]);

  useEffect(() => {
    if (!pressed) return;
    const timer = window.setTimeout(() => setPressed(null), 220);
    return () => window.clearTimeout(timer);
  }, [pressed]);

  useEffect(() => {
    if (!enabled) return;
    let shiftHeld = false;
    let shiftUsed = false;
    const captures = (target: EventTarget | null) => {
      const element = target as HTMLElement | null;
      if (element?.matches("input, textarea, select") && element !== inputRef.current) return false;
      if (element?.closest("button") && !rootRef.current?.contains(element)) return false;
      return true;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (shiftHeld && event.key !== "Shift") shiftUsed = true;
      if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
      if (!captures(event.target)) return;
      const target = event.target as HTMLElement;
      // A solitary Shift tap toggles modes; Shift+Tab and uppercase chords keep composition.
      if (event.key === "Shift") {
        if (!event.repeat) { shiftHeld = true; shiftUsed = false; }
        return;
      }
      // Native Enter/Space activation on candidate or virtual buttons must not double-submit.
      if (target?.closest("button") && (event.key === "Enter" || event.key === " ")) return;
      if (pressKey(event.key)) event.preventDefault();
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key !== "Shift") return;
      if (shiftHeld && !shiftUsed && !event.altKey && !event.ctrlKey && !event.metaKey && captures(event.target)) pressKey("Shift");
      shiftHeld = false;
      shiftUsed = false;
    };
    const onBlur = () => { shiftHeld = false; shiftUsed = false; };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [enabled, pressKey]);

  // Touch keyboards and pasted text can deliver several letters in one input event.
  const onTextInput = (raw: string) => {
    if (!enabled || rootRef.current?.closest('[data-paused="true"]')) return;
    const letters = imeRef.current.mode === "en" ? raw : normalizeInput(raw);
    for (const ch of letters) {
      onKeystroke?.();
      applyAction({ type: "type", ch });
      if (showKeyboard) setPressed({ key: ch.toLowerCase(), id: ++pressId.current });
    }
  };

  const segments = result.segments;
  const parsedLength = segments.join("").length;

  return (
    <div ref={rootRef} className="select-none typing-surface" data-mode={ime.mode} data-buffer={ime.buffer}>
      <div className="input-caption">
        <label htmlFor={inputId}>拼音輸入</label>
        <span><kbd className="kbd">1–9</kbd> 揀字 · <kbd className="kbd">Space</kbd> 揀第一個</span>
      </div>
      <div
        className={`composition-field ${flash === "wrong" ? "composition-wrong anim-redflash" : ""}`}
        onClick={() => inputRef.current?.focus()}
      >
        <input
          ref={inputRef}
          id={inputId}
          className="typing-input"
          aria-label="拼音輸入"
          disabled={!enabled}
          autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
          value="" onChange={(e) => onTextInput(e.target.value)}
        />
        {ime.buffer.length === 0 ? (
          <span className="input-placeholder">{UI.typing.placeholder}</span>
        ) : (
          <span className="composition-text pinyin-mono">
            {[...ime.buffer].map((ch, i) => <span key={`${i}:${ch}`} className={`buffer-letter ${ime.mode === "cn" && i >= parsedLength ? "pending-letter" : ""}`}>{ch === " " ? "\u00a0" : ch}</span>)}
            <span className="input-caret" aria-hidden />
          </span>
        )}
        <span className="input-mode" aria-hidden>{ime.mode === "cn" ? "中" : "EN"}</span>
      </div>
      {!showKeyboard && <div className="input-tools" aria-label="輸入控制">
        <button aria-label={ime.mode === "cn" ? "切換英文" : "切換中文"} aria-keyshortcuts="Shift" onClick={() => applyAction({ type: "toggleMode" })}>{ime.mode === "cn" ? "切換英文" : "切換中文"} <kbd>Shift</kbd></button>
        <button onClick={() => applyAction({ type: "backspace" })} disabled={!ime.buffer}>退一格</button>
        <button onClick={() => { dispatchCommit(commitTop(imeRef.current.buffer, dict, opts, imeRef.current.mode)); applyAction({ type: "clear" }); }} disabled={!ime.buffer}>{ime.mode === "cn" ? "揀第一個 · Enter" : "英文上屏 · Enter"}</button>
        <button onClick={() => applyAction({ type: "clear" })} disabled={!ime.buffer}>清除</button>
      </div>}
      {result.groups.length > 0 && (
        <>
        {!showKeyboard && result.groups[0].totalPages > 1 && <div className="candidate-paging">
          <button onClick={() => applyAction({ type: "page", dir: -1 })} disabled={result.groups[0].page === 0}>← 上一頁</button>
          <span>第 {result.groups[0].page + 1} / {result.groups[0].totalPages} 頁</span>
          <button onClick={() => applyAction({ type: "page", dir: 1 })} disabled={result.groups[0].page + 1 >= result.groups[0].totalPages}>下一頁 →</button>
        </div>}
        <CandidatePopup
          result={result}
          markChar={markChar}
          onPickChar={commitChar}
          onPickWord={commitWord}
        />
        </>
      )}
      {showKeyboard && <TypingKeyboard enabled={enabled} mode={ime.mode} pressedKey={pressed?.key} hasBuffer={!!ime.buffer} canPageBack={ime.page > 0} canPageForward={ime.page + 1 < (result.groups[0]?.totalPages ?? 1)} onKey={pressKey} />}
    </div>
  );
}
