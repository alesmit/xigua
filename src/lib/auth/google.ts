import "server-only";
import { Google } from "arctic";

export const GOOGLE_CALLBACK_PATH = "/api/auth/callback/google";

export const google = new Google(
  process.env.AUTH_GOOGLE_ID!,
  process.env.AUTH_GOOGLE_SECRET!,
  `${process.env.APP_URL}${GOOGLE_CALLBACK_PATH}`,
);
