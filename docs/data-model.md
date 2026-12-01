# Data model

Tables: `users`, `sets`, `sentences`, `audio_clips`. The definitions are in
`src/db/schema.ts`; update this file whenever that one changes.

## Conventions

- Every table has `id` (auto-increment primary key) and `uuid` (unique).
- Foreign keys use `id`. URLs and anything the browser sees use `uuid`.
- Deletes cascade: deleting a user deletes their sets; deleting a set
  deletes its sentences.
- Audit columns: `created_at`, `updated_at`, `created_by`, `updated_by`
  (the last two reference `users.id`).
- Language-neutral names: `source` is English, `target` is Chinese.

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
| `ms_pause_long`, `ms_pause_short` | integers, milliseconds; defaults 1500 and 300; allowed 100 to 5000 (checked in the save action) |
| `source_voice_actor` | voice catalog ID from `src/lib/voices.ts`, e.g. `azure:en-US-JennyNeural` |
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
| `source` | English text |
| `target` | Chinese text (Simplified) |
| `target2` | pinyin with tone marks, generated from `target` on save (`src/lib/pinyin.ts`); never typed by the user |
| audit columns | all four |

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
