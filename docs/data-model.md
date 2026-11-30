# Data model

Each roadmap step adds the tables it needs. Built so far: `users`, `sets`, `sentences`, `audio_clips`. The rest
is the agreed design; update it as tables are built or changed.

## Conventions

- Every table has `id` (auto-increment primary key) and `uuid` (unique).
- Foreign keys use `id`. URLs and anything the browser sees use `uuid`.
- Deletes cascade: deleting a user deletes their sets; deleting a set
  deletes its sentences.
- Audit columns: `created_at`, `updated_at`, `created_by`, `updated_by`
  (the last two reference `users.id`).
- Language-neutral names: `source` is English, `target` is Chinese.

## `users` (built)

| Column | Notes |
|---|---|
| `email` | unique; text |
| `name`, `image_url` | from Google |
| `google_sub` | unique; Google's account ID |
| `created_at`, `updated_at` | no `created_by`/`updated_by`: a user row is only written by that user's own sign-in |

## `sets` (built)

Index on `user_id`. `created_by`/`updated_by` become null if that user is
deleted. Existing rows got the defaults when the settings columns were added.

| Column | Notes |
|---|---|
| `user_id` | references `users.id`, cascade |
| `title` | varchar |
| `description` | text |
| `ms_pause_long`, `ms_pause_short` | integers, milliseconds; defaults 3000 and 1000; allowed 0 to 30000 |
| `source_voice_actor` | voice catalog ID from `src/lib/voices.ts`, e.g. `azure:en-US-JennyNeural` |
| `source_voice_speed` | numeric(3,2) multiplier, 1.00 = normal; allowed 0.50 to 2.00 |
| `source_voice_style` | nullable; only for voices that support styles |
| `target_voice_1_actor`, `_speed`, `_style` | required voice |
| `target_voice_2_actor`, `_speed`, `_style` | nullable |
| `target_voice_3_actor`, `_speed`, `_style` | nullable |
| audit columns | all four |

The three target voices are column groups by the owner's design, not a
child table. Step 5 adds audio status and fingerprint columns.

## `sentences` (built)

Index on (`set_id`, `position`). Written only by the `saveSet` action, which
replaces the set's whole list in one transaction.

| Column | Notes |
|---|---|
| `set_id` | references `sets.id`, cascade |
| `position` | integer; order within the set, 0-based, rewritten on every save |
| `source` | English text |
| `target` | Chinese text (Simplified) |
| `target2` | pinyin with tone marks, generated from `target` on save (`src/lib/pinyin.ts`); never typed by the user |
| audit columns | all four |

## Audio columns on `sets` (built)

| Column | Notes |
|---|---|
| `audio_status` | `none`, `generating`, `ready` or `failed` |
| `audio_fingerprint` | hash of the plan the current file was built from; compared with the current plan to detect "changed since generated" |
| `audio_progress_done`, `audio_progress_total` | clips available / clips needed, shown while generating |
| `audio_progress_at` | last progress time; older than 3 minutes while `generating` means the job died |
| `audio_generated_at` | when the current file was finished |
| `audio_error` | message shown to the user when `failed` |

## `audio_clips` (built)

Bookkeeping for the clip cache; the audio is the file
`<STORAGE_DIR>/clips/<hash>.pcm`. Not tied to a user or set.

| Column | Notes |
|---|---|
| `hash` | unique; sha256 of provider, provider voice, speed, style and text |
| `voice_actor` | voice catalog ID |
| `characters` | length of the text, for tracking quota use |
| `duration_ms` | length of the clip |
| `created_at` | when it was synthesized |
