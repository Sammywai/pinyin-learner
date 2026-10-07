#  中文拼音打字學習 (PINYIN Learner)

A browser learning studio for **Mandarin speakers who read Chinese and have
partial pinyin knowledge**. Learn to type Traditional Chinese through visible
examples, guided practice, then recall. No accounts or backend; progress stays
in the current browser.

[Try the live demo](https://sammywai.github.io/pinyin-learner/)

![Learning studio](assets/screenshot-map.png)

![Visual initial/final lesson](assets/screenshot-typing.png)

## What it does

- **27 open lessons** across six stages. Every lesson follows
  今天學什麼 → 看示範 → 跟著做 → 自己試 → 重點回顧.
- First four lessons show the typing loop, label `n/m/b` and `i/a`, build
  `ni/ma/ba`, then introduce `h + ao` before asking for「你好」.
- Initial families, compound/nasal/medial finals, zero initials, `y/w`,
  `ü`, shortened spellings, apostrophe boundaries, homophones, paging,
  office words, sentences, punctuation and Chinese/English switching.
- Large labeled lowercase tiles, replayable motion, keyboard and touch
  controls, hints, explanations and explicit continuation. Reduced-motion
  preferences are respected. Recall hides role colors and spelling hints.
- Reading and keyboard code are separate: `nǐ → ni`, `lǜ → lv`.
  Ordinary typing does not need tone marks. Numbers pick candidates;
  Enter/Space pick the first; Shift changes Chinese/English; Page Down/Up
  page candidates. On-screen controls provide the same actions by touch.
- **Versioned local progress:** old course history and totals are retained;
  redesigned lessons start a separate completion record. Resume at the saved
  lesson step. Hint use is recorded immediately; independent completion is
  distinguished from assisted completion.
- **Dictionary:** Traditional character/word lookup and reverse pinyin
  lookup, with pronunciation, initial/final and optional audio. Full data
  derives from CC-CEDICT and Unihan (~86,000 word keys).
- **Four practice modes always available:** free typing with annotations,
  familiar-word dictation (Chinese text available with audio off), 60-second
  speed mode, and three-round typing performance check using the existing
  500-word HK office list. Accuracy comes before speed; English meanings and
  tone-symbol recall are not typing assessment gates.
- **Audio optional:** bundled Mandarin recordings for course examples and
  pronunciation parts, with visible playback status. Other words use optional
  Web Speech API voices, whose availability depends on browser/device.

Automated checks cover mechanics and content. Educational effectiveness still
needs learner trials.

## Tech

TypeScript · React 18 · Vite 7 · Tailwind CSS 4 · Vitest. No runtime
dependencies beyond React. The dictionary (≈10 MB) is fetched lazily only
by the screens that need it.

## Run it

```bash
npm ci
npm run dev        # http://localhost:5173
```

Tests and tooling (browser scripts auto-detect cached Chromium on macOS; elsewhere
set `CHROMIUM_PATH` to an installed Chromium executable):

```bash
npm run build                   # type-check and production build
npm test                        # engine, curriculum coverage, spelling, migration/resume
node scripts/e2e-walkthrough.mjs  # whole-course UI walkthrough + responsive/practice checks
node scripts/fuzz-playground.mjs  # 300-word "any word typable" fuzz
npm run data                    # regenerate the dictionary from CC-CEDICT + Unihan
```

## Data & attribution

- Dictionary data derived from **CC-CEDICT** (CC BY-SA 4.0) —
  https://www.mdbg.net/chinese/dictionary?page=cc-cedict
- Character readings from **Unihan** (Unicode License v3) —
  https://www.unicode.org/Public/UCD/latest/ucd/
- See `THIRD_PARTY_NOTICES.md` for the full notices.
- The curated 500-word HK office list lives in
  `data/hk-office-500.tsv` (Traditional, pinyin cross-checked against
  CC-CEDICT). Regeneration writes its check report under ignored `.cache/`.

## Hosting and privacy

This is a static app: no rented server, account, database, or API key is needed.
GitHub Pages can host the production `dist/` folder for free from a public repo;
build with `npm run build -- --base=/pinyin-learner/` for a project site. A build
and deployment workflow in `.github/workflows/pages.yml` verifies the release
and publishes updates from `main` once Pages uses GitHub Actions as its source.

Progress is stored in this browser only. The app contains no analytics or
tracking integration. Optional browser speech may use the browser vendor's
speech service. GitHub handles website requests when hosted on Pages.

## License

Code: [CC BY-NC-SA 4.0](LICENSE.md) — free to use, share, and adapt for
**non-commercial** purposes with attribution. Dictionary data files retain
their source licenses (CC BY-SA 4.0 for CC-CEDICT derivatives, Unicode
License v3 for Unihan derivatives) — see `THIRD_PARTY_NOTICES.md`.

This non-commercial license makes the original code source available; it is
not an OSI-approved open-source license. Third-party data and audio retain
their separate terms.
