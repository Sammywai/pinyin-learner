import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PinyinPart } from "../types";
import { partPronunciation } from "../audio/parts";
import { LetterTile } from "./PinyinBoard";

const initial: PinyinPart = { text: "n", role: "initial" };

describe("pronunciation tile disclosure", () => {
  it("teaching tiles expose keyboard-accessible sound controls", () => {
    const html = renderToStaticMarkup(<LetterTile part={initial} sound={partPronunciation(initial)} onPlay={() => {}} />);
    expect(html).toContain('<button type="button"');
    expect(html).toContain('aria-label="播放聲母 n 的聲母呼讀音"');
    expect(html).toContain('class="tile-speaker"');
  });

  it.each([{ blank: true }, { neutral: true }, { blank: true, neutral: true }])("does not reveal pronunciation in hidden assessment tiles %j", (hidden) => {
    const html = renderToStaticMarkup(<LetterTile part={initial} {...hidden} sound={partPronunciation(initial)} onPlay={() => {}} />);
    expect(html).not.toContain("<button");
    expect(html).not.toContain("aria-label");
    expect(html).not.toContain("tile-speaker");
    if (hidden.blank) expect(html).not.toContain('class="tile-letter">n<');
    if (hidden.neutral) expect(html).not.toContain("聲母");
  });
});
