// Flashcards: the rules shared by the server and the browser. Every sentence
// with both texts is two cards, one per direction, and each card sits in a
// box that says how long it rests before it is asked again. Safe to import
// from client code.

// Which side is shown and which has to be recalled.
export const CARD_DIRECTIONS = ["source_to_target", "target_to_source"] as const;
export type CardDirection = (typeof CARD_DIRECTIONS)[number];

// Days a card rests after landing in box 1, 2, 3...; the last box is the top.
export const BOX_DAYS = [1, 2, 4, 8, 16];

// Cards never studied before that one session adds to the due ones.
export const NEW_CARDS_PER_SESSION = 10;

// Where a card stands in one direction; null when it was never answered.
// `dueOn` is a calendar day, "2026-12-26", in the learner's own time zone.
export type CardProgress = { box: number; dueOn: string };

// A sentence as the cards page gets it: both texts, their readings (pinyin;
// empty for a language without one) and its progress in each direction.
export type Card = {
  uuid: string;
  source: string;
  source2: string;
  target: string;
  target2: string;
  progress: Record<CardDirection, CardProgress | null>;
};

// Due cards of one set and direction, grouped by day, for the sets list.
export type DueCount = { dueOn: string; count: number };

const pad = (n: number) => String(n).padStart(2, "0");

// The calendar day of `date` where the browser is.
export const localDay = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const utc = (day: string) => {
  const [year, month, date] = day.split("-").map(Number);
  return Date.UTC(year, month - 1, date);
};

export const addDays = (day: string, days: number) => new Date(utc(day) + days * 86_400_000).toISOString().slice(0, 10);

export const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / 86_400_000);

// Where a card goes after an answer given on `today`: up one box when it was
// known, back to the first when it was not.
export function nextProgress(before: CardProgress | null, knew: boolean, today: string): CardProgress {
  const box = knew ? Math.min(BOX_DAYS.length, (before?.box ?? 0) + 1) : 1;
  return { box, dueOn: addDays(today, BOX_DAYS[box - 1]) };
}

export const isDue = (progress: CardProgress | null, today: string) => progress !== null && progress.dueOn <= today;
