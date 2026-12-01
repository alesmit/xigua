import { DEFAULT_SOURCE_VOICE, DEFAULT_TARGET_VOICE, PAUSE_MS, SPEED } from "./voices";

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

// What the editor starts from on the new-set page: nothing written, and the
// same audio settings a set gets by default in the database.
export const newSetData = (): EditorData => ({
  title: "",
  description: "",
  settings: {
    msPauseShort: PAUSE_MS.defaultShort,
    msPauseLong: PAUSE_MS.defaultLong,
    sourceVoice: { actor: DEFAULT_SOURCE_VOICE, speed: SPEED.default, style: null },
    targetVoices: [{ actor: DEFAULT_TARGET_VOICE, speed: SPEED.default, style: null }],
  },
  sentences: [],
});
