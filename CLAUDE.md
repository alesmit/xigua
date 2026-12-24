# Xigua

A web app for learning a language by listening to sentence sets on
repeat. Each set has a source and a target language (Italian, English,
Spanish or Simplified Chinese; English to Chinese by default). Users manage
sets of sentences and download one audio file per set (source sentence,
pause, target readings, pause, next sentence).

This repository is edited only by agents. The files under `docs/` are the
project's memory: read the relevant ones before changing anything.

@AGENTS.md

## Docs index

- `docs/product.md`: what the product does, for whom, goals and non-goals
- `docs/pages.md`: every page and what the user can do on it
- `docs/architecture.md`: stack, folder layout, how sign-in, the set editor,
  translation and audio work, environments, deployment
- `docs/data-model.md`: tables and columns
- `docs/decisions.md`: dated decision log with reasons; check it before
  reopening a choice

## Run locally

```bash
docker compose up -d         # local Postgres (needs Docker/OrbStack running)
cp .env.example .env.local   # first time only, then fill in the values
pnpm install
pnpm db:migrate
pnpm dev                     # http://localhost:3000
```

## Commands

- `pnpm lint`, `pnpm typecheck`, `pnpm build`: run all three before calling work done
- `pnpm db:generate`: create a migration from changes in `src/db/schema.ts`
- `pnpm db:migrate`: apply migrations to the database in `DATABASE_URL`

## Rules

- A change is not finished until the docs it affects are updated in the same change.
- Decisions the owner makes in conversation go into `docs/decisions.md` before the session ends.
- The originally planned features are all built. The owner now asks for
  one customization at a time and decides page design on the spot: do only
  what is asked, one commit per customization.
- Never hard-code "English" or "Chinese" into table or field names; use
  `source` and `target`.
- No automated tests unless the owner asks for them.
- Secrets live only in `.env.local` and in Railway variables. Keep
  `.env.example` up to date with every variable, without real values.
- Commit and push only when the owner asks. Use Conventional Commits
  (`feat:`, `fix:`, `chore:`, `docs:`...) with a short one-line message; no
  long bodies. Never add a Claude co-author trailer.
- If you start a server to test something, stop it by port
  (`lsof -ti :PORT | xargs kill`); `pkill -f "next start"` leaves it running.
