import { cookies } from "next/headers";
import { decodeIdToken } from "arctic";
import { db } from "@/db";
import { users } from "@/db/schema";
import { isAllowedEmail } from "@/lib/auth/allowlist";
import { google } from "@/lib/auth/google";
import { rememberLastAccount } from "@/lib/auth/last-account";
import { createSession } from "@/lib/auth/session";

type GoogleClaims = {
  sub: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
};

const to = (path: string) => Response.redirect(`${process.env.APP_URL}${path}`);

// Google sends the browser back here. Verify the round trip, check the
// allowlist, create or update the user row, start the session.
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const code = params.get("code");
  const state = params.get("state");

  const jar = await cookies();
  const storedState = jar.get("google_oauth_state")?.value;
  const codeVerifier = jar.get("google_code_verifier")?.value;
  jar.delete("google_oauth_state");
  jar.delete("google_code_verifier");

  if (!code || !state || !storedState || !codeVerifier || state !== storedState) {
    return to("/sign-in?error=failed");
  }

  let claims: GoogleClaims;
  try {
    const tokens = await google.validateAuthorizationCode(code, codeVerifier);
    claims = decodeIdToken(tokens.idToken()) as GoogleClaims;
  } catch {
    return to("/sign-in?error=failed");
  }

  if (!claims.email || !claims.email_verified || !isAllowedEmail(claims.email)) {
    return to("/sign-in?error=not_allowed");
  }

  const profile = {
    email: claims.email,
    name: claims.name ?? null,
    imageUrl: claims.picture ?? null,
  };
  const [user] = await db
    .insert(users)
    .values({ googleSub: claims.sub, ...profile })
    .onConflictDoUpdate({
      target: users.googleSub,
      set: { ...profile, updatedAt: new Date() },
    })
    .returning({ uuid: users.uuid });

  await createSession(user.uuid);
  await rememberLastAccount({ email: profile.email, name: profile.name });
  return to("/");
}
