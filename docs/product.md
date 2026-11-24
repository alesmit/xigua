# Product

## What it is

Xigua (西瓜, "watermelon") helps an English speaker learn Simplified Chinese
by listening. The method: take a set of sentences and listen to them on
repeat, each one first in English and then in Chinese. The owner tested this
with a local script (github.com/alesmit/chinese-learning) and it worked for
them; Xigua is that script as a web product.

## Who it is for

The owner is the only user for now. The app still has sign-in and per-user
data so that more people can be let in later.

## What a user can do

- Sign in with Google.
- Create, edit and delete **sentence sets** ("Basic conversation", "Food",
  "Transport"...). A set does not have to be about one topic.
- Inside a set, create, edit and delete **sentences**. Each has English
  text, Chinese text and pinyin.
- Configure each set:
  - short pause and long pause, in milliseconds
  - one English voice: actor, speed, and style where the voice supports it
  - one to three Chinese voices, each with actor, speed and style
- Generate and download one **audio file** per set.

## What the audio file contains

For each sentence, in order:

1. the sentence in English
2. the short pause
3. the sentence in Chinese, once per configured Chinese voice (1 to 3)
4. the long pause

## Non-goals (for now)

- Any language pair other than English to Simplified Chinese. Field names
  use `source` / `target` so that multi-language support is a later
  migration, not a rename.
- Traditional Chinese.
- Automatic translation. (Automatic pinyin is undecided; see roadmap step 4.)
- In-browser playback, spaced repetition, progress tracking, sharing sets.
- Public sign-up.

## Things that must not happen

- A bill from the speech provider. The design must not be able to produce one.
- Re-synthesizing speech that has not changed.
