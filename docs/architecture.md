# Architecture

## Stack

- One Next.js application (App Router, React, TypeScript) at the repository
  root. No workspaces: there is one package.
- Tailwind CSS v4. shadcn/ui components are added one at a time as pages
  need them (none installed yet).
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
src/app/        pages and layouts
src/db/         index.ts (database client), schema.ts (tables)
drizzle/        generated migrations (appears with the first table)
docs/           project documentation for agents
docker-compose.yml   local Postgres only
```

## How data flows

- Pages are server components that query the database directly.
- Changes go through Server Actions. There is no REST or GraphQL API.
- The only route handlers will be the ones sign-in needs and the audio
  download.

## Sign-in (step 2, not built)

- Google sign-in only; no passwords.
- Plan: Auth.js with stateless JWT-cookie sessions and no library-owned
  tables. On sign-in the app creates or updates its own `users` row keyed by
  Google's account ID. Confirm the library choice is still sensible when
  step 2 starts.
- `ALLOWED_EMAILS` (comma-separated) limits who may sign in. This protects
  the speech quota.

## Voices and speech (step 5, not built)

- Provider: **Azure Speech, free tier (F0)**. It stops at its monthly
  character quota instead of billing. Check the current quota when creating
  the Azure resource.
- A **voice catalog** lives in code: entries with an ID, provider, language,
  display name and supported styles. Sets store catalog IDs, not raw
  provider voice names. The catalog is curated by hand.
- All speech goes through **one provider interface**: text + catalog voice +
  speed + optional style in, audio out. Azure is the first implementation.
- Azure has no "robotic" setting. Robotic voices are a later step (6): a
  second implementation such as eSpeak NG, exposed as more catalog entries.

## Audio generation (step 5, not built)

- A **clip** is one reading of one text by one voice at one speed and style.
  Clips are cached under a hash of exactly those inputs plus the provider.
  The cache is shared across sets and users.
- The user presses Generate on a set. A background job inside the app
  process synthesizes only the missing clips, then joins clips and silences
  into one file. Changing only the pauses costs no quota.
- The set records a status (none, generating, ready, failed) and a
  fingerprint of the inputs the file was built from, so the page can tell
  when the file is out of date.
- Clips and finished files are stored on disk under `STORAGE_DIR`; in
  production that is a Railway volume. Consequence: the app runs as a single
  instance.
- Undecided until step 5: audio formats, how joining and encoding are done,
  exact table shapes.

## Environments

| Variable | Needed from | Purpose |
|---|---|---|
| `DATABASE_URL` | step 1 | Postgres connection string |
| `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | step 2 | Sign-in |
| `ALLOWED_EMAILS` | step 2 | Who may sign in |
| `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` | step 5 | Speech |
| `STORAGE_DIR` | step 5 | Where audio is stored |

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
- From step 2 on, migrations run as the Railway pre-deploy command
  (`pnpm db:migrate`). Not configured yet because there are no migrations.
