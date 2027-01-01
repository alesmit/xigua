# Decisions

Newest at the bottom. "Owner" means the owner decided; "agent" means the
agent chose and the owner has not objected, so it is open to change.

## 2026-11-24

**English to Simplified Chinese only** (owner). Names stay `source`/`target`
so multi-language is a later migration.

**Next.js monolith, Tailwind, Postgres, Railway, Google sign-in** (owner).
Railway suits this because it runs a long-lived process, which background
audio generation needs. Vercel plus a free Postgres was considered for zero
hosting cost and rejected for that reason; about $5/month is accepted.

**No REST or GraphQL; Server Actions** (agent). One app, one client, so an
API layer adds nothing.

**Hand-written Tailwind, not Mantine** (agent). Components live in the
repository, which is easier for agents to edit than a framework's API.
shadcn/ui was the original plan but has not been needed: plain Tailwind and
the native `<dialog>` have covered every page so far.

**Drizzle ORM** (agent). Schema stays close to SQL.

**Speech must be free: Azure Speech free tier instead of ElevenLabs**
(owner). ElevenLabs bills per character. Azure F0 stops at its quota instead
of billing. Rejected: Google Cloud TTS (overage is billed), the unofficial
Edge read-aloud endpoint (against terms, can break), self-hosted models as
the only engine (lower quality).

**Cached clips plus an explicit Generate button** (owner). Rejected:
generating on every download (re-spends quota, slow) and regenerating on
every save (wasteful).

**Email allowlist for sign-in** (agent). Anyone who can sign in can spend
the speech quota.

**Voices behind a provider interface with a hand-curated catalog** (agent).
Lets other engines be added without touching sets.

**`position` column on sentences** (agent). Stable ordering.

**Three target voices as column groups on `sets`** (owner's draft, kept).

**No automated tests, no reviewer agents** (owner). Keeps token cost down.

**Single package at the repository root** (agent). The owner said
"monorepo + monolith"; with one app, workspace tooling would be empty overhead.

**Docker only for local Postgres** (agent). The app runs directly with
`pnpm dev`; Railway builds it with its default builder.

**Hand-written Google sign-in with `arctic` and `jose`, not Auth.js or
Better Auth** (owner, on agent's recommendation). Auth.js v5 was still a
beta in maintenance mode; Better Auth wants its own tables in its own shape.
The hand-written flow is about 150 lines, fits the `users` table exactly and
has no framework to break on Next upgrades. Cost: a second provider would
mean more code.

**Stateless session cookie, no sessions table** (agent). 30 days, signed
JWT. Individual sessions cannot be revoked, but the allowlist is re-checked
on every request, which covers the realistic case.

**Pages guard themselves with `requireUser()`; no middleware/proxy** (agent).
One obvious place for the check, next to the data access.

**Sign-in page: centred card with a "Continue with Google" button; signed-in
users land on `/`** (owner accepted agent's proposal).

**Deleting a set asks for confirmation in a dialog; a set lives at
`/sets/[uuid]`** (owner).

**Shell** (owner). Header with "Xigua" on the left; name, avatar and sign
out on the right.

**Set page design** (owner). Top: title, description, settings. Below:
sentences in rows split in half, English left and Chinese right, pinyin
read-only under the Chinese, a translate button between the two fields, and
drag-and-drop reordering by a handle on the left.

**One Save button for the whole set page, with a confirmation dialog when
leaving with unsaved changes** (owner). Autosave per field was offered and
declined.

**Azure Translator free tier for the translate button** (owner). Rejected:
Google Cloud Translation (can bill on overage) and an AI model (paid).

**Pinyin generated with `pinyin-pro`, not typed** (owner asked for
read-only; library is the agent's choice). Free and runs locally. Known
limit: a character with several readings may occasionally get the wrong one
and cannot be corrected by hand.

**Browser Back button is not guarded** (agent). The App Router offers no
reliable way to cancel it; links, reload and tab close are covered.

**Defaults: speed 1.0×, voices Jenny (English) and Xiaoxiao (Chinese)**
(agent).

**Deleting a sentence row asks no confirmation** (agent). Nothing is lost
until Save.

## 2026-11-30

**One audio control that changes state** (owner). Generate, then a progress
button with a tooltip, then Download. If the set changed since the last
generation, Download stays and a warning with a Regenerate button appears.

**Generation uses the saved set; disabled while there are unsaved edits**
(agent). The alternative, saving implicitly on Generate, would bypass the
owner's explicit single-Save design.

**Clips cached as raw PCM, final file encoded to MP3 in JavaScript**
(agent). PCM clips join without glitches and silence is just zeros; the
pure-JS encoder (`@breezystack/lamejs`, about 190x real time) avoids
installing ffmpeg locally and on Railway. Cost: PCM clips are large on disk
(about 2.9 MB per minute).

**One Azure request per clip, throttled to the free tier's rate limit**
(agent). Simple and cache-friendly; the price is a slow first generation
for large sets. Batching per request is the known improvement.

**Sentences missing English or Chinese are left out of the audio** (agent).

**The short pause is also used between repeated Chinese readings** (agent).
The owner specified pauses after the English and at the end; this fills the
gap between voices without adding a third setting.

**Robotic voices dropped** (owner). A second, more robotic speech engine
(eSpeak NG or similar) was planned so users could hear pronunciation very
clearly. After hearing the Azure voices the owner no longer wants it. The
provider interface stays, so one could still be added later.

**Light and dark themes with a header toggle** (owner). The system setting
is the default; the toggle (sun/moon icon, right of Sign out) overrides it
and the choice is kept in `localStorage`, so it is per browser, not per
account.

**Two-state toggle, no "back to system" option** (agent). Once the toggle is
used the stored choice wins until site data is cleared. A third "system"
state would need a different control than the on/off switch the owner asked
for.

**Brand: green primary colour and a watermelon logo** (owner). The owner
found the all-grey UI generic. A slightly dark green replaces black as the
primary colour, and a small yellow-and-green watermelon slice sits next to
the app's name. The exact shades, the slice drawing and using it as the
favicon are the agent's calls.

**Light theme background is off-white** (owner). Pure white felt too
bright. The shade (`#f4f5f0`, slightly warm to sit with the green) is the
agent's call.

**Sets list replaces the sets table** (owner). The owner found the table
too "corporate app" and compared four trial styles on a temporary `/lab`
page (cassettes, exercise book, melon slices, big type; since removed). The
exercise book won, with changes: a modern, readable Chinese typeface instead
of brush script, and no paper background or heavy borders, which read as
cartoonish. Each row shows the number of sentences, a sample sentence and
the last-updated date. Delete is a bin icon at the end of the row (agent's
proposal, accepted).

**Red hover tints one step darker in the light theme** (owner). On the
off-white background the palest red was too faint behind delete controls.

**Primary colour is `#1f6b45`** (owner). The first green (`#1b7a43`) read
like a stock "success" green and a deeper one (`#17543a`) was too dark. The
owner chose this one, "Rind", by trying colours live on a temporary `/lab`
page with a colour picker (since removed). The dark theme uses the same
green: the owner disliked the lighter sage (`#7fc79b`) the agent had chosen
for it, accepting that green text is dimmer on the dark background.

**Dark theme softened** (owner). The same green on a near-black page still
looked wrong to the owner, who suspected too little contrast or too black a
background. The background went from `#0a0a0a` to `#141714`, and green text
and lines got a lighter shade there (`--primary-ink`); filled buttons keep
`#1f6b45`. Both shades are the agent's proposals.

**Pauses are limited to 100–5000 ms** (owner). Was 0–30000. The limits live
in `PAUSE_MS` (`src/lib/voices.ts`); the inputs use them as `min`/`max` and
`saveSet` rejects anything outside before writing. There is no database
check constraint, so a set saved earlier with an out-of-range pause keeps it
until its next save, which requires a value in range.

**Voice preview buttons** (owner). A play button beside each voice picker
speaks "Hi, what's your name?" (English voice) or "你好，你叫什么名字？"
(Chinese voices); the sentences are the owner's. The agent chose that the
sample uses the speed and style currently in the editor, not only the
actor, and that samples are stored in the shared clip cache.

**Audio settings are a timeline, not a form** (owner). The form of pickers
and number fields looked like a corporate internal app. The agent built
three alternatives on a temporary `/lab` page (timeline, playlist, lighter
form; since removed) and the owner chose the timeline. It also replaced the
per-row play and remove buttons tried just before. Pauses are now set with
a slider in 0.1 s steps instead of a number field in ms.

**Speed is a slider** (owner). Typing a number for a voice's speed felt
awkward; the owner asked for a slider or a knob. The agent chose a slider,
matching the pause control.

**Play buttons on each sentence** (owner). A button next to the English
field and one next to the Chinese field speak what is written there. The
agent chose that they use the set's English voice and its *first* Chinese
voice as currently set in the editor, and that they go through the preview
route and the shared clip cache. Cost: every distinct text played spends
Azure free-tier characters, even if the sentence is never saved.

**Sentence rows are drawn as a tape** (owner). After liking the audio
timeline, the owner asked for alternatives to the plain sentence rows. The
agent built four on a temporary `/lab` page (exercise book, flashcards,
tape, conversation; since removed) and the owner chose the tape: an
outlined English block, then a green Chinese block, matching the timeline.
Keeping drag-to-reorder and the bin icon for delete are the agent's calls.

**No delete button in the set editor** (owner). A set is deleted only from
the sets list, with the bin icon on its row.

**Tooltips are our own, not the browser's** (owner asked for tooltips on
icon buttons, 2026-11-30). The buttons already had `title` attributes, but
the browser shows those late and inconsistently, so the owner did not
notice them. The agent chose one small component mounted in the root layout
that reads a `data-tooltip` attribute, instead of a library or CSS-only
bubbles: the timeline scrolls sideways and would clip a bubble drawn inside
it. Also the agent's calls: the 0.4 s hover delay, no tooltips on touch,
and the wording.

**Translate button is a borderless translate icon** (2026-11-30). The owner
disliked the dashed circle with "→". The agent replaced it with a grey
"文A" icon styled like the bin, green on hover, with a spinner while
translating; the owner approved it.

**The set page heading is the title field** (owner, 2026-11-30). The page
showed the title as a heading and again in a "Title" box, which the owner
found repetitive. The heading is now an input styled as heading text. The
agent's calls: a thin border on hover as the hint that it is editable, the
"Untitled set" placeholder when empty, and Enter leaving the field. The
change is still stored only on Save.

**Set page actions live in the bottom bar; the description is plain text**
(owner, 2026-11-30). The owner asked for Save on the right of the fixed
bar, for the audio buttons to move into that bar, and for a description
field that does not look like a corporate form. The agent's calls: audio
control on the left and Save on the right with its status message beside
it; the stale-audio warning shortened to "Out of date" with the full
sentence as a tooltip, so the bar fits on one line; the description styled
like the title field (no label or box, grey text, hover border) and growing
with its text, which replaces the earlier drag-to-resize.

**Regenerate is a link inside the stale-audio warning** (owner, 2026-11-30).
The owner asked for the separate "Regenerate" button to become part of the
warning: "Out of date. Click to regenerate", with the second sentence
clickable, and for the link to look like the "All sets" back link: not
underlined, underlined on hover. The agent's calls: the link keeps the
warning's amber colour, and the explanatory tooltip stays on "Out of date."
only, so the link can show "Save your changes first" when it is disabled.

**The bottom bar shows fewer messages at once** (owner, 2026-11-30). The
owner disliked seeing "Saved.", "Out of date. Click to regenerate" and the
"Add at least one sentence…" error together. The agent's calls: Generate
and Regenerate are disabled (with a tooltip) when the saved set has no
complete sentence, so that error is prevented rather than shown; a
generate error is dropped on the next save or generation; "Saved."
disappears after three seconds.

**The sets list is the home page** (owner, 2026-11-30). The owner asked for
the sets page to become `/` and for the old welcome page to be deleted, so
`/` is no longer reserved for a dashboard and `/sets` no longer exists. The
agent's calls: `/sets/new` and `/sets/[uuid]` keep their addresses, and
`/sets` has no redirect to `/`.

**Default pauses are 300 ms short and 1500 ms long** (owner, 2026-11-30).
Was 1000 and 3000. The agent's call: only new sets get the new defaults;
existing sets keep the pauses they were saved with.

**"Fill with AI" for the description, on Claude Haiku with prepaid credits**
(owner, 2026-11-30). A button in the set editor writes a short description
from the title and sentences, from the title alone when there are no
sentences, and says the AI lacks context when the title is not meaningful.
The owner first asked for a small, free model on Azure; Azure has no free
AI model (Azure OpenAI is pay-as-you-go with no hard stop), so the owner
chose Claude. A Claude subscription cannot fund API calls, so it runs on
prepaid Console credits with auto-reload off, which stop at zero like the
Azure free tiers. This is the first paid service; a fill costs about a
tenth of a cent. The agent's calls: Haiku 5.5 as the small model; a
sparkle icon button with a tooltip beside the description, in the editor
only (not on the new-set form); it uses what is on screen and replaces any
existing description as an unsaved edit; the model itself judges whether
the context is enough.

**The new-set page is the set editor, empty** (owner, 2026-11-30). The owner
found the title-and-description form too different from the set page and
asked to use the set page with empty fields and sentences instead. The
agent's calls: nothing is stored until Save, as in the editor, so opening
`/sets/new` and leaving creates nothing; Save creates the set with its
sentences and audio settings at once and replaces `/sets/new` with the
set's address (Back does not return to the empty page); the button still
reads "Save"; there is no Cancel button ("← All sets" leaves); "Fill with
AI" is therefore available on a new set too.

**Red watermelon logo, Chinese name in the header** (owner, 2026-11-30). The
owner asked for the slice to be red instead of yellow, and for the header to
show "西瓜 Xigua" as the sign-in card already does. The red shade (`#e63946`)
and the darker seeds are the agent's calls.

**Concurrency edge cases in audio generation and the editor are left as they
are** (owner, 2026-11-30). A code review of the whole repository reported
ten issues. The owner had two fixed: deleting a set now touches only the
audio file of a set the user owns, and a disk error while writing the MP3
fails that job instead of crashing the server. The rest (two jobs for one
set, a set stuck in `running`, the stall check during long encodes, typing
during a save, stale audio state on Back, the email conflict on sign-in, an
orphan MP3 after deleting mid-generation) stay: the owner is the only user
and the app is not meant for heavy concurrency.

**"Add 5 sentences with AI" in the editor; no separate "Create set with AI"**
(owner, 2026-11-30). The owner asked for a button next to "Add sentence"
that adds five sentences from the title, description and existing
sentences, with a "not enough context" message like the description fill.
The owner also considered a "Create set with AI" textarea on the sets list
and dropped it on the agent's advice: the new-set page is the empty
editor, so typing a title or description there and pressing the button
gives nearly the same result without a second entry point and prompt.
Free text as a prompt was not the reason: the title and description are
already free text sent to the model, sign-in is allowlisted, and the model
can only return sentences. The agent's calls: Claude writes the English
and the Chinese in one request instead of calling Azure Translator five
times; the sentences are appended as unsaved rows; the button also sits in
the empty state of the sentence list; it is disabled when fewer than five
sentences fit; sentences whose English is already in the set are dropped.

**The audio settings section is collapsible, closed at first** (owner,
2026-12-01). The owner asked for the section to be collapsible. The agent's
calls: it starts closed on every page load, so the sentences sit right
under the description, and the open state is not remembered; it is a
native `<details>` element, so the timeline keeps its selection while
closed; the chevron sits to the right of the heading so the heading stays
aligned with the rest of the page (the owner disliked the shift with the
chevron on the left). The owner also considered moving the settings to a
separate section or a modal and kept them in the editor on the agent's
advice: they are saved by the page's Save, the sentence play buttons use
the voices chosen there, and collapsed they take one line; a modal would
make closing it feel like saving.

**No "Sentences" heading above the sentence list** (owner, 2026-12-01). The
owner found it redundant: the rows are plainly sentences.

**The sign-in page offers the last account or another one** (owner,
2026-12-01). After signing out, "Continue with Google" went straight back
in with the same Google account, with no way to pick another. The owner
asked for "Continue as <name>" plus "Sign in with another account", as
other sites show. The agent's calls: the app remembers the last email and
name in its own year-long cookie that survives sign-out, instead of
loading Google's own personalised button, which needs Google's script and
a second sign-in flow; the name and email therefore stay visible on the
sign-in page of that browser after sign-out; a first sign-in on a browser
always shows Google's account chooser.

**Audio is generated on save; no Generate button** (owner, 2026-12-01).
This reverses "Cached clips plus an explicit Generate button", which
rejected regenerating on every save as wasteful. The owner found the two
steps misleading: after an edit the old file could still be downloaded.
Now every save (and creating a set) generates the audio in the background,
"Download audio" shows only when the file matches the page, and unsaved
edits that change the audio show "Save to regenerate audio". The
clip cache keeps the cost small: only changed readings are synthesized;
what is spent is quota on sentences saved and then edited again before
being heard. Rejected: generating on download (click, then wait minutes on
the page) and keeping Generate while hiding an out-of-date Download (still
two steps). The agent's calls: a save while audio is generating replaces
the running job, which settles the "two jobs for one set" case left open
on 2026-11-30; title and description edits neither hide Download nor
regenerate; a save leaving no complete sentence deletes the file; the
download address refuses an out-of-date file; a failure shows a "Retry"
link, and sets saved before this change show "Audio is out of date.
Regenerate" or "No audio yet. Generate" instead of being regenerated in
bulk; "Save to generate audio" is the wording when there is no audio yet;
no database change, the current job per set is kept in memory.

**Audio progress as a percentage; download button on the sets list**
(owner, 2026-12-01). The owner asked for "Generating audio 30%" instead of
"12/40", and for a download icon on every row of the sets list, next to
the bin, disabled with a progress circle and a tooltip while that set's
audio is being generated. The agent's calls: the percentage is clips
available out of clips needed, rounded down and capped at 99 so the button
never reads 100% while still disabled; the circle is a ring that fills
with the progress, not a spinner; a row whose set has no downloadable
audio (none yet, failed, out of date) keeps the icon, disabled and faded,
with a tooltip saying why, so the icons stay aligned; retrying stays in
the set editor.

**Loading placeholders instead of "Loading…"** (owner, 2026-12-01). The
owner found the grey "Loading…" text ugly and asked for the sets list to
load as if it had five rows, and for the set page to show a placeholder
shadowing the title and description fields so nothing jumps. The agent's
calls: grey shapes at 10% of the text colour with a soft pulse, still under
reduced motion; the list placeholder leaves the two icon columns empty and
does not show the "New set" button, since the page may turn out to have no
sets; the set page placeholder covers only the title and description, not
the audio settings or sentences.

**Compact sentence rows on phones** (owner, 2026-12-01). The owner found
the sentence rows unhandy on mobile and asked to hide the drag handle, move
the translate button inside the field and keep the bin off a row of its
own, to reduce the height. The agent's calls: "mobile" is below Tailwind's
`sm` (640px), where the blocks already stacked; the translate button goes
at the right end of the English block; the bin stays in a narrow column to
the right of both blocks; blocks are 56px tall at least instead of 72px
and 6px apart; reordering is simply not available on phones.

**A mascot and small animations** (owner, 2026-12-01). The owner asked to
make the app nicer with "cute illustrations and some animated stuff" and
told the agent to dive in and wait for reactions, so everything here is the
agent's call and open to change: one character, the logo's watermelon slice
with a face and headphones (the product is about listening), drawn as
inline SVG and moved with CSS, no illustration files or animation library;
it appears only in the quiet spots (waving on the sign-in card, where it
replaces the small logo, and dozing in the empty states), not on the
working screens; those get only light motion (list rows rising in, writing
square character tilting on hover, logo wiggle, "Saved." pop, buttons
shrinking when pressed); nothing moves under reduced motion.

**Fixes from the second whole-repository review** (owner, 2026-12-01). A
second code review found no major issues, four moderate ones and a list of
minor ones. The owner had these fixed, one commit each: all four moderate
issues, the security headers, validation of server action inputs with a
library, a timeout on the calls to Azure, the duplicated functions and all
the smells. The owner left alone: the correctness nits (the rate limiter
existing twice, the wording of Azure's 400 error, the second fetch for a
preview's error message, the `filename*` encoding), the repeated markup and
strings repeated only two or three times, and the other hardening notes
(`requireUser()` on `/sets/new`, revoking sessions, the Postgres port in
`docker-compose.yml`, validating env variables). The agent's calls made
while fixing are listed with each fix below.

**Unused clips are pruned; the cache no longer only grows** (agent,
2026-12-01, from the review above). Chosen over not caching previews of
free text, which would have made a sentence heard in the editor cost a
second Azure call when its set is generated. A clip file is deleted when no
saved set's plan contains it and it is more than a day old; pruning runs
after a generation job finishes, at most once an hour. `audio_clips` rows
are kept as the record of characters synthesized.

**Security headers without a nonce** (agent, 2026-12-01, from the review
above). The Content-Security-Policy is a fixed one set in `next.config.ts`
that allows inline scripts and styles. A nonce-based policy would be
stricter but Next's documentation says it needs every page rendered per
request, which is incompatible with the partial prerendering this app uses.
The fixed policy still stops scripts, frames and form posts from or to
other sites.

**Server action inputs validated with zod; descriptions capped at 10,000
characters** (owner asked for a validation library, 2026-12-01, from the
review above; the rest is the agent's call). zod because it is the common
choice and gives typed output from one schema. The hand-written checks in
`actions.ts` and the copy in the voice preview route became schemas in
`src/lib/set-input.ts`, with the same messages. New: a malformed request
gets an error message instead of a server error, and the description,
which had no limit, is limited to 10,000 characters (far above any real
description, and the field enforces it while typing).

**The smells from the review, as fixed** (agent, 2026-12-01, from the
review above; the owner asked for all of them). The agent's calls:
`audio_status` stays a text column, now typed from one list and guarded by
a check constraint, rather than becoming a Postgres enum, which is harder
to change later; the MP3 is encoded in a worker thread loaded as a plain
source file, not bundled by Next, because Next's documentation does not
describe bundling Node worker threads; the sentence row moved to its own
file and the two AI buttons share one hook; `ownedSet` is gone; the sets
list hashes only `ready` sets.

**The set page shows how long the audio is** (owner, 2026-12-14). Exact
once the audio is ready and matches the page, an estimate marked "≈"
otherwise, as grey text next to the audio control in the bottom bar. The
agent's calls: the exact length is summed from the clip lengths already in
`audio_clips` rather than stored in a new column on `sets`, so it needs no
migration and works for audio made before this; the estimate is a
straight-line fit of clip length to character count per language, computed
in the browser, rather than synthesizing clips to measure them, which would
spend Azure quota on every edit; the wording and rounding of the text.

## 2026-12-24

**A set has its own source and target language: Italian, English, Spanish
or Chinese** (owner, 2026-12-24). This reverses "English to Simplified
Chinese only" from 2026-11-24. The owner asked to choose both languages
when creating a set, with these four for now, and for whichever side is
Chinese to have the two-line look with pinyin that the target side already
had. The rest are the agent's picks, which the owner accepted as proposed:
- the languages are fixed once the set is saved, because changing them
  later would leave the sentences in the old language and reset the voices;
- two small pickers under the description on the new-set page, plain grey
  text on a saved set; the two languages must differ, and picking the other
  side's language swaps them;
- changing a language resets that side to the language's default voice;
- four voices each for Italian and Spanish (Spain and Mexico), checked
  against Azure's list;
- translate and "Add 5 sentences with AI" work in the set's pair; the
  description stays in English like the interface;
- the sets list shows the pair as "IT → ZH"; the writing square holds the
  first character of the Chinese side, or the first letter of the target
  when neither side is Chinese;
- the length estimate uses English's constants for Italian and Spanish
  until there are clips to fit;
- the tagline became "Learn languages by listening.";
- existing sets are English → Chinese through the column defaults, and the
  language columns have no database check constraint so a fifth language
  is not a migration.

## 2026-12-25

**A player page with a transcript that follows the audio** (owner,
2026-12-25). The owner asked for a page that plays a set's audio with
pause, seek and speed, and a transcript synchronized with the sound "like
Spotify's lyrics", where clicking a sentence jumps to it; reached from a
Play button on the set page and from a button on each row of the sets
list. The rest are the agent's picks, which the owner accepted as planned:
- sentence times are computed from the plan and the clip lengths already in
  `audio_clips`, not stored, so there is no migration and audio made
  earlier works;
- the existing audio address serves the player too and now answers `Range`
  requests, instead of a second route;
- the page is `/sets/[uuid]/play`; it plays only a file that matches the
  saved set, like the download, and otherwise says there is no audio;
- the audio starts when the page opens and pauses when the page is left;
- the side being spoken is green within the highlighted sentence; the
  transcript follows the sound and waits four seconds after a manual
  scroll;
- Space plays and pauses; speed is one of six steps and is not remembered;
- not built: previous/next sentence buttons, looping a sentence,
  lock-screen controls, a mini player that keeps playing across pages.
Decided while building (agent, open to change): "Play" in the editor is an
outlined button right of "Download audio", which stays the green one; on
the sets list, while a set's audio is being generated only the download
icon shows the progress ring and the play icon is just faded, since two
rings side by side said the same thing twice; coming back to the player
continues from where it was, at the speed chosen, rather than from the
start.

**Flashcards that remember what you know** (owner, 2026-12-26). The owner
asked for flashcards and chose, over a plain flip-through, the version
that stores how each card went: "that's the whole point of the
flashcards". This takes spaced repetition and progress tracking off the
non-goals. The owner's choices:
- five boxes (known: up one; not known: back to box 1; resting 1, 2, 4, 8,
  16 days), over a tuned scheduler with four grades (slower to answer,
  opaque, more to build for one user and sets of tens of sentences) and
  over "weak cards first" with no dates;
- studied per set, not on one review page across sets;
- both directions, chosen on the page, each with its own progress;
- a "Show pinyin" checkbox when one of the set's languages is Chinese (the
  agent had proposed always hiding it on a Chinese prompt);
- a "Speak the cards" checkbox, so the cards can be studied in silence.
The agent's calls, which the owner accepted as proposed: a session is the
due cards plus up to 10 new ones; a missed card returns in the same
session until known once; only due cards are counted on the sets list;
editing a sentence keeps its progress; the target is spoken at the flip
and, in target → source, not with the prompt.
Decided while building (agent, open to change):
- "Show pinyin" is all or nothing: ticked shows the pinyin wherever the
  Chinese shows, unticked never shows it, also after the flip. Hiding it
  only before the flip would have left the checkbox doing nothing in the
  direction where the Chinese is the answer;
- the due day is a date in the learner's time zone, supplied by the
  browser, not a timestamp: a card answered at 23:00 is due the next
  calendar day, not 24 hours later. The cost is that the server cannot
  say what is due, so the browser counts;
- the play button on the target side stays when "Speak the cards" is off;
  the checkbox only stops the automatic speaking;
- the three options are remembered for all sets together, not per set;
- due cards come in a mixed order that is the same all day; new cards come
  in the order of the set;
- the end of a session offers another batch of new cards instead of
  limiting new cards per day.

## 2026-12-26

**Visual style is "Plum"** (owner). The owner was unhappy with the look:
too much padding, so small components took too much of the screen; a dark
theme that was too dark and a light one that was too light; and the green
accent. They compared five styles on a temporary `/lab` page (today's
colours tightened, Slice, Ink, Tide, Plum; since removed) and chose Plum
with its restyled components: a muted plum accent, a melon yellow second
colour for counts, mid-tone page backgrounds, compact spacing, and
sentences as single strips with a plum bar on the target side. This
replaces the green primary colour, the off-white and charcoal backgrounds
and the outlined/filled sentence blocks decided earlier. The exact shades
and sizes are the agent's proposals from the lab.
The logo keeps its green rind.

**The audio timeline keeps its design** (owner). In the audio settings the
timeline stays as designed, with its larger outlined source blocks and
filled target blocks; only its colours follow the new palette.

**The cards badge counts cards due today only** (owner). Asked whether the
number on a set row's cards icon should also count cards never studied, the
owner kept it as it was: answered cards due today, nothing for a set not
yet started.

**Small touches kept from the lab** (owner). A yellow dot before "Unsaved
changes", and "Add sentence" / "Add 5 sentences with AI" as small outlined
buttons at the left instead of two wide dashed ones.

**Text is the system typeface** (owner). The lab's Plum sample used Avenir
Next; the owner asked for the device's default system font instead.

**The timeline follows the compact style** (owner). Left at its original
size, the audio settings looked too different from the rest: its blocks are
now 48px tall with 6px corners, and "Play one sentence" and "Add voice" are
the regular primary and outlined buttons instead of pills. The outlined
source block and filled target blocks stay.

**Colours are the watermelon's, not plum** (owner). After living with Plum
the owner found the watermelon logo and mascot looked wrong next to it and
asked for something like the watermelon's colours instead. The palette is
now the lab's "Slice": a muted flesh red as the accent, the rind green as
the second colour (it replaces the melon yellow), and pages with a faint
rind tint. Everything else chosen with Plum stays: mid-tone pages, compact
spacing, strip sentence rows. The shades are the agent's proposals.

**Colours are "Graphite", with rind green as the second colour** (owner).
Slice "vibrated" (red on a green-tinted page), and two more rounds on a
temporary `/lab` page (five palettes, then five variations of "Seed") still
looked amateurish to the owner, who asked for something professional that
the mascot's colours look good on, possibly minimal and neutral. From a
third round of ten palettes on clean greys with white surfaces they chose
Graphite: no accent hue, near-black buttons (inverted to light buttons in
the dark theme), the watermelon as the only colour. The owner set the
second colour to the mascot's rind green `#1f6b45` instead of the lab's
red. Agent's calls: a lighter green (`#6fcf9c`) for it in the dark theme so
small marks show, the header and bottom bars on the surface colour, and a
`--danger` variable so error text is readable in the dark theme, and in
the player the side being heard turns green, since the accent no longer
differs from ordinary text. Compact
spacing, strip sentence rows and the timeline stay as decided. The lab page
is removed.

**Breadcrumbs replace the back links** (owner, 2026-12-26). The flashcards
and the player are opened from the sets list as well as from the set, but
their only way up was "← Back to the set", so returning to the list took
two steps. The owner asked for breadcrumbs instead of the "back to X"
links. Agent's calls: the trail is "All sets / set title / Flashcards" (or
"Player"), with "New set" for `/sets/new`; the current page is the last
part and not a link; "/" as the separator; the set's crumb shows its saved
title, so the editor's follows the heading on Save; the page headings stay
as they were.

**A hovered set row gets a grey background** (owner, 2026-12-26). The owner
did not like the sets list's hover: the character tilting in its square was
barely visible and nothing else happened. They compared eight presentations
on a temporary `/lab` page (today's, Wash, Marker, Inked square, Strips,
Quiet actions, Cards, Table; since removed) and chose "Wash": no lines
between rows, and the whole hovered row, icons included, on a soft grey
rounded background. The character no longer tilts.

**The set page gathers the audio facts in one row** (owner, 2026-12-26).
The owner found three things misplaced: the audio length was a bare value
next to "Study" in the bottom bar, the languages sat as a grey line under
the description, and the closed "Audio settings" looked like a section
heading that users did not notice. Now an outlined "Audio" row shows a
summary of the settings and the audio length and opens the settings from
anywhere on it ("Customize"), still closed at first; the bottom bar holds
only actions; the languages are a pill at the right end of the title's row
(the pickers on `/sets/new`).

**The sets list moves the languages right and drops the pinyin** (owner,
2026-12-26). The owner asked for the "EN → ZH" label to leave the title's
side and sit to the left of the sentence count and date, centred
vertically, and for the grey pinyin beside the Chinese sample sentence to
go. Agent's call: on a phone, where that right-hand block is hidden, the
label opens the grey line under the sentence.

**The player can repeat the set or one sentence** (owner, 2026-12-26). The
product is about listening on repeat, but the player stopped at the end of
the file; the agent pointed this out and the owner asked for repeat.
Looping a sentence had been left on the player's "not built" list on
2026-12-25. Agent's calls, open to change: one button in the bar between
the seek slider and the speed picker that goes off → set → sentence, as
music players do, grey when off and rind green when on, with a "1" in the
icon for one sentence; the repeated sentence includes its pauses and
follows the user when they click another sentence or seek; off when the
page opens and not remembered, like the speed.

**Lock-screen controls for the player** (owner, 2026-12-26). The owner
asked for them after the agent listed them as a gap; they had been on the
player's "not built" list since 2026-12-25. Agent's calls, open to change:
the lock screen shows the sentence being spoken (target as the title,
source under it) with the set's title as the album, rather than only the
set's title, so the screen works like a one-line transcript; previous and
next move by sentence, and previous goes to the start of the current
sentence unless pressed within its first two seconds; the picture is the
logo on the light page colour as a PNG in `public/`, since phones do not
reliably take an SVG there; with the screen off a repeated sentence turns
back 250 ms early, which would clip the end of the speech only if the long
pause were set shorter than that.

## 2027-01-01

**The repository is public, as a showcase** (owner). The owner wants
companies reviewing their applications as a product engineer to be able to
read it, this decision log included. Before the switch the agent scanned
the whole git history for keys and personal data and found none. The
owner's choices:
- no licence file: the code is there to be read, not reused;
- the production address stays in `docs/architecture.md`: the allowlist
  keeps strangers from signing in;
- a `README.md` for people, with the mascot, the name as the header shows
  it ("西瓜 Xigua") and the owner's screenshots.
Agent's calls, open to change: the README's sections and wording; the
pictures live in `docs/readme/`; the mascot there is a standalone SVG copy
of the "hello" mood with mid-tone greys, because GitHub shows it as an
image on both light and dark pages and cannot run the app's component.

**`/sets/new` checks sign-in itself** (owner). This takes `requireUser()`
on `/sets/new` off the list of hardening notes left alone on 2026-12-01.
With the repository about to be public the owner asked for a review of the
allowlist; it found no way in, and this one page relying on the header's
check, so a signed-out visitor could be sent the empty editor (no data, and
every action refused) before being redirected. Agent's call: while the
check runs the page shows only its breadcrumbs.
