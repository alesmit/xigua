// Shapes passed between the set page (server) and the set editor (client).

export type VoiceChoice = { actor: string; speed: number; style: string | null };

export type SetSettings = {
  msPauseShort: number;
  msPauseLong: number;
  sourceVoice: VoiceChoice;
  targetVoices: VoiceChoice[]; // 1 to 3
};

export type EditorSentence = {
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

export const LIMITS = { titleLength: 200, sentenceLength: 500, sentences: 500 };
