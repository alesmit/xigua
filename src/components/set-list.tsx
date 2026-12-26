import Link from "next/link";
import { HANZI_FONT, LANGUAGE, type Language } from "@/lib/languages";
import type { SetPreview } from "@/lib/sets";
import { DeleteSetButton } from "./delete-set-button";
import { LocalDate } from "./local-date";
import { SetAudioButtons } from "./set-audio-buttons";
import { StudyLink } from "./study-link";

// Chinese text is drawn in the device's own Chinese typeface.
const fontOf = (language: Language) => (language === "zh" ? { fontFamily: HANZI_FONT } : undefined);

const sentenceCount = (count: number) =>
  count === 0 ? "No sentences yet" : count === 1 ? "1 sentence" : `${count} sentences`;

// One square of a character practice sheet (田字格): a box with dashed centre lines.
function WritingSquare({ character, language }: { character: string; language: Language }) {
  return (
    <span
      aria-hidden="true"
      lang={LANGUAGE[language].htmlLang}
      className="relative flex size-14 shrink-0 items-center justify-center rounded-md border border-primary-ink/50 text-[2rem] leading-none font-medium"
      style={fontOf(language)}
    >
      <span className="absolute inset-x-0 top-1/2 border-t border-dashed border-primary-ink/25" />
      <span className="absolute inset-y-0 left-1/2 border-l border-dashed border-primary-ink/25" />
      <span className="relative transition-transform duration-200 motion-safe:group-hover:scale-115 motion-safe:group-hover:-rotate-6">{character}</span>
    </span>
  );
}

// The list on the home page (/). Each row opens its set; the cards, play and
// download buttons and the bin at the end are outside the link, and the bin asks before
// deleting. The first character of the set's Chinese side (of its target
// side when neither is Chinese) sits in a writing square and its first
// target sentence is the sample.
export function SetList({ sets }: { sets: SetPreview[] }) {
  return (
    <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
      {sets.map((set, i) => (
        <li
          key={set.uuid}
          className="flex items-center gap-2 motion-safe:animate-rise"
          style={{ animationDelay: `${Math.min(i, 12) * 45}ms` }}
        >
          <Link
            href={`/sets/${set.uuid}`}
            className="group flex min-w-0 flex-1 items-center gap-4 rounded-lg py-4 outline-2 outline-offset-2 outline-transparent focus-visible:outline-primary-ink"
          >
            <WritingSquare character={set.squareCharacter} language={set.squareLanguage} />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline gap-2">
                <span className="truncate font-semibold group-hover:text-primary-ink">{set.title}</span>
                <span
                  className="shrink-0 text-xs text-neutral-500"
                  aria-label={`${LANGUAGE[set.languages.source].name} to ${LANGUAGE[set.languages.target].name}`}
                >
                  {set.languages.source.toUpperCase()} → {set.languages.target.toUpperCase()}
                </span>
              </span>
              {set.firstTarget ? (
                <span className="mt-1 flex min-w-0 flex-col sm:flex-row sm:items-baseline sm:gap-3">
                  <span className="truncate text-lg" style={fontOf(set.languages.target)} lang={LANGUAGE[set.languages.target].htmlLang}>
                    {set.firstTarget}
                  </span>
                  {set.firstTarget2 && <span className="truncate text-sm text-neutral-500">{set.firstTarget2}</span>}
                </span>
              ) : (
                <span className="mt-1 block text-sm text-neutral-500">Nothing written yet</span>
              )}
              <span className="mt-1 block text-sm text-neutral-500 sm:hidden">
                {sentenceCount(set.sentenceCount)}, <LocalDate iso={set.updatedAt.toISOString()} dateOnly />
              </span>
            </span>
            <span className="hidden shrink-0 text-right text-sm text-neutral-500 sm:block">
              <span className="block">{sentenceCount(set.sentenceCount)}</span>
              <LocalDate iso={set.updatedAt.toISOString()} dateOnly />
            </span>
          </Link>
          <StudyLink uuid={set.uuid} title={set.title} cardCount={set.cardCount} due={set.cardsDue} />
          <SetAudioButtons uuid={set.uuid} title={set.title} initial={set.audio} />
          <DeleteSetButton uuid={set.uuid} title={set.title} />
        </li>
      ))}
    </ul>
  );
}

const bar = "block h-4 max-w-full rounded bg-foreground/10";

// Title, sample and count widths of the placeholder rows, so they do not
// read as a table.
const SKELETON_ROWS = [
  ["w-40", "w-64", "w-20"],
  ["w-28", "w-52", "w-24"],
  ["w-48", "w-72", "w-20"],
  ["w-32", "w-44", "w-16"],
  ["w-44", "w-60", "w-24"],
];

// What the home page shows while the sets load: five grey rows with the
// same boxes and heights as real ones, so the list does not jump in.
export function SetListSkeleton() {
  return (
    <ul
      role="status"
      aria-label="Loading sets"
      className="divide-y divide-neutral-200 motion-safe:animate-pulse dark:divide-neutral-800"
    >
      {SKELETON_ROWS.map(([title, sample, count], i) => (
        <li key={i} aria-hidden="true" className="flex items-center gap-2">
          <span className="flex min-w-0 flex-1 items-center gap-4 py-4">
            <span className="size-14 shrink-0 rounded-md bg-foreground/10" />
            <span className="min-w-0 flex-1">
              <span className="flex h-6 items-center">
                <span className={`${bar} ${title}`} />
              </span>
              <span className="mt-1 flex h-12 flex-col justify-around sm:h-7 sm:justify-center">
                <span className={`${bar} ${sample}`} />
                <span className={`${bar} h-3 w-36 sm:hidden`} />
              </span>
              <span className="mt-1 flex h-5 items-center sm:hidden">
                <span className={`${bar} h-3 ${count}`} />
              </span>
            </span>
            <span className="hidden shrink-0 flex-col items-end gap-2 sm:flex">
              <span className={`${bar} h-3 ${count}`} />
              <span className={`${bar} h-3 w-16`} />
            </span>
          </span>
          <span className="size-9 shrink-0" />
          <span className="size-9 shrink-0" />
          <span className="size-9 shrink-0" />
          <span className="size-9 shrink-0" />
        </li>
      ))}
    </ul>
  );
}
