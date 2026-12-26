# Data model

Tables: `users`, `sets`, `sentences`, `cards`, `audio_clips`. The definitions are in
`src/db/schema.ts`; update this file whenever that one changes.

## Conventions

- Every table has `id` (auto-increment primary key) and `uuid` (unique).
- Foreign keys use `id`. URLs and anything the browser sees use `uuid`.
- Deletes cascade: deleting a user deletes their sets; deleting a set
  deletes its sentences; deleting a sentence deletes its cards.
- Audit columns: `created_at`, `updated_at`, `created_by`, `updated_by`
  (the last two reference `users.id`).
- Language-neutral names: `source` is the side heard first, `target` the
  side being learned. Which languages they are is on the set.

## `users`

| Column | Notes |
|---|---|
| `email` | unique; text |
| `name`, `image_url` | from Google |
| `google_sub` | unique; Google's account ID |
| `created_at`, `updated_at` | no `created_by`/`updated_by`: a user row is only written by that user's own sign-in |

## `sets`

Index on `user_id`. `created_by`/`updated_by` become null if that user is
deleted. Column defaults come from `src/lib/voices.ts`.

| Column | Notes |
|---|---|
| `user_id` | references `users.id`, cascade |
| `title` | varchar |
| `description` | text; at most 10,000 characters (checked in the save action) |
| `source_language`, `target_language` | text; one of `it`, `en`, `es`, `zh` (`LANGUAGES` in `src/lib/languages.ts`), never the same twice. Defaults `en` and `zh`, which is what every set made before 2026-12-24 has. Written when the set is created and never changed. Checked by zod in the actions; there is no check constraint, so adding a language needs no migration |
| `ms_pause_long`, `ms_pause_short` | integers, milliseconds; defaults 1500 and 300; allowed 100 to 5000 (checked in the save action) |
| `source_voice_actor` | voice catalog ID from `src/lib/voices.ts`, e.g. `azure:en-US-JennyNeural`; a voice of the set's source language (target voices: of its target language). The column defaults are the English and Chinese default voices |
| `source_voice_speed` | numeric(3,2) multiplier, 1.00 = normal; allowed 0.50 to 2.00 |
| `source_voice_style` | nullable; only for voices that support styles |
| `target_voice_1_actor`, `_speed`, `_style` | required voice |
| `target_voice_2_actor`, `_speed`, `_style` | nullable |
| `target_voice_3_actor`, `_speed`, `_style` | nullable |
| audit columns | all four |

The three target voices are column groups by the owner's design, not a
child table. Only `src/lib/set-voices.ts` reads and writes them
(`voicesOf`, `voiceColumns`); everything else works with voice choices.

## `sentences`

Index on (`set_id`, `position`). Written only by the `createSet` and `saveSet` actions, which
write the set's whole list in one transaction. A save writes only the rows
that are new or whose text or position changed, so `updated_at` and
`updated_by` say when and by whom a sentence last really changed.

| Column | Notes |
|---|---|
| `set_id` | references `sets.id`, cascade |
| `position` | integer; order within the set, 0-based |
| `source` | text in the set's source language |
| `source2` | pinyin with tone marks, generated from `source` on save (`src/lib/pinyin.ts`) when the source language is Chinese; empty otherwise. Never typed by the user |
| `target` | text in the set's target language |
| `target2` | the same for `target` |
| audit columns | all four |

## `cards`

Flashcard progress: where one sentence stands in one direction. A row is
written the first time the card is answered (the `answerCard` action), so a
sentence with no row is a new card; a sentence has at most two. Unique on
(`sentence_id`, `direction`). The rules are in `src/lib/cards.ts`.
Editing a sentence's texts leaves its cards as they are.

| Column | Notes |
|---|---|
| `sentence_id` | references `sentences.id`, cascade. The owner is the sentence's set's user |
| `direction` | `source_to_target` (the source is shown, the target recalled) or `target_to_source`: `CARD_DIRECTIONS`, which types the column and builds its check constraint (`cards_direction_check`) |
| `box` | 1 to 5 (`cards_box_check`); box n rests `BOX_DAYS[n-1]` days: 1, 2, 4, 8, 16 |
| `due_on` | date, no time: the day the card is asked again, counted in the learner's own time zone (the browser sends its "today" with each answer) |
| `created_at`, `updated_at` | first and last answer that moved the card; no `created_by`/`updated_by` |

## Audio columns on `sets`

| Column | Notes |
|---|---|
| `audio_status` | `none`, `generating`, `ready` or `failed`: the list is `AUDIO_STATUSES` in `src/lib/audio/status.ts`, which types the column and builds its check constraint (`sets_audio_status_check`). Adding a status means a migration |
| `audio_fingerprint` | hash of the plan the current file was built from; compared with the current plan to detect "changed since generated"; null when there is no file |
| `audio_progress_done`, `audio_progress_total` | clips available / clips needed, shown while generating |
| `audio_progress_at` | last progress time; older than 3 minutes while `generating` means the job died |
| `audio_generated_at` | when the current file was finished |
| `audio_error` | message shown to the user when `failed` |

## `audio_clips`

Bookkeeping for the clip cache; the audio is the file
`<STORAGE_DIR>/clips/<hash>.pcm`. Not tied to a user or set.
A row outlives its file: pruning (`src/lib/audio/prune.ts`) deletes unused
clip files but keeps the rows as a record of what was synthesized.

| Column | Notes |
|---|---|
| `hash` | unique; sha256 of provider, provider voice, speed, style and text |
| `voice_actor` | voice catalog ID |
| `characters` | length of the text, for tracking quota use |
| `duration_ms` | length of the clip |
| `created_at` | when it was synthesized |
