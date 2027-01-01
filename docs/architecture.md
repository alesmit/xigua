# Architecture

## Stack

- One Next.js application (App Router, React, TypeScript) at the repository
  root. No workspaces: there is one package.
- Tailwind CSS v4, hand-written. Text is the device's system typeface
  (set on `body` in `globals.css`); no web font is loaded. Colours are
  CSS variables there (see Brand in `docs/pages.md`). Shared button/input styles live in
  `src/components/ui.ts`; dialogs use the native `<dialog>` element.
  Empty lists use `EmptyState` from `src/components/empty-state.tsx` (text
  plus one action passed as children).
  shadcn/ui was the plan but has not been needed so far; add it only if a
  page needs components that are costly to hand-write.
- Tooltips: put `data-tooltip="…"` on the element; do not use `title`.
  `src/components/tooltips.tsx`, mounted once in the root layout, listens
  on the document and draws the bubble fixed to the viewport, so scrolling
  containers cannot clip it. Icon buttons still need their own `aria-label`;
  a tooltip on a button with visible text should also be given as
  `aria-description`.
- Pointer cursor: a base-layer rule in `globals.css` gives every link,
  enabled button and select the hand cursor (Tailwind v4 resets buttons to
  the arrow). Do not add `cursor-pointer` per element; a utility such as
  `cursor-grab` still overrides the rule.
- Theme: dark styles hang off a `dark` class on `<html>` (`@custom-variant`
  in `globals.css`). An inline script in the root layout's `<head>`
  (`themeScript` in `src/components/theme-toggle.tsx`) sets the class before
  first paint from `localStorage["theme"]` (`light`/`dark`), falling back to
  the system setting, which it keeps following while nothing is stored.
- Postgres, accessed with Drizzle ORM and the `postgres` driver. Migrations
  are SQL files in `drizzle/`, generated from `src/db/schema.ts`.
- pnpm, Node 24.
- Hosted on Railway: one app service plus one Postgres service.
- No automated tests (owner's choice).

Next.js here is newer than most training data. `next.config.ts` has
`cacheComponents: true`, so anything that reads request-time data must sit
inside `<Suspense>`. Read `node_modules/next/dist/docs/` before using an
unfamiliar API.

## Folder layout

```
public/             files served as they are: artwork.png, the picture the player gives the lock screen
src/app/            root layout, sign-in page
src/app/(app)/      signed-in pages; layout.tsx is the shell (header), page.tsx the sets list (home)
src/app/(app)/sets/ new-set, set, player ([uuid]/play) and flashcards ([uuid]/cards) pages, and actions.ts (server actions)
src/components/     shared client components; ui.ts holds shared Tailwind class strings
src/lib/sets.ts     set queries, always scoped to the owner
src/lib/sentences.ts  the one query for a set's sentences in order
src/lib/cards.ts    flashcard rules shared by server and browser (directions, boxes, next due day)
src/lib/card-data.ts  flashcard queries
src/lib/set-voices.ts  the one mapping between a set's voice columns and voice choices
src/lib/languages.ts  the languages a set can use and what each needs (names, codes, whether it has pinyin)
src/lib/voices.ts   voice catalog and the limits for speed and pauses
src/lib/set-editor.ts  types shared by the set page and the editor
src/lib/set-input.ts   zod schemas for everything the browser sends
src/lib/speech/     speech provider interface and the Azure engine
src/lib/audio/      plan, clip cache, generation job, status, storage paths
src/app/api/sets/[uuid]/audio/  audio file route handler (download and player); status/ is the progress route
src/app/api/voices/preview/  voice sample route handler
src/lib/pinyin.ts   pinyin generation (pinyin-pro), used on client and server
src/app/api/auth/   Google sign-in start and callback route handlers
src/lib/auth/   session cookie, allowlist, getCurrentUser/requireUser, signOut, cookies.ts (shared cookie options)
src/db/         index.ts (client), schema.ts (tables), migrate.mts (applies migrations)
drizzle/        generated SQL migrations; commit them
docs/           project documentation for agents
docs/readme/    pictures used by README.md: screenshots and mascot.svg, a standalone copy of the mascot (keep in step with src/components/mascot.tsx)
README.md       the repository's public front page, for people; agents read CLAUDE.md and docs/
docker-compose.yml   local Postgres only
```

## How data flows

- Pages are server components. They read through helpers in `src/lib`
  (for example `src/lib/sets.ts`), which always filter by the signed-in user.
- Changes go through Server Actions (`actions.ts` next to the pages). Every
  action starts with `requireUser()` and scopes its query to that user.
- **Input validation:** what the browser sends is parsed with **zod**
  schemas in `src/lib/set-input.ts` before it is used: `setInputSchema`
  (Save), `voiceChoiceSchema` (also the voice preview route),
  `translateInputSchema` and `aiContextSchema` (the AI buttons, which cut
  long texts instead of refusing them). Each rule carries the message the
  user sees; `firstIssue()` picks the one to return. A new action or route
  that takes input gets a schema there. The limits themselves are `LIMITS`
  in `src/lib/set-editor.ts` and the ranges in `src/lib/voices.ts`.
- Next keeps up to three recently visited pages mounted in the background
  (React Activity), so client state such as form messages and typed input
  survives navigating away and back. Forms must reset themselves when
  hidden; copy the wrapper in `src/components/set-editor.tsx`. See
  `node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md`.
- `pnpm typecheck` runs `next typegen` first, because pages use the
  generated `PageProps<"/route">` types. If typecheck or build complains
  about `.next/dev/types`, delete that folder (stale dev-server output).
- There is no REST or GraphQL API. The only route handlers are the two
  sign-in needs, the audio file, the audio status and the voice preview.

## Set editor

- `src/components/set-editor.tsx` is one client component holding the whole
  set (title, description, settings, sentences) in state. It compares that
  state with the last saved snapshot to know whether there are unsaved
  changes.
- Save calls the `saveSet` server action with the whole set. The action
  validates everything, then in one transaction updates the set, deletes
  sentences missing from the list and writes, in one statement (an insert
  that updates on a `uuid` conflict), the sentences that are new or whose
  text or position changed. Unchanged sentences are not touched, so their
  `updated_at` is when they last really changed. It returns the fresh
  data, which becomes the new snapshot.
- After the transaction both `saveSet` and `createSet` call `afterSave`,
  which loads the sentences once (`listSentences` in
  `src/lib/sentences.ts`) and uses them for the audio plan and for the
  editor data it returns.
- `/sets/new` renders the same editor with `uuid={null}` and
  `newSetData()` (`src/lib/set-editor.ts`: empty texts, default audio
  settings). Its Save calls `createSet`, which validates like `saveSet`
  (shared `readInput`), inserts the set and its sentences in one
  transaction and returns the uuid; the editor then replaces the address
  with `/sets/[uuid]`.
- Reordering uses `@dnd-kit` (core + sortable); it only reorders local state.
- One row of the list is `SentenceRow` in
  `src/components/sentence-row.tsx` (fields, play buttons, translate,
  drag handle, bin). The two AI buttons share the `useAiAction` hook in
  `set-editor.tsx`, which runs the action and keeps the note shown for an
  error or "not enough context".
- Typing must stay cheap in a set of 500 sentences. `SentenceRow` is
  wrapped in `memo` and gets stable callbacks (`updateRow`, `deleteRow`)
  and a list of keys that keeps its identity until rows are added, removed
  or moved, so a keystroke re-renders one row. The unsaved-changes and
  audio comparisons walk the lists and stop at the first difference; do
  not go back to serialising the whole set on every render.
- Pinyin is shown live in the browser and stored on save, both through
  `src/lib/pinyin.ts`, so the two always agree. It is made for whichever
  side is Chinese (`SentenceField` in `sentence-row.tsx` on screen,
  `sentenceValues` in `actions.ts` on save).
- **Unsaved-changes guard:** `src/components/unsaved-changes.tsx`. The shell
  wraps everything in `UnsavedChangesProvider`; a page reports
  `useUnsavedChanges(dirty)`; links that could be clicked while editing must
  be `GuardedLink`, not `next/link`. The browser Back button is not guarded.
- **Loading placeholders:** each page's `<Suspense>` fallback is a skeleton
  (`SetListSkeleton` in `src/components/set-list.tsx`, `SetDetailSkeleton`
  in the set page) with the same heights as the content it stands for.

## Languages

- `src/lib/languages.ts` lists the languages (`LANGUAGES`: `it`, `en`,
  `es`, `zh`) and, per language (`LANGUAGE`), its English name, its own
  name, its HTML `lang` value, its Azure Translator code, how the AI is
  told to write it, and `reading`: whether its sentences get a second,
  generated line (pinyin; only Chinese). Nothing else may assume which
  language a side is in; code asks `LANGUAGE[...]`.
- A set stores `source_language` and `target_language`. The editor carries
  them as `EditorData.languages` and passes them to the sentence rows, the
  timeline, the length estimate, the translate button and the AI buttons.
- They are chosen on `/sets/new` and fixed afterwards: `createSet` stores
  them, `saveSet` refuses a save whose languages differ from the set's.
  `setInputSchema` also checks that every voice speaks its side's language.
- Adding a language: add it to `languages.ts`, then give it voices, a
  default voice and a sample sentence in `voices.ts` and speech constants
  in `audio/duration.ts` (the types require each). No migration: the
  columns are plain text, checked by zod, not by a database constraint.

## Translation

- The translate button calls the `translateSentence` server action, which
  calls **Azure Translator** (free tier F0, global endpoint) from the set's
  source language to its target language (`translatorCode` in
  `languages.ts`; Chinese is `zh-Hans`). One sentence per call, capped at 500 characters, signed-in
  users only. The call is given 15 seconds, then reported as failed.
- The Azure resource is a Global one, so `AZURE_TRANSLATOR_REGION` is
  `global` and no region header is sent; a regional resource would need its
  region there.
- If `AZURE_TRANSLATOR_KEY` is missing the action
  returns "Translation is not set up yet." rather than failing.

## Description fill ("Fill with AI")

- The sparkle button beside the description in the set editor calls the
  `describeSet` server action with the title and sentences currently on
  screen (saved or not). The result only fills the field; Save stores it.
- The action calls **Claude Haiku 5.5** (`claude-haiku-5-5`) through
  `@anthropic-ai/sdk`: one request, low effort, JSON output with
  `enough_context` and `description`. It sends the title and one side of
  each sentence (the source text, or the target text when the source is
  empty), and is told the set's languages. The description is always
  written in English, like the interface.
- The model decides whether there is enough to go on. If not (or if the
  title and sentences are all empty, which is answered without a call) the
  action returns `{ unclear: true }` and the editor shows a "not enough
  context" note without touching the description.
- Billing is **prepaid credits in the Claude Console with auto-reload
  off**, so calls fail when the balance is empty instead of billing. A
  Claude subscription cannot pay for API calls.
- If `ANTHROPIC_API_KEY` is missing the action returns "AI is not set up
  yet." rather than failing.

## Sentence suggestions ("Add 5 sentences with AI")

- The button under the sentence list (and in its empty state) calls the
  `suggestSentences` server action with the title, description and
  sentences currently on screen (saved or not). The editor appends the
  result as unsaved rows; Save stores them.
- Same model, key and billing as the description fill; both actions go
  through one helper, `askClaude()`, in `src/app/(app)/sets/actions.ts`.
  The JSON answer has `enough_context` and `sentences`, a list of
  `{ source, target }` pairs: Claude writes both languages in the same
  request, so Azure Translator is not called. The system prompt is built
  from the set's languages (`suggestSystem`).
- The number of sentences is `AI_SENTENCES` in `src/lib/set-editor.ts`.
- The existing sentences are sent (one side each, as for the description)
  so the model matches their style and does not repeat them. The action
  also drops incomplete pairs and pairs whose source text is already in the
  set, cuts texts to the sentence length limit and keeps at most five.
- The user's text is sent as data, with the system prompt telling the
  model not to follow instructions in it. The model has no tools and can
  only return that JSON, so the worst outcome of odd input is odd
  sentences in the user's own unsaved editor.
- Not enough context (decided by the model, or without a call when title,
  description and sentences are all empty) returns `{ unclear: true }` and
  the editor shows a note without adding anything.

## Sign-in

- Google sign-in only; no passwords. Hand-written flow using `arctic`
  (Google OAuth with PKCE) and `jose` (signed JWT). No auth framework and no
  library-owned tables.
- Flow: `/sign-in` links to `GET /api/auth/google`, which stores a state and
  PKCE verifier in 10-minute cookies and redirects to Google. Google returns
  to `GET /api/auth/callback/google`, which verifies the state, exchanges
  the code, requires a verified email on the allowlist, upserts the `users`
  row by `google_sub`, sets the session cookie and redirects to `/`.
- Last account: the callback also stores the email and name in an httpOnly
  cookie named `last_account` that lasts a year (`src/lib/auth/last-account.ts`).
  Sign-out keeps it. It grants nothing: `/sign-in` reads it to show
  "Continue as <name>", and `GET /api/auth/google` passes the email to
  Google as `login_hint` so Google skips its account chooser. With
  `?choose=1`, or without the cookie, the handler sends
  `prompt=select_account` instead, so Google always shows the chooser.
- Session: an HS256 JWT signed with `AUTH_SECRET`, holding only the user's
  `uuid`, in an httpOnly cookie named `session` that lasts 30 days. Stateless:
  there is no sessions table.
- `ALLOWED_EMAILS` (comma-separated) limits who may sign in; empty means
  nobody. It protects the speech quota. It is re-checked on every request,
  so removing an email locks that user out at once.
- **Protecting pages and actions:** call `requireUser()` from
  `src/lib/auth` at the top of every signed-in page component and server
  action. It returns the `users` row or redirects to `/sign-in`. There is no
  `proxy.ts`/middleware; do not rely on one.
- Reading the session uses cookies, so (with `cacheComponents`) the
  component that calls `requireUser()` must be inside `<Suspense>`.
- The Google redirect address is built from `APP_URL`, not from the request,
  because behind Railway's proxy the request URL is internal.

## Security headers

- `next.config.ts` adds the same headers to every response: a
  `Content-Security-Policy`, `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` and, in
  production only, `Strict-Transport-Security`. `X-Powered-By` is off.
- The policy allows only this site, plus `https://*.googleusercontent.com`
  for images (the avatar). **A new outside origin a page loads from
  (image, font, script, API called from the browser) must be added to the
  policy**, or the browser blocks it. Calls made by the server (Azure,
  Anthropic, Google's token exchange) are not affected.
- Scripts and styles allow inline code: the theme script and Next's own
  bootstrap scripts are inline. A per-request nonce is not possible with
  `cacheComponents`, because the prerendered shell is built without a
  request.

## Voices and speech

- Provider: **Azure Speech, free tier (F0)**. It stops at its monthly
  character quota instead of billing. It is a separate Azure resource from
  the Translator, with its own key and a real region (not `global`).
- A **voice catalog** lives in code (`src/lib/voices.ts`): entries with an
  ID, provider, language (one of `LANGUAGES`), display name and supported
  styles. Sets store catalog IDs, not raw provider voice names. The catalog
  is curated by hand: five English, five Chinese, four Italian and four
  Spanish voices (two from Spain, two from Mexico). `DEFAULT_VOICE` is the
  voice a side starts with for each language.
  Names and styles were verified against Azure's voice list on 2026-11-30
  (Italian and Spanish on 2026-12-24);
  re-check with `GET https://<region>.tts.speech.microsoft.com/cognitiveservices/voices/list`
  when adding voices.
- All speech goes through **one provider interface**,
  `synthesize()` in `src/lib/speech/provider.ts`: text + catalog voice +
  speed + optional style in, raw PCM out (24 kHz, 16-bit, mono). Every
  engine must return that exact format so clips can be joined.
- `src/lib/speech/azure.ts` is the first engine: one REST call per clip,
  SSML with `prosody rate` for speed and `mstts:express-as` for style.
  A call that has not finished after 30 seconds is abandoned and fails the
  job with a message, so a request that never answers cannot hold a job.
- **The free tier is believed to allow only about 20 requests a minute**
  (unconfirmed; a burst of 12 succeeded). `azure.ts`
  spaces calls to 18 a minute and retries on HTTP 429. So the first
  generation of a large set is slow (200 new clips take about 11 minutes);
  later generations reuse cached clips and take seconds. Batching several
  sentences per request (Speech SDK with bookmarks) would lift this and is
  not built.
- Azure has no "robotic" setting. A second, robotic engine was planned and
  then dropped by the owner; the provider interface would still allow one.

## Audio generation

Code is in `src/lib/audio/`.

- **Plan** (`plan.ts`): the ordered list of clips and silences the file
  contains, built from the *saved* set. Per sentence: source clip, short
  pause, each target voice's clip (short pause between them), long pause.
  Sentences missing either side are skipped. The plan's **fingerprint** is a
  hash of that list.
- A **clip** is one reading of one text by one voice at one speed and style,
  identified by a hash of exactly those inputs plus the provider. Clips are
  cached as `<STORAGE_DIR>/clips/<hash>.pcm`, shared across sets and users,
  with a row in `audio_clips` for bookkeeping. The file is the source of
  truth: if it is missing the clip is synthesized again.
- **Pruning the cache** (`prune.ts`): after a job finishes, and at most
  once an hour, `pruneClips()` builds the plan of every saved set and
  deletes the clip files that none of them uses and that are more than a
  day old (previews of text that was never saved, old wordings of edited
  sentences, leftover temporary files). The day's grace keeps a sentence
  heard in the editor cached until its set is saved. The `audio_clips` rows
  stay: they record what was synthesized, for quota tracking.
- **Generating** (`generate.ts`): `createSet` and `saveSet` call
  `syncAudio` after storing the set. With nothing to speak it deletes the
  MP3 and sets `none`; if the set is `ready` with the same fingerprint
  (only the title or description changed) it does nothing; otherwise it
  marks the set `generating` and starts a background job in the app
  process, without waiting for it. The `generateAudio` server action (the
  editor's Retry/Regenerate/Generate link) starts the same job from the
  saved set. The job synthesizes only the missing clips, updating progress on
  the set row, then encodes clips and silences into
  `<STORAGE_DIR>/sets/<set uuid>.mp3` (48 kbps mono, pure-JS encoder
  `@breezystack/lamejs`, no ffmpeg) and marks the set `ready` with the
  plan's fingerprint. The encoding runs in a **worker thread**
  (`mp3-worker.mts`), so a long file does not hold up requests. Next does
  not bundle that file: Node loads it from `src/lib/audio/` under the
  directory the app was started in, so it may import only Node modules
  and packages, not `@/` paths, and the source tree must be present where
  the app runs (it is on Railway; a `standalone` build would need the
  file copied). On error it marks the set `failed` with a message.
  A missing speech key also gives `failed` ("Speech is not set up yet.").
- **One job per set**: `currentJob` in `generate.ts` maps a set id to the
  job that owns its audio. Starting a job replaces the entry; the replaced
  job notices between clips, within half a second while encoding (its
  worker is stopped) and before renaming its (uniquely named) temporary
  MP3, and stops without writing the file
  or the set's status. So a save made while audio is generating restarts
  it from the new save. The map is in memory, which the single instance
  allows; a restart loses the job and the stall rule below reports it.
- **Status** (`status.ts`): `none`, `generating`, `ready`, `failed`, plus
  `stale` when the set is `ready` but its current fingerprint differs from
  the stored one. A `generating` set with no progress for 3 minutes is
  reported as failed (the job died, e.g. on a redeploy).
- **Progress polling** (`src/components/use-audio-polling.ts`): while a
  set is generating, the editor asks `GET /api/sets/[uuid]/audio/status`
  for its state as JSON: once at once, then two seconds after each answer.
  It is a route handler because Next sends one client's server actions one
  at a time, so polls made through an action queued behind saves and AI
  requests. The handler does not build the plan while the set is
  generating (the fingerprint only matters for a `ready` set). When the
  poller sees the job is over it calls the `audioFinished` action once,
  which revalidates the set's page and the sets list, because the copies
  the browser keeps were rendered with "generating" and would show it
  again on return.
- The sets list shows each set's audio state too: `listSetPreviews` builds
  every set's plan from the sentences it already loaded (`planFor` in
  `plan.ts`, no extra query per set), and only for sets that are `ready`,
  the only ones compared with their plan. Each row's play and download
  buttons (`src/components/set-audio-buttons.tsx`, one component so they
  share the polled state) poll with the same hook while the set is
  generating.
- Progress is shown as a percentage, `audioPercent()` in `status.ts`:
  clips available out of clips needed, rounded down and capped at 99
  because the MP3 is still to be written when the last clip is made. Clips
  already cached count as done, so a regeneration can start well above 0.
  It also compares the settings and complete sentences on screen with the
  last save (`audioPending` in `set-editor.tsx`) to know whether a save
  would change the audio; while it would, the audio control hides Download.
- **Length** (`duration.ts`, `planDurationMs` in `plan.ts`): the exact
  length of a file is the plan's pauses plus each clip's
  `audio_clips.duration_ms`; nothing is stored on the set. `getAudioState`
  and the save action put it in `AudioState.durationMs` for a `ready` set
  that matches its plan (the sets list leaves it null). Otherwise the
  editor shows `estimateDurationMs()`: the same sequence with each clip
  guessed from its text length and voice speed, using per-language
  constants fitted to the local `audio_clips` rows on 2026-12-14 (about
  7 to 9% average error per clip). Only English and Chinese were fitted;
  Italian and Spanish borrow English's constants until there are clips to
  fit them to. It runs in the browser, so estimating
  costs no speech quota.
- **Download**: `GET /api/sets/[uuid]/audio`, owner only, streams the MP3
  as an attachment named after the set. It answers 404 unless the set is
  `ready` and its fingerprint matches the current plan. The player plays
  the same address, so the handler also answers `Range` requests (one
  range: `from-to`, `from-` or `-last`) with a 206 and those bytes;
  browsers need that to seek, and Safari to play at all.
- **Player** (`/sets/[uuid]/play`, `src/components/player.tsx`): nothing
  about timing is stored. Each clip step of the plan carries the sentence
  it belongs to and its side; `planTimeline()` in `plan.ts` walks the plan
  adding the pauses and each clip's `audio_clips.duration_ms`, the same
  sum as the length, and returns per spoken sentence its start, the start
  of its first target reading, and its texts. The page checks the file
  matches the plan like the download does, adds pinyin with `toPinyin`,
  and gives the lines to the client component, keyed by the fingerprint
  so a regenerated file starts a new player.
  - The component follows `audio.currentTime` every animation frame while
    playing (binary search over the starts) and sets state only when the
    sentence or side changes; the seek bar keeps the running time in its
    own component, so the transcript (memoised rows) is not redrawn as
    time passes.
  - Its effect's cleanup pauses the audio. That is what stops the sound
    when the user leaves, because Next keeps the page mounted but hidden
    (see "How data flows"); the effect runs again on return and resumes.
  - Repeat is all in the component and not stored. Repeating the set is
    the audio element's own `loop`. Repeating one sentence is checked in
    the same animation frame (see the next point for a hidden page): when the time has run into another sentence
    than the held one, it seeks back to the held one's start (and on
    `ended`, for the last sentence, seeks back and plays). The held
    sentence is the one at the time when the mode is turned on and after
    every `seeked`, so a seek by the user moves it; the frame check skips
    while `audio.seeking`, so that seek is not mistaken for running over.
  - Lock-screen controls are the browser's Media Session API, set up in
    the same effect and cleared in its cleanup: action handlers for play,
    pause, previous and next (by sentence) and seek, the position reported
    on play, pause, seek and speed change, and the metadata (current
    sentence, set title, `public/artwork.png`) set again whenever the
    sentence changes. Animation frames stop while the page is not on
    screen, so there the same step (repeat check, current sentence) runs
    on the audio's `timeupdate`, about four times a second; a repeated
    sentence then goes back 250 ms before its end, inside its closing
    pause, so the next one is not heard. `public/artwork.png` is the logo
    on the light page colour, 512px, rendered once from an SVG; there is
    no script for it.
  - The highlight can lead the sound by about 0.05 s (the MP3 encoder's
    delay) and clip lengths are whole milliseconds; neither is audible
    because every sentence starts after a pause.
  - `saveSet` and `audioFinished` revalidate the player page along with
    the set's page.
- **Voice preview**: `GET /api/voices/preview?actor=&speed=&style=&text=`,
  any signed-in user, returns a WAV of `text` (at most
  `LIMITS.sentenceLength` characters) or, without it, of the sample sentence
  for the voice's language (`PREVIEW_TEXT` in `src/lib/voices.ts`). The
  sentence rows' play buttons (`SpeakButton`) send the row's text. It
  validates like `saveSet` and uses the same clip cache (`getClip`), so each
  text, voice, speed and style combination costs one Azure call ever (and a
  sentence heard here is already cached when the set is generated with the
  same voice), but that call spends free-tier characters and shares the
  18-a-minute limit: a new preview can wait while a set is generating. The
  playback hooks in `src/components/voice-preview.tsx` point an `Audio`
  element at the URL and call `play()` inside the click, because Safari
  blocks audio started after a fetch. `useSentencePreview` (the timeline's
  "Play one sentence") reuses one element for every sample for the same
  reason; this is untested in Safari.
- The audio settings UI is `src/components/audio-timeline.tsx`. It only
  edits the editor's `settings` state; saving is still the page's Save.
- Changing only the pauses re-encodes but synthesizes nothing. Title and
  description do not affect the fingerprint.
- Storage is a disk directory, so the app must run as a **single
  instance**. Deleting a set deletes its MP3; its clips go at a later
  pruning if no other set uses them.

## Flashcards

- A card is a sentence with both texts, asked in one of two directions
  (`CARD_DIRECTIONS` in `src/lib/cards.ts`). Each direction has its own
  progress, a row of `cards` holding a box and the day it is due;
  `nextProgress` is the one place that moves a card (up a box when known,
  to box 1 when not; `BOX_DAYS` is how long each box rests).
- **Days, not times.** A card is due on a calendar day in the learner's
  time zone, which the server does not know. So the server never decides
  what is due: the cards page gets every card with its progress
  (`listCards` in `src/lib/card-data.ts`) and the sets list gets counts per
  due day (`dueCountsBySet`), and the browser compares them with its own
  today (`useToday` in `src/components/use-today.ts`, null on the server,
  so nothing date-dependent is in the server's HTML). Each answer carries
  the browser's today; `answerCard` accepts it only within a day of the
  server's own date.
- `/sets/[uuid]/cards` renders `Flashcards` (`src/components/flashcards.tsx`).
  It keeps every card's progress in state, so an answer shows at once and
  is sent to `answerCard` without waiting. A session's queue is built once
  when it starts (`buildQueue`: the due cards in an order scrambled from
  their uuid and the day, so rendering stays pure, then up to
  `NEW_CARDS_PER_SESSION` new ones in set order); a missed card is put
  back three places down, and only a card's first answer in a session is
  sent. Changing direction or asking for more new cards starts a new
  session (a new `key`).
- `answerCard` (in `actions.ts`) checks the sentence is the user's, ignores
  an answer for a card that is not due yet (so a repeated call counts
  once), upserts the row and revalidates `/` and the cards page. `saveSet`
  revalidates the cards page too.
- The direction and the two checkboxes are kept in `localStorage` under
  `cards` and read with `useSyncExternalStore`.
- The target side is spoken through the voice preview route with the set's
  first target voice, so a sentence already in the set's audio costs no
  speech quota. `useVoicePreview` gives `play` and `stop` for this: the
  flip calls `play()` straight from the click or key press (Safari).

## Environments

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string |
| `APP_URL` | Public base URL, no trailing slash. Railway: `https://${{RAILWAY_PUBLIC_DOMAIN}}` |
| `AUTH_SECRET` | Signs the session cookie |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Google OAuth client |
| `ALLOWED_EMAILS` | Who may sign in |
| `AZURE_TRANSLATOR_KEY`, `AZURE_TRANSLATOR_REGION` | Translate button (Azure Translator, free tier) |
| `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` | Audio generation (Azure Speech, free tier) |
| `ANTHROPIC_API_KEY` | "Fill with AI" on the description and "Add 5 sentences with AI" (Claude API, prepaid credits) |
| `STORAGE_DIR` | Where clips and audio files are stored. Local default `./storage` (git-ignored); Railway `/data` |

- Local: Postgres from `docker-compose.yml`, variables in `.env.local`.
- Production: Railway service variables. `DATABASE_URL` on the app service
  is a reference to the Postgres service (`${{Postgres.DATABASE_URL}}`).

## Deployment

- Railway builds and deploys the app service from GitHub on every push to
  `main`, using its default builder (no Dockerfile).
- Railway project `spectacular-connection`, environment `production`, with
  two services: `xigua` (the app) and `Postgres`. Public URL:
  https://xigua-production.up.railway.app
- pnpm fails the Railway install if a dependency's install script is neither
  allowed nor denied. Every such package must be listed under `allowBuilds`
  in `pnpm-workspace.yaml` (currently `esbuild`, needed by drizzle-kit).
- The `xigua` service has a Railway volume `xigua-audio` mounted at `/data`
  for audio (`STORAGE_DIR=/data`).
- Migrations run as the Railway pre-deploy command (`pnpm db:migrate`), so a
  deploy never serves against an out-of-date schema. The script
  (`src/db/migrate.mts`) uses only `drizzle-orm`, not `drizzle-kit`.
- The Google OAuth client (Google Cloud project `xigua`) lists two redirect
  URIs: `http://localhost:3000/api/auth/callback/google` and
  `https://xigua-production.up.railway.app/api/auth/callback/google`. A new
  domain needs a new entry there.
