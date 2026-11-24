# Pages

The owner decides page design when each step starts. Do not design pages
ahead of time; record them here once built.

| Path | Status | What it shows |
|---|---|---|
| `/sign-in` | Built | Centred card: product name, tagline, "Continue with Google" button. Shows a message when sign-in failed or the account is not on the allowlist. Signed-in users are sent to `/`. |
| `/` | Built (placeholder) | Requires sign-in. Product name, "Signed in as <name>", Sign out button. To be replaced by the sets page. |
| Sets list | Step 3 | Not designed yet |
| Set detail (sentences and set parameters) | Step 4 | Not designed yet |

Not pages: `GET /api/auth/google` and `GET /api/auth/callback/google` are
the sign-in route handlers (see `architecture.md`).
