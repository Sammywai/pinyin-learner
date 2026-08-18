import type { Lesson } from "../types";

// Curriculum. Lessons are data, not code. UI copy is Traditional Chinese.
// Order = unlock order: spelling rules (s1–s3), word formation (w1),
// then mastery lessons l5–l9. One new mechanic per lesson.

export const LESSONS: Lesson[] = [
  {
    id: "l1",
    title: "認識鍵盤與輸入法",
    objective: "認識打中文字的三個步驟：打拼音 → 看選字列 → 揀字",
    minutes: 4,
    steps: [
      {
        kind: "reading",
        title: "打中文字的方法：拼音輸入法",
        body: [
          "中文打字不是把字直接打在鍵盤上，而是用「拼音輸入法」：",
          "1. 打英文拼音字母（例如 ni）",
          "2. 螢幕會出現「選字列」，列出同音的字",
          "3. 用滑鼠或數字鍵揀出想要的字",
          "在公司電腦，按 Ctrl + Space 可以切換輸入法。",
          "這個應用程式會在瀏覽器內模擬輸入法，你不需要安裝任何東西。",
        ],
      },
      {
        kind: "exercise",
        def: {
          kind: "keypress",
          intro: "跟住鍵盤提示，按 n 和 i 兩個字母，看看會發生什麼事",
          sequence: ["n", "i"],
          finishOnFirstSyllable: true,
        },
      },
    ],
  },
  {
    id: "l2",
    title: "拼音字母：聲母與韻母",
    objective: "認識拼音由聲母加韻母組成",
    minutes: 5,
    steps: [
      {
        kind: "reading",
        title: "音節 = 聲母 + 韻母",
        body: [
          "每個中文字的讀音叫做「音節」，音節由兩部分組成：",
          "聲母（開頭的音）＋ 韻母（後面的音）。",
          "例子：n（聲母）＋ i（韻母）＝ ni",
          "例子：b（聲母）＋ a（韻母）＝ ba",
          "有一些音節只有韻母，沒有聲母，例如 a、o、e。",
        ],
      },
      {
        kind: "exercise",
        def: {
          kind: "click-match",
          prompt: "哪一個是聲母？",
          options: ["b", "a", "o", "e"],
          answer: 0,
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "click-match",
          prompt: "哪一個是韻母？",
          options: ["n", "h", "g", "ao"],
          answer: 3,
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "click-match",
          prompt: "聲母 n ＋ 韻母 i ＝ ？",
          options: ["na", "ni", "hi", "in"],
          answer: 1,
          audioKey: "ni",
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "click-match",
          prompt: "聲母 b ＋ 韻母 a ＝ ？",
          options: ["ba", "ab", "bi", "bo"],
          answer: 0,
          audioKey: "ba",
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "click-match",
          prompt: "聲母 m ＋ 韻母 a ＝ ？",
          options: ["mi", "mo", "am", "ma"],
          answer: 3,
          audioKey: "ma",
        },
      },
    ],
  },
  {
    id: "l3",
    title: "音節拼打",
    objective: "逐個字母打出音節，在選字列揀正確的字",
    minutes: 5,
    steps: [
      {
        kind: "reading",
        title: "開始打字",
        body: [
          "現在練習打八個音節。",
          "每個音節，正確的字已經用綠色框標示，你只需要揀它。",
          "打錯字母可以用 Backspace 刪除重打。",
        ],
      },
      {
        kind: "exercise",
        def: {
          kind: "type-chars",
          intro: "揀綠色框標示的字",
          items: [
            { syllable: "ba", char: "吧" },
            { syllable: "ma", char: "嗎" },
            { syllable: "ni", char: "你" },
            { syllable: "hao", char: "好" },
            { syllable: "gong", char: "工" },
            { syllable: "wen", char: "文" },
            { syllable: "jian", char: "件" },
            { syllable: "dian", char: "電" },
          ],
          markCorrectChar: true,
        },
      },
    ],
  },
  {
    id: "l4",
    title: "第一個詞：你好",
    objective: "打出第一個詞「你好」，認識逐字輸入和連續輸入",
    minutes: 4,
    steps: [
      {
        kind: "reading",
        title: "詞語的打法",
        body: [
          "「你好」由兩個字組成：你（ni）＋ 好（hao）。",
          "逐字輸入：打 ni 揀「你」，再打 hao 揀「好」。",
          "連續輸入：一次過打 nihao，選字列會直接出現「你好」，揀一次就得。",
          "兩種方法都可以，慢慢揀選最重要。",
        ],
      },
      {
        kind: "exercise",
        def: {
          kind: "type-chars",
          intro: "逐字輸入：先打 ni，揀「你」",
          items: [
            { syllable: "ni", char: "你" },
            { syllable: "hao", char: "好" },
          ],
          markCorrectChar: false,
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "type-chars",
          intro: "連續輸入：一次過打 nihao，試試揀選詞候選「你好」",
          items: [
            { syllable: "ni", char: "你" },
            { syllable: "hao", char: "好" },
          ],
          markCorrectChar: false,
          allowPhrase: true,
        },
      },
    ],
  },
  {
    id: "s1",
    title: "拼寫規則：y/w 與 ü",
    objective: "認識 i、u、ü 開頭音節的寫法，用 v 鍵打 ü",
    minutes: 6,
    steps: [
      {
        kind: "reading",
        title: "i 和 u 開頭的音節要改寫",
        body: [
          "音節以 i 開頭時，i 改寫成 y：",
          "i → yi，ia → ya，ie → ye，iao → yao，iu → you，ian → yan，in → yin，ing → ying。",
          "音節以 u 開頭時，u 改寫成 w：",
          "u → wu，ua → wa，uo → wo，uai → wai，ui → wei，uan → wan，un → wen。",
          "口訣：有 i 變 y，有 u 變 w。",
          "記住改寫後的寫法，因為打字時要打「yi」而不是「i」。",
        ],
      },
      {
        kind: "reading",
        title: "ü 家族：兩點幾時寫，幾時唔寫",
        body: [
          "ü 開頭的音節，兩點省略，前面加 y：",
          "ü → yu，üe → yue，üan → yuan，ün → yun。",
          "j、q、x 後面的 ü 也省略兩點，寫成 u：",
          "j + ü → ju，q + üe → que，x + üan → xuan（讀音仍然是 ü）。",
          "只有 n、l 後面保留兩點：nü、lü。",
          "打字時鍵盤沒有 ü 這個鍵，用 v 代替：lv = lü，nv = nü。",
        ],
      },
      {
        kind: "exercise",
        def: {
          kind: "keypress",
          intro: "試下打 v 鍵：順序按 l 和 v，看看會出現什麼",
          sequence: ["l", "v"],
          finishOnFirstSyllable: true,
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "click-match",
          prompt: "鍵盤上沒有 ü，用哪個鍵代替？",
          options: ["v", "u", "x", "w"],
          answer: 0,
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "click-match",
          prompt: "j ＋ ü 的正確寫法是？",
          options: ["jü", "ju", "yu", "jv"],
          answer: 1,
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "click-match",
          prompt: "y ＋ ü 的正確寫法是？",
          options: ["yü", "yu", "yue", "wü"],
          answer: 1,
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "click-match",
          prompt: "i ＋ an 改寫後是？",
          options: ["ian", "yan", "yin", "an"],
          answer: 1,
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "type-chars",
          intro: "揀綠色框標示的字。留意：綠、女用 v 鍵（lv、nv），其他用 y/w 寫法",
          items: [
            { syllable: "yu", char: "雨" },
            { syllable: "yu", char: "語" },
            { syllable: "yue", char: "月" },
            { syllable: "yun", char: "雲" },
            { syllable: "wu", char: "五" },
            { syllable: "wo", char: "我" },
            { syllable: "yi", char: "一" },
            { syllable: "ye", char: "也" },
            { syllable: "you", char: "有" },
            { syllable: "lü", char: "綠" },
            { syllable: "nü", char: "女" },
          ],
          markCorrectChar: true,
        },
      },
    ],
  },
  {
    id: "s2",
    title: "縮寫韻母與聲調符號",
    objective: "認識 iu、ui、un 縮寫和聲調符號的位置",
    minutes: 6,
    steps: [
      {
        kind: "reading",
        title: "三個縮寫韻母",
        body: [
          "有三個韻母在打字時用縮寫：",
          "iou → iu（例如 liu，不是 liou）",
          "uei → ui（例如 dui，不是 duei）",
          "uen → un（例如 chun，不是 chuen）",
          "打字時一定用縮寫，考試和字典裏也是寫縮寫。",
        ],
      },
      {
        kind: "reading",
        title: "聲調符號放在哪裏",
        body: [
          "每個音節有聲調，符號放在韻母的其中一個字母上：",
          "有 a 就標在 a：hǎo、mā",
          "沒有 a 有 e 或 o 就標在 e 或 o：hěn、mō",
          "都沒有就標在最後一個母音：nǐ、xīn",
          "縮寫韻母特別規則：iu 標在 u（liú），ui 標在 i（duì）",
          "輕聲不標符號：ma、de",
        ],
      },
      {
        kind: "exercise",
        def: {
          kind: "click-match",
          prompt: "liú 的聲調符號標在哪個字母？",
          options: ["l", "i", "u"],
          answer: 2,
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "click-match",
          prompt: "duì 的聲調符號標在哪個字母？",
          options: ["d", "u", "i"],
          answer: 2,
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "click-match",
          prompt: "hǎo 的聲調符號標在哪個字母？",
          options: ["h", "a", "o"],
          answer: 1,
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "click-match",
          prompt: "輕聲的符號是？",
          options: ["標在 a 上", "標在最後", "不標符號"],
          answer: 2,
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "type-chars",
          intro: "揀綠色框標示的字（都是縮寫韻母）",
          items: [
            { syllable: "liu", char: "六" },
            { syllable: "shui", char: "水" },
            { syllable: "dui", char: "對" },
            { syllable: "chun", char: "春" },
            { syllable: "tian", char: "天" },
            { syllable: "shou", char: "手" },
          ],
          markCorrectChar: true,
        },
      },
    ],
  },
  {
    id: "s3",
    title: "音節家族與隔音符號",
    objective: "認識音節組合規則和隔音符號 '",
    minutes: 6,
    steps: [
      {
        kind: "reading",
        title: "音節家族：聲母和韻母有固定拍檔",
        body: [
          "普通話拼音大約有 400 個音節，每個都是聲母和韻母的固定組合。",
          "有些組合不存在：buo、fai、fong 都是錯誤的。",
          "正確的寫法是 bo、po、mo、fo（b/p/m/f 後面直接寫 o）。",
          "學拼音最好的方法是每次記住一族，例如 b 族：ba、bo、bai、bei、bao、ban、ben、bang、beng、bi、bie、biao、bian、bin、bing、bu。",
        ],
      },
      {
        kind: "exercise",
        def: {
          kind: "click-match",
          prompt: "哪一個是正確的音節？",
          options: ["buo", "fai", "fong", "beng"],
          answer: 3,
        },
      },
      {
        kind: "reading",
        title: "隔音符號：一撇分開兩個音節",
        body: [
          "連續打兩個音節，有時會誤會成一個：",
          "西安（西＋安）如果打 xian，會變成「先」。",
          "解決方法：中間加一撇 '：xi'an 就是西＋安。",
          "長安（長＋安）打 chang'an。",
          "不加一撇，輸入法只會當成一個音節。",
        ],
      },
      {
        kind: "exercise",
        def: {
          kind: "keypress",
          intro: "跟住提示打 xi'an，中間要按 ' 鍵",
          sequence: ["x", "i", "'", "a", "n"],
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "type-chars",
          intro: "逐字揀選。注意：打「先」是 xian，打「西安」兩個字要分開（xi 揀西，再 an 揀安）",
          items: [
            { syllable: "xi", char: "西" },
            { syllable: "an", char: "安" },
            { syllable: "xian", char: "先" },
            { syllable: "chang", char: "長" },
            { syllable: "an", char: "安" },
          ],
          markCorrectChar: true,
        },
      },
    ],
  },
  {
    id: "w1",
    title: "詞語形成",
    objective: "認識詞候選，學習整詞輸入",
    minutes: 6,
    steps: [
      {
        kind: "reading",
        title: "詞語 = 一連串音節",
        body: [
          "中文字常常兩個兩個組成一組，叫做「詞語」。",
          "詞語就是一連串音節：你好 = ni + hao。",
          "連續打完整個詞語的音節（nihao），選字列最前面會出現綠色的詞候選。",
          "揀詞候選一次就完成整個詞，比逐字揀快得多。",
        ],
      },
      {
        kind: "reading",
        title: "逐字打還是整詞打？",
        body: [
          "常用詞語：整詞打（快）。",
          "候選列表沒有想要的詞：逐字打（穩）。",
          "初學策略：先試整詞，見不到詞候選就逐字。",
          "公司電腦的輸入法都支援整詞輸入，這是打字快慢的最大分別。",
        ],
      },
      {
        kind: "exercise",
        def: {
          kind: "type-chars",
          intro: "試下整詞打：連續打音節，揀綠色詞候選",
          items: [
            { syllable: "ni", char: "你" },
            { syllable: "hao", char: "好" },
            { syllable: "xie", char: "謝" },
            { syllable: "xie", char: "謝" },
            { syllable: "wo", char: "我" },
            { syllable: "men", char: "們" },
            { syllable: "gong", char: "工" },
            { syllable: "zuo", char: "作" },
          ],
          markCorrectChar: false,
          allowPhrase: true,
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "type-chars",
          intro: "繼續整詞打",
          items: [
            { syllable: "xiang", char: "香" },
            { syllable: "gang", char: "港" },
            { syllable: "tong", char: "同" },
            { syllable: "shi", char: "事" },
            { syllable: "hui", char: "會" },
            { syllable: "yi", char: "議" },
            { syllable: "ming", char: "明" },
            { syllable: "tian", char: "天" },
          ],
          markCorrectChar: false,
          allowPhrase: true,
        },
      },
    ],
  },
  {
    id: "l5",
    title: "同音字",
    objective: "同拼音不同字，看意思揀字",
    minutes: 6,
    steps: [
      {
        kind: "reading",
        title: "同音字：拼音一樣，字不同",
        body: [
          "拼音一樣、字不同的字叫做「同音字」。",
          "例如 shi：是（is）、事（matter）、市（city）、室（room）……",
          "揀字的時候要看意思：想打「事情」就揀「事」。",
          "初學時揀錯是正常的，錯了看清楚意思再揀過。",
        ],
      },
      {
        kind: "exercise",
        def: {
          kind: "type-chars",
          intro: "看意思，揀正確的字（不再是綠色框）",
          items: [
            { syllable: "shi", char: "是", gloss: "is (verb)" },
            { syllable: "shi", char: "事", gloss: "matter, thing" },
            { syllable: "shi", char: "市", gloss: "city, market" },
            { syllable: "shi", char: "室", gloss: "room" },
            { syllable: "gong", char: "工", gloss: "work, labour" },
            { syllable: "gong", char: "公", gloss: "public" },
          ],
          markCorrectChar: false,
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "type-chars",
          intro: "繼續：同音字揀選",
          items: [
            { syllable: "wen", char: "文", gloss: "writing, language" },
            { syllable: "wen", char: "問", gloss: "to ask" },
            { syllable: "jian", char: "件", gloss: "piece (counter)" },
            { syllable: "jian", char: "見", gloss: "to see" },
            { syllable: "dian", char: "電", gloss: "electricity" },
            { syllable: "dian", char: "點", gloss: "dot, point" },
          ],
          markCorrectChar: false,
        },
      },
    ],
  },
  {
    id: "l6",
    title: "翻頁揀字",
    objective: "候選多過一頁時，用 Page Down 翻頁",
    minutes: 5,
    steps: [
      {
        kind: "reading",
        title: "選字列有幾多頁",
        body: [
          "選字列每頁最多顯示 9 個字。",
          "候選超過 9 個，字會分到下一頁。",
          "翻下一頁：按 Page Down（向下箭頭都可以）。",
          "翻上一頁：按 Page Up（向上箭頭都可以）。",
          "也可以用數字鍵 1 至 9 直接揀字。",
          "揀不到想要的字？先試下翻頁！",
        ],
      },
      {
        kind: "exercise",
        def: {
          kind: "type-chars",
          intro: "綠色框的字不在第一頁，按 Page Down 翻頁找它",
          items: [
            { syllable: "shi", char: "時", forcePage2: true },
            { syllable: "shi", char: "石", forcePage2: true },
            { syllable: "gong", char: "供", forcePage2: true },
            { syllable: "jian", char: "簡", forcePage2: true },
            { syllable: "dian", char: "掂", forcePage2: true },
            { syllable: "hui", char: "惠", forcePage2: true },
            { syllable: "ying", char: "迎", forcePage2: true },
          ],
          markCorrectChar: true,
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "type-chars",
          intro: "現在沒有綠色框：自己翻頁，揀正確的字",
          items: [
            { syllable: "shi", char: "時", gloss: "time", forcePage2: true },
            { syllable: "shi", char: "石", gloss: "stone", forcePage2: true },
            { syllable: "ying", char: "迎", gloss: "to welcome", forcePage2: true },
            { syllable: "hui", char: "惠", gloss: "benefit", forcePage2: true },
          ],
          markCorrectChar: false,
        },
      },
    ],
  },
  {
    id: "l7",
    title: "聲調",
    objective: "認識四個聲調和輕聲",
    minutes: 6,
    steps: [
      {
        kind: "reading",
        title: "四個聲調和輕聲",
        body: [
          "普通話有四個聲調：",
          "第一聲：平平的（mā 媽）",
          "第二聲：向上升（má 麻）",
          "第三聲：先降後升（mǎ 馬）",
          "第四聲：向下降（mà 罵）",
          "還有輕聲：讀得又輕又短，不標符號（ma 嗎）。",
          "打字不用打聲調，但認識聲調可以幫你揀字、認字、講得準。",
        ],
      },
      {
        kind: "exercise",
        def: {
          kind: "click-match",
          prompt: "「媽」的拼音是？",
          options: ["mā", "má", "mǎ", "mà"],
          answer: 0,
          audioKey: "ma",
          audioTone: 1,
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "click-match",
          prompt: "「麻」的拼音是？",
          options: ["mā", "má", "mǎ", "mà"],
          answer: 1,
          audioKey: "ma",
          audioTone: 2,
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "click-match",
          prompt: "「馬」的拼音是？",
          options: ["mā", "má", "mǎ", "mà"],
          answer: 2,
          audioKey: "ma",
          audioTone: 3,
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "click-match",
          prompt: "「罵」的拼音是？",
          options: ["mā", "má", "mǎ", "mà"],
          answer: 3,
          audioKey: "ma",
          audioTone: 4,
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "click-match",
          prompt: "「嗎」是輕聲，拼音寫法是？",
          options: ["mā", "má", "mǎ", "ma"],
          answer: 3,
          audioKey: "ma",
          audioTone: 5,
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "type-chars",
          intro: "揀正確的字，留意聲調提示",
          items: [
            { syllable: "ma", char: "媽", gloss: "mother", tone: 1 },
            { syllable: "ma", char: "馬", gloss: "horse", tone: 3 },
            { syllable: "ma", char: "罵", gloss: "to scold", tone: 4 },
            { syllable: "ba", char: "八", gloss: "eight", tone: 1 },
            { syllable: "ba", char: "爸", gloss: "father", tone: 4 },
            { syllable: "de", char: "的", gloss: "(possessive)", tone: 5 },
          ],
          markCorrectChar: false,
        },
      },
    ],
  },
  {
    id: "l8",
    title: "辦公室詞語",
    objective: "熟習 20 個辦公室常用詞",
    minutes: 7,
    steps: [
      {
        kind: "reading",
        title: "辦公室 20 個常用詞",
        body: [
          "以下 20 個詞語在辦公室日日見到：",
          "你好、謝謝、公司、辦公室、同事、客戶、電腦、電話、文件、電郵、會議、工作、報告、銀行、發票、薪金、請假、合約、訂單、香港。",
          "全部用整詞輸入：連續打音節，揀詞候選。",
          "打字快的人都是整詞打，現在開始練習。",
        ],
      },
      {
        kind: "exercise",
        def: {
          kind: "type-chars",
          intro: "整詞打，揀詞候選（1–7）",
          items: [
            { syllable: "ni", char: "你" },
            { syllable: "hao", char: "好" },
            { syllable: "xie", char: "謝" },
            { syllable: "xie", char: "謝" },
            { syllable: "gong", char: "公" },
            { syllable: "si", char: "司" },
            { syllable: "ban", char: "辦" },
            { syllable: "gong", char: "公" },
            { syllable: "shi", char: "室" },
            { syllable: "tong", char: "同" },
            { syllable: "shi", char: "事" },
            { syllable: "ke", char: "客" },
            { syllable: "hu", char: "戶" },
            { syllable: "dian", char: "電" },
            { syllable: "nao", char: "腦" },
          ],
          markCorrectChar: false,
          allowPhrase: true,
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "type-chars",
          intro: "整詞打，揀詞候選（8–14）",
          items: [
            { syllable: "dian", char: "電" },
            { syllable: "hua", char: "話" },
            { syllable: "wen", char: "文" },
            { syllable: "jian", char: "件" },
            { syllable: "dian", char: "電" },
            { syllable: "you", char: "郵" },
            { syllable: "hui", char: "會" },
            { syllable: "yi", char: "議" },
            { syllable: "gong", char: "工" },
            { syllable: "zuo", char: "作" },
            { syllable: "bao", char: "報" },
            { syllable: "gao", char: "告" },
            { syllable: "yin", char: "銀" },
            { syllable: "hang", char: "行" },
          ],
          markCorrectChar: false,
          allowPhrase: true,
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "type-chars",
          intro: "整詞打，揀詞候選（15–20）",
          items: [
            { syllable: "fa", char: "發" },
            { syllable: "piao", char: "票" },
            { syllable: "xin", char: "薪" },
            { syllable: "jin", char: "金" },
            { syllable: "qing", char: "請" },
            { syllable: "jia", char: "假" },
            { syllable: "he", char: "合" },
            { syllable: "yue", char: "約" },
            { syllable: "ding", char: "訂" },
            { syllable: "dan", char: "單" },
            { syllable: "xiang", char: "香" },
            { syllable: "gang", char: "港" },
          ],
          markCorrectChar: false,
          allowPhrase: true,
        },
      },
    ],
  },
  {
    id: "l9",
    title: "句子與標點",
    objective: "打完整句子，學標點和中英切換",
    minutes: 7,
    steps: [
      {
        kind: "reading",
        title: "標點：字先上屏，標點跟住出",
        body: [
          "打完詞語，按標點鍵（, . ! ?），輸入法會先出字，再出標點。",
          "逗號 , 會變成中文逗號 ，",
          "句號 . 會變成中文句號 。",
          "所以打「你好，」的步驟是：打 nihao，揀「你好」，再按 , 鍵。",
        ],
      },
      {
        kind: "reading",
        title: "中英切換：Shift 鍵",
        body: [
          "句子裏有英文單字，要先切換輸入模式。",
          "按 Shift 鍵切換：中 → 英 → 中。",
          "英文模式直接打英文字，打完按 Enter 上屏。",
          "再按 Shift 回到中文模式繼續打拼音。",
          "公司電腦的中英切換通常也是 Shift，習慣會一樣。",
        ],
      },
      {
        kind: "exercise",
        def: {
          kind: "sentence",
          parts: [
            { kind: "word", wordId: "ni-hao" },
            { kind: "text", text: "，" },
            { kind: "word", wordId: "xie-xie" },
            { kind: "text", text: "。" },
          ],
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "sentence",
          parts: [
            { kind: "word", wordId: "jin-tian" },
            { kind: "word", wordId: "kai-hui" },
            { kind: "text", text: "，" },
            { kind: "word", wordId: "tao-lun" },
            { kind: "word", wordId: "gong-zuo" },
            { kind: "text", text: "。" },
          ],
        },
      },
      {
        kind: "exercise",
        def: {
          kind: "sentence",
          parts: [
            { kind: "word", wordId: "kai-hui" },
            { kind: "text", text: " " },
            { kind: "text", text: "Email" },
            { kind: "text", text: " " },
            { kind: "word", wordId: "xia-wu" },
            { kind: "char", char: "三", pinyin: "san" },
            { kind: "char", char: "點", pinyin: "dian" },
            { kind: "text", text: "。" },
          ],
        },
      },
    ],
  },
];
