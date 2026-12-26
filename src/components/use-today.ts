"use client";

import { useSyncExternalStore } from "react";
import { localDay } from "@/lib/cards";

const never = () => () => {};

// The calendar day where the browser is, "2026-12-26"; null while the page
// is drawn on the server, which does not know the learner's time zone.
export function useToday(): string | null {
  return useSyncExternalStore(
    never,
    () => localDay(new Date()),
    () => null,
  );
}
