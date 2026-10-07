import type { ConceptId, ExerciseDef, ExerciseMeta, Lesson, LessonId, LessonStage, LessonStep, PinyinExample, PinyinPart } from "../types";
import { SYLLABLES } from "./syllables";
import { syllableDisplay } from "./tonemarks";
import { VOCAB } from "./vocab";
import { OFFICE_DRILL_IDS } from "./officeDrill";
import { teachingParts } from "./teachingParts";

export const CURRICULUM_VERSION = 2;
export const STAGES: { id: LessonStage; title: string; subtitle: string }[] = [
  { id: "start", title: "第一個字，第一個詞", subtitle: "看懂拼音的零件，再親手打出你好" },
  { id: "letters", title: "認識字母家族", subtitle: "每次一小組，用熟悉的字練習" },
  { id: "finals", title: "把音節拼起來", subtitle: "從兩塊到三塊，韻母也可以有多個字母" },
  { id: "spelling", title: "讀音變成鍵盤輸入", subtitle: "看清拼寫規則，知道實際按哪些鍵" },
  { id: "words", title: "選對字，打完整詞", subtitle: "同音字、翻頁與詞語，一步一步來" },
  { id: "practice", title: "用在日常工作", subtitle: "先打準，再慢慢打快" },
];
const tile = (text: string, role: PinyinPart["role"]): PinyinPart => ({ text, role });
export function exampleConcepts(e: PinyinExample): ConceptId[] {
  return [...e.parts.map((p) => `${p.role}:${p.text}`), ...e.syllables.map((s) => `syllable:${s}`),
    ...[...e.char].map((char, i) => `word:${char}:${e.syllables[i]}`),
    `word:${e.char}:${e.syllables.join("+")}`, `code:${e.code}`, ...(e.rule ? [e.rule] : [])];
}
export function ex(base: string, char: string, tone = 0, parts?: PinyinPart[], note?: string, rule?: string): PinyinExample {
  const s = SYLLABLES.get(base);
  if (!s) throw new Error(`Unknown teaching syllable: ${base}`);
  return { char, syllables: [base], reading: syllableDisplay(base, tone), code: base.replace(/ü/g, "v"),
    parts: parts ?? teachingParts(base), note, rule };
}
function phrase(id: string): PinyinExample {
  const w = VOCAB.find((word) => word.id === id);
  if (!w) throw new Error(`Unknown teaching word: ${id}`);
  return { char: w.trad, syllables: w.syllables, reading: w.syllables.map((s, i) => syllableDisplay(s, w.tones[i])).join(" "),
    code: w.syllables.map((s, i) => `${i > 0 && /^[aoe]/.test(s) ? "'" : ""}${s.replace(/ü/g, "v")}`).join(""),
    parts: w.syllables.flatMap(teachingParts),
    note: `${w.trad}有 ${w.syllables.length} 個音節。先逐字打，再試整詞輸入。` };
}
const NI = ex("ni", "你", 3), MA = ex("ma", "媽", 1), BA = ex("ba", "八", 1), HAO = ex("hao", "好", 3);
const HELLO = phrase("ni-hao");
const unique = (values: string[]) => [...new Set(values)];
function meta(support: ExerciseMeta["support"], requires: string[], hint: string, explanation = hint): ExerciseMeta {
  return { support, requires: unique(requires), hint, explanation };
}
function match(prompt: string, options: string[], answer: number, requires: string[], hint: string, support: ExerciseMeta["support"] = "independent"): ExerciseDef {
  return { kind: "click-match", prompt, options, answer, ...meta(support, requires, hint) };
}
function assemble(e: PinyinExample, missing: number, options: string[], support: ExerciseMeta["support"]): ExerciseDef {
  return { kind: "assemble-syllable", example: e, missing, options,
    ...meta(support, [...exampleConcepts(e), ...options.map((p) => `${e.parts[missing].role}:${p}`)], `把 ${e.parts.map((p) => p.text).join(" + ")} 按順序連起來。${e.char}的鍵盤拼音是 ${e.code}。`) };
}
function typing(examples: PinyinExample[], support: ExerciseMeta["support"], allowPhrase = false, forcePage2 = false): ExerciseDef {
  return { kind: "type-chars", intro: allowPhrase ? "試試整詞輸入。也可以逐字揀選，先打準最重要。" : support === "guided" ? "跟著零件和鍵盤提示輸入，再揀選目標字。" : "這次自己試。需要時可以打開提示。",
    items: examples.flatMap((e) => e.syllables.map((syllable, i) => ({ syllable, char: [...e.char][i], reading: e.reading.split(" ")[i], word: e.char, ...(forcePage2 ? { forcePage2: true } : {}) }))),
    markCorrectChar: support === "guided", allowPhrase,
    ...meta(support, [...examples.flatMap(exampleConcepts), "rule:pick"], "先想讀音，再按字母順序打拼音。最後看清楚候選字。") };
}
function keys(sequence: string[], requires: string[], hint: string): ExerciseDef {
  return { kind: "keypress", intro: hint, sequence, ...meta("guided", requires, hint) };
}
interface Spec {
  id: LessonId; stage: LessonStage; title: string; objective: string;
  body: string[]; memory: string[]; examples: PinyinExample[]; tiles?: PinyinPart[];
  teaches?: string[]; exercises?: ExerciseDef[]; flow?: boolean; minutes?: number;
}
function lesson(s: Spec): Lesson {
  const teaches = unique([...(s.tiles ?? []).map((p) => `${p.role}:${p.text}`), ...s.examples.flatMap(exampleConcepts), ...(s.teaches ?? [])]);
  const defs = s.exercises ?? [typing(s.examples.filter((e) => e.char.length === 1), "guided"), typing(s.examples.filter((e) => e.char.length === 1), "independent")];
  const steps: LessonStep[] = [
    { id: `${s.id}-goal`, phase: "goal", kind: "reading", title: "今天學什麼", body: [s.objective, "先看示範，再跟著做。最後自己試一次，不用趕。"], teaches: [] },
    { id: `${s.id}-demo`, phase: "demo", kind: "visual", title: s.title, body: s.body, tiles: s.tiles, examples: s.examples, flow: s.flow, teaches },
    ...defs.map((def, i): LessonStep => ({ id: `${s.id}-exercise-${i}`, kind: "exercise", phase: def.support === "guided" ? "guided" : "recall", def, teaches: [] })),
    { id: `${s.id}-recap`, phase: "recap", kind: "reading", title: "帶走這幾個重點", body: s.memory, teaches: [] },
  ];
  return { id: s.id, stage: s.stage, title: s.title, objective: s.objective, memory: s.memory, minutes: s.minutes ?? 4, steps };
}
function family(id: LessonId, title: string, letters: string[], examples: PinyinExample[], body?: string): Lesson {
  return lesson({ id, stage: "letters", title, objective: `認識 ${letters.join("、")}，把聲母和已學韻母連成音節。`,
    tiles: letters.map((p) => tile(p, "initial")), examples,
    body: [body ?? "藍色是開頭的聲母，綠色是後面的韻母。先讀熟悉的字，再看看它的拼音。"],
    memory: [`這一組聲母：${letters.join(" · ")}`, "聲母加上合適的韻母，才能組成音節。不是任意兩塊都可以相拼。"] });
}
function finals(id: LessonId, title: string, letters: string[], examples: PinyinExample[], body: string): Lesson {
  return lesson({ id, stage: "finals", title, objective: `認識 ${letters.join("、")}，把韻母當作完整的一塊。`,
    tiles: letters.map((p) => tile(p, "final")), examples, body: [body], memory: ["一個韻母可以有一個、兩個或三個字母。", body] });
}
const office = OFFICE_DRILL_IDS.map(phrase);
const words = [HELLO, phrase("xie-xie"), phrase("wo-men"), phrase("jin-tian"), phrase("ming-tian"), phrase("gong-zuo")];
const sentenceExamples = [phrase("jin-tian"), phrase("xia-wu"), phrase("kai-hui")];
const sentenceParts = [
  { kind: "word" as const, wordId: "jin-tian" }, { kind: "word" as const, wordId: "xia-wu" },
  { kind: "word" as const, wordId: "kai-hui" }, { kind: "text" as const, text: "。" },
  { kind: "text" as const, text: "Email3" },
];
const sentenceDef = (support: ExerciseMeta["support"]): ExerciseDef => ({ kind: "sentence", parts: sentenceParts,
  ...meta(support, [...sentenceExamples.flatMap(exampleConcepts), "rule:punctuation", "rule:english", "rule:pick"], "今天 → jintian；下午 → xiawu；開會 → kaihui。句號按 .。按 Shift 轉英文，打 Email3，再按 Enter。") });

export const LESSONS: Lesson[] = [
  lesson({ id: "intro", stage: "start", title: "拼音如何變成中文字", objective: "看懂三步：打拼音 → 看候選字 → 揀選中文字。", flow: true,
    body: ["你已經會說「你」。拼音把它的讀音寫成 nǐ；鍵盤只需要輸入 ni。", "輸入 ni 之後還要揀選「你」。同一個拼音可以對應不同字。"],
    memory: ["先打拼音，再看候選字，最後揀字。", "讀音有聲調，普通拼音輸入不用打聲調符號。"], examples: [NI], teaches: ["rule:pick", "rule:no-tone", "rule:loop"],
    exercises: [keys(["n", "i"], exampleConcepts(NI), "跟著按 n，再按 i；這一步先觀察候選字。"),
      match("輸入拼音之後，下一步是？", ["看候選字，再揀選", "一定會自動出現正確字", "每次都要輸入聲調符號"], 0, ["rule:loop", "rule:no-tone"], "拼音只告訴輸入法讀音。你還要從候選字中揀出目標字。")] }),
  lesson({ id: "parts", stage: "start", title: "聲母與韻母：看懂兩塊", objective: "認出 n、m、b 是聲母；i、a 是韻母。",
    body: ["聲母是開頭的音；韻母是後面的音。看「你」：n 是聲母，i 是韻母。", "有些音節沒有聲母。先學這幾個有聲母的例子。"],
    tiles: [tile("n", "initial"), tile("m", "initial"), tile("b", "initial"), tile("i", "final"), tile("a", "final")], examples: [NI, MA, BA],
    memory: ["聲母：開頭的音，例如 n、m、b。", "韻母：後面的音，例如 i、a。", "聲母和韻母是音的零件，不是中文字的筆畫。"],
    exercises: [assemble(MA, 1, ["i", "a"], "guided"), match("哪一個是聲母？", ["b", "a", "i"], 0, ["initial:b", "final:a", "final:i"], "b 是開頭的聲母；a、i 是韻母。"),
      match("哪一個是韻母？", ["n", "m", "a", "b"], 2, ["initial:n", "initial:m", "final:a", "initial:b"], "a 是韻母；n、m、b 是聲母。")] }),
  lesson({ id: "blend", stage: "start", title: "親手拼出 ni、ma、ba", objective: "先把兩塊拼起來，再輸入拼音並揀選「你、媽、八」。",
    body: ["n + i → ni。先按 n，再按 i；不用輸入加號或空格。", "選字列出現後，揀選目標字。可以點擊，也可以按候選字旁的數字。"], examples: [NI, MA, BA],
    memory: ["按零件的順序打字母，例如 m → a。", "拼音對了，還要看清楚候選字。", "打錯字母用 Backspace；揀錯字就重新輸入。"],
    exercises: [assemble(MA, 1, ["i", "a"], "guided"), typing([NI, MA, BA], "guided"), assemble(NI, 0, ["m", "n", "b"], "independent"), typing([MA, NI, BA], "independent")] }),
  lesson({ id: "hello", stage: "start", title: "第一個詞：你好", objective: "先學 h + ao → hao，再把 ni 和 hao 連成「你好」。",
    body: ["ao 是一個韻母，雖然它有兩個字母。h + ao → hao，就是「好」的拼音。", "逐字打：ni 揀「你」，hao 揀「好」。整詞打：輸入 nihao，再揀「你好」。"],
    tiles: [tile("h", "initial"), tile("ao", "final")], examples: [HAO, NI, HELLO], memory: ["h 是聲母；ao 是一個完整韻母。", "你好 = ni + hao。整詞輸入時不用加號或空格。"],
    exercises: [assemble(HAO, 1, ["a", "ao"], "guided"), typing([NI, HAO], "guided"), typing([HELLO], "independent", true)] }),
  lesson({ id: "vowels", stage: "letters", title: "六個單韻母", objective: "認識 a、o、e、i、u、ü 的字形。先練 a、o、e。",
    tiles: ["a", "o", "e", "i", "u", "ü"].map((p) => tile(p, "final")), examples: [ex("a", "啊", 1), ex("o", "喔", 1), ex("e", "餓", 4)],
    body: ["這六塊都是單韻母。ü 上面的兩點不是聲調符號。", "a、o、e 可以單獨成音節；i、u、ü 單獨成音節的寫法，稍後另學。"], memory: ["六個單韻母：a · o · e · i · u · ü。", "u 和 ü 是不同的音；不要把兩點忘掉。"] }),
  family("bpmf", "b、p、m、f 家族", ["b", "p", "m", "f"], [ex("bo", "波", 1), ex("po", "坡", 1), ex("mo", "摸", 1), ex("fa", "發", 1)]),
  family("dtnl", "d、t、n、l 家族", ["d", "t", "n", "l"], [ex("da", "大", 4), ex("ta", "他", 1), ex("na", "拿", 2), ex("la", "拉", 1)]),
  family("gkh", "g、k、h 家族", ["g", "k", "h"], [ex("ge", "歌", 1), ex("ke", "客", 4), ex("he", "合", 2)]),
  family("jqx", "j、q、x 家族", ["j", "q", "x"], [ex("ji", "雞", 1), ex("qi", "七", 1), ex("xi", "西", 1)]),
  family("zcs", "z、c、s 家族", ["z", "c", "s"], [ex("zi", "字", 4), ex("ci", "次", 4), ex("si", "四", 4)], "zi、ci、si 裡的 i，讀音和 ni 的 i 不同。先用熟悉的字記整個音節，再按字母輸入。"),
  family("retroflex", "兩個字母，一個聲母", ["zh", "ch", "sh", "r"], [ex("zhi", "紙", 3), ex("chi", "吃", 1), ex("shi", "是", 4), ex("ri", "日", 4)], "zh、ch、sh 各是一個聲母，但鍵盤要按兩個字母。zhi、chi、shi、ri 先用整個音節記讀音。"),
  finals("diphthongs", "複韻母與 er", ["ai", "ei", "ao", "ou", "ie", "üe", "ui", "iu", "er"], [ex("bei", "杯", 1), HAO, ex("shou", "手", 3), ex("xie", "謝", 4), ex("er", "二", 4)], "韻母要整塊看：sh + ou → shou。iu、ui 是拼寫形式，縮寫規則會在後面拆開說明。"),
  finals("front-nasal", "前鼻韻母：末尾是 n", ["an", "en", "in", "un", "ün"], [ex("an", "安", 1), ex("ben", "本", 3), ex("pin", "拼", 1)], "an、en、in、un、ün 都收在 n。最後的 n 屬於韻母，不是另一個聲母。"),
  finals("back-nasal", "後鼻韻母：末尾是 ng", ["ang", "eng", "ing", "ong"], [ex("bang", "幫", 1), ex("feng", "風", 1), ex("ping", "平", 2), ex("gong", "工", 1)], "ng 一起留在韻母裡。an 和 ang、in 和 ing 是不同的韻母，要看完整拼寫。"),
  lesson({ id: "medials", stage: "finals", title: "三塊拼讀與延伸韻母", objective: "在已學兩拼的基礎上，看懂 g + u + a → gua。",
    tiles: ["ia", "iao", "ian", "iang", "ua", "uo", "uai", "uan", "uang", "ueng", "üan", "iong"].map((p) => tile(p, "final")),
    examples: [ex("gua", "瓜", 1, [tile("g", "initial"), tile("u", "medial"), tile("a", "final")]), ex("dian", "電", 4, [tile("d", "initial"), tile("i", "medial"), tile("an", "final")]), ex("jian", "件", 4), ex("piao", "票", 4)],
    body: ["有些韻母可以再拆開看。gua 的 u 是中間的介音；合起來仍然只是一個音節。", "先拼兩塊，再試三塊。不要在鍵盤上加空格。ueng 單獨成音節時寫作 weng，後面學 y/w 規則。"],
    memory: ["g + u + a → gua；d + i + an → dian。", "介音是韻母的一部分，不能漏打。", "字母數量不等於音節數量。"] }),
  lesson({ id: "zero", stage: "spelling", title: "沒有聲母，也有音節", objective: "看懂 an、ai、er 這些沒有聲母的音節。", examples: [ex("an", "安", 1), ex("ai", "愛", 4), ex("er", "二", 4)],
    body: ["有些音節直接從韻母開始，沒有聲母。安 = an，不需要在前面硬加一個字母。"], memory: ["聲母可以沒有；音節仍然要有韻母。", "看到零聲母，直接按它的正確拼寫輸入。"], teaches: ["rule:zero"] }),
  lesson({ id: "yw", stage: "spelling", title: "y、w：單獨音節的寫法", objective: "認識 yi、wo、wen 的拼寫。y、w 和聲母表分開學。",
    tiles: [tile("y", "spelling"), tile("w", "spelling")], examples: [ex("yi", "一", 1, [tile("i", "final")], "i 單獨成音節 → yi。", "rule:yw"), ex("wo", "我", 3, [tile("uo", "final")], "uo 單獨成音節 → wo。", "rule:yw"), ex("wen", "文", 2, [tile("uen", "final")], "uen 單獨成音節 → wen。", "rule:yw")],
    body: ["i 家族沒有聲母時，用 y 起頭，例如 i → yi、ia → ya、ian → yan。", "u 家族沒有聲母時，用 w 起頭，例如 u → wu、uo → wo、uen → wen。不要把 y、w 當成普通聲母去亂拼。"],
    memory: ["認識 21 個聲母；y、w 另作拼寫規則學習。", "鍵盤打 yi、wo、wen，不能只照未改寫的韻母打。"] }),
  lesson({ id: "umlaut", stage: "spelling", title: "ü：兩點與 v 鍵", objective: "分清 nü／lü 和 ju／qu／xu／yu，知道何時按 v。", minutes: 6,
    examples: [ex("nü", "女", 3, undefined, "n、l 後保留兩點；鍵盤用 v。", "rule:v"), ex("lü", "綠", 4, undefined, "讀 lǜ；實際按 l、v。", "rule:v"),
      ex("ju", "居", 1, [tile("j", "initial"), tile("ü", "final")], "j 後的 ü 省兩點，寫 ju；鍵盤也是 ju。", "rule:umlaut"), ex("qu", "去", 4, [tile("q", "initial"), tile("ü", "final")], "q + ü → qu。", "rule:umlaut"), ex("xu", "需", 1, [tile("x", "initial"), tile("ü", "final")], "x + ü → xu。", "rule:umlaut"),
      ex("yu", "語", 3, [tile("ü", "final")], "ü 單獨成音節 → yu。", "rule:umlaut"), ex("yue", "月", 4, [tile("üe", "final")], "üe → yue。", "rule:umlaut"), ex("yuan", "遠", 3, [tile("üan", "final")], "üan → yuan。", "rule:umlaut"), ex("yun", "雲", 2, [tile("ün", "final")], "ün → yun。", "rule:umlaut")],
    body: ["n、l 後的 ü 保留兩點；一般鍵盤用 v 代替，所以女是 nv，綠是 lv。", "j、q、x 後與 y 起頭的 ü 家族省略兩點。ju、qu、xu、yu 打 u，不是一律打 v。"],
    memory: ["女：nǚ → nv；綠：lǜ → lv。", "居：jū → ju；語：yǔ → yu。先看拼寫，再按鍵。"], teaches: ["rule:v", "rule:umlaut"] }),
  lesson({ id: "short", stage: "spelling", title: "縮寫：iou、uei、uen", objective: "看懂完整韻母如何變成 iu、ui、un，打對六、水、春。",
    examples: [ex("liu", "六", 4, [tile("l", "initial"), tile("iou", "final")], "有聲母時 iou 寫作 iu：l + iou → liu。", "rule:short"), ex("shui", "水", 3, [tile("sh", "initial"), tile("uei", "final")], "uei 寫作 ui：sh + uei → shui。", "rule:short"), ex("chun", "春", 1, [tile("ch", "initial"), tile("uen", "final")], "uen 寫作 un：ch + uen → chun。", "rule:short")],
    body: ["這是拼寫的縮短，不是任意刪字母。有聲母時：iou → iu、uei → ui、uen → un。"], memory: ["六打 liu，水打 shui，春打 chun。", "沒有聲母時用 y/w 的寫法，例如 you、wei、wen。"] }),
  lesson({ id: "boundaries", stage: "spelling", title: "一撇，分開兩個音節", objective: "分清 xian「先」和 xi'an「西安」。",
    examples: [ex("xian", "先", 1), { ...phrase("xi-an"), rule: "rule:boundary", note: "xi + an → xi'an。一撇把兩個音節分開。" }],
    body: ["先是一個音節 xian；西安是 xi 和 an 兩個音節。", "第二個音節以 a、o、e 起頭且需要分界時，用英文一撇 '。先打 xi，再按 '，再打 an。"],
    memory: ["先：xian；西安：xi'an。", "音節分界用 '，不是加空格。"], teaches: ["rule:boundary"],
    exercises: [keys(["x", "i", "'", "a", "n"], ["rule:boundary", "code:xi'an"], "先打 xi，按 '，再打 an。"), match("要輸入「西安」，應該打哪一個？", ["xian", "xi'an"], 1, ["code:xian", "code:xi'an"], "xi 和 an 要分開，所以輸入 xi'an。"), typing([phrase("xi-an")], "independent", true)] }),
  lesson({ id: "phrases", stage: "words", title: "熟悉的詞，整詞輸入", objective: "把多個音節連起來，減少逐字揀選。", examples: words,
    body: ["先看每個字的讀音，再按順序把拼音連起來。例如今天：jin + tian → jintian。", "揀選整個詞，可以一次輸入兩個或更多中文字。也可以逐字輸入。"],
    memory: ["完整詞候選通常比逐字揀選更方便。", "先確認詞語，再按對應數字；候選順序不保證永遠相同。"],
    exercises: [typing(words.slice(0, 3), "guided", true), typing(words, "independent", true)] }),
  lesson({ id: "homophones", stage: "words", title: "同一拼音，不同中文字", objective: "用意思和字形分清同音候選字。",
    examples: [MA, ex("ma", "馬", 3), ex("ma", "嗎", 5), ex("shi", "是", 4), ex("shi", "事", 4), ex("hui", "會", 4), ex("hui", "回", 2)],
    body: ["ma 可以找出媽、馬、嗎。普通輸入沒有聲調篩選，所以要看字形與意思。", "目標字不一定在第一個位置。看清楚數字，再揀選。"], memory: ["拼音正確，不代表揀字一定正確。", "先看目標字，再從同音候選字中揀選。"] }),
  lesson({ id: "paging", stage: "words", title: "找不到字？翻下一頁", objective: "用 Page Down 或頁面按鈕，找出後面的候選字。",
    examples: [ex("gong", "龔", 1), ex("jian", "箭", 4)], body: ["每頁最多九個候選。目標字可能在第二頁。這一課把目標字放到後面，讓你練翻頁。", "按 Page Down／向下鍵，或點下一頁；按 Page Up／向上鍵回前一頁。"],
    memory: ["當頁的數字 1–9，對應當頁候選。", "目標字不在當頁，先翻頁，再揀字。"], teaches: ["rule:page"],
    exercises: [typing([ex("gong", "龔", 1)], "guided", false, true), typing([ex("gong", "龔", 1), ex("jian", "箭", 4)], "independent", false, true)] }),
  lesson({ id: "tones", stage: "words", title: "聲調提示，不必打聲調", objective: "讀懂聲調提示，分清讀音顯示和鍵盤輸入。",
    examples: [ex("ma", "媽", 1), ex("ma", "麻", 2), ex("ma", "馬", 3), ex("ma", "罵", 4), ex("ma", "嗎", 5), NI],
    body: ["四個聲調是 ˉ、ˊ、ˇ、ˋ；輕聲不標符號。聲調幫你確認讀音。", "nǐ 是讀音提示；ni3 是用數字記聲調的資料寫法。普通鍵盤輸入只打 ni，不打符號或聲調數字。"], teaches: ["notation:ni3"],
    memory: ["讀音：nǐ；鍵盤：ni。", "先熟習拼寫和揀字。聲調提示幫助辨認讀音。"],
    exercises: [typing([NI], "guided"), match("要打「你」，鍵盤輸入哪一個？", ["ni", "nǐ", "ni3"], 0, ["rule:no-tone", "code:ni", "notation:ni3"], "普通輸入只打 ni。nǐ 是讀音提示；3 是聲調資料，不是選字前要打的字母。")] }),
  lesson({ id: "office", stage: "practice", title: "辦公室常用詞", objective: "把已學拼寫用在 20 個常用辦公室詞語。", examples: office, minutes: 9,
    body: ["先逐個看詞語的拼音，遇到不熟的讀音可以重看示範。", "不用計時。先把字打準，速度留給練習區。"], memory: ["詞語按音節順序連打；看清楚整詞候選。", "不熟的詞先看示範，再自己試。"],
    exercises: [typing(office.slice(0, 3), "guided", true), typing(office, "independent", true)] }),
  lesson({ id: "sentences", stage: "practice", title: "句子、標點與中英切換", objective: "打出「今天下午開會。Email3」，練句號與英文模式。", examples: sentenceExamples, teaches: ["rule:punctuation", "rule:english"],
    body: ["中文模式按 . 輸入句號。先讓中文字上屏，再輸入標點。", "按 Shift 切換英文，輸入 Email3，按 Enter 上屏。再次按 Shift 可回中文。"],
    memory: ["句號：按 .；逗號：按 ,。", "Shift 切中英；英文輸入完成後按 Enter。"], exercises: [sentenceDef("guided"), sentenceDef("independent")] }),
  lesson({ id: "review", stage: "practice", title: "綜合練習：先準，再快", objective: "自己打出熟悉的字詞，知道下一步該練什麼。", examples: [NI, MA, HELLO, phrase("gong-zuo"), phrase("wen-jian")],
    body: ["先用兩個字熱身，再試完整詞。需要提示也沒關係；完成後再重試一次。", "練習區隨時開放。熟習拼寫和揀字後，再進入速度模式。"], memory: ["先確認拼音，再確認候選字。", "獨立完成與有提示完成分開記錄；完成課程不等於永久掌握。"],
    exercises: [typing([NI, MA], "guided"), typing([HELLO, phrase("gong-zuo"), phrase("wen-jian")], "independent", true)] }),
];
