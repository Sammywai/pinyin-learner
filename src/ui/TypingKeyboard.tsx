interface Props {
  enabled: boolean;
  mode: "cn" | "en";
  pressedKey?: string | null;
  onKey: (key: string) => void;
  hasBuffer?: boolean;
  canPageForward?: boolean;
  canPageBack?: boolean;
}

const LETTER_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

/** A clickable view of the same keys handled by the typing area's IME. */
export default function TypingKeyboard({
  enabled,
  mode,
  pressedKey,
  onKey,
  hasBuffer = true,
  canPageForward = true,
  canPageBack = true,
}: Props) {
  const pressed = pressedKey?.length === 1 ? pressedKey.toLowerCase() : pressedKey;
  const button = (key: string, text: string, label: string, disabled = false, className = "") => (
    <button
      key={key}
      type="button"
      className={className}
      data-key={key}
      data-pressed={pressed === key}
      aria-label={label}
      disabled={!enabled || disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => onKey(key)}
    >
      {text}
    </button>
  );

  return (
    <div className="virtual-keyboard typing-keyboard" role="group" aria-label="畫面鍵盤">
      <div className="keyboard-row typing-keyboard-numbers">
        {[..."1234567890"].map((key) => button(key, key, mode === "cn" ? `揀選第 ${key} 個候選字` : `按 ${key} 鍵`, mode === "cn" && (key === "0" || !hasBuffer)))}
      </div>
      {LETTER_ROWS.map((row, index) => (
        <div key={row} className="keyboard-row">
          {[...row].map((key) => button(key, key.toUpperCase(), `按 ${key} 鍵`))}
          {index === 2 && <>
            {button("'", "'", "輸入撇號，分隔音節")}
            {button(",", mode === "cn" ? "，" : ",", mode === "cn" ? "輸入中文逗號" : "輸入英文逗號")}
            {button(".", mode === "cn" ? "。" : ".", mode === "cn" ? "輸入中文句號" : "輸入英文句號")}
          </>}
        </div>
      ))}
      <div className="keyboard-row typing-keyboard-actions">
        {button("Shift", "中 / 英", mode === "cn" ? "切換英文，Shift" : "切換中文，Shift", false, "wide-key mode-key")}
        {button("Backspace", "⌫", "退一格，Backspace", !hasBuffer, "wide-key")}
        {button(" ", "Space", mode === "cn" ? "揀選第一個候選字，Space" : "輸入空格，Space", mode === "cn" && !hasBuffer, "wide-key space-key")}
        {button("Enter", "Enter ↵", mode === "cn" ? "揀選第一個候選字，Enter" : "英文上屏，Enter", !hasBuffer, "wide-key")}
      </div>
      <div className="keyboard-row typing-keyboard-paging">
        {button("PageUp", "← 上一頁", "候選字上一頁，Page Up", mode === "en" || !canPageBack, "wide-key")}
        {button("PageDown", "下一頁 →", "候選字下一頁，Page Down", mode === "en" || !canPageForward, "wide-key")}
        {button("Escape", "清除", "清除拼音輸入，Escape", !hasBuffer, "wide-key")}
      </div>
    </div>
  );
}
