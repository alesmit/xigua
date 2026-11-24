import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { sets, type SentenceSet, type User } from "@/db/schema";

// All set queries go through here and are always scoped to the owner.

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function listSets(user: User): Promise<SentenceSet[]> {
  return db.select().from(sets).where(eq(sets.userId, user.id)).orderBy(desc(sets.updatedAt));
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
