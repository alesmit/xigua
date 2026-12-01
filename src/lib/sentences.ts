import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { sentences } from "@/db/schema";

export type SentenceRow = { uuid: string; source: string; target: string };

// A set's sentences in the order they are listed and spoken. The caller has
// already checked that the set belongs to the user.
export function listSentences(setId: number): Promise<SentenceRow[]> {
  return db
    .select({ uuid: sentences.uuid, source: sentences.source, target: sentences.target })
    .from(sentences)
    .where(eq(sentences.setId, setId))
    .orderBy(asc(sentences.position));
}
