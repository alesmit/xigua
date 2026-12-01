import "server-only";
import { cookies } from "next/headers";

// Remembers who last signed in on this browser so the sign-in page can offer
// "Continue as <name>". It is only a hint for the page and for Google: it
// grants nothing, and sign-out keeps it on purpose.
const COOKIE = "last_account";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export type LastAccount = { email: string; name: string | null };

export async function rememberLastAccount(account: LastAccount) {
  (await cookies()).set(COOKIE, JSON.stringify(account), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function readLastAccount(): Promise<LastAccount | null> {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return null;
  try {
    const { email, name } = JSON.parse(value);
    if (typeof email !== "string" || !email) return null;
    return { email, name: typeof name === "string" && name ? name : null };
  } catch {
    return null;
  }
}
