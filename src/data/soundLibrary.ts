import type { PinyinExample, PinyinPart } from "../types";
import { LESSONS, ex } from "./lessons";
import { teachingParts } from "./teachingParts";

export interface SoundLibraryEntry {
  id: string;
  part: PinyinPart;
  example: PinyinExample;
}

export interface SoundLibraryGroup {
  id: string;
  title: string;
  kind: "initial" | "final";
  note?: string;
  entries: SoundLibraryEntry[];
}

const courseExamples = LESSONS.flatMap((lesson) => lesson.steps.flatMap((step) =>
  step.kind === "visual" ? step.examples : []));

type ExampleRow = [sound: string, syllable: string, char: string, tone: number];

function group(id: string, title: string, kind: SoundLibraryGroup["kind"], rows: ExampleRow[], note?: string): SoundLibraryGroup {
  return { id, title, kind, note, entries: rows.map(([text, syllable, char, tone]) => {
    const existing = courseExamples.find((example) => example.char === char && example.syllables.length === 1 && example.syllables[0] === syllable);
    // Show the full final in this reference, even when the lesson splits it into medial + final.
    const example = { ...(existing ?? ex(syllable, char, tone)), parts: teachingParts(syllable) };
    return { id: `${kind}:${text}`, part: { text, role: kind }, example };
  }) };
}

/** Sound forms, not keyboard aliases: iu/ui/un appear as iou/uei/uen once each. */
export const SOUND_LIBRARY_GROUPS: SoundLibraryGroup[] = [
  group("bpmf", "b · p · m · f", "initial", [
    ["b", "bo", "波", 1], ["p", "po", "坡", 1], ["m", "mo", "摸", 1], ["f", "fa", "發", 1],
  ]),
  group("dtnl", "d · t · n · l", "initial", [
    ["d", "da", "大", 4], ["t", "ta", "他", 1], ["n", "ni", "你", 3], ["l", "la", "拉", 1],
  ]),
  group("gkh", "g · k · h", "initial", [
    ["g", "ge", "歌", 1], ["k", "ke", "客", 4], ["h", "hao", "好", 3],
  ]),
  group("jqx", "j · q · x", "initial", [
    ["j", "ji", "雞", 1], ["q", "qi", "七", 1], ["x", "xi", "西", 1],
  ]),
  group("retroflex", "zh · ch · sh · r", "initial", [
    ["zh", "zhi", "紙", 3], ["ch", "chi", "吃", 1], ["sh", "shi", "是", 4], ["r", "ri", "日", 4],
  ], "zh、ch、sh 各是一個聲母。這組示例裡的 i，與「你」的 i 不同。"),
  group("zcs", "z · c · s", "initial", [
    ["z", "zi", "字", 4], ["c", "ci", "次", 4], ["s", "si", "四", 4],
  ], "zi、ci、si 整體認讀；這裡的 i，與「你」的 i 不同。"),
  group("single", "單韻母", "final", [
    ["a", "a", "啊", 1], ["o", "o", "喔", 1], ["e", "e", "餓", 4],
    ["i", "ni", "你", 3], ["u", "wu", "五", 3], ["ü", "nü", "女", 3],
  ], "u、ü 是不同的音。沒有聲母時，i、u、ü 要按拼寫規則改寫。"),
  group("compound", "複韻母", "final", [
    ["ai", "ai", "愛", 4], ["ei", "bei", "杯", 1], ["ao", "hao", "好", 3], ["ou", "shou", "手", 3],
    ["ie", "xie", "謝", 4], ["üe", "yue", "月", 4], ["iou", "liu", "六", 4], ["uei", "shui", "水", 3],
  ], "這裡顯示完整韻母：iou、uei 有聲母時縮寫為 iu、ui。ie、üe 裡的 e 讀音與「餓」的 e 不同。"),
  group("rhotic", "捲舌韻母", "final", [["er", "er", "二", 4]], "er 是一個完整韻母，不能拆成 e 加上聲母 r。"),
  group("front-nasal", "前鼻韻母 · 收 n", "final", [
    ["an", "an", "安", 1], ["en", "ben", "本", 3], ["in", "pin", "拼", 1],
    ["uen", "wen", "文", 2], ["ün", "yun", "雲", 2],
  ], "uen 有聲母時縮寫為 un。ün 的兩點在 j、q、x 和 y 後省略。"),
  group("back-nasal", "後鼻韻母 · 收 ng", "final", [
    ["ang", "bang", "幫", 1], ["eng", "feng", "風", 1], ["ing", "ping", "平", 2], ["ong", "gong", "工", 1],
  ], "ng 留在同一個韻母內，不是另一個聲母。"),
  group("medial-finals", "帶介音的延伸韻母", "final", [
    ["ia", "jia", "加", 1], ["iao", "piao", "票", 4], ["ian", "jian", "件", 4], ["iang", "xiang", "香", 1],
    ["ua", "gua", "瓜", 1], ["uo", "wo", "我", 3], ["uai", "kuai", "快", 4], ["uan", "guan", "關", 1],
    ["uang", "guang", "光", 1], ["ueng", "weng", "翁", 1], ["üan", "yuan", "遠", 3], ["iong", "yong", "用", 4],
  ], "i、u、ü 可以作韻母開頭的介音；整個韻母仍然屬於一個音節。"),
];

export const SOUND_LIBRARY_ENTRIES = SOUND_LIBRARY_GROUPS.flatMap((section) => section.entries);
