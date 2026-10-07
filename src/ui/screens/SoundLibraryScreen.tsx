import { useEffect, useRef, useState } from "react";
import { SOUND_LIBRARY_GROUPS } from "../../data/soundLibrary";
import { partPronunciation } from "../../audio/parts";
import PinyinBoard, { LetterTile, ROLE_LABELS } from "../PinyinBoard";
import PronunciationGuide, { usePartPronunciation } from "../PronunciationGuide";

const entries = SOUND_LIBRARY_GROUPS.flatMap((group) => group.entries);
type Entry = typeof entries[number];
type Filter = "all" | "initial" | "final";

function SpeakerIcon() {
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z" /><path d="M15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14" /></svg>;
}

export default function SoundLibraryScreen() {
  const [selected, setSelected] = useState<Entry>(entries.find((entry) => entry.part.text === "n" && entry.part.role === "initial") ?? entries[0]);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const focusPending = useRef(false);
  const audio = usePartPronunciation(partPronunciation(selected.part));
  const sound = partPronunciation(selected.part);
  const normalized = query.trim().toLowerCase().replace(/v/g, "ü");
  const groups = SOUND_LIBRARY_GROUPS
    .filter((group) => filter === "all" || group.kind === filter)
    .map((group) => ({ ...group, entries: group.entries.filter((entry) =>
      !normalized || entry.part.text.includes(normalized) || entry.example.char.includes(normalized) || entry.example.code.replace(/v/g, "ü").includes(normalized)) }))
    .filter((group) => group.entries.length > 0);
  const count = groups.reduce((total, group) => total + group.entries.length, 0);

  useEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    detailHeading.current?.focus({ preventScroll: true });
    detailHeading.current?.scrollIntoView({ block: "start", behavior: "auto" });
  }, [selected.id]);

  const choose = (entry: Entry) => {
    setSelected(entry);
    const nextSound = partPronunciation(entry.part);
    if (nextSound) audio.play(nextSound);
    if (window.matchMedia("(max-width: 900px)").matches && selected.id !== entry.id) {
      focusPending.current = true;
    } else if (window.matchMedia("(max-width: 900px)").matches) {
      detailHeading.current?.focus({ preventScroll: true });
      detailHeading.current?.scrollIntoView({ block: "start", behavior: "auto" });
    }
  };

  return <main className="sound-library">
    <header className="library-heading">
      <div><span className="eyebrow">發音參考</span><h1>聲母・韻母庫</h1><p>按字母聽讀音，查看舌位、嘴形和例字。</p></div>
      <div className="library-counts"><span><strong>21</strong> 聲母</span><span><strong>36</strong> 韻母</span></div>
    </header>

    <div className="library-tools">
      <div className="library-filters" role="group" aria-label="篩選聲母或韻母">
        {([['all', '全部'], ['initial', '聲母'], ['final', '韻母']] as const).map(([value, label]) =>
          <button key={value} type="button" onClick={() => setFilter(value)} aria-pressed={filter === value}>{label}</button>)}
      </div>
      <div className="library-search"><label htmlFor="sound-search">找字母或例字</label><input id="sound-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="例如 n、ao、ü、你" autoComplete="off" spellCheck={false} />{query && <button type="button" onClick={() => setQuery("")}>清除</button>}</div>
    </div>

    <div className="library-layout">
      <section className="library-index" aria-label="聲母韻母索引">
        <p className="library-result-count" role="status">{count} 個發音{normalized && ` · 搜尋「${query.trim()}」`}</p>
        {groups.map((group) => <section className={`sound-family ${group.kind}`} key={group.id} aria-labelledby={`family-${group.id}`}>
          <header><h2 id={`family-${group.id}`}>{group.title}</h2>{group.note && <p>{group.note}</p>}</header>
          <div className="library-sounds">{group.entries.map((entry) => <button key={entry.id} type="button" className="library-sound" aria-label={`查看及聆聽${ROLE_LABELS[entry.part.role]} ${entry.part.text}`} aria-pressed={selected.id === entry.id} onClick={() => choose(entry)}>
            <span className="pinyin-mono">{entry.part.text}</span><SpeakerIcon />
          </button>)}</div>
        </section>)}
        {count === 0 && <div className="library-empty"><p>找不到這個發音。</p><button className="quiet-button" type="button" onClick={() => { setQuery(""); setFilter("all"); }}>查看全部聲母韻母 →</button></div>}
        <p className="library-index-note">y、w 是拼寫字母。韻母用完整形式列出；實際輸入以例字的鍵盤碼為準。</p>
      </section>

      <section className="library-detail" aria-labelledby="library-selected" data-library-sound={selected.id}>
        <div className="library-detail-top">
          <LetterTile part={selected.part} sound={sound} onPlay={sound ? () => audio.play(sound) : undefined} playing={audio.active && audio.isSelected(sound)} descriptionId={audio.id} />
          <div><h2 id="library-selected" ref={detailHeading} tabIndex={-1}>{ROLE_LABELS[selected.part.role]} <span className="pinyin-mono">{selected.part.text}</span></h2><p>例字 <strong>{selected.example.char}</strong> <span className="pinyin-mono">{selected.example.reading}</span></p><p>鍵盤 <code>{selected.example.code}</code></p></div>
        </div>
        <PronunciationGuide audio={audio} />
        <details className="library-example" key={selected.id}><summary>拆開看例字 · {selected.example.char}</summary><PinyinBoard example={selected.example} /></details>
      </section>
    </div>
  </main>;
}
