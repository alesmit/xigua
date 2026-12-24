// The voice catalog: every voice a set can use. Hand-curated; sets store the
// `id`, never a raw provider voice name. Safe to import from client code.
//
// Voice names and styles were checked against Azure's voice list
// (northeurope) on 2026-11-30, the Italian and Spanish ones on 2026-12-24. Each voice supports more styles than listed;
// only the ones useful for clear listening practice are offered.

import type { Language } from "./languages";

export type CatalogVoice = {
  id: string;
  provider: "azure";
  providerVoice: string;
  language: Language;
  label: string;
  styles: string[];
};

const azure = (
  providerVoice: string,
  language: Language,
  label: string,
  styles: string[] = [],
): CatalogVoice => ({ id: `azure:${providerVoice}`, provider: "azure", providerVoice, language, label, styles });

const VOICES: CatalogVoice[] = [
  azure("it-IT-ElsaNeural", "it", "Elsa (female)"),
  azure("it-IT-IsabellaNeural", "it", "Isabella (female)", ["cheerful", "chat"]),
  azure("it-IT-DiegoNeural", "it", "Diego (male)"),
  azure("it-IT-GiuseppeNeural", "it", "Giuseppe (male)"),
  azure("en-US-JennyNeural", "en", "Jenny (US, female)"),
  azure("en-US-GuyNeural", "en", "Guy (US, male)"),
  azure("en-US-AriaNeural", "en", "Aria (US, female)"),
  azure("en-GB-SoniaNeural", "en", "Sonia (UK, female)"),
  azure("en-GB-RyanNeural", "en", "Ryan (UK, male)"),
  azure("es-ES-ElviraNeural", "es", "Elvira (Spain, female)"),
  azure("es-ES-AlvaroNeural", "es", "Álvaro (Spain, male)"),
  azure("es-MX-DaliaNeural", "es", "Dalia (Mexico, female)"),
  azure("es-MX-JorgeNeural", "es", "Jorge (Mexico, male)", ["cheerful", "chat"]),
  azure("zh-CN-XiaoxiaoNeural", "zh", "Xiaoxiao (female)", ["newscast", "calm", "gentle", "customerservice"]),
  azure("zh-CN-YunxiNeural", "zh", "Yunxi (male)", ["newscast", "narration-relaxed"]),
  azure("zh-CN-YunyangNeural", "zh", "Yunyang (male, news anchor)", ["newscast-casual", "narration-professional", "customerservice"]),
  azure("zh-CN-XiaoyiNeural", "zh", "Xiaoyi (female)"),
  azure("zh-CN-YunjianNeural", "zh", "Yunjian (male)"),
];

export const voicesFor = (language: Language) => VOICES.filter((v) => v.language === language);
export const findVoice = (id: string) => VOICES.find((v) => v.id === id);

// The voice a side starts with when its language is chosen.
export const DEFAULT_VOICE: Record<Language, string> = {
  it: "azure:it-IT-ElsaNeural",
  en: "azure:en-US-JennyNeural",
  es: "azure:es-ES-ElviraNeural",
  zh: "azure:zh-CN-XiaoxiaoNeural",
};

// The database defaults of the voice columns: the voices of the default
// language pair (English to Chinese).
export const DEFAULT_SOURCE_VOICE = DEFAULT_VOICE.en;
export const DEFAULT_TARGET_VOICE = DEFAULT_VOICE.zh;

export const SPEED = { min: 0.5, max: 2, step: 0.05, default: 1 };
export const PAUSE_MS = { min: 100, max: 5000, defaultShort: 300, defaultLong: 1500 };
export const MAX_TARGET_VOICES = 3;

// What a voice says when it is previewed on the set page.
export const PREVIEW_TEXT: Record<Language, string> = {
  it: "Ciao, come ti chiami?",
  en: "Hi, what's your name?",
  es: "Hola, ¿cómo te llamas?",
  zh: "你好，你叫什么名字？",
};
