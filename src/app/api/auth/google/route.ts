import { cookies } from "next/headers";
import { generateCodeVerifier, generateState } from "arctic";
import { google } from "@/lib/auth/google";

// Starts Google sign-in: remembers a state and PKCE verifier in short-lived
// cookies, then sends the browser to Google.
export async function GET() {
  const state = generateState();
  const codeVerifier = generateCodeVerifier();
  const url = google.createAuthorizationURL(state, codeVerifier, ["openid", "profile", "email"]);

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
