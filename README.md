#  中文拼音打字學習 (PINYIN Learner)

A self-contained web app that teaches **absolute beginners** to type Traditional
Chinese with Mandarin pinyin — no installation, no accounts, no backend.
Everything runs in the browser and progress is saved locally.

Built for real-world transfer: the simulated input method follows the same
conventions as Windows Microsoft Pinyin (9 candidates per page, Page Down
paging, number-key picks, `v` = ü, apostrophe syllable separators, Shift
switches 中/EN), so skills learned here work on office machines.

![Lesson map](assets/screenshot-map.png)

![Typing drill with candidate bar](assets/screenshot-typing.png)

## What it does

- **13 progressive lessons** — each teaches one mechanic:
  - Keyboard basics → initials/finals → typing syllables → your first word
  - Spelling rules: y/w rewriting, the ü family (`ju` vs `lü`, `v` key)
  - Shortened finals (`iu`/`ui`/`un`) and tone-mark placement
  - The ~400-syllable inventory and apostrophe boundaries (`xi'an` = 西安)
  - Word formation: whole-word candidates vs character-by-character
  - Homophones, candidate paging, tones, 20 HK office words, full sentences
    with punctuation and English/Chinese switching
- **查字典 (built-in dictionary)** — paste any Traditional word to see each
  character's pinyin, tone, initial/final, and meaning (with audio); or look
  up words from pinyin. One tap from every screen.
- **Full Traditional dictionary** — CC-CEDICT + Unihan (~86,000 word keys),
  so any word is typeable in free practice
- **Practice modes** — dictation (gloss/audio → type), free playground with
  per-character annotation, 60-second speed mode, and a mastery test that
  checks the 20 characters/minute target over a 500-word HK office list
- **Audio optional everywhere** — Web Speech API when available, silent
  no-op otherwise

## Tech

TypeScript · React 18 · Vite 7 · Tailwind CSS 4 · Vitest. No runtime
dependencies beyond React. The dictionary (≈10 MB) is fetched lazily only
by the screens that need it.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

Tests and tooling:

```bash
npm test                        # unit + data-integrity tests
node scripts/e2e-walkthrough.mjs  # full 13-lesson keyboard-only walkthrough + speed benchmark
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
  `docs/phase1/hk-office-500.tsv` (Traditional, pinyin cross-checked against
  CC-CEDICT — see `docs/phase1/pinyin-report.txt`).

## License

Code: [CC BY-NC-SA 4.0](LICENSE.md) — free to use, share, and adapt for
**non-commercial** purposes with attribution. Dictionary data files retain
their source licenses (CC BY-SA 4.0 for CC-CEDICT derivatives, Unicode
License v3 for Unihan derivatives) — see `THIRD_PARTY_NOTICES.md`.
