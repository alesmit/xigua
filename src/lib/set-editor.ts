import { DEFAULT_LANGUAGES, type Language, type LanguagePair } from "./languages";
import { DEFAULT_VOICE, PAUSE_MS, SPEED } from "./voices";

// Shapes passed between the set page (server) and the set editor (client).

export type VoiceChoice = { actor: string; speed: number; style: string | null };

export type SetSettings = {
  msPauseShort: number;
  msPauseLong: number;
  sourceVoice: VoiceChoice;
  targetVoices: VoiceChoice[]; // 1 to 3
};

type EditorSentence = {
  uuid: string | null; // null until first saved
  source: string;
  target: string;
};

export type EditorData = {
  title: string;
  description: string;
  // Chosen on the new-set page; fixed once the set is saved.
  languages: LanguagePair;
  settings: SetSettings;
  sentences: EditorSentence[];
};

// aiDescriptionLength is only how much of the description the AI is sent;
// the description itself may be as long as descriptionLength.
export const LIMITS = {
  titleLength: 200,
  descriptionLength: 10000,
  sentenceLength: 500,
  sentences: 500,
  aiDescriptionLength: 2000,
};

// How many sentences "Add sentences with AI" writes at a time.
export const AI_SENTENCES = 5;

// A language's default voice at normal speed: what a side of a set starts
// with, and goes back to when its language is changed.
export const defaultVoiceChoice = (language: Language): VoiceChoice => ({
  actor: DEFAULT_VOICE[language],
  speed: SPEED.default,
  style: null,
});

// What the editor starts from on the new-set page: nothing written, and the
// same languages and audio settings a set gets by default in the database.
export const newSetData = (): EditorData => ({
  title: "",
  description: "",
  languages: DEFAULT_LANGUAGES,
  settings: {
    msPauseShort: PAUSE_MS.defaultShort,
    msPauseLong: PAUSE_MS.defaultLong,
    sourceVoice: defaultVoiceChoice(DEFAULT_LANGUAGES.source),
    targetVoices: [defaultVoiceChoice(DEFAULT_LANGUAGES.target)],
  },
  sentences: [],
});
