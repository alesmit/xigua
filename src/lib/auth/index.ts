import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, type User } from "@/db/schema";
import { isAllowedEmail } from "./allowlist";
import { readSessionUserUuid } from "./session";

// The single place pages and actions learn who is signed in.
// The allowlist is re-checked on every request, so removing an email from
// ALLOWED_EMAILS locks that user out immediately.
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const uuid = await readSessionUserUuid();
  if (!uuid) return null;
  const [user] = await db.select().from(users).where(eq(users.uuid, uuid)).limit(1);
  if (!user || !isAllowedEmail(user.email)) return null;
  return user;
});

// Use at the top of every signed-in page and server action.
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  return user;
}
