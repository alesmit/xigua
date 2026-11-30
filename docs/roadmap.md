# Roadmap

The owner drives one step at a time and may reorder or change steps. Do not
start a step until the owner asks for it.

## 1. Project setup — done (2026-11-24)

Done:
- Next.js app scaffolded; lint, typecheck and build pass
- Drizzle wired to Postgres (`src/db`), no tables yet
- Placeholder page at `/` reporting database reachability
- `docker-compose.yml`, `.env.example`, agent docs
- Docker (OrbStack) installed; `/` reports "connected" locally
- Pushed to `git@github.com:alesmit/xigua.git`
- Railway project with app and Postgres services, `DATABASE_URL` set as a
  reference, public domain generated

- https://xigua-production.up.railway.app reports "connected"

## 2. Google sign-in — done (2026-11-24)

Done:
- `users` table and first migration; Railway pre-deploy runs `pnpm db:migrate`
- Sign-in flow (`arctic` + `jose`), allowlist, `/sign-in`, sign out
- `/` requires sign-in
- Google OAuth client created; Railway has `AUTH_GOOGLE_ID`,
  `AUTH_GOOGLE_SECRET`, `ALLOWED_EMAILS`, `APP_URL`

- Owner confirmed sign-in locally and on Railway

## 3. Sets page — done (2026-11-24)

Done:
- `sets` table (title, description, audit) and migration
- Shell with header; `/` links to `/sets`
- `/sets` table, `/sets/new`, `/sets/[uuid]` (edit + delete with confirmation)

- Owner tested in the browser

## 4. Set detail page — done (2026-11-30)

Done:
- `sentences` table; pause and voice columns on `sets`; migration
- Voice catalog (`src/lib/voices.ts`), unverified until step 5
- Set editor: title, description, settings, sentence rows, live pinyin,
  drag-and-drop ordering, translate button, single Save, leave guard

- Azure Translator resource (Global, F0) created; key set locally and on
  Railway; owner confirmed translation works

## 5. Audio — built, awaiting owner's browser test

Done:
- Speech provider interface and Azure engine; clip cache; plan and
  fingerprint; background generation with progress; MP3 encoding; download
  route; audio control in the set editor; `audio_clips` table and audio
  columns on `sets`
- Railway volume `xigua-audio` at `/data`, `STORAGE_DIR=/data`
- Tested with fake tone clips in place of Azure: generation, progress,
  failure path, file length and download all behaved

- Azure Speech resource (F0, northeurope) created; keys set locally and on
  Railway
- Voice catalog verified against Azure's voice list (all 10 voices and
  their listed styles exist)
- Real generation run locally: 12 clips in 6 s, file length as expected,
  no rate-limit errors

Remaining:
- Owner tries the audio control in the browser and listens to a file
- Real generation on Railway after deploy
- The free tier's real requests-per-minute limit is still unconfirmed (a
  burst of 12 was fine); watch for 429s on a large set and adjust
  `MAX_REQUESTS_PER_MINUTE` in `src/lib/speech/azure.ts`

## 6. Robotic voices — not started

Second speech engine (eSpeak NG and/or VITS) as extra catalog entries.
