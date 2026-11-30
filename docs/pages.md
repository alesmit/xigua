# Pages

The owner decides page design when each step starts. Do not design pages
ahead of time; record them here once built.

| Path | Status | What it shows |
|---|---|---|
| `/sign-in` | Built | Centred card: product name, tagline, "Continue with Google" button. Shows a message when sign-in failed or the account is not on the allowlist. Signed-in users are sent to `/`. |
| `/` | Built (placeholder) | "Welcome" text and a "Go to your sets" link. The owner plans a dashboard here later; do not build it until asked. |
| `/sets` | Built | Table of the user's sets, newest update first. Columns: title (links to the set) and last updated, plus a Delete button per row. "New set" button top right. Empty state when there are none. |
| `/sets/new` | Built | Form with title and description only. On create, goes to the new set's page. |
| `/sets/[uuid]` | Built | The set editor; see below. |

## Set editor (`/sets/[uuid]`)

One page edits everything about a set, and **nothing is stored until the
user presses Save**. The Save bar is fixed to the bottom of the window and
shows "Unsaved changes", "Saved." or an error.

Top section:
- Title, description.
- "Audio settings" box: short pause and long pause in ms; English voice;
  one to three Chinese voices ("Add Chinese voice" / "Remove"). Each voice
  has an actor picker, a speed (0.5× to 2×) and, only for actors that have
  styles, a style picker.
- Delete button for the set (with confirmation).
- **Audio control**, one control that changes with the state:
  - no audio yet, or last attempt failed: "Generate audio" (with the error
    message if it failed);
  - generating: a disabled button with a spinner and "Generating audio
    12/40", and a tooltip explaining it is being generated;
  - ready: "Download audio";
  - ready but the saved set has changed since: "Download audio" still
    works, plus a warning sign with "The set has changed since this audio
    was generated." and a "Regenerate" button.
  Generating uses the saved set, so Generate/Regenerate are disabled while
  there are unsaved edits (tooltip: "Save your changes first").

Sentences, one per row, left to right:
- drag handle (reorder by drag and drop, also works from the keyboard)
- English field
- translate button "→": fills the Chinese field from the English one
- Chinese field, with its pinyin shown underneath, read-only, updating live
- delete button "✕" (no confirmation; nothing is lost until Save)

"Add sentence" appends an empty row. Rows left completely empty are dropped
on save.

Leaving with unsaved changes: in-app links (header "Xigua", "← All sets")
open a "Leave without saving?" dialog; reload, tab close and typing a new
address get the browser's own prompt. The browser's Back button is **not**
guarded.

## Shell

Every signed-in page (the `(app)` route group) shares one layout: a header
with "Xigua" on the left (links to `/`) and, on the right, the user's name,
avatar and a Sign out button. `/sign-in` is outside the shell.

## Deleting a set

Always asks for confirmation in a dialog that names the set and warns that
its sentences are deleted too. After deleting, the user lands on `/sets`.

Not pages: `GET /api/auth/google` and `GET /api/auth/callback/google` are
the sign-in route handlers, and `GET /api/sets/[uuid]/audio` downloads a
set's audio (see `architecture.md`).
