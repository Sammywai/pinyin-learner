import { useCallback, useEffect, useId, useState } from "react";
import type { CharBreakdown, FullDictData, WordHit } from "../../types";
import { loadFullDict } from "../../engine/fullDict";
import { lookupByPinyin, lookupWord } from "../../engine/fullLookup";
import { speakText } from "../../audio/speech";
import { teachingParts } from "../../data/teachingParts";
import { LetterTile } from "../PinyinBoard";

function TeachingBreakdown({ base }: { base: string }) {
  const parts = teachingParts(base);
  return <>
    <div className="family-tiles lookup-parts">{parts.map((part, i) => <LetterTile key={i} part={part} />)}</div>
    <p className="lookup-code">{parts.every((p) => p.role === "final") && "沒有聲母 · "}鍵盤：<strong className="pinyin-mono">{base.replace(/ü/g, "v")}</strong></p>
  </>;
}

function SpeakerIcon() {
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z" /><path d="M15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14" /></svg>;
}

/**
 * 查字典: type/paste any Traditional word → per-char pinyin + tone +
 * initial/final + gloss + audio; reverse lookup pinyin → words.
 */
export default function LookupScreen() {
  const fieldId = useId();
  const [dict, setDict] = useState<FullDictData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [wordInput, setWordInput] = useState("");
  const [pinyinInput, setPinyinInput] = useState("");
  const [breakdown, setBreakdown] = useState<CharBreakdown[] | null>(null);
  const [hits, setHits] = useState<WordHit[]>([]);

  useEffect(() => {
    let alive = true;
    loadFullDict()
      .then((d) => alive && setDict(d))
      .catch((e) => alive && setError(String(e)));
    return () => {
      alive = false;
    };
  }, []);

  const doLookup = useCallback(
    (word: string) => {
      if (!dict) return;
      const b = lookupWord(dict, word.trim());
      setBreakdown(b ?? []);
    },
    [dict],
  );

  const doReverse = useCallback(
    (pinyin: string) => {
      if (!dict) return;
      setHits(lookupByPinyin(dict, pinyin.trim()));
    },
    [dict],
  );

  return (
    <main className="lookup-studio">
      <h1>查字典</h1>

      {error && <p className="lookup-status lookup-error">字典載入失敗：{error}</p>}
      {!dict && !error && <p className="lookup-status">正在載入字典（約 10 MB）…</p>}

      <section className="lookup-section">
        <label htmlFor={`${fieldId}-word`} className="lookup-label">
          查字詞
        </label>
        <p id={`${fieldId}-word-help`} className="lookup-help">輸入或貼上繁體字，看拼音與聲韻拆解。</p>
        <form className="lookup-query" onSubmit={(e) => { e.preventDefault(); doLookup(wordInput); }}>
          <input
            id={`${fieldId}-word`}
            aria-describedby={`${fieldId}-word-help`}
            disabled={!dict}
            value={wordInput}
            onChange={(e) => setWordInput(e.target.value)}
            className="lookup-input"
            placeholder="例如：香港"
          />
          <button
            type="submit"
            disabled={!dict}
            className="primary-button"
          >
            查
          </button>
        </form>

        {breakdown === null && wordInput.trim() !== "" && (
          <p className="lookup-status">按「查」或 Enter</p>
        )}
        {breakdown && breakdown.length === 0 && (
          <p className="lookup-status lookup-error">找不到「{wordInput}」</p>
        )}
        {breakdown && breakdown.length > 0 && (
          <div className="lookup-breakdown">
            {breakdown.map((b, i) => (
              <div key={i} className="lookup-character">
                <button
                  onClick={() => speakText(b.char)}
                  className="lookup-character-audio"
                  aria-label={`播放${b.char}的普通話讀音`}
                  title="聽讀音"
                >
                  {b.char}<SpeakerIcon />
                </button>
                <div className="pinyin-mono lookup-reading">{b.display}</div>
                <TeachingBreakdown base={b.base} />
                <div className="lookup-character-note">
                  聲調：{b.tones.join("/")}
                  {b.gloss && <div>{b.gloss}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="lookup-section">
        <label htmlFor={`${fieldId}-pinyin`} className="lookup-label">
          拼音搵字
        </label>
        <p id={`${fieldId}-pinyin-help`} className="lookup-help">可輸入 <code className="pinyin-mono">ni3 hao3</code> 或 <code className="pinyin-mono">nihao</code>，搵對應詞語。</p>
        <form className="lookup-query" onSubmit={(e) => { e.preventDefault(); doReverse(pinyinInput); }}>
          <input
            id={`${fieldId}-pinyin`}
            aria-describedby={`${fieldId}-pinyin-help`}
            disabled={!dict}
            value={pinyinInput}
            onChange={(e) => setPinyinInput(e.target.value)}
            className="lookup-input pinyin-mono"
            placeholder="ni3 hao3"
          />
          <button
            type="submit"
            disabled={!dict}
            className="primary-button"
          >
            搵
          </button>
        </form>
        {hits.length > 0 && (
          <div className="lookup-hits">
            {hits.map((h, i) => (
              <div
                key={`${h.trad}${h.pinyin}:${i}`}
                className="lookup-hit"
              >
                <div className="lookup-hit-copy">
                  <span className="lookup-hit-word">{h.trad}</span>
                  <span className="pinyin-mono lookup-hit-reading">{h.pinyin}</span>
                  <div className="lookup-hit-gloss">{h.gloss}</div>
                </div>
                <div className="lookup-hit-actions">
                  <button
                    onClick={() => speakText(h.trad)}
                    className="lookup-audio"
                    aria-label={`播放${h.trad}的普通話讀音`}
                    title="聽讀音"
                  >
                    <SpeakerIcon />
                  </button>
                  <button
                    onClick={() => {
                      setWordInput(h.trad);
                      doLookup(h.trad);
                    }}
                    className="lookup-result-query"
                    aria-label={`查${h.trad}的拼音拆解`}
                  >
                    查
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
