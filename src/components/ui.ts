// Shared Tailwind class strings, so buttons and inputs look the same everywhere.
export const button = {
  primary:
    "inline-flex items-center justify-center rounded-md bg-primary h-8 px-3 text-sm font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-50 transition-transform motion-safe:active:scale-95",
  secondary:
    "inline-flex items-center justify-center rounded-md border border-line h-8 px-3 text-sm font-medium hover:bg-foreground/6 disabled:opacity-50 transition-transform motion-safe:active:scale-95",
  icon:
    "inline-flex size-8 items-center justify-center rounded-md border border-line hover:bg-foreground/6",
  danger:
    "inline-flex items-center justify-center rounded-md bg-red-600 h-8 px-3 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50 transition-transform motion-safe:active:scale-95",
};

export const input =
  "w-full rounded-md border border-line bg-transparent px-2.5 py-1.5 text-sm outline-none focus:border-primary-ink";
