# Product

## What it is

Xigua (西瓜, "watermelon") helps someone learn a language by listening. The
method: take a set of sentences and listen to them on repeat, each one first
in a language the learner knows (the set's **source** language) and then in
the one being learned (its **target** language). It started as English to
Simplified Chinese only, which is still the default pair; a set can now use
any two of Italian, English, Spanish and Simplified Chinese. The examples
in these docs mostly use English and Chinese. The owner tested this
with a local script (github.com/alesmit/chinese-learning) and it worked for
them; Xigua is that script as a web product.

## Who it is for

The owner is the only user for now. The app still has sign-in and per-user
data so that more people can be let in later.

## What a user can do

- Sign in with Google.
- Create, edit and delete **sentence sets** ("Basic conversation", "Food",
  "Transport"...). A set does not have to be about one topic.
- Choose a set's source and target language when creating it (Italian,
  English, Spanish or Chinese, two different ones). They cannot be changed
  after the set is saved.
- Inside a set, create, edit, delete and reorder **sentences**. Each has a
  source text and a target text; where a side is Chinese, its pinyin is
  generated and shown read-only under it. A button translates the source
  text into the target language.
- Have the set's description written by AI from its title and sentences.
- Have AI add five sentences at a time, in both languages, that fit
  the set's title, description and existing sentences.
- Configure each set:
  - short pause and long pause (0.1 to 5 seconds)
  - one source-language voice: actor, speed, and style where the voice
    supports it
  - one to three target-language voices, each with actor, speed and style
- Generate and download one **audio file** per set.
- Play that file in the app, with a transcript that follows the sound and
  jumps to a sentence when it is clicked; the whole set or one sentence
  can be put on repeat. The phone's lock screen and headphone buttons can
  pause it and move between sentences.
- Study a set as **flashcards**, from source to target or the other way.
  The app remembers how each card went: a card answered right rests for
  longer each time (1, 2, 4, 8, then 16 days), one answered wrong comes
  back the next day.

## What the audio file contains

For each sentence, in order:

1. the sentence in the source language
2. the short pause
3. the sentence in the target language, once per configured target voice
   (1 to 3)
4. the long pause

## Non-goals (for now)

- Languages other than Italian, English, Spanish and Simplified Chinese.
  Adding one is a code change (`src/lib/languages.ts`, voices), not a
  database change.
- Changing a set's languages after it is saved.
- Traditional Chinese.
- Playing a whole set in the browser (only voice samples and single
  sentences can be heard there), sharing sets.
- For the flashcards: a review page that mixes the cards of all sets,
  grading a card with more than "knew it" or "didn't", statistics.
- Public sign-up. Only emails on an allowlist can sign in.
- A second, "robotic" speech engine (planned, then dropped by the owner).

## Things that must not happen

- A surprise bill. Speech and translation run on Azure free tiers, which
  stop at their quota instead of charging; the AI features run on prepaid
  Claude credits with auto-reload off, which stop at zero.
- Re-synthesizing speech that has not changed.
