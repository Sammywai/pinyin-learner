import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import TypingKeyboard from "./TypingKeyboard";

const render = (props: Partial<Parameters<typeof TypingKeyboard>[0]> = {}) => renderToStaticMarkup(
  <TypingKeyboard enabled mode="cn" onKey={() => {}} {...props} />,
);
const buttons = (html: string) => html.match(/<button\b[^>]*>/g) ?? [];
const key = (html: string, value: string) => buttons(html).find((button) => button.includes(`data-key="${value}"`))!;

describe("typing keyboard accessibility and IME controls", () => {
  it("offers every pinyin letter, numbered candidates and common typing controls as native buttons", () => {
    const html = render();
    expect(html).toContain('role="group" aria-label="畫面鍵盤"');
    for (const letter of "abcdefghijklmnopqrstuvwxyz") {
      expect(key(html, letter)).toContain(`aria-label="按 ${letter} 鍵"`);
    }
    for (const value of [..."1234567890", "Backspace", "Enter", " ", "Shift", "Escape", "PageUp", "PageDown", ",", ".", "&#x27;"]) {
      expect(key(html, value)).toContain('type="button"');
      expect(key(html, value)).toContain('aria-label="');
    }
    expect(buttons(html)).toHaveLength(46);
  });

  it("shows physical key feedback without changing buttons into toggles", () => {
    const html = render({ pressedKey: "N" });
    expect(key(html, "n")).toContain('data-pressed="true"');
    expect((html.match(/data-pressed="true"/g) ?? [])).toHaveLength(1);
    expect(html).not.toContain("aria-pressed");
  });

  it("disables unavailable Chinese selection and paging while keeping letters usable", () => {
    const html = render({ hasBuffer: false, canPageBack: false, canPageForward: false });
    for (const value of [..."1234567890", "Backspace", "Enter", " ", "Escape", "PageUp", "PageDown"]) {
      expect(key(html, value)).toContain('disabled=""');
    }
    expect(key(html, "n")).not.toContain("disabled");
    expect(key(html, "Shift")).not.toContain("disabled");
    expect(key(render(), "0")).toContain('disabled=""');
  });

  it("keeps English numbers and Space usable with an empty buffer, and names English punctuation", () => {
    const html = render({ mode: "en", hasBuffer: false });
    for (const value of [..."1234567890", " "]) expect(key(html, value)).not.toContain("disabled");
    expect(key(html, "Shift")).toContain("切換中文");
    expect(key(html, ",")).toContain("輸入英文逗號");
    expect(key(html, ".")).toContain("輸入英文句號");
    expect(key(html, "PageDown")).toContain('disabled=""');
  });

  it("disables every key when typing is disabled", () => {
    for (const button of buttons(render({ enabled: false }))) expect(button).toContain('disabled=""');
  });
});
