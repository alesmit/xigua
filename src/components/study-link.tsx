"use client";

import Link from "next/link";
import type { DueCount } from "@/lib/cards";
import { CardsIcon } from "./icons";
import { useToday } from "./use-today";

const iconClass =
  "relative inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted";

// The cards button of a row in the sets list: a link to the set's
// flashcards with the number of cards due today, both directions together.
// The number is worked out in the browser, which knows what day it is for
// the learner. Disabled while the set has no sentence with both texts.
export function StudyLink(props: { uuid: string; title: string; cardCount: number; due: DueCount[] }) {
  const { uuid, title, cardCount, due } = props;
  const today = useToday();

  if (cardCount === 0) {
    return (
      <button
        type="button"
        disabled
        aria-label={`Study the flashcards of “${title}”`}
        data-tooltip="No cards yet"
        className={`${iconClass} opacity-40`}
      >
        <CardsIcon className="size-4.5" />
      </button>
    );
  }

  const count = today ? due.reduce((sum, day) => (day.dueOn <= today ? sum + day.count : sum), 0) : 0;
  return (
    <Link
      href={`/sets/${uuid}/cards`}
      aria-label={`Study the flashcards of “${title}”${count > 0 ? `, ${count} due` : ""}`}
      data-tooltip={count > 0 ? `Study flashcards (${count} due)` : "Study flashcards"}
      className={`${iconClass} hover:bg-foreground/6 hover:text-primary-ink`}
    >
      <CardsIcon className="size-4.5" />
      {count > 0 && (
        <span
          aria-hidden
          className="absolute -top-0.5 -right-0.5 min-w-4 rounded-full bg-second px-1 text-center text-[0.65rem] leading-4 font-medium text-second-foreground tabular-nums"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
