<p align="center">
  <img src="docs/readme/mascot.svg" width="180" alt="The Xigua mascot: a watermelon slice wearing headphones, waving">
</p>

<h1 align="center">西瓜 Xigua</h1>

<p align="center">Learn languages by listening.</p>

Xigua (西瓜, "watermelon") is a web app for learning a language by
listening to sentences on repeat. You write a set of sentences, and the app
turns it into one audio file: each sentence first in a language you know,
then in the one you are learning.

![The sets list](docs/readme/sets.png)

## How it works

For every sentence in a set, the audio file plays:

1. the sentence in the **source** language (the one you know)
2. a short pause
3. the sentence in the **target** language, read by one to three voices
4. a long pause

A set can pair any two of Italian, English, Spanish and Simplified Chinese.
English to Chinese is the default.

## What you can do

### Write a set

Type sentences in both languages, or translate the source side with one
click. Where a side is Chinese, its pinyin is generated under it. AI can
write the description and add five fitting sentences at a time. Every save
regenerates the audio in the background, and only the readings that changed
are synthesized again.

![The set editor](docs/readme/set-editor.png)

### Shape the audio

The audio settings are a timeline of what you will hear: the source voice,
the pauses, and each target voice with its actor, style and speed. Any voice
can be sampled on the spot.

![The audio settings timeline](docs/readme/set-audio-settings.png)

### Listen

Download the MP3, or play it in the app with a transcript that follows the
sound. Click a sentence to jump to it, repeat the whole set or one sentence,
and control playback from the phone's lock screen.

![The player with its transcript](docs/readme/player.png)

### Study with flashcards

Cards go in either direction and remember how each one went: a card you
knew rests for longer each time (1, 2, 4, 8, then 16 days), and one you
missed comes back the next day.

![Flashcards](docs/readme/flashcards.png)

## Stack

- Next.js (App Router), React and TypeScript, as one application
- Tailwind CSS, hand-written components, light and dark themes
- Postgres with Drizzle ORM
- Google sign-in, hand-written with `arctic` and `jose`, behind an email
  allowlist
- Azure Speech for the voices and Azure Translator for translation, both on
  free tiers that stop at their quota
- Claude (Anthropic API) for the two AI buttons, on prepaid credits
- Hosted on Railway

## How it was built

I designed the product and made the decisions, and Claude Code wrote the code. The files under [`docs/`](docs) are the project's memory, which the
agents read before each change and update with it:

- [`docs/product.md`](docs/product.md): what the product does, for whom,
  goals and non-goals
- [`docs/pages.md`](docs/pages.md): every page and what the user can do on it
- [`docs/architecture.md`](docs/architecture.md): how sign-in, the editor,
  translation and audio work
- [`docs/data-model.md`](docs/data-model.md): tables and columns
- [`docs/decisions.md`](docs/decisions.md): every decision with its reason
  and the options rejected, marked as mine or the agent's

## Run it locally

You need Node 24, pnpm and Docker.

```bash
docker compose up -d         # local Postgres
cp .env.example .env.local   # then fill in the values
pnpm install
pnpm db:migrate
pnpm dev                     # http://localhost:3000
```

`.env.example` explains every variable. Sign-in needs a Google OAuth client
and your email in `ALLOWED_EMAILS`. Translation, audio and the AI buttons
each need their own key, and each reports that it is not set up when its key
is missing.

## Status

This repository is public as a showcase of a personal project. The live
instance is invite-only: if you would like to try it, reach out to me
through my [GitHub profile](https://github.com/alesmit) and I will add
you.
