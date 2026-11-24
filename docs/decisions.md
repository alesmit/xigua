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

**Tailwind with shadcn/ui, not Mantine** (agent). Components live in the
repository, which is easier for agents to edit than a framework's API.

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

**Robotic voices come later, as extra catalog entries** (owner). The owner
wants users free to choose a more robotic voice to hear pronunciation
clearly. Azure has none, so a second engine (eSpeak NG, maybe the VITS model
from the owner's old script) is roadmap step 6. Until then: actor, speed and
style per voice, hence the `*_voice_style` columns.

**`position` column on sentences** (agent). Stable ordering.

**Three target voices as column groups on `sets`** (owner's draft, kept).

**No automated tests, no reviewer agents** (owner). Keeps token cost down.

**Single package at the repository root** (agent). The owner said "monorepo
+ monolith"; with one app, workspace tooling would be empty overhead.

**Docker only for local Postgres** (agent). The app runs directly with
`pnpm dev`; Railway builds it with its default builder.
