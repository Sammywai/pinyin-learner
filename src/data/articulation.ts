export type TonguePose = "low" | "front-open" | "central" | "mid-back" | "mid-front" | "high-front" | "high-back" | "near-front" | "near-back" | "alveolar" | "alveolar-release" | "dental" | "dental-gap" | "palatal" | "palatal-gap" | "retroflex" | "retroflex-gap" | "velar" | "velar-gap";
export type LipShape = "closed" | "flat" | "round" | "open" | "bite";
export type Airflow = "oral" | "nasal" | "lateral" | "burst" | "aspirated" | "friction" | "none";
export type Contact = "lips" | "teeth" | "alveolar" | "palatal" | "retroflex" | "velar";

export interface ArticulationStep {
  symbol: string;
  instruction: string;
  tongue: TonguePose;
  lips: LipShape;
  airflow: Airflow;
  contact?: Contact;
  voiced?: boolean;
}

export interface ArticulationSequence {
  id: string;
  label: string;
  steps: ArticulationStep[];
}

const vowel = (symbol: string, instruction: string, tongue: TonguePose, lips: LipShape): ArticulationStep => ({ symbol, instruction, tongue, lips, airflow: "oral" });
const a = vowel("a", "嘴張開，舌頭放低。", "low", "open");
const o = vowel("o", "嘴唇收圓，舌頭稍向後。", "mid-back", "round");
const e = vowel("e", "舌頭稍向後，嘴唇不收圓。", "mid-back", "flat");
const frontOpen = vowel("前開母音", "舌頭靠前，嘴巴稍張開。", "front-open", "open");
const central = vowel("中間母音", "舌頭放鬆在中間，嘴巴稍張開。", "central", "flat");
const i = vowel("i", "舌面前部抬高，舌尖靠近下門牙；嘴唇展平。", "high-front", "flat");
const u = vowel("u", "舌面後部抬高，嘴唇收圓、收小。", "high-back", "round");
const ü = vowel("ü", "保持 i 的舌位，再把嘴唇收圓。", "high-front", "round");
const n: ArticulationStep = { symbol: "n", instruction: "舌尖抵住上齒齦，氣從鼻腔出來。", tongue: "alveolar", lips: "flat", airflow: "nasal", contact: "alveolar" };
const ng: ArticulationStep = { symbol: "ng", instruction: "舌面後部抵住軟顎，氣從鼻腔出來。", tongue: "velar", lips: "flat", airflow: "nasal", contact: "velar" };
const endI = vowel("收窄", "舌位向前抬高，口形漸漸收窄。", "near-front", "flat");
const endU = vowel("收圓", "嘴唇漸漸收圓、收小。", "near-back", "round");

function stop(symbol: string, tongue: TonguePose, release: TonguePose, contact: Contact, instruction: string, aspirated = false): ArticulationStep[] {
  return [
    { symbol: `${symbol} · 先擋住`, instruction, tongue, lips: contact === "lips" ? "closed" : "flat", airflow: "none", contact },
    { symbol: `${symbol} · 再放開`, instruction: aspirated ? "放開阻擋，送出的氣較強。" : "放開阻擋，送出的氣較弱。", tongue: release, lips: "flat", airflow: aspirated ? "aspirated" : "burst" },
  ];
}

const initials = new Map<string, ArticulationStep[]>([
  ["b", stop("b", "central", "central", "lips", "雙唇先合起，擋住氣流。")],
  ["p", stop("p", "central", "central", "lips", "雙唇先合起，擋住氣流。", true)],
  ["m", [{ symbol: "m", instruction: "雙唇輕合，氣從鼻腔出來。", tongue: "central", lips: "closed", airflow: "nasal", contact: "lips" }]],
  ["f", [{ symbol: "f", instruction: "上齒輕碰下唇，讓氣流擦過。", tongue: "central", lips: "bite", airflow: "friction", contact: "teeth" }]],
  ["d", stop("d", "alveolar", "alveolar-release", "alveolar", "舌尖抵住上齒齦，先擋住氣流。")],
  ["t", stop("t", "alveolar", "alveolar-release", "alveolar", "舌尖抵住上齒齦，先擋住氣流。", true)],
  ["n", [n]],
  ["l", [{ symbol: "l", instruction: "舌尖抵住上齒齦，氣從舌頭兩側出來。", tongue: "alveolar", lips: "flat", airflow: "lateral", contact: "alveolar" }]],
  ["g", stop("g", "velar", "velar-gap", "velar", "舌面後部抵住軟顎，先擋住氣流。")],
  ["k", stop("k", "velar", "velar-gap", "velar", "舌面後部抵住軟顎，先擋住氣流。", true)],
  ["h", [{ symbol: "h", instruction: "舌面後部接近軟顎，留窄縫讓氣流擦過。", tongue: "velar-gap", lips: "flat", airflow: "friction" }]],
  ["j", stop("j", "palatal", "palatal-gap", "palatal", "舌面前部抵住硬顎前部，舌尖向下。")],
  ["q", stop("q", "palatal", "palatal-gap", "palatal", "舌面前部抵住硬顎前部，舌尖向下。", true)],
  ["x", [{ symbol: "x", instruction: "舌面前部接近硬顎前部，舌尖向下；留窄縫讓氣流擦過。", tongue: "palatal-gap", lips: "flat", airflow: "friction" }]],
  ["zh", stop("zh", "retroflex", "retroflex-gap", "retroflex", "舌尖輕輕抬到上齒齦後方，先擋住氣流。")],
  ["ch", stop("ch", "retroflex", "retroflex-gap", "retroflex", "舌尖輕輕抬到上齒齦後方，先擋住氣流。", true)],
  ["sh", [{ symbol: "sh", instruction: "舌尖輕輕抬到上齒齦後方，留窄縫讓氣流擦過。", tongue: "retroflex-gap", lips: "flat", airflow: "friction" }]],
  ["r", [{ symbol: "r", instruction: "舌尖輕輕抬起，接近上齒齦後方，保留空隙；氣流柔和，聲帶一起振動。", tongue: "retroflex-gap", lips: "flat", airflow: "oral", voiced: true }]],
  ["z", stop("z", "dental", "dental-gap", "teeth", "舌尖靠近上齒背，先擋住氣流。")],
  ["c", stop("c", "dental", "dental-gap", "teeth", "舌尖靠近上齒背，先擋住氣流。", true)],
  ["s", [{ symbol: "s", instruction: "舌尖靠近上齒背，留窄縫讓氣流擦過。", tongue: "dental-gap", lips: "flat", airflow: "friction" }]],
]);

const finals = new Map<string, ArticulationStep[]>([
  ["a", [a]], ["o", [o]], ["e", [e]], ["ê", [{ ...frontOpen, symbol: "ê" }]],
  ["i", [i]], ["u", [u]], ["ü", [ü]],
  ["ai", [a, endI]], ["ei", [vowel("起音", "嘴略張開，舌頭靠前。", "mid-front", "flat"), endI]],
  ["ao", [a, endU]], ["ou", [o, u]],
  ["an", [a, n]], ["en", [central, n]], ["ang", [a, ng]], ["eng", [central, ng]],
  ["er", [vowel("er", "嘴微張，舌尖輕輕抬起。", "retroflex-gap", "flat")]],
  ["ie", [i, { ...frontOpen, symbol: "ê" }]], ["üe", [ü, { ...frontOpen, symbol: "ê" }]],
  ["in", [i, n]], ["ün", [ü, { ...n, lips: "round" }]], ["ing", [i, ng]],
  ["ia", [i, a]], ["iao", [i, a, endU]], ["ian", [i, frontOpen, n]], ["iang", [i, a, ng]],
  ["ua", [u, a]], ["uo", [u, o]], ["uai", [u, a, endI]],
  ["uan", [u, a, n]], ["uang", [u, a, ng]], ["ueng", [u, central, ng]],
  ["üan", [ü, frontOpen, n]], ["iou", [i, o, u]], ["uei", [u, vowel("中間", "嘴唇展開，舌頭靠前。", "mid-front", "flat"), endI]],
  ["uen", [u, central, n]], ["ong", [vowel("起音", "嘴唇收圓，舌面後部抬高；舌位比 u 稍低。", "near-back", "round"), { ...ng, lips: "round" }]],
  ["iong", [i, vowel("收圓", "舌位移向後方，嘴唇收圓。", "near-back", "round"), { ...ng, lips: "round" }]],
]);

const sequences = new Map<string, ArticulationSequence>();
for (const [text, steps] of initials) sequences.set(`initial:${text}`, { id: `initial:${text}`, label: `${text} 的發音位置`, steps });
for (const [text, steps] of finals) sequences.set(`final:${text}`, { id: `final:${text}`, label: `${text} 的口形變化`, steps });
for (const initial of ["zh", "ch", "sh", "r", "z", "c", "s"]) {
  const retroflex = ["zh", "ch", "sh", "r"].includes(initial);
  sequences.set(`apical:${initial}`, {
    id: `apical:${initial}`, label: `${initial}i 中 i 的發音位置`,
    steps: [{ symbol: `${initial}i 的 i`, instruction: retroflex ? "保留抬起的舌尖，接著讀舌尖音；不是「衣」的 i。" : "舌尖保持靠近上齒背，接著讀舌尖音；不是「衣」的 i。", tongue: retroflex ? "retroflex-gap" : "dental-gap", lips: "flat", airflow: "oral", voiced: true }],
  });
}

/** Teaching approximation, not an anatomical scale model or a sound synthesis model. */
export function articulationFor(text: string, role: "initial" | "final" | "medial" | "spelling", contextualInitial?: string): ArticulationSequence | undefined {
  if (role === "spelling") return undefined;
  if (role === "initial") return sequences.get(`initial:${text}`);
  if (text === "i" && contextualInitial) {
    const contextual = sequences.get(`apical:${contextualInitial}`);
    if (contextual) return contextual;
  }
  return sequences.get(`final:${text}`);
}
