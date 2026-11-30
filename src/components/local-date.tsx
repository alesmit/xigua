"use client";

// Shows a timestamp in the viewer's own locale and time zone; `dateOnly`
// leaves the time of day out.
export function LocalDate({ iso, dateOnly }: { iso: string; dateOnly?: boolean }) {
  return (
    <time dateTime={iso} suppressHydrationWarning>
      {dateOnly
        ? new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" })
        : new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
    </time>
  );
}
