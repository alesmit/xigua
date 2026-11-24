# Roadmap

The owner drives one step at a time and may reorder or change steps. Do not
start a step until the owner asks for it.

## 1. Project setup — in progress

Done:
- Next.js app scaffolded; lint, typecheck and build pass
- Drizzle wired to Postgres (`src/db`), no tables yet
- Placeholder page at `/` reporting database reachability
- `docker-compose.yml`, `.env.example`, agent docs

- Docker (OrbStack) installed; `/` reports "connected" locally
- Pushed to `git@github.com:alesmit/xigua.git`
- Railway project with app and Postgres services, `DATABASE_URL` set as a
  reference, public domain generated

Remaining:
- Confirm https://xigua-production.up.railway.app reports "connected" after
  the build fix (`allowBuilds` for esbuild) is deployed

## 2. Google sign-in — not started

`users` table, first migration, Railway pre-deploy migrate command,
allowlist. Needs a Google Cloud OAuth client.

## 3. Sets page — not started

List, create, edit, delete sets. `sets` table.

## 4. Set detail page — not started

Sentences CRUD and set parameters (pauses, voices). `sentences` table.
Open question: fill pinyin automatically or by hand.

## 5. Audio — not started

Azure provider, voice catalog, clip cache, Generate, download. Needs an
Azure Speech resource on the free tier and a Railway volume.

## 6. Robotic voices — not started

Second speech engine (eSpeak NG and/or VITS) as extra catalog entries.
