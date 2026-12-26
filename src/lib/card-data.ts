import "server-only";
import { and, asc, count, eq, inArray, ne } from "drizzle-orm";
import { db } from "@/db";
import { cards, sentences, sets, type User } from "@/db/schema";
import type { Card, CardDirection, CardProgress, DueCount } from "./cards";

// Flashcard queries. A card is a sentence with both texts, asked in one
// direction; the callers have already checked that the sets are the user's.

const complete = and(ne(sentences.source, ""), ne(sentences.target, ""));

// A set's cards in the order of its sentences, with where each stands in
// both directions.
export async function listCards(setId: number): Promise<Card[]> {
  const rows = await db
    .select({
      id: sentences.id,
      uuid: sentences.uuid,
      source: sentences.source,
      source2: sentences.source2,
      target: sentences.target,
      target2: sentences.target2,
    })
    .from(sentences)
    .where(and(eq(sentences.setId, setId), complete))
    .orderBy(asc(sentences.position));
  if (rows.length === 0) return [];

  const progress = await db
    .select({ sentenceId: cards.sentenceId, direction: cards.direction, box: cards.box, dueOn: cards.dueOn })
    .from(cards)
    .where(inArray(cards.sentenceId, rows.map((row) => row.id)));
  const bySentence = Map.groupBy(progress, (row) => row.sentenceId);

  return rows.map(({ id, ...texts }) => {
    const own = bySentence.get(id) ?? [];
    const at = (direction: CardDirection): CardProgress | null => {
      const row = own.find((candidate) => candidate.direction === direction);
      return row ? { box: row.box, dueOn: row.dueOn } : null;
    };
    return { ...texts, progress: { source_to_target: at("source_to_target"), target_to_source: at("target_to_source") } };
  });
}

// For each of the sets, how many answered cards come due on which day, both
// directions together. The browser adds up the days that have come, because
// only it knows what day it is for the learner.
export async function dueCountsBySet(setIds: number[]): Promise<Map<number, DueCount[]>> {
  if (setIds.length === 0) return new Map();
  const rows = await db
    .select({ setId: sentences.setId, dueOn: cards.dueOn, count: count() })
    .from(cards)
    .innerJoin(sentences, eq(cards.sentenceId, sentences.id))
    .where(and(inArray(sentences.setId, setIds), complete))
    .groupBy(sentences.setId, cards.dueOn);
  const bySet = Map.groupBy(rows, (row) => row.setId);
  return new Map([...bySet].map(([setId, own]) => [setId, own.map(({ dueOn, count }) => ({ dueOn, count }))]));
}

// The user's sentence with this uuid and its card in `direction`, if it was
// ever answered.
export async function findCard(user: User, sentenceUuid: string, direction: CardDirection) {
  const [row] = await db
    .select({ sentenceId: sentences.id, setUuid: sets.uuid, box: cards.box, dueOn: cards.dueOn })
    .from(sentences)
    .innerJoin(sets, eq(sentences.setId, sets.id))
    .leftJoin(cards, and(eq(cards.sentenceId, sentences.id), eq(cards.direction, direction)))
    .where(and(eq(sentences.uuid, sentenceUuid), eq(sets.userId, user.id)))
    .limit(1);
  if (!row) return null;
  const progress: CardProgress | null = row.box !== null && row.dueOn !== null ? { box: row.box, dueOn: row.dueOn } : null;
  return { sentenceId: row.sentenceId, setUuid: row.setUuid, progress };
}
