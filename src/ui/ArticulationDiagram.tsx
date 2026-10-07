import { useId, useState } from "react";
import type { ArticulationSequence, ArticulationStep, TonguePose } from "../data/articulation";

// Front of mouth is left, throat is right. All poses share the same anatomy.
const tongues: Record<TonguePose, string> = {
  low: "M112 199 Q176 197 239 191 Q288 187 323 180 L328 224 Q210 246 112 219Z",
  "front-open": "M112 190 Q153 164 204 165 Q256 168 323 185 L328 224 Q210 246 112 219Z",
  central: "M112 190 Q180 181 226 165 Q277 164 323 184 L328 224 Q210 246 112 219Z",
  "mid-back": "M112 193 Q174 193 233 157 Q280 142 323 179 L328 224 Q210 246 112 219Z",
  "mid-front": "M112 189 Q143 155 193 148 Q245 154 323 184 L328 224 Q210 246 112 219Z",
  "high-front": "M112 197 Q142 143 188 126 Q246 125 323 184 L328 224 Q210 246 112 219Z",
  "high-back": "M112 195 Q191 193 256 139 Q298 127 323 173 L328 224 Q210 246 112 219Z",
  "near-front": "M112 195 Q142 149 191 136 Q247 137 323 184 L328 224 Q210 246 112 219Z",
  "near-back": "M112 195 Q188 193 256 150 Q298 138 323 179 L328 224 Q210 246 112 219Z",
  alveolar: "M110 190 Q116 154 137 138 Q148 142 143 160 Q153 188 215 180 Q277 167 323 185 L328 224 Q210 246 112 219Z",
  "alveolar-release": "M110 192 Q116 171 137 158 Q150 163 144 177 Q165 192 219 180 Q277 168 323 185 L328 224 Q210 246 112 219Z",
  dental: "M118 156 Q120 146 126 159 Q133 188 215 180 Q277 168 323 185 L328 224 Q210 246 112 219Z",
  "dental-gap": "M114 173 Q119 163 128 172 Q141 192 215 180 Q277 168 323 185 L328 224 Q210 246 112 219Z",
  palatal: "M112 197 Q134 150 164 124 Q190 126 221 149 Q266 169 323 185 L328 224 Q210 246 112 219Z",
  "palatal-gap": "M112 197 Q135 158 169 137 Q190 138 221 158 Q266 173 323 185 L328 224 Q210 246 112 219Z",
  retroflex: "M112 197 Q149 192 173 141 Q185 113 191 118 Q198 143 184 170 Q220 187 267 175 Q301 173 323 185 L328 224 Q210 246 112 219Z",
  "retroflex-gap": "M112 197 Q149 192 173 154 Q185 133 192 137 Q198 153 184 175 Q220 187 267 175 Q301 173 323 185 L328 224 Q210 246 112 219Z",
  velar: "M112 197 Q192 196 251 143 Q280 117 298 146 Q316 166 323 180 L328 224 Q210 246 112 219Z",
  "velar-gap": "M112 197 Q192 197 251 161 Q280 137 298 164 Q316 178 323 186 L328 224 Q210 246 112 219Z",
};

const contactPoints = { lips: [83, 174], teeth: [118, 156], alveolar: [137, 138], palatal: [164, 124], retroflex: [191, 118], velar: [281, 133] };
const lipLabels = { closed: "雙唇閉合", flat: "嘴唇展開", round: "嘴唇收圓", open: "嘴巴張開", bite: "上齒碰下唇" };
const flowLabels = { oral: "氣從口腔出來", nasal: "氣從鼻腔出來", lateral: "氣從舌頭兩側出來", burst: "放開後弱送氣", aspirated: "放開後強送氣", friction: "氣流通過窄縫", none: "先擋住氣流" };

function Mouth({ step, id }: { step: ArticulationStep; id: string }) {
  const contact = step.lips === "bite" ? [105, 161] : step.contact && contactPoints[step.contact];
  const nasal = step.airflow === "nasal";
  const oral = !nasal && step.airflow !== "none" && step.airflow !== "lateral";
  return <svg className="articulation-canvas" viewBox="0 0 480 290" role="img" aria-labelledby={`${id}-title ${id}-description`}>
    <title id={`${id}-title`}>{`${step.symbol}：舌頭與嘴唇的位置`}</title>
    <desc id={`${id}-description`}>左邊是嘴巴前方，右邊是喉嚨。{step.instruction}{flowLabels[step.airflow]}。{lipLabels[step.lips]}。圖為簡化的側面示意。</desc>
    <defs><marker id={`${id}-arrow`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="var(--articulation-air, #3678a5)" /></marker></defs>
    <g className="mouth-anatomy" fill="none" stroke="var(--articulation-line, #53656b)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      <path d="M86 84L61 96L82 108L87 144M87 201Q90 232 153 248Q226 267 329 229" />
      <path d="M85 143Q123 140 137 138Q169 116 207 117Q247 116 281 133" />
      <path data-velum={nasal ? "lowered" : "raised"} d={nasal ? "M281 133Q299 148 309 173" : "M281 133Q303 125 327 139"} />
      <path d="M89 204Q103 230 151 236Q230 250 325 229" />
      <path d="M89 84Q182 66 267 82Q310 90 326 128" strokeWidth="2" opacity=".6" />
      <path d="M326 128L327 157L341 185L334 219" />
      <path d={step.lips === "closed" ? "M87 145L83 174L88 203" : step.lips === "bite" ? "M87 144L90 159M90 159Q98 157 105 160L102 169Q81 186 89 203" : "M87 144Q73 155 86 159M87 189Q73 190 89 203"} strokeWidth="4" />
    </g>
    <path className="mouth-tongue" data-tongue-pose={step.tongue} d={tongues[step.tongue]} fill="var(--articulation-tongue, #97c9bd)" stroke="var(--articulation-tongue-line, #24776a)" strokeWidth="2.5" />
    <g fill="var(--articulation-tooth, #fffdf6)" stroke="var(--articulation-line, #53656b)" strokeWidth="2">
      <path d="M104 145L117 145L115 164L104 161Z" /><path d="M106 197L118 196L116 212L104 211Z" />
    </g>
    {contact && <g className="mouth-contact" data-contact={step.contact}><circle cx={contact[0]} cy={contact[1]} r="9" fill="var(--articulation-contact, #dd9a35)" opacity=".25" /><circle cx={contact[0]} cy={contact[1]} r="4" fill="var(--articulation-contact, #dd9a35)" /></g>}
    <g className="mouth-air" fill="none" stroke="var(--articulation-air, #3678a5)" strokeWidth={step.airflow === "aspirated" ? "5" : "3"} strokeLinecap="round" markerEnd={`url(#${id}-arrow)`}>
      {nasal && <path data-airflow="nasal" d="M327 182Q326 150 309 112Q220 73 66 96" />}
      {oral && <path data-airflow={step.airflow} d="M83 174L48 174" />}
    </g>
    <g className="mouth-labels" fill="var(--articulation-ink, #20343d)" fontSize="22" fontFamily="inherit" textAnchor="middle">
      {[["1", 111, 104, 113, 145], ["2", 147, 52, 137, 138], ["3", 216, 81, 216, 117], ["4", 302, 104, 281, 133], ["5", 50, 59, 89, 84]].map(([number, x, y, targetX, targetY]) => <g key={number}>
        <path d={`M${x} ${Number(y) + 14}L${targetX} ${targetY}`} stroke="var(--articulation-line, #53656b)" strokeWidth="1.5" fill="none" />
        <circle cx={x} cy={y} r="15" fill="var(--articulation-inset, #f1f3ee)" /><text x={x} y={Number(y) + 7}>{number}</text>
      </g>)}
      <text x="216" y="221" fill="var(--articulation-tongue-line, #24776a)">舌頭</text>
      <text x="58" y="265">前方</text><text x="307" y="265">喉嚨</text>
    </g>
    <g className="mouth-front" transform="translate(372 100)">
      <text x="40" y="-15" textAnchor="middle" fontSize="22" fill="var(--articulation-ink, #20343d)">正面口形</text>
      <rect x="-6" y="-1" width="92" height="92" rx="46" fill="var(--articulation-inset, #f1f3ee)" />
      {step.lips === "round" ? <ellipse cx="40" cy="43" rx="17" ry="25" fill="var(--articulation-ink, #20343d)" stroke="var(--articulation-line, #53656b)" strokeWidth="5" /> : step.lips === "open" ? <ellipse cx="40" cy="43" rx="27" ry="26" fill="var(--articulation-ink, #20343d)" stroke="var(--articulation-line, #53656b)" strokeWidth="5" /> : step.lips === "closed" ? <path d="M10 43Q40 49 70 43" stroke="var(--articulation-line, #53656b)" strokeWidth="5" fill="none" /> : <ellipse cx="40" cy="43" rx="30" ry={step.lips === "bite" ? "8" : "11"} fill="var(--articulation-ink, #20343d)" stroke="var(--articulation-line, #53656b)" strokeWidth="5" />}
      {step.lips === "bite" && <path d="M17 35H63L60 43H20Z" fill="var(--articulation-tooth, #fffdf6)" />}
      {step.airflow !== "lateral" && <text x="40" y="115" textAnchor="middle" fontSize="21" fill="var(--articulation-ink, #20343d)">{lipLabels[step.lips]}</text>}
    </g>
    {step.airflow === "lateral" && <g className="mouth-lateral" transform="translate(366 211)">
      <text x="45" y="0" textAnchor="middle" fontSize="17" fill="var(--articulation-ink, #20343d)">俯視：氣走兩側</text>
      <path d="M27 60V28Q45 12 63 28V60" fill="var(--articulation-tongue, #97c9bd)" stroke="var(--articulation-tongue-line, #24776a)" strokeWidth="2" />
      <g fill="none" stroke="var(--articulation-air, #3678a5)" strokeWidth="3" markerEnd={`url(#${id}-arrow)`}><path data-airflow="lateral" d="M19 58Q7 38 18 19" /><path d="M71 58Q83 38 72 19" /></g>
    </g>}
  </svg>;
}

function SequenceDiagram({ sequence }: { sequence: ArticulationSequence }) {
  const id = `articulation-${useId().replace(/:/g, "")}`;
  const [index, setIndex] = useState(0);
  const step = sequence.steps[index];
  return <figure className="articulation-diagram" aria-label={sequence.label} data-articulation={sequence.id}>
    <div className="articulation-heading"><strong>看看發音位置</strong><span>側面示意</span></div>
    {sequence.steps.length > 1 && <div className="articulation-steps" role="group" aria-label="逐步看口形">
      {sequence.steps.map((item, position) => <button key={position} type="button" aria-pressed={position === index} onClick={() => setIndex(position)}><span>{position + 1}</span>{item.symbol}</button>)}
    </div>}
    <Mouth step={step} id={id} />
    <div className="articulation-anatomy">{["上齒", "上齒齦", "硬顎", "軟顎", "鼻腔"].map((label, position) => <span key={label}><b>{position + 1}</b>{label}</span>)}</div>
    <figcaption className="articulation-caption"><strong>{step.instruction}</strong>{!step.instruction.includes(flowLabels[step.airflow]) && <span className="articulation-flow">{flowLabels[step.airflow]}{step.voiced ? " · 聲帶振動" : ""}</span>}</figcaption>
    <div className="articulation-legend"><span><i className="legend-tongue" />舌頭</span><span><i className="legend-contact" />接觸位置</span><span><i className="legend-air" />氣流</span></div>
    <p className="articulation-note">簡化示意；舌形會因人及前後音改變。請配合讀音觀察。</p>
  </figure>;
}

export default function ArticulationDiagram({ sequence }: { sequence: ArticulationSequence }) {
  return <SequenceDiagram key={sequence.id} sequence={sequence} />;
}
