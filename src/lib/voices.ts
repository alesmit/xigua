// The voice catalog: every voice a set can use. Hand-curated; sets store the
// `id`, never a raw provider voice name. Safe to import from client code.
//
// NOTE: the Azure voice names and styles below were written from memory in
// step 4, before any audio existed. Step 5 must verify them against Azure's
// voice list before generating audio.

export type VoiceLanguage = "source" | "target";

export type CatalogVoice = {
  id: string;
  provider: "azure";
  providerVoice: string;
  language: VoiceLanguage;
  label: string;
  styles: string[];
};

const azure = (
  providerVoice: string,
  language: VoiceLanguage,
  label: string,
  styles: string[] = [],
): CatalogVoice => ({ id: `azure:${providerVoice}`, provider: "azure", providerVoice, language, label, styles });

export const VOICES: CatalogVoice[] = [
  azure("en-US-JennyNeural", "source", "Jenny (US, female)"),
  azure("en-US-GuyNeural", "source", "Guy (US, male)"),
  azure("en-US-AriaNeural", "source", "Aria (US, female)"),
  azure("en-GB-SoniaNeural", "source", "Sonia (UK, female)"),
  azure("en-GB-RyanNeural", "source", "Ryan (UK, male)"),
  azure("zh-CN-XiaoxiaoNeural", "target", "Xiaoxiao (female)", ["newscast", "calm", "gentle", "customerservice"]),
  azure("zh-CN-YunxiNeural", "target", "Yunxi (male)", ["newscast", "narration-relaxed"]),
  azure("zh-CN-YunyangNeural", "target", "Yunyang (male, news anchor)", ["newscast-casual", "narration-professional", "customerservice"]),
  azure("zh-CN-XiaoyiNeural", "target", "Xiaoyi (female)"),
  azure("zh-CN-YunjianNeural", "target", "Yunjian (male)"),
];

export const voicesFor = (language: VoiceLanguage) => VOICES.filter((v) => v.language === language);
export const findVoice = (id: string) => VOICES.find((v) => v.id === id);

export const DEFAULT_SOURCE_VOICE = "azure:en-US-JennyNeural";
export const DEFAULT_TARGET_VOICE = "azure:zh-CN-XiaoxiaoNeural";

export const SPEED = { min: 0.5, max: 2, step: 0.05, default: 1 };
export const PAUSE_MS = { min: 0, max: 30000, defaultShort: 1000, defaultLong: 3000 };
export const MAX_TARGET_VOICES = 3;
