// Points right; rotate it to point down.
export function ChevronIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

export function PlusIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className} aria-hidden>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function SparklesIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M10 3.5 11.8 9a2 2 0 0 0 1.2 1.2L18.5 12 13 13.8a2 2 0 0 0-1.2 1.2L10 20.5 8.2 15A2 2 0 0 0 7 13.8L1.5 12 7 10.2A2 2 0 0 0 8.2 9ZM19 2v4M21 4h-4M20 17v3M21.5 18.5h-3" />
    </svg>
  );
}
