import "server-only";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { sentences, sets, type SentenceSet, type User } from "@/db/schema";
import { buildPlan, planDurationMs, planFor, type Plan } from "./audio/plan";
import { audioState, type AudioState } from "./audio/status";
import { dueCountsBySet } from "./card-data";
import type { DueCount } from "./cards";
import { listSentences, type SentenceRow } from "./sentences";
import { LANGUAGE, type Language, type LanguagePair } from "./languages";
import type { EditorData } from "./set-editor";
import { voicesOf } from "./set-voices";

// All set queries go through here and are always scoped to the owner.

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function listSets(user: User): Promise<SentenceSet[]> {
  return db.select().from(sets).where(eq(sets.userId, user.id)).orderBy(desc(sets.updatedAt));
}

export const languagesOf = (set: SentenceSet): LanguagePair => ({ source: set.sourceLanguage, target: set.targetLanguage });

// A set as a list shows it: its languages, how many sentences it has, its
// first target sentence (with its reading, if the target language has one),
// the character for its writing square and where its audio stands, on top
// of the set's own fields.
export type SetPreview = {
  uuid: string;
  title: string;
  updatedAt: Date;
  languages: LanguagePair;
  sentenceCount: number;
  firstTarget: string;
  firstTarget2: string;
  // The first character of the set's Chinese side, or of its target side
  // when neither is Chinese; `squareLanguage` says which language it is in.
  squareCharacter: string;
  squareLanguage: Language;
  audio: AudioState;
  // Flashcards: how many sentences have both texts, and when the answered
  // ones come due.
  cardCount: number;
  cardsDue: DueCount[];
};

export async function listSetPreviews(user: User): Promise<SetPreview[]> {
  const all = await listSets(user);
  if (all.length === 0) return [];
  const rows = await db
    .select({ setId: sentences.setId, source: sentences.source, target: sentences.target, target2: sentences.target2 })
    .from(sentences)
    .where(inArray(sentences.setId, all.map((set) => set.id)))
    .orderBy(asc(sentences.position));
  // Grouped once, not searched again for every set.
  const rowsBySet = Map.groupBy(rows, (row) => row.setId);
  const dueBySet = await dueCountsBySet(all.map((set) => set.id));
  return all.map((set) => {
    const own = rowsBySet.get(set.id) ?? [];
    const first = own.find((row) => row.target.trim());
    const languages = languagesOf(set);
    const squareSide = !LANGUAGE[languages.target].reading && LANGUAGE[languages.source].reading ? "source" : "target";
    const squareText = own.find((row) => row[squareSide].trim())?.[squareSide] ?? "";
    return {
      uuid: set.uuid,
      title: set.title,
      updatedAt: set.updatedAt,
      languages,
      sentenceCount: own.length,
      firstTarget: first?.target ?? "",
      firstTarget2: first?.target2 ?? "",
      squareCharacter: [...squareText.trim()][0] ?? "",
      squareLanguage: languages[squareSide],
      // Only a `ready` set is compared with its plan, so only those are hashed.
      audio: audioState(set, set.audioStatus === "ready" ? planFor(set, own).fingerprint : null),
      cardCount: own.filter((row) => row.source && row.target).length,
      cardsDue: dueBySet.get(set.id) ?? [],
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

// Everything the set editor needs, in the shape it edits. `rows` are the
// set's sentences in order, for a caller that has loaded them already.
export async function getEditorData(set: SentenceSet, rows?: SentenceRow[]): Promise<EditorData> {
  rows ??= await listSentences(set.id);

  const voices = voicesOf(set);
  return {
    title: set.title,
    description: set.description,
    languages: languagesOf(set),
    settings: {
      msPauseShort: set.msPauseShort,
      msPauseLong: set.msPauseLong,
      sourceVoice: voices.source,
      targetVoices: voices.targets,
    },
    sentences: rows,
  };
}

// Where the set's audio file stands, compared with what is saved right now.
// Only a `ready` set needs the comparison, so only then is the plan built.
export async function getAudioState(set: SentenceSet): Promise<AudioState> {
  return set.audioStatus === "ready" ? audioStateFor(set, await buildPlan(set)) : audioState(set, null);
}

// The same for a caller that has the saved set's plan already. A file that
// matches the plan also gets its length.
export async function audioStateFor(set: SentenceSet, plan: Plan): Promise<AudioState> {
  const current = set.audioStatus === "ready" && set.audioFingerprint === plan.fingerprint;
  return audioState(set, plan.fingerprint, current ? await planDurationMs(plan) : null);
}
