import { cookies } from "next/headers";
import { generateCodeVerifier, generateState } from "arctic";
import { google } from "@/lib/auth/google";
import { readLastAccount } from "@/lib/auth/last-account";

// Starts Google sign-in: remembers a state and PKCE verifier in short-lived
// cookies, then sends the browser to Google.
// By default Google is told which account signed in here last, so it goes
// straight through. With `?choose=1`, or when nobody signed in here before,
// Google shows its account chooser instead.
export async function GET(request: Request) {
  const state = generateState();
  const codeVerifier = generateCodeVerifier();
  const url = google.createAuthorizationURL(state, codeVerifier, ["openid", "profile", "email"]);

  const choose = new URL(request.url).searchParams.has("choose");
  const lastAccount = choose ? null : await readLastAccount();
  if (lastAccount) url.searchParams.set("login_hint", lastAccount.email);
  else url.searchParams.set("prompt", "select_account");

  const jar = await cookies();
  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 10,
  };
  jar.set("google_oauth_state", state, options);
  jar.set("google_code_verifier", codeVerifier, options);

  return Response.redirect(url);
}
