// ALL static user-visible UI copy, Traditional Chinese, one file.
// Lesson content lives in lessons.ts; static chrome lives here.

export const UI = {
  appTitle: "拼音打字學習",
  tagline: "由零開始，學識用拼音打繁體中文",

  nav: {
    home: "主頁",
    backToMap: "返回課程",
    progress: "進度",
  },

  lookup: {
    title: "查字典",
  },

  practice: {
    heading: "練習區",
    playground: "自由練習",
    playgroundDesc: "用完整字典打任何繁體字，逐字顯示拼音、聲調、意思",
    dictation: "聽寫",
    dictationDesc: "看意思（或聽讀音），打出正確的詞語",
    speed: "速度模式",
    speedDesc: "60 秒挑戰辦公室詞語，目標 20 字/分鐘",
    mastery: "掌握測試",
    masteryDesc: "正式測試：3 輪速度打字＋聲調＋意思測驗，達標記錄可複製",
  },

  lessonMap: {
    heading: "課程",
    unlocked: "已解鎖",
    locked: "未解鎖",
    completed: "已完成",
    minutes: "約 {n} 分鐘",
    start: "開始",
    continue: "繼續",
  },

  lesson: {
    next: "下一節",
    finish: "完成課程",
    stepOf: "第 {a} / {b} 節",
    back: "返回",
  },

  typing: {
    placeholder: "在這裡打字…",
    correct: "正確",
    wrongPinyin: "拼錯拼音",
    wrongChar: "揀錯字",
    hintLetter: "提示：第一個字母是 {letter}",
    hintPinyin: "提示：拼音是 {pinyin}",
    hintChar: "提示：正確的字在選字列裡面",
    phraseShortcut: "💡 揀選詞候選可以一次完成",
    pageHint: "揀不到？按 Page Down 翻頁",
    shiftHint: "按 Shift 切換中英",
    enMode: "英文模式",
    cnMode: "中文模式",
  },

  exercises: {
    keypressIntro: "按鍵盤上的 {key}",
    keypressDone: "做得好！",
    clickMatchCheck: "檢查",
    clickMatchCorrect: "答對了！",
    clickMatchWrong: "不對，再試一次",
    typeCharsStart: "開始打字",
    done: "完成！",
  },

  feedback: {
    allDone: "全部完成！",
    lessonComplete: "課程完成！做得好！",
  },
} as const;
