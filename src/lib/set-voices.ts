import type { SentenceSet } from "@/db/schema";
import type { VoiceChoice } from "./set-editor";

// The one place that knows how a set's voices are laid out in its columns:
// one source voice and up to three numbered target voices, each an actor,
// a speed (stored as numeric text) and a style.

const choice = (actor: string, speed: string | null, style: string | null): VoiceChoice => ({
  actor,
  speed: Number(speed ?? 1),
  style,
});

// The voices a set is spoken with: the source voice, and its target voices
// in order (one to three).
export function voicesOf(set: SentenceSet): { source: VoiceChoice; targets: VoiceChoice[] } {
  const targets = [choice(set.targetVoice1Actor, set.targetVoice1Speed, set.targetVoice1Style)];
  if (set.targetVoice2Actor) targets.push(choice(set.targetVoice2Actor, set.targetVoice2Speed, set.targetVoice2Style));
  if (set.targetVoice3Actor) targets.push(choice(set.targetVoice3Actor, set.targetVoice3Speed, set.targetVoice3Style));
  return { source: choice(set.sourceVoiceActor, set.sourceVoiceSpeed, set.sourceVoiceStyle), targets };
}

// The reverse: the column values for voices already validated (a source
// voice and one to three target voices).
export function voiceColumns(source: VoiceChoice, targets: VoiceChoice[]) {
  const speed = (voice: VoiceChoice) => voice.speed.toFixed(2);
  const [first, second, third] = targets;
  return {
    sourceVoiceActor: source.actor,
    sourceVoiceSpeed: speed(source),
    sourceVoiceStyle: source.style,
    targetVoice1Actor: first.actor,
    targetVoice1Speed: speed(first),
    targetVoice1Style: first.style,
    targetVoice2Actor: second?.actor ?? null,
    targetVoice2Speed: second ? speed(second) : null,
    targetVoice2Style: second?.style ?? null,
    targetVoice3Actor: third?.actor ?? null,
    targetVoice3Speed: third ? speed(third) : null,
    targetVoice3Style: third?.style ?? null,
  };
}
