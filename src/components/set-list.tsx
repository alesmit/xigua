import Link from "next/link";
import type { SetPreview } from "@/lib/sets";
import { DeleteSetButton } from "./delete-set-button";
import { LocalDate } from "./local-date";
import { SetAudioButton } from "./set-audio-button";

// The device's own modern Chinese typeface; nothing is downloaded.
const HANZI = '"PingFang SC", "HarmonyOS Sans SC", "Microsoft YaHei", "Noto Sans SC", "Noto Sans CJK SC", sans-serif';

const sentenceCount = (count: number) =>
  count === 0 ? "No sentences yet" : count === 1 ? "1 sentence" : `${count} sentences`;

// One square of a character practice sheet (田字格): a box with dashed centre lines.
function WritingSquare({ character }: { character: string }) {
  return (
    <span
      aria-hidden="true"
      lang="zh-Hans"
      className="relative flex size-14 shrink-0 items-center justify-center rounded-md border border-primary-ink/50 text-[2rem] leading-none font-medium"
      style={{ fontFamily: HANZI }}
    >
      <span className="absolute inset-x-0 top-1/2 border-t border-dashed border-primary-ink/25" />
      <span className="absolute inset-y-0 left-1/2 border-l border-dashed border-primary-ink/25" />
      <span className="relative">{character}</span>
    </span>
  );
}

// The list on the home page (/). Each row opens its set; the download button
// and the bin at the end are outside the link, and the bin asks before
// deleting. The first target character
// of the set sits in a writing square and its first target sentence is the
// sample.
export function SetList({ sets }: { sets: SetPreview[] }) {
  return (
    <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
      {sets.map((set) => (
        <li key={set.uuid} className="flex items-center gap-2">
          <Link
            href={`/sets/${set.uuid}`}
            className="group flex min-w-0 flex-1 items-center gap-4 rounded-lg py-4 outline-2 outline-offset-2 outline-transparent focus-visible:outline-primary-ink"
          >
            <WritingSquare character={[...set.firstTarget.trim()][0] ?? ""} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold group-hover:text-primary-ink">{set.title}</span>
              {set.firstTarget ? (
                <span className="mt-1 flex min-w-0 flex-col sm:flex-row sm:items-baseline sm:gap-3">
                  <span className="truncate text-lg" style={{ fontFamily: HANZI }} lang="zh-Hans">
                    {set.firstTarget}
                  </span>
                  <span className="truncate text-sm text-neutral-500">{set.firstTarget2}</span>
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
          <SetAudioButton uuid={set.uuid} title={set.title} initial={set.audio} />
          <DeleteSetButton uuid={set.uuid} title={set.title} />
        </li>
      ))}
    </ul>
  );
}
