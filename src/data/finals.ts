// Standard Hanyu Pinyin finals (韻母), written forms.
// Note: ju/qu/xu and family are written with 'u' (umlaut dropped after j q x);
// lü/nü and family keep the umlaut. Both are valid written pinyin.

export interface Final {
  id: string; // written form: 'ao', 'iu', 'ue', 'üe' …
  display: string; // UI display, e.g. 'üe' shown as 'üe'
}

export const FINALS: Final[] = [
  { id: "a", display: "a" },
  { id: "o", display: "o" },
  { id: "e", display: "e" },
  { id: "ai", display: "ai" },
  { id: "ei", display: "ei" },
  { id: "ao", display: "ao" },
  { id: "ou", display: "ou" },
  { id: "an", display: "an" },
  { id: "en", display: "en" },
  { id: "ang", display: "ang" },
  { id: "eng", display: "eng" },
  { id: "er", display: "er" },
  { id: "i", display: "i" },
  { id: "ia", display: "ia" },
  { id: "ie", display: "ie" },
  { id: "iao", display: "iao" },
  { id: "iu", display: "iu" },
  { id: "ian", display: "ian" },
  { id: "in", display: "in" },
  { id: "iang", display: "iang" },
  { id: "ing", display: "ing" },
  { id: "u", display: "u" },
  { id: "ua", display: "ua" },
  { id: "uo", display: "uo" },
  { id: "uai", display: "uai" },
  { id: "ui", display: "ui" },
  { id: "uan", display: "uan" },
  { id: "un", display: "un" },
  { id: "uang", display: "uang" },
  { id: "ueng", display: "ueng" },
  { id: "ong", display: "ong" },
  { id: "ü", display: "ü" },
  { id: "üe", display: "üe" },
  { id: "üan", display: "üan" },
  { id: "ün", display: "ün" },
  { id: "iong", display: "iong" },
];
