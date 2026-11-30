// The Xigua mark: a slice of yellow watermelon with a green rind. The same
// drawing is the favicon (src/app/icon.svg); keep the two in step.
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <g transform="translate(0 1) rotate(-15 12 12)">
        {/* The rind is lighter in the dark theme, where the deep green would vanish. */}
        <path d="M2 7a10 10 0 0 0 20 0z" className="fill-[#1f6b45] dark:fill-[#2f7d55]" />
        <path d="M3.7 7a8.3 8.3 0 0 0 16.6 0z" fill="#c9eba6" />
        <path d="M5 7a7 7 0 0 0 14 0z" fill="#f9cf3a" />
        <g fill="#4a3210">
          <ellipse cx="8.6" cy="9.3" rx="0.6" ry="0.9" />
          <ellipse cx="12" cy="10.9" rx="0.6" ry="0.9" />
          <ellipse cx="15.4" cy="9.3" rx="0.6" ry="0.9" />
        </g>
      </g>
    </svg>
  );
}
