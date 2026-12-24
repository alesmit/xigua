// The languages a set can be made of. A set has a source language (heard
// first) and a target language, chosen when it is created. Safe to import
// from client code.
//
// To add a language: add it here, give it voices and a sample in
// `voices.ts` and speech constants in `audio/duration.ts`. The compiler
// points at each of those.

export const LANGUAGES = ["it", "en", "es", "zh"] as const;
export type Language = (typeof LANGUAGES)[number];

export type LanguagePair = { source: Language; target: Language };

export const DEFAULT_LANGUAGES: LanguagePair = { source: "en", target: "zh" };

type LanguageInfo = {
  // In English, for labels and for the AI's instructions.
  name: string;
  // In the language itself: the placeholder of an empty sentence field.
  nativeName: string;
  // The value of the HTML `lang` attribute on text in this language.
  htmlLang: string;
  // What Azure Translator calls it.
  translatorCode: string;
  // How the AI is told to write it.
  aiName: string;
  // Whether sentences get a second, read-only line with their reading
  // (pinyin), stored in `sentences.source2` / `target2`.
  reading: boolean;
};

export const LANGUAGE: Record<Language, LanguageInfo> = {
  it: { name: "Italian", nativeName: "Italiano", htmlLang: "it", translatorCode: "it", aiName: "Italian", reading: false },
  en: { name: "English", nativeName: "English", htmlLang: "en", translatorCode: "en", aiName: "English", reading: false },
  es: { name: "Spanish", nativeName: "Español", htmlLang: "es", translatorCode: "es", aiName: "Spanish", reading: false },
  zh: {
    name: "Chinese",
    nativeName: "中文",
    htmlLang: "zh-Hans",
    translatorCode: "zh-Hans",
    aiName: "Simplified Chinese (characters only, no pinyin)",
    reading: true,
  },
};

export const isLanguage = (value: unknown): value is Language => LANGUAGES.includes(value as Language);

// The device's own modern Chinese typeface; nothing is downloaded.
export const HANZI_FONT =
  '"PingFang SC", "HarmonyOS Sans SC", "Microsoft YaHei", "Noto Sans SC", "Noto Sans CJK SC", sans-serif';
