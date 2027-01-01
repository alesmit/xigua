# Pages

The owner decides page design. Do not redesign or add pages unless asked;
record every change here.

| Path | What it shows |
|---|---|
| `/sign-in` | Centred card: the mascot waving (see "Mascot and motion"), the product name, tagline ("Learn languages by listening."), "Continue with Google" button (Google shows its account chooser). When someone signed in on this browser before, the button reads "Continue as <name>" with the email under it and goes straight in with that account, and a "Sign in with another account" link under it opens Google's account chooser. Shows a message when sign-in failed or the account is not on the allowlist. Signed-in users are sent to `/`. |
| `/` | The home page: list of the user's sets, newest update first; see "Sets list" below. "New set" button top right. With no sets, the button is hidden and an empty state (dashed box, the dozing mascot, centred text, "Create your first set" button to `/sets/new`) takes the list's place. |
| `/sets/new` | The set editor (see below) with nothing in it: empty title and description, English → Chinese, default audio settings, no sentences. The only page where the set's languages can be chosen. Nothing is stored until Save, which creates the set with everything on the page and goes to the new set's page. Save needs a title. The audio control is empty until a sentence has both texts, then reads "Save to generate audio". |
| `/sets/[uuid]` | The set editor; see below. |
| `/sets/[uuid]/play` | The player: the set's audio with a transcript that follows it; see "Player" below. |
| `/sets/[uuid]/cards` | The set's sentences as flashcards; see "Flashcards" below. |

## Sets list (`/`)

Rows sit directly on the page with no lines between them; no table or
card. The row under the mouse, its icons included, gets a soft grey
background with rounded corners that reaches a little past the text on both
sides. Each row, left to right:
- a writing square (田字格: thin dark outline with dashed centre lines)
  holding the first character of the set's Chinese side, source or target;
  when neither side is Chinese, the first letter of its target side. Empty
  when that side has no text yet
- the title and, under it, the set's first target sentence, without pinyin
  ("Nothing written yet" when there is none)
- the set's languages in small grey capitals ("EN → ZH", "ZH → IT"),
  centred vertically in the row
- the number of sentences and the last-updated date (date only). On a
  phone the languages, the count and the date share one grey line under
  the sentence
- a cards icon that opens the set's flashcards (see "Flashcards"). A small
  green number on its corner counts the cards due today, both directions
  together ("99+" above 99); cards never studied are not counted. Tooltip
  "Study flashcards" or "Study flashcards (8 due)". Disabled and faded,
  tooltip "No cards yet", while the set has no sentence with both texts
- a play icon that opens the set's player (see below)
- a download icon for the set's audio (see below)
- a bin icon that opens the delete confirmation

The play and download icons show on every row and have three looks:
- the audio is ready and matches the saved set: play is a link to
  `/sets/[uuid]/play`, tooltip "Play audio"; download is a link that
  downloads the file, tooltip "Download audio";
- the audio is being generated: both disabled. Play is faded, tooltip "The
  audio is being generated"; the download icon is replaced by a small ring
  that fills clockwise with the progress, tooltip "The audio is being
  generated (42%)". The row asks the server for progress every two seconds
  and both become links by themselves when the file is ready;
- anything else: both disabled and faded, with a tooltip saying why ("No
  audio yet", "Audio generation failed. Open the set to retry", "The audio
  is out of date. Open the set to regenerate it").

The whole row except the four icons is one link to the set. Chinese text uses the
device's own modern Chinese typeface (PingFang, YaHei...), not a downloaded
font. On narrow screens the count and date move under the sentence.

While the sets load, the list's place is taken by five placeholder rows:
softly pulsing grey shapes (still when the device asks for reduced motion)
for the writing square, title, sentence, count and date, with the same
heights as real rows. The "New set" button appears with the list.

## Set editor (`/sets/[uuid]`)

One page edits everything about a set, and **nothing is stored until the
user presses Save**. While a saved set loads, two pulsing grey bars
stand where the title and description fields will be, in boxes of the same
heights, so the page does not jump when the editor appears; `/sets/new` has
nothing to load and shows no placeholder, only its breadcrumbs for the
moment the sign-in check takes.

`/sets/new` is this same page for a set that does not exist yet; its first
Save creates the set.

A bar fixed to the bottom of the window holds the page's actions: the audio
control on the left (see below), a "Study" button (outlined, cards icon) that opens the set's
flashcards, shown when the saved set has a sentence with both texts
(asking first if there are unsaved edits), and, on the right, "Unsaved changes" after a small green dot,
"Saved." (for three seconds after a save) or an error followed by the Save
button. On narrow screens the bar wraps onto two lines.

Top section:
- Title: the page heading is itself the title field. It looks like plain
  heading text; hovering shows a thin border, and clicking it lets the user
  type. Enter leaves the field. There is no separate title box. On
  `/sets/new` the title field has the cursor as soon as the page opens; on
  an existing set nothing is focused.
- Description: directly under the title, in grey text, with the same
  plain-text look and hover border and no label. Empty, it reads "Add a
  description…". It grows with the text; there is no resize handle.
  The description is always written in English, whatever the set's
  languages.
  A sparkle icon to its right ("Fill with AI") writes a short description
  from the title and the sentences on screen, replacing what is there; it
  is an unsaved edit like any other. If the title and sentences do not say
  what the set is about, a grey note under the field says the AI does not
  have enough context and the description is left alone. Errors (not set
  up, credit run out) show there in red.
- **Languages**, at the right end of the title's row (under the title
  when the row is too narrow, as on phones). On `/sets/new`: two small
  pickers with an arrow between them, source then target, each listing
  Italian, English, Spanish and Chinese; English → Chinese at first.
  Picking the language the other side already has swaps the two. A side
  whose language changes goes back to that language's default voice (and a
  single voice, for the target); sentences already typed stay as they are.
  On a saved set: a small outlined grey pill, "English → Chinese", not
  editable.
- **Audio**, an outlined row (`--panel`) under the description that opens
  the audio settings. Closed when the page opens, it reads, left to right:
  a speaker icon and "Audio", a grey summary ("2 voices · pauses 0.5 s /
  2 s", then the audio length, see below) and, at the right end,
  "Customize" with a chevron pointing down. Clicking anywhere on the row
  opens the settings inside the same box, under a thin line; the right end
  then reads "Close" with the chevron pointing up. Its state is not
  remembered. Labels in it name the set's languages ("Italian voice", "Add
  Spanish voice"); the examples here are for English → Chinese. Inside is a timeline: one sentence drawn the way it will be heard. From left to right: the English
  voice (outlined block), short pause, each Chinese voice (filled blocks,
  short pause between them), long pause, then a loop mark for "next
  sentence". Pauses are gaps as wide as they are long, labelled in seconds.
  - Selecting a block or a gap opens its controls in the panel underneath.
    A voice has an actor picker, only for actors that have styles a style
    picker, and a speed slider (0.5× to 2× in 0.05 steps); with more than one Chinese voice,
    also "Remove this voice". A pause has a slider (0.1 to 5 s in 0.1 s
    steps). The English voice is selected at first.
  - Each voice block has a round play button that speaks a fixed sample
    ("Hi, what's your name?" for an English voice, "你好，你叫什么名字？" for
    a Chinese one, "Ciao, come ti chiami?" Italian, "Hola, ¿cómo te
    llamas?" Spanish) with the actor, speed and style as currently chosen,
    saved or not.
  - "Play one sentence" plays every voice's sample in order with the real
    pauses; the block being spoken lifts and the pause being waited fills
    in. It turns into "Stop" while playing. Only one thing plays at a time.
  - "Add Chinese voice" (up to three) adds a block and selects it.
  - On narrow screens the timeline scrolls sideways.
- **Audio control**, in the bottom bar. Saving the set generates its audio
  in the background, so there is no Generate button. The control shows the
  first of these that applies:
  - there are unsaved edits that would change the audio (audio settings,
    or the texts or order of sentences that have both English and
    Chinese; not the title or description): grey text "Save to
    regenerate audio", or "Save to generate audio" when the set has no
    audio yet (always the case on `/sets/new`). Nothing is shown if the
    page has no sentence with both texts;
  - generating: a disabled button with a spinner and "Generating audio
    30%" (a whole number, at most 99%), and a tooltip explaining it is
    being generated;
  - the audio is ready and matches the saved set: "Download audio" and,
    right of it, an outlined "Play" button with a play icon that opens the
    set's player (asking first if the title or description has unsaved
    edits);
  - the saved set has no sentence with both texts: nothing;
  - generation failed or was interrupted: the error in red, then a "Retry"
    link;
  - the audio was made before the last change to the set (only sets saved
    before audio was generated on save): "Audio is out of date." and a
    "Regenerate" link;
  - no audio was ever made (same kind of set): "No audio yet." and a
    "Generate" link.
  "Download audio" and "Play" are therefore never offered for a file that
  differs from what is on the page. The links are underlined on hover, like the breadcrumb links.
  Saving again while audio is generating restarts it from the new save.
- **Audio length**, the last item of the Audio row's summary, shown
  whenever the page has a sentence with both texts (so on `/sets/new`
  too), with a tooltip saying whether it is exact or estimated:
  - the audio is ready and matches what is on the page: its exact length,
    "12 min 34 s" (hours as "1 h 2 min 3 s");
  - anything else (unsaved edits that change the audio, generating,
    failed, out of date, no audio): an estimate for the page as it is now,
    marked "≈" and rounded to 10 seconds, or to the minute from 10 minutes
    up: "≈ 2 min 30 s", "≈ 12 min". It follows typing and the audio
    settings at once.

Sentences, one per row, each a single pale strip (`--panel`) about 40px
tall, 4px apart. The list has no heading of its own: it starts right under
the Audio row. Left to right inside the strip:
- drag handle (reorder by drag and drop, also works from the keyboard)
- the source side: a small bare play icon that speaks what is written
  with the set's source voice, then the source text
- translate button, a borderless grey "文A" translate icon like the bin
  (darker on hover, a spinner while translating): fills the target text
  from the source one
- the target side, marked by a dark bar on its left
  edge: a play icon that speaks what is written with the set's first target
  voice, then the target text
- delete button, a bin icon (no confirmation; nothing is lost until Save)

An empty field shows its language's own name ("English", "中文",
"Italiano", "Español"). Sentence text is 14px. A Chinese text, on either side, is in the
device's Chinese typeface, and has a second line under it with its pinyin,
read-only and updating live, in grey. Other languages have one line.

The text fields have no box of their own; the block is outlined while one
is being typed in.

On narrow screens (phones) the row is more compact: the two blocks stack
with a small gap and are shorter, the translate button sits inside the
source block, at its right end, the bin stays to the right of the two
blocks, and there is no drag handle, so sentences cannot be reordered
there.

The play buttons use the text and the voice (actor, speed, style) as they
are in the editor, saved or not; they are disabled while their field is
empty and turn into a stop button while playing.

Under the list are two small outlined buttons side by side, at the left. "Add sentence", with a plus icon, appends an empty row. "Add 5
sentences with AI", with a green sparkle icon, appends five new sentences with
both sides filled in, in the set's languages, written from the title, the description
and the sentences on screen; they are unsaved rows like any other, so they
can be edited or deleted before Save. While it works the button reads
"Writing sentences…". If the title, description and sentences do not say
what the set is about, a grey note under the buttons says the AI does not
have enough context and nothing is added; errors (not set up, credit run
out) show there in red. The button is disabled when fewer than five more
sentences fit in the set. With no sentences, the buttons are replaced by
the same empty state as the sets list, with an "Add the first sentence"
button and the "Add 5 sentences with AI" button beside it, so a new set can
be filled from its title and description alone. Rows left completely empty
are dropped on save.

Leaving with unsaved changes: in-app links (header "Xigua", the breadcrumbs)
open a "Leave without saving?" dialog; reload, tab close and typing a new
address get the browser's own prompt. The browser's Back button is **not**
guarded.

## Player (`/sets/[uuid]/play`)

Reached from the play icon of a row in the sets list and from "Play" in the
set editor's bottom bar. Top to bottom: the breadcrumbs, the
set's title with its languages under it in grey ("English → Chinese"), the
transcript, and a bar fixed to the bottom of the window.

The audio starts by itself when the page opens (if the browser refuses, it
waits for the play button). Leaving the page pauses it; coming back
continues from where it was.

The bar, left to right:
- a round filled play/pause button;
- the time played, a seek slider, the length of the audio ("0:48 … 0:51");
- a repeat button (two arrows in a loop). Each click moves to the next of
  three states, named by its tooltip:
  - "Repeat is off" (grey; the state when the page opens): the audio stops
    at the end of the set;
  - "Repeating the set" (green): after the last sentence the audio starts
    again from the first;
  - "Repeating one sentence" (green, with a "1" in the loop): the sentence
    being spoken, with its pauses, starts again each time it ends. Clicking
    another sentence or moving the seek slider repeats the sentence landed
    on instead.
  The state is not remembered;
- a speed picker: 0.5×, 0.75×, 1×, 1.25×, 1.5×, 2× (1× when the page
  opens; the pitch does not change). Tooltip "Playback speed".

The transcript lists the sentences that are in the audio (those with both
texts), in order, straight on the page: the source text and under it the
target text, larger and bold. A Chinese text, on either side, is in the
device's Chinese typeface with its pinyin under it.
- The sentence being spoken is in full colour and the others are dimmed.
  Within it, the side being heard right now is green (`--second`): the source from the
  start of the sentence, the target from its first target reading to the
  end of the sentence.
- The page scrolls by itself to keep that sentence in the middle of the
  window (without animation when the device asks for reduced motion). After
  the user scrolls by hand it waits four seconds before following again.
- Clicking a sentence jumps the audio to its start and plays. Hovering one
  brightens it.
- Space plays and pauses from anywhere on the page.

The device is told what is playing, so the phone's lock screen and
notification, headphone buttons and a keyboard's media keys can show and
control it without the page on screen:
- shown: the sentence being spoken (its target text as the title, its
  source text under it), the set's title as the album, and the watermelon
  logo as the picture;
- play and pause;
- previous and next move by sentence: next goes to the start of the next
  sentence; previous goes to the start of the sentence being spoken, or to
  the one before when pressed within its first two seconds;
- where the device has a seek bar, it shows the position and can be
  dragged.
The audio goes on with the screen off, and repeat keeps working there.

If the set has no audio that matches its sentences (never made, failed, out
of date, being generated), the page shows a grey sentence saying so in
place of the transcript and the bar.

While the set loads, two pulsing grey bars stand where the title and
languages will be.

## Flashcards (`/sets/[uuid]/cards`)

Reached from the cards icon of a row in the sets list and from "Study" in
the set editor's bottom bar. Top to bottom: the breadcrumbs, the
set's title, a line of options, and the card.

Only sentences with both texts are cards. If the set has none, a grey
sentence says so in place of everything under the title.

The options line:
- left, a two-way switch naming the set's languages, "English → Chinese"
  and "Chinese → English": which side is shown and which has to be
  recalled. The chosen one is filled; each shows the number of its cards
  due today in a small pill. Each direction has its own progress.
  Switching starts a new session in the other direction;
- right, two checkboxes. "Show pinyin", only when one of the set's
  languages is Chinese: ticked, the pinyin is under the Chinese text
  wherever that text shows; unticked, it never shows. "Speak the cards":
  ticked, the target side is spoken when the card is flipped.
The direction and both checkboxes are remembered in the browser, for all
sets; at first they are source → target, ticked and ticked.

A session is every card due today, in a mixed order, then up to 10 cards
never studied in this direction, in the order of the set. Above the card,
grey text: how many cards are left and where this one stands ("6 cards
left · new", "· box 2", "· again" for one missed earlier in the session).

The card is a large outlined box with the prompt side in the middle.
Clicking it, the "Show answer" button under it, Space or Enter flips it:
the other side appears under a short dashed line, in the accent colour. The target
side, whichever it is, has a round play button that speaks it with the
set's first target voice, so in target → source it can be heard before
flipping, but only by asking.

After the flip two buttons replace "Show answer": "Didn't know" (key 1)
and "Knew it" (key 2). The key names show on the buttons, except on narrow
screens.
- "Knew it" moves the card up one box; "Didn't know" sends it to box 1.
  Boxes 1 to 5 rest 1, 2, 4, 8 and 16 days. A new card that is known goes
  to box 1.
- A missed card comes back three cards later in the same session, until it
  is known once; that later answer does not move it.
- Each answer is stored at once; leaving in the middle loses nothing. An
  answer that cannot be stored shows a red line under the card.

When no card is left, a dashed box takes the card's place: the mascot
waving and "Done for now" after a session, or dozing and "Nothing to study
right now" when the page opened with nothing to do; under it, when the next
cards are due ("The next cards are due tomorrow." / "in 4 days."); and,
while the set still has cards never studied in this direction, a "Study 10
new cards" button (fewer when fewer remain) that starts another session.

Nothing is drawn under the title until the browser has said what day it is.
While the set loads, a pulsing grey bar stands where the title will be.

## Shell

Every signed-in page (the `(app)` route group) shares one layout: a header
with the logo and "西瓜 Xigua" on the left (link to `/`) and, on the right, the user's name,
avatar, a Sign out button and, to its right, a theme toggle. `/sign-in` is
outside the shell.

The theme toggle is an icon button showing the current theme (sun for light,
moon for dark); clicking it switches to the other one. Until it is used the
app follows the system setting; after that the choice is remembered in the
browser. `/sign-in` has no toggle but uses the same theme.

## Breadcrumbs

Every page under the sets list starts with a line of small grey text
showing where it sits; there are no "back" links. Each page above the
current one is a link (underlined on hover), the current page is last, in
the normal text colour and not a link, and the parts are separated by "/":

| Page | Breadcrumbs |
|---|---|
| `/sets/new` | All sets / New set |
| `/sets/[uuid]` | All sets / *set title* |
| `/sets/[uuid]/play` | All sets / *set title* / Player |
| `/sets/[uuid]/cards` | All sets / *set title* / Flashcards |

"All sets" goes to `/`, the set title to the set editor. The title is the
saved one: in the editor it follows the heading only after Save. A long
title is cut with "…". While the set loads, "All sets" is already there and
a pulsing grey bar stands for the rest. The sets list itself has none.

## Tooltips

Every icon button, and a few controls that need explaining, show a small
dark bubble (light in the dark theme) naming what they do. It appears above
the control after the mouse rests on it for a moment, or at once when the
control is focused from the keyboard, and goes away on click, scroll,
Escape or when the mouse leaves. Nothing shows on touch screens. The
browser's own `title` tooltips are not used.

Controls with a tooltip: theme toggle ("Switch theme"); the cards icon on a set row ("Study flashcards", with the number due, or "No cards yet"); the play button on a flashcard ("Listen to the Chinese" / "Stop", naming the set's target language); play and download icons on a set row
("Play audio" / "Download audio", or why they are disabled) and the bin next to them
("Delete set"); the player's repeat button ("Repeat is off" / "Repeating the set" / "Repeating one sentence") and speed picker ("Playback speed"); in the timeline, the play button of a voice block ("Play a
sample" / "Stop the sample"), the pauses ("Short pause" / "Long pause"),
the loop mark ("Then the next sentence") and "Play one sentence" ("Hear
one sentence the way it will sound in the audio"); in a sentence row, the
drag handle ("Drag to reorder"), the play buttons ("Listen to the English"
/ "Listen to the Chinese" / "Stop", naming the set's languages), the
translate button ("Translate English to Chinese", likewise) and the bin ("Delete sentence"); the audio control's
"Generating audio" message; the audio length ("Length of the audio", or
"Estimated length of the audio. The exact length shows once the audio is
ready.").

## Brand

The style is "Graphite", all of it defined as variables in
`src/app/globals.css`. It has no accent hue: the interface is neutral grey
and the watermelon logo and mascot are the colour on screen.

- `--background`, the page: a light grey `#eeeef0`, a soft charcoal
  `#1e1e22` in the dark theme.
- `--panel`, the surfaces on it: white (`#2a2a2f` in the dark theme) for
  the header, the bottom bars, sentence strips and the timeline's tray.
- `--primary`, near-black `#1b1b1f` with white text: primary buttons, the
  target blocks of the audio timeline, the bar of a sentence's target
  side. Inverted in the dark theme: `#ededf0` with dark text.
- `--primary-ink`, the same colour as text or a thin line: focus borders,
  writing squares, title hover, the "Saved." message.
- `--second`, the mascot's rind green `#1f6b45` (a lighter `#6fcf9c` in
  the dark theme): the count of cards due in the sets list, the dot before
  "Unsaved changes", the sparkle of the AI button.
- `--line` for borders and dividers; `--muted` for secondary text and
  resting icons; `--danger` for error text (`#c62828`, `#ff8a80` in the
  dark theme).

Hover tints are a translucent `--foreground`. Spacing is compact: buttons
and icon buttons are 32px tall, the header 44px, corners 6px (8px for
cards and dialogs). The audio timeline keeps its outlined and filled blocks, at the
same compact size (48px tall) and with the regular buttons. Text is the device's system typeface.

The logo is a slice of red watermelon with a green rind
(`src/components/logo.tsx`); it sits next to the product name in the header
and is the favicon (`src/app/icon.svg`).

## Mascot and motion

The mascot (`src/components/mascot.tsx`) is the logo's watermelon slice with
a face, pink cheeks, headphones and little arms and legs. It has two moods:
- **hello**, on the sign-in card above the product name: it bobs, blinks and
  waves one arm while music notes drift up beside its headphones;
- **sleepy**, at the top of every empty state (no sets, no sentences): eyes
  closed, breathing slowly, with z's rising.

Small movements elsewhere:
- the rows of the sets list rise into place one after the other when the
  list appears;
- the header logo wiggles when "西瓜 Xigua" is hovered;
- the sign-in card rises into place;
- "Saved." pops in;
- buttons shrink slightly while pressed.

All of it is CSS (keyframes in `src/app/globals.css`), with no animation
library, and none of it moves when the device asks for reduced motion.

## Deleting a set

Only from the sets list (the bin icon on a row); the set editor has no
delete button. Always asks for confirmation in a dialog that names the set
and warns that its sentences are deleted too. After deleting, the user
stays on `/`.

Not pages: `GET /api/auth/google` and `GET /api/auth/callback/google` are
the sign-in route handlers, `GET /api/sets/[uuid]/audio` serves a set's
audio (the download and what the player plays) and `GET /api/voices/preview` serves what the play buttons speak (see
`architecture.md`).
