import type { Language, LanguagePair } from "@/lib/languages";
import type { SetSettings, VoiceChoice } from "@/lib/set-editor";

// How long the audio file is. Safe to import from client code.
//
// The exact length is only known once the clips exist (`planDurationMs` in
// plan.ts adds them up). Until then the editor estimates it from what is on
// the page: the pauses are exact, the speech is guessed from the length of
// the text.

// A clip's length at speed 1: a fixed part (the silence the voice leaves
// around the speech) plus a part per character. Fitted on 2026-12-14 to the
// 196 clips in `audio_clips` at the time; a single clip is off by 7 to 9%
// on average, a whole set by less. Fit again if the voices change much.
// Only English and Chinese were fitted: there were no Italian or Spanish
// clips yet, so those borrow English's numbers until there are.
const ENGLISH = { baseMs: 1340, msPerCharacter: 41 };
const SPEECH: Record<Language, typeof ENGLISH> = {
  it: ENGLISH,
  en: ENGLISH,
  es: ENGLISH,
  zh: { baseMs: 1080, msPerCharacter: 132 },
};

// Only the speech is taken to scale with the voice's speed.
const clipMs = (text: string, voice: VoiceChoice, fit: typeof ENGLISH) =>
  fit.baseMs + (text.length * fit.msPerCharacter) / voice.speed;

// `pairs` are the sentences that will be spoken, as [source, target]. The
// order of clips and pauses is the plan's (`planFor` in plan.ts).
export function estimateDurationMs(pairs: string[][], settings: SetSettings, languages: LanguagePair) {
  const targets = settings.targetVoices;
  let total = 0;
  for (const [source, target] of pairs) {
    total += clipMs(source, settings.sourceVoice, SPEECH[languages.source]);
    for (const voice of targets) total += settings.msPauseShort + clipMs(target, voice, SPEECH[languages.target]);
    total += settings.msPauseLong;
  }
  return total;
}

// "12 min 34 s". An estimate is rounded to 10 seconds, or to the minute
// from 10 minutes up, and marked: "≈ 2 min 30 s", "≈ 12 min".
export function formatDuration(ms: number, approximate: boolean) {
  let seconds = Math.round(ms / 1000);
  if (approximate) {
    const step = seconds < 600 ? 10 : 60;
    seconds = Math.max(step, Math.round(seconds / step) * step);
  }
  const parts = [
    [Math.floor(seconds / 3600), "h"],
    [Math.floor((seconds % 3600) / 60), "min"],
    [seconds % 60, "s"],
  ]
    .filter(([amount]) => amount !== 0)
    .map(([amount, unit]) => `${amount} ${unit}`);
  return `${approximate ? "≈ " : ""}${parts.join(" ") || "0 s"}`;
}
