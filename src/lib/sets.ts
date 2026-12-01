import "server-only";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { sentences, sets, type SentenceSet, type User } from "@/db/schema";
import { buildPlan, planFor } from "./audio/plan";
import { audioState, type AudioState } from "./audio/status";
import type { EditorData, VoiceChoice } from "./set-editor";

// All set queries go through here and are always scoped to the owner.

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function listSets(user: User): Promise<SentenceSet[]> {
  return db.select().from(sets).where(eq(sets.userId, user.id)).orderBy(desc(sets.updatedAt));
}

// A set as a list shows it: how many sentences it has, its first Chinese
// one and where its audio stands, on top of the set's own fields.
export type SetPreview = {
  uuid: string;
  title: string;
  updatedAt: Date;
  sentenceCount: number;
  firstTarget: string;
  firstTarget2: string;
  audio: AudioState;
};

export async function listSetPreviews(user: User): Promise<SetPreview[]> {
  const all = await listSets(user);
  if (all.length === 0) return [];
  const rows = await db
    .select({ setId: sentences.setId, source: sentences.source, target: sentences.target, target2: sentences.target2 })
    .from(sentences)
    .where(inArray(sentences.setId, all.map((set) => set.id)))
    .orderBy(asc(sentences.position));
  return all.map((set) => {
    const own = rows.filter((row) => row.setId === set.id);
    const first = own.find((row) => row.target.trim());
    return {
      uuid: set.uuid,
      title: set.title,
      updatedAt: set.updatedAt,
      sentenceCount: own.length,
      firstTarget: first?.target ?? "",
      firstTarget2: first?.target2 ?? "",
      audio: audioState(set, planFor(set, own).fingerprint),
    };
  });
}

export async function getSet(user: User, uuid: string): Promise<SentenceSet | null> {
  if (!UUID_RE.test(uuid)) return null;
  const [set] = await db
    .select()
    .from(sets)
    .where(and(eq(sets.userId, user.id), eq(sets.uuid, uuid)))
    .limit(1);
  return set ?? null;
}

export const ownedSet = (user: User, uuid: string) =>
  and(eq(sets.userId, user.id), eq(sets.uuid, UUID_RE.test(uuid) ? uuid : "00000000-0000-0000-0000-000000000000"));

// Everything the set editor needs, in the shape it edits.
export async function getEditorData(set: SentenceSet): Promise<EditorData> {
  const rows = await db
    .select({ uuid: sentences.uuid, source: sentences.source, target: sentences.target })
    .from(sentences)
    .where(eq(sentences.setId, set.id))
    .orderBy(asc(sentences.position));

  const voice = (actor: string, speed: string | null, style: string | null): VoiceChoice => ({
    actor,
    speed: Number(speed ?? 1),
    style,
  });
  const targetVoices = [voice(set.targetVoice1Actor, set.targetVoice1Speed, set.targetVoice1Style)];
  if (set.targetVoice2Actor) targetVoices.push(voice(set.targetVoice2Actor, set.targetVoice2Speed, set.targetVoice2Style));
  if (set.targetVoice3Actor) targetVoices.push(voice(set.targetVoice3Actor, set.targetVoice3Speed, set.targetVoice3Style));

  return {
    title: set.title,
    description: set.description,
    settings: {
      msPauseShort: set.msPauseShort,
      msPauseLong: set.msPauseLong,
      sourceVoice: voice(set.sourceVoiceActor, set.sourceVoiceSpeed, set.sourceVoiceStyle),
      targetVoices,
    },
    sentences: rows,
  };
}

// Where the set's audio file stands, compared with what is saved right now.
// Only a `ready` set needs the comparison, so only then is the plan built.
export async function getAudioState(set: SentenceSet): Promise<AudioState> {
  const fingerprint = set.audioStatus === "ready" ? (await buildPlan(set)).fingerprint : null;
  return audioState(set, fingerprint);
}
