import "server-only";
import { createHash } from "node:crypto";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { sentences, type SentenceSet } from "@/db/schema";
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
  const rows = await db
    .select({ source: sentences.source, target: sentences.target })
    .from(sentences)
    .where(eq(sentences.setId, set.id))
    .orderBy(asc(sentences.position));
  return planFor(set, rows);
}

// The plan for sentences already loaded, in order (the sets list has them
// for every set at once).
export function planFor(set: SentenceSet, rows: { source: string; target: string }[]): Plan {

  const choice = (actor: string | null, speed: string | null, style: string | null) => {
    const voice = actor ? findVoice(actor) : undefined;
    return voice ? { voice, speed: Number(speed ?? 1), style } : null;
  };
  const source = choice(set.sourceVoiceActor, set.sourceVoiceSpeed, set.sourceVoiceStyle);
  const targets = [
    choice(set.targetVoice1Actor, set.targetVoice1Speed, set.targetVoice1Style),
    choice(set.targetVoice2Actor, set.targetVoice2Speed, set.targetVoice2Style),
    choice(set.targetVoice3Actor, set.targetVoice3Speed, set.targetVoice3Style),
  ].filter((t) => t !== null);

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
