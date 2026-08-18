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
    <div className="anim-fadeup mt-3 rounded-xl border border-slate-300 bg-white p-3 shadow-md">
      {result.groups.map((group, gi) => (
        <div key={`${gi}-${group.syllable}`} className="mb-3 last:mb-0">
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
                  key={w.word.id}
                  onClick={() => onPickWord(gi, w)}
                  className="rounded-lg border-2 border-emerald-400 bg-emerald-50 px-3 py-1.5 text-lg font-medium hover:bg-emerald-100"
                >
                  {w.word.trad}
                  <span className="ml-1.5 align-top text-xs font-bold text-emerald-700">{wi + 1}</span>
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
                  "relative min-w-12 rounded-lg border px-2 py-1.5 text-xl hover:bg-blue-50 " +
                  (markChar === c.char
                    ? "border-green-500 bg-green-100 "
                    : "border-slate-200 bg-white ")
                }
              >
                {c.char}
                <span
                  className={
                    "absolute left-0.5 top-0 text-xs font-bold " +
                    (markChar === c.char ? "text-green-700" : "text-blue-600")
                  }
                >
                  {group.words.length + ci + 1}
                </span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
