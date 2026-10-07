import type { LookupResult, WordCandidate } from "../types";

interface Props {
  result: LookupResult;
  /** Highlight this char in its group (mechanics-only mode). */
  markChar?: string;
  onPickChar: (groupIdx: number, char: string, syllable: string) => void;
  onPickWord: (groupIdx: number, word: WordCandidate) => void;
}

/**
 * The simulated IME candidate bar — the product. Word chips first (green),
 * then 9 numbered char slots per group, number keys 1–9 pick in display
 * order (matches real IMEs).
 */
export default function CandidatePopup({ result, markChar, onPickChar, onPickWord }: Props) {
  return (
    <div className="candidate-popup anim-fadeup">
      {result.groups.map((group, gi) => (
        <div key={`${gi}-${group.syllable}`} className="candidate-group">
          <div className="mb-1 flex items-baseline justify-between">
            <span className="pinyin-mono text-xs text-slate-400">{group.syllable}</span>
            {group.totalPages > 1 && (
              <span className="text-xs text-slate-500">
                {group.page + 1} / {group.totalPages} 頁
                {group.page === 0 ? "（Page Down 翻頁）" : "（Page Up / Page Down 翻頁）"}
              </span>
            )}
          </div>
          {group.words.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {group.words.map((w, wi) => (
                <button
                  key={`${w.word.id}:${wi}`}
                  onClick={() => onPickWord(gi, w)}
                  className="candidate-button candidate-word"
                >
                  {w.word.trad}
                  <span className="candidate-number">{gi === 0 && wi < 9 ? wi + 1 : "點選"}</span>
                </button>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-1.5">
            {group.candidates.map((c, ci) => (
              <button
                key={`${c.char}-${ci}`}
                onClick={() => onPickChar(gi, c.char, group.syllable)}
                className={
                  "candidate-button " +
                  (markChar === c.char
                    ? "candidate-hint"
                    : "")
                }
              >
                {c.char}
                <span
                  className="candidate-number"
                >
                  {gi === 0 && group.words.length + ci < 9 ? group.words.length + ci + 1 : "·"}
                </span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
