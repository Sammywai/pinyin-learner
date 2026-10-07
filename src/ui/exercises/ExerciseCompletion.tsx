import { UI } from "../../data/uiStrings";

type Props = { errors: number } & (
  | { kind: "characters"; items: { char: string; code: string }[] }
  | { kind: "sentence"; text: string; parts: number }
);

export default function ExerciseCompletion(props: Props) {
  const count = props.kind === "characters" ? props.items.length : props.parts;
  return <div className="exercise-finish" role="status">
    <div className="finish-heading">
      <svg className="finish-check" viewBox="0 0 56 56" fill="none" aria-hidden="true">
        <circle cx="28" cy="28" r="23" />
        <path d="m17 28 7 7 15-16" pathLength="1" />
      </svg>
      <div><span className="finish-caption">{props.kind === "characters" ? "這組字，打出來了" : "整句，打出來了"}</span><h2>{UI.exercises.done}</h2></div>
      <span className="finish-count pinyin-mono">{count} / {count}</span>
    </div>
    {props.kind === "characters"
      ? <ol className="finish-output" aria-label="剛才輸入的字與鍵盤拼音">{props.items.map((item, i) => <li key={i} style={{ animationDelay: `${Math.min(i, 6) * 40}ms` }}><span>{item.char}</span><span className="pinyin-mono" aria-label={`鍵盤輸入 ${item.code}`}>{item.code}</span></li>)}</ol>
      : <p className="finish-sentence">{props.text}</p>}
    <div className="finish-summary">
      <span><strong>{count}</strong> {props.kind === "characters" ? "字已輸入" : "部分已完成"}</span>
      <span>{props.errors === 0 ? props.kind === "characters" ? "揀字無誤" : "輸入無誤" : <>修正 <strong>{props.errors}</strong> 次，再完成</>}</span>
    </div>
  </div>;
}
