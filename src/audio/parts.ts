import type { PinyinExample, PinyinPart } from "../types";
import { articulationFor, type ArticulationSequence } from "../data/articulation";

export interface PartPronunciation {
  label: string;
  reading: string;
  cue: string;
  detail?: string;
  recording: string;
  articulation?: ArticulationSequence;
}

interface PartSound {
  label: string;
  reading: string;
  cue: string;
  detail?: string;
  file: string;
}

// 教學呼讀音用輕短的母音幫助聽清聲母；不是英文字母名稱。
const initialCues = [
  ["b", "b(o)", "雙唇先合再放開，氣流較弱。"],
  ["p", "p(o)", "雙唇先合再放開，送出的氣較強。"],
  ["m", "m(o)", "雙唇輕合，氣從鼻腔出來。"],
  ["f", "f(o)", "上齒輕碰下唇，讓氣流擦過。"],
  ["d", "d(e)", "舌尖抵住上齒齦再放開，氣流較弱。"],
  ["t", "t(e)", "舌尖抵住上齒齦再放開，送氣較強。"],
  ["n", "n(e)", "舌尖抵住上齒齦，氣從鼻腔出來。"],
  ["l", "l(e)", "舌尖抵住上齒齦，氣從舌頭兩側出來。"],
  ["g", "g(e)", "舌根抬起再放開，氣流較弱。"],
  ["k", "k(e)", "舌根抬起再放開，送氣較強。"],
  ["h", "h(e)", "舌根接近軟顎，讓氣流擦過。"],
  ["j", "j(i)", "舌面前部先擋住氣流再放開，氣流較弱。"],
  ["q", "q(i)", "舌面前部先擋住氣流再放開，送氣較強。"],
  ["x", "x(i)", "舌面靠近硬顎前部，讓氣流擦過。"],
  ["zh", "zh(i)", "舌尖抬起，先擋住氣流再放開，送氣較弱。"],
  ["ch", "ch(i)", "舌尖抬起，先擋住氣流再放開，送氣較強。"],
  ["sh", "sh(i)", "舌尖抬起接近硬顎前部，讓氣流擦過。"],
  ["r", "r(i)", "舌尖抬起接近硬顎前部，聲帶一起振動。"],
  ["z", "z(i)", "舌尖靠近上齒背，先擋住氣流再放開，送氣較弱。"],
  ["c", "c(i)", "舌尖靠近上齒背，先擋住氣流再放開，送氣較強。"],
  ["s", "s(i)", "舌尖靠近上齒背，讓氣流擦過。"],
] as const;

const apicalInitials = new Set<string>(["zh", "ch", "sh", "r", "z", "c", "s"]);
const initialSounds = new Map<string, PartSound>(initialCues.map(([text, reading, cue], index) => [text, {
  label: "聲母呼讀音", reading, cue, file: `F${index + 1}.mp3`,
  detail: `${apicalInitials.has(text) ? "括號內的 i 是示範音節的舌尖音，與「衣」不同。" : "括號內的母音幫助聽清聲母。"}拼讀時聲母讀得短，直接接韻母，括號音不加入組合；輸入時不用多打一個字母。`,
}]));

const officialFinals = [
  ["a", 22, "嘴張開，舌位低，嘴唇不收圓。"],
  ["o", 23, "嘴唇收圓，嘴巴稍微張開。"],
  ["e", 24, "嘴唇不收圓，舌頭稍向後。"],
  ["ê", 25, "嘴唇不收圓，舌頭靠前、嘴稍張開。"],
  ["ai", 26, "從 a 滑向 i，連成一個音。"],
  ["ei", 27, "嘴略開後漸漸收窄，舌位往前上升。"],
  ["ao", 28, "從 a 開始，嘴唇漸漸收圓。"],
  ["ou", 29, "從 o 滑向 u，嘴唇漸漸收小。"],
  ["an", 30, "先讀 a，最後舌尖抵住上齒齦收 n。"],
  ["en", 31, "先讀 e，最後舌尖抵住上齒齦收 n。"],
  ["ang", 32, "先讀 a，最後舌根抬起收 ng。"],
  ["eng", 33, "先讀 e，最後舌根抬起收 ng。"],
  ["er", 34, "嘴微張，舌尖輕輕捲起。"],
  ["i", 35, "嘴微開、嘴唇扁平，舌尖靠近下門牙。"],
  ["u", 36, "嘴唇收圓、收小，舌頭稍向後。"],
  ["ü", 37, "保持 i 的舌位，再把嘴唇收圓。"],
] as const;

const finalSounds = new Map<string, PartSound>(officialFinals.map(([text, number, cue]) => [text, {
  label: "韻母讀音", reading: text, cue, file: `F${number}.mp3`,
}]));

const compoundFinals = [
  ["ie", "ye1", "從 i 滑向前面的 ê，連成一個音。", "ye"],
  ["üe", "yue1", "從 ü 滑向前面的 ê，連成一個音。", "yue"],
  ["in", "yin1", "先讀 i，最後舌尖抵住上齒齦收 n。", "yin"],
  ["ün", "yun1", "先讀 ü，最後舌尖抵住上齒齦收 n。", "yun"],
  ["ing", "ying1", "先讀 i，最後舌根抬起收 ng。", "ying"],
  ["ia", "ya1", "從 i 滑向 a，嘴巴漸漸張開。", "ya"],
  ["iao", "yao1", "從 i 經過 a，最後嘴唇收圓。", "yao"],
  ["ian", "yan1", "從 i 起，嘴稍張開，最後收 n。", "yan"],
  ["iang", "yang1", "從 i 滑向 a，最後舌根抬起收 ng。", "yang"],
  ["ua", "wa1", "從 u 滑向 a，嘴巴漸漸張開。", "wa"],
  ["uo", "wo1", "從 u 滑向 o，保持嘴唇收圓。", "wo"],
  ["uai", "wai1", "從 u 經過 a，再滑向 i。", "wai"],
  ["uan", "wan1", "從 u 滑向 a，最後舌尖收 n。", "wan"],
  ["uang", "wang1", "從 u 滑向 a，最後舌根收 ng。", "wang"],
  ["ueng", "weng1", "從 u 滑向 eng，最後舌根收 ng。", "weng"],
  ["üan", "yuan1", "從 ü 起，嘴稍張開，最後舌尖收 n。", "yuan"],
  ["iou", "you1", "從 i 經過 o，再滑向 u。", "you"],
  ["uei", "wei1", "從 u 起，漸漸展唇、收窄口形，連成一個音。", "wei"],
  ["uen", "wen1", "從 u 滑向 en，最後舌尖收 n。", "wen"],
] as const;

for (const [text, key, cue, spelling] of compoundFinals) finalSounds.set(text, {
  label: "韻母讀音", reading: text, cue, file: `${key}.mp3`,
  detail: `沒有聲母時拼寫為 ${spelling}；這裡聽的是韻母 ${text} 的讀音。`,
});
finalSounds.set("ong", {
  label: "示範音節", reading: "h + ong", cue: "嘴唇收圓，最後舌根抬起收 ng。", file: "hong1.mp3",
  detail: "用 hong 示範；h 是這個示範的聲母，留意後面的 ong。",
});
finalSounds.set("iong", {
  label: "韻母示範", reading: "iong", cue: "舌面向前、嘴唇收圓，最後舌根收 ng。", file: "yong1.mp3",
  detail: "沒有聲母時拼寫為 yong；y 是拼寫規則，並非另一個聲母。留意韻母 iong 的讀音。",
});

function previousPart(part: PinyinPart, context: PinyinExample): PinyinPart | undefined {
  let index = context.parts.indexOf(part);
  if (index < 0) {
    const matches = context.parts.map((candidate, i) => candidate.text === part.text && candidate.role === part.role ? i : -1).filter((i) => i >= 0);
    if (matches.length !== 1) return undefined;
    index = matches[0];
  }
  return context.parts[index - 1];
}

function contextualI(part: PinyinPart, context: PinyinExample): PartSound | undefined {
  const previous = previousPart(part, context);
  const initial = previous?.role === "initial" ? previous.text : undefined;
  if (!initial || !apicalInitials.has(initial)) return undefined;
  const retroflex = ["zh", "ch", "sh", "r"].includes(initial);
  return {
    label: "此處 i · 整體認讀音節", reading: initial === "r" ? "rì" : `${initial}i`, file: initial === "r" ? "ri4.mp3" : `${initial}i1.mp3`,
    cue: retroflex ? "舌尖抬起，保持舌尖的位置一起讀。" : "舌尖靠近上齒背，保持舌尖的位置一起讀。",
    detail: `${initial === "r" ? "用「日」rì 示範；" : ""}這裡的 i 不是「衣」的 i；${initial}i 整個一起讀，留意聲母後的舌尖音。`,
  };
}

/** Components use teaching sounds, rather than English letter names or arbitrary words. */
export function partPronunciation(part: PinyinPart, context?: PinyinExample): PartPronunciation | undefined {
  if (part.role === "spelling") return undefined;
  let sound: PartSound | undefined;
  let articulationText = part.text;
  let articulationInitial: string | undefined;
  if (part.role === "initial") sound = initialSounds.get(part.text);
  else if (part.role === "final" || part.role === "medial") {
    if (part.text === "i" && context) {
      sound = contextualI(part, context);
      if (sound) articulationInitial = previousPart(part, context)?.text;
      const matches = context.parts.filter((candidate) => candidate.text === "i" && candidate.role === part.role);
      if (!sound && !context.parts.includes(part) && matches.length > 1) return undefined;
    }
    let text = part.text;
    if ((text === "un" || text === "u") && context) {
      const previous = previousPart(part, context);
      const prefix = previous?.text;
      const syllable = context.syllables.length === 1 ? context.syllables[0] : undefined;
      if (text === "un" && (["j", "q", "x", "y"].includes(prefix ?? "") || /^(j|q|x|y)un$/.test(syllable ?? ""))) text = "ün";
      if (text === "u" && (["j", "q", "x", "y"].includes(prefix ?? "") || /^(j|q|x|y)u$/.test(syllable ?? ""))) text = "ü";
    }
    const full = text === "iu" ? "iou" : text === "ui" ? "uei" : text === "un" ? "uen" : text;
    articulationText = full;
    sound ??= finalSounds.get(full);
    if (sound && full !== text) sound = { ...sound, reading: full,
      detail: `${text} 是 ${full} 有聲母時的縮寫；聽完整韻母，再記住鍵盤上的 ${text}。` };
  }
  if (!sound) return undefined;
  const { file, ...description } = sound;
  return { ...description, label: part.role === "medial" ? "介音讀音" : description.label, recording: `${import.meta.env.BASE_URL}audio/parts/${file}`, articulation: articulationFor(articulationText, part.role, articulationInitial) };
}
