# Architecture

## Stack

- One Next.js application (App Router, React, TypeScript) at the repository
  root. No workspaces: there is one package.
- Tailwind CSS v4, hand-written. Shared button/input styles live in
  `src/components/ui.ts`; dialogs use the native `<dialog>` element.
  shadcn/ui was the plan but has not been needed so far; add it only if a
  page needs components that are costly to hand-write.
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
src/app/            root layout, sign-in page
src/app/(app)/      signed-in pages; layout.tsx is the shell (header)
src/app/(app)/sets/ sets pages and actions.ts (server actions)
src/components/     shared client components; ui.ts holds shared Tailwind class strings
src/lib/sets.ts     set queries, always scoped to the owner
src/lib/voices.ts   voice catalog and the limits for speed and pauses
src/lib/set-editor.ts  types shared by the set page and the editor
src/lib/pinyin.ts   pinyin generation (pinyin-pro), used on client and server
src/app/api/auth/   Google sign-in start and callback route handlers
src/lib/auth/   session cookie, allowlist, getCurrentUser/requireUser, signOut
src/db/         index.ts (client), schema.ts (tables), migrate.mts (applies migrations)
drizzle/        generated SQL migrations; commit them
docs/           project documentation for agents
docker-compose.yml   local Postgres only
```

## How data flows

- Pages are server components. They read through helpers in `src/lib`
  (for example `src/lib/sets.ts`), which always filter by the signed-in user.
- Changes go through Server Actions (`actions.ts` next to the pages). Every
  action starts with `requireUser()` and scopes its query to that user.
- Forms use `useActionState`; actions return `{ error }` or `{ saved }`.
- Next keeps up to three recently visited pages mounted in the background
  (React Activity), so client state such as form messages and typed input
  survives navigating away and back. Forms must reset themselves when
  hidden; copy the wrapper in `src/components/set-form.tsx`. See
  `node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md`.
- `pnpm typecheck` runs `next typegen` first, because pages use the
  generated `PageProps<"/route">` types. If typecheck or build complains
  about `.next/dev/types`, delete that folder (stale dev-server output). There is no REST or GraphQL API.
- The only route handlers will be the ones sign-in needs and the audio
  download.

## Set editor

- `src/components/set-editor.tsx` is one client component holding the whole
  set (title, description, settings, sentences) in state. It compares that
  state with the last saved snapshot to know whether there are unsaved
  changes.
- Save calls the `saveSet` server action with the whole set. The action
  validates everything, then in one transaction updates the set, deletes
  sentences missing from the list, updates the rest and inserts new ones
  with their position and pinyin. It returns the fresh data, which becomes
  the new snapshot.
- Reordering uses `@dnd-kit` (core + sortable); it only reorders local state.
- Pinyin is shown live in the browser and stored on save, both through
  `src/lib/pinyin.ts`, so the two always agree.
- **Unsaved-changes guard:** `src/components/unsaved-changes.tsx`. The shell
  wraps everything in `UnsavedChangesProvider`; a page reports
  `useUnsavedChanges(dirty)`; links that could be clicked while editing must
  be `GuardedLink`, not `next/link`. The browser Back button is not guarded.

## Translation

- The translate button calls the `translateSentence` server action, which
  calls **Azure Translator** (free tier F0, global endpoint) from English to
  `zh-Hans`. One sentence per call, capped at 500 characters, signed-in
  users only.
- The Azure resource is a Global one, so `AZURE_TRANSLATOR_REGION` is
  `global` and no region header is sent; a regional resource would need its
  region there.
- If `AZURE_TRANSLATOR_KEY` is missing the action
  returns "Translation is not set up yet." rather than failing.
- Translation is English to Simplified Chinese only, in line with the
  product's scope; the language codes are in that one action.

## Sign-in

- Google sign-in only; no passwords. Hand-written flow using `arctic`
  (Google OAuth with PKCE) and `jose` (signed JWT). No auth framework and no
  library-owned tables.
- Flow: `/sign-in` links to `GET /api/auth/google`, which stores a state and
  PKCE verifier in 10-minute cookies and redirects to Google. Google returns
  to `GET /api/auth/callback/google`, which verifies the state, exchanges
  the code, requires a verified email on the allowlist, upserts the `users`
  row by `google_sub`, sets the session cookie and redirects to `/`.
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

## Voices and speech (step 5, not built)

- Provider: **Azure Speech, free tier (F0)**. It stops at its monthly
  character quota instead of billing. Check the current quota when creating
  the Azure resource.
- A **voice catalog** lives in code (`src/lib/voices.ts`, built in step 4):
  entries with an ID, provider, language, display name and supported styles.
  **Its Azure voice names and styles were written from memory and must be
  verified against Azure's voice list in step 5.** Sets store catalog IDs, not raw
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
| `DATABASE_URL` | built | Postgres connection string |
| `APP_URL` | built | Public base URL, no trailing slash. Railway: `https://${{RAILWAY_PUBLIC_DOMAIN}}` |
| `AUTH_SECRET` | built | Signs the session cookie |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | built | Google OAuth client |
| `ALLOWED_EMAILS` | built | Who may sign in |
| `AZURE_TRANSLATOR_KEY`, `AZURE_TRANSLATOR_REGION` | built | Translate button (Azure Translator, free tier) |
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
- Migrations run as the Railway pre-deploy command (`pnpm db:migrate`), so a
  deploy never serves against an out-of-date schema. The script
  (`src/db/migrate.mts`) uses only `drizzle-orm`, not `drizzle-kit`.
- The Google OAuth client (Google Cloud project `xigua`) lists two redirect
  URIs: `http://localhost:3000/api/auth/callback/google` and
  `https://xigua-production.up.railway.app/api/auth/callback/google`. A new
  domain needs a new entry there.
