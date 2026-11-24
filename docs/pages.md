# Pages

The owner decides page design when each step starts. Do not design pages
ahead of time; record them here once built.

| Path | Status | What it shows |
|---|---|---|
| `/sign-in` | Built | Centred card: product name, tagline, "Continue with Google" button. Shows a message when sign-in failed or the account is not on the allowlist. Signed-in users are sent to `/`. |
| `/` | Built (placeholder) | "Welcome" text and a "Go to your sets" link. The owner plans a dashboard here later; do not build it until asked. |
| `/sets` | Built | Table of the user's sets, newest update first. Columns: title (links to the set) and last updated, plus a Delete button per row. "New set" button top right. Empty state when there are none. |
| `/sets/new` | Built | Form with title and description only. On create, goes to the new set's page. |
| `/sets/[uuid]` | Built (partly) | Set detail and edit page: title/description form (stays on the page and shows "Saved."), Delete button, "All sets" back link. Step 4 adds sentences and pause/voice settings here. |

## Shell

Every signed-in page (the `(app)` route group) shares one layout: a header
with "Xigua" on the left (links to `/`) and, on the right, the user's name,
avatar and a Sign out button. `/sign-in` is outside the shell.

## Deleting a set

Always asks for confirmation in a dialog that names the set and warns that
its sentences are deleted too. After deleting, the user lands on `/sets`.

Not pages: `GET /api/auth/google` and `GET /api/auth/callback/google` are
the sign-in route handlers (see `architecture.md`).
