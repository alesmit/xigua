// Shared Tailwind class strings, so buttons and inputs look the same everywhere.
export const button = {
  primary:
    "inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50 transition-transform motion-safe:active:scale-95",
  secondary:
    "inline-flex items-center justify-center rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-black/5 disabled:opacity-50 transition-transform motion-safe:active:scale-95 dark:border-neutral-700 dark:hover:bg-white/10",
  icon:
    "inline-flex size-9.5 items-center justify-center rounded-lg border border-neutral-300 hover:bg-black/5 dark:border-neutral-700 dark:hover:bg-white/10",
  danger:
    "inline-flex items-center justify-center rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50 transition-transform motion-safe:active:scale-95",
};

export const input =
  "w-full rounded-lg border border-neutral-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-primary-ink dark:border-neutral-700";
