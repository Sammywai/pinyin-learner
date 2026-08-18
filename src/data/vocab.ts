import type { WordEntry } from "../types";

// Hand-curated curriculum vocabulary. Traditional characters only (enforced
// by test). syllables[i] is the toneless pinyin of trad[i]; tones are display
// data — typing never uses them. charGloss feeds the lookup tool per-char
// breakdown for curated words (full dictionary fills the rest).
//
// These entries also produce the green word chips in lessons with
// allowPhrase: keep them to real multi-char words only.

export const VOCAB: WordEntry[] = [
  { id: "ni-hao", trad: "你好", syllables: ["ni", "hao"], tones: [3, 3], gloss: "hello" },
  { id: "xie-xie", trad: "謝謝", syllables: ["xie", "xie"], tones: [4, 5], gloss: "thank you", charGloss: ["thank", "thank"] },
  { id: "wo-men", trad: "我們", syllables: ["wo", "men"], tones: [3, 5], gloss: "we, us" },
  { id: "jin-tian", trad: "今天", syllables: ["jin", "tian"], tones: [1, 1], gloss: "today" },
  { id: "ming-tian", trad: "明天", syllables: ["ming", "tian"], tones: [2, 1], gloss: "tomorrow" },
  { id: "xia-wu", trad: "下午", syllables: ["xia", "wu"], tones: [4, 3], gloss: "afternoon" },
  { id: "gong-zuo", trad: "工作", syllables: ["gong", "zuo"], tones: [1, 4], gloss: "work (n./v.)" },
  { id: "xiang-gang", trad: "香港", syllables: ["xiang", "gang"], tones: [1, 3], gloss: "Hong Kong" },
  { id: "tong-shi", trad: "同事", syllables: ["tong", "shi"], tones: [2, 4], gloss: "colleague" },
  { id: "hui-yi", trad: "會議", syllables: ["hui", "yi"], tones: [4, 4], gloss: "meeting" },
  { id: "kai-hui", trad: "開會", syllables: ["kai", "hui"], tones: [1, 4], gloss: "to hold a meeting" },
  { id: "tao-lun", trad: "討論", syllables: ["tao", "lun"], tones: [3, 4], gloss: "to discuss" },
  { id: "dian-nao", trad: "電腦", syllables: ["dian", "nao"], tones: [4, 3], gloss: "computer" },
  { id: "dian-hua", trad: "電話", syllables: ["dian", "hua"], tones: [4, 4], gloss: "telephone" },
  { id: "dian-you", trad: "電郵", syllables: ["dian", "you"], tones: [4, 2], gloss: "email" },
  { id: "wen-jian", trad: "文件", syllables: ["wen", "jian"], tones: [2, 4], gloss: "document" },
  { id: "xi-an", trad: "西安", syllables: ["xi", "an"], tones: [1, 1], gloss: "Xi'an (city)" },
  { id: "chang-an", trad: "長安", syllables: ["chang", "an"], tones: [2, 1], gloss: "Chang'an (ancient capital)" },
  // 20-word HK office drill set (L8) — the rest:
  { id: "gong-si", trad: "公司", syllables: ["gong", "si"], tones: [1, 1], gloss: "company" },
  { id: "ban-gong-shi", trad: "辦公室", syllables: ["ban", "gong", "shi"], tones: [4, 1, 4], gloss: "office" },
  { id: "ke-hu", trad: "客戶", syllables: ["ke", "hu"], tones: [4, 4], gloss: "client" },
  { id: "bao-gao", trad: "報告", syllables: ["bao", "gao"], tones: [4, 4], gloss: "report" },
  { id: "yin-hang", trad: "銀行", syllables: ["yin", "hang"], tones: [2, 2], gloss: "bank" },
  { id: "fa-piao", trad: "發票", syllables: ["fa", "piao"], tones: [1, 4], gloss: "invoice" },
  { id: "xin-jin", trad: "薪金", syllables: ["xin", "jin"], tones: [1, 1], gloss: "salary" },
  { id: "qing-jia", trad: "請假", syllables: ["qing", "jia"], tones: [3, 4], gloss: "to take leave" },
  { id: "he-yue", trad: "合約", syllables: ["he", "yue"], tones: [2, 1], gloss: "contract" },
  { id: "ding-dan", trad: "訂單", syllables: ["ding", "dan"], tones: [4, 1], gloss: "order (purchase)" },
];
