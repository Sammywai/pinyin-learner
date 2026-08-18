import type { WordEntry } from "../types";
import { VOCAB } from "./vocab";

// The 20-word HK office drill set (lesson L8), resolved against curated
// VOCAB so there is one source of truth. Integrity test enforces exactly 20.
export const OFFICE_DRILL_IDS: string[] = [
  "ni-hao",
  "xie-xie",
  "gong-si",
  "ban-gong-shi",
  "tong-shi",
  "ke-hu",
  "dian-nao",
  "dian-hua",
  "wen-jian",
  "dian-you",
  "hui-yi",
  "gong-zuo",
  "bao-gao",
  "yin-hang",
  "fa-piao",
  "xin-jin",
  "qing-jia",
  "he-yue",
  "ding-dan",
  "xiang-gang",
];

export const OFFICE_DRILL: WordEntry[] = OFFICE_DRILL_IDS.map(
  (id) => VOCAB.find((w) => w.id === id)!,
);
