import { SYLLABLES } from "./syllables";
import type { PinyinPart } from "../types";

const ZERO_FINALS: Record<string, string> = { yi: "i", ya: "ia", ye: "ie", yao: "iao", you: "iou", yan: "ian", yin: "in", yang: "iang", ying: "ing", yong: "iong", yu: "ü", yue: "üe", yuan: "üan", yun: "ün", wu: "u", wa: "ua", wo: "uo", wai: "uai", wei: "uei", wan: "uan", wen: "uen", wang: "uang", weng: "ueng" };
/** Pronunciation teaching parts, separate from the engine's written forms. */
export function teachingParts(base: string): PinyinPart[] {
  const s = SYLLABLES.get(base);
  if (!s || (!s.initial && /^[yw]/.test(base) && !ZERO_FINALS[base])) return [{ text: base, role: "spelling" }];
  const final = ZERO_FINALS[base] ?? (/^[jqx]$/.test(s.initial)
    ? ({ u: "ü", ue: "üe", uan: "üan", un: "ün", iu: "iou" } as Record<string, string>)[s.final] ?? s.final
    : ({ iu: "iou", ui: "uei", un: "uen" } as Record<string, string>)[s.final] ?? s.final);
  return [...(s.initial ? [{ text: s.initial, role: "initial" as const }] : []), { text: final, role: "final" }];
}
