import "server-only";
import { createHash } from "node:crypto";
import { inArray } from "drizzle-orm";
import { db } from "@/db";
import { audioClips, type SentenceSet } from "@/db/schema";
import { listSentences } from "@/lib/sentences";
import type { VoiceChoice } from "@/lib/set-editor";
import { voicesOf } from "@/lib/set-voices";
import { findVoice, type CatalogVoice } from "@/lib/voices";

// The plan is the ordered list of what the audio file contains, derived
// from the *saved* set. Both generation and the "has it changed?" check
// are built from it, so they can never disagree.

export type Clip = { hash: string; text: string; voice: CatalogVoice; speed: number; style: string | null };
type Step = { clip: Clip } | { silenceMs: number };
export type Plan = { steps: Step[]; clips: Clip[]; fingerprint: string };

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export const makeClip = (text: string, c: { voice: CatalogVoice; speed: number; style: string | null }): Clip => ({
  text,
  ...c,
  // Everything that changes how the clip sounds, and nothing else.
  hash: sha256(JSON.stringify([c.voice.provider, c.voice.providerVoice, c.speed.toFixed(2), c.style ?? "", text])),
});

export async function buildPlan(set: SentenceSet): Promise<Plan> {
  return planFor(set, await listSentences(set.id));
}

// The plan for sentences already loaded, in order (a save and the sets list
// have them already).
export function planFor(set: SentenceSet, rows: { source: string; target: string }[]): Plan {
  // A voice that is no longer in the catalog is left out.
  const resolve = ({ actor, speed, style }: VoiceChoice) => {
    const voice = findVoice(actor);
    return voice ? { voice, speed, style } : null;
  };
  const voices = voicesOf(set);
  const source = resolve(voices.source);
  const targets = voices.targets.map(resolve).filter((t) => t !== null);

  const steps: Step[] = [];
  const unique = new Map<string, Clip>();
  const add = (c: Clip) => {
    steps.push({ clip: c });
    unique.set(c.hash, c);
  };

  // Only sentences with both sides filled in are spoken.
  for (const row of rows) {
    if (!source || targets.length === 0 || !row.source.trim() || !row.target.trim()) continue;
    add(makeClip(row.source.trim(), source));
    steps.push({ silenceMs: set.msPauseShort });
    targets.forEach((target, index) => {
      // Between repeated target readings, reuse the short pause.
      if (index > 0) steps.push({ silenceMs: set.msPauseShort });
      add(makeClip(row.target.trim(), target));
    });
    steps.push({ silenceMs: set.msPauseLong });
  }

  const fingerprint = sha256(
    JSON.stringify(steps.map((step) => ("clip" in step ? step.clip.hash : step.silenceMs))),
  );
  return { steps, clips: [...unique.values()], fingerprint };
}

// How long the file made from this plan is: its pauses plus the recorded
// length of each clip. Null if a clip has not been synthesized yet.
export async function planDurationMs(plan: Plan): Promise<number | null> {
  if (plan.clips.length === 0) return null;
  const rows = await db
    .select({ hash: audioClips.hash, durationMs: audioClips.durationMs })
    .from(audioClips)
    .where(inArray(audioClips.hash, plan.clips.map((clip) => clip.hash)));
  const lengths = new Map(rows.map((row) => [row.hash, row.durationMs]));
  let total = 0;
  for (const step of plan.steps) {
    const ms = "clip" in step ? lengths.get(step.clip.hash) : step.silenceMs;
    if (ms === undefined) return null;
    total += ms;
  }
  return total;
}
