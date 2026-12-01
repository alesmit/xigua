// The Xigua character: the logo's watermelon slice with a face, headphones
// and little limbs. "hello" waves while notes drift up from its headphones;
// "sleepy" dozes with closed eyes and rising z's. All movement is CSS (see
// the animations in globals.css) and stops under reduced motion.

const SEED = "#2a1613";

function Note({ x, y, delay, scale = 1 }: { x: number; y: number; delay: string; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="text-primary-ink motion-safe:animate-float" style={{ animationDelay: delay }}>
        <ellipse cx="0" cy="0" rx="3" ry="2.3" transform="rotate(-20)" fill="currentColor" />
        <path d="M2.6-.9v-10.5l5.5 2.2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </g>
  );
}

function Zed({ x, y, delay, scale = 1 }: { x: number; y: number; delay: string; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path
        d="M0 0h6l-6 7h6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-neutral-400 motion-safe:animate-float"
        style={{ animationDelay: delay }}
      />
    </g>
  );
}

export function Mascot({ mood, className }: { mood: "hello" | "sleepy"; className?: string }) {
  const hello = mood === "hello";
  return (
    <svg viewBox="0 0 120 104" aria-hidden="true" className={`overflow-visible ${className ?? ""}`}>
      <ellipse cx="60" cy="99" rx="26" ry="3" className="fill-foreground/10" />

      {hello ? (
        <>
          <Note x={106} y={26} delay="0s" />
          <Note x={113} y={12} delay="1s" scale={0.8} />
          <Note x={11} y={22} delay="2s" scale={0.9} />
        </>
      ) : (
        <>
          <Zed x={98} y={24} delay="0s" scale={0.8} />
          <Zed x={106} y={12} delay="1s" />
          <Zed x={115} y={-1} delay="2s" scale={1.2} />
        </>
      )}

      <g
        className={
          hello ? "motion-safe:animate-bob" : "[transform-origin:60px_97px] motion-safe:animate-breathe"
        }
      >
        {/* Legs and arms, behind the slice. */}
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-neutral-700 dark:text-neutral-300"
        >
          <path d="M52 84v12h-5M68 84v12h5" />
          <path d="M25 68l-9 8" />
          {hello ? (
            <path d="M95 68l11-10" className="[transform-origin:95px_68px] motion-safe:animate-wave" />
          ) : (
            <path d="M95 68l9 8" />
          )}
        </g>

        {/* The slice: rind, pale ring, flesh. */}
        <path d="M16 42a44 44 0 0 0 88 0z" fill="#1f6b45" />
        <path d="M23 42a37 37 0 0 0 74 0z" fill="#c9eba6" />
        <path d="M28 42a32 32 0 0 0 64 0z" fill="#e63946" />

        <g fill={SEED}>
          <ellipse cx="35" cy="49" rx="1.5" ry="2.3" transform="rotate(20 35 49)" />
          <ellipse cx="85" cy="49" rx="1.5" ry="2.3" transform="rotate(-20 85 49)" />
          <ellipse cx="51" cy="69" rx="1.5" ry="2.3" transform="rotate(15 51 69)" />
          <ellipse cx="69" cy="69" rx="1.5" ry="2.3" transform="rotate(-15 69 69)" />
        </g>

        {/* Face. */}
        <ellipse cx="42" cy="62" rx="4.5" ry="3" fill="#ff9fb0" opacity="0.75" />
        <ellipse cx="78" cy="62" rx="4.5" ry="3" fill="#ff9fb0" opacity="0.75" />
        {hello ? (
          <>
            {[49, 71].map((cx) => (
              <g key={cx} className="origin-center [transform-box:fill-box] motion-safe:animate-blink">
                <circle cx={cx} cy="55" r="3.4" fill={SEED} />
                <circle cx={cx + 1.1} cy="53.8" r="1.1" fill="#fff" />
              </g>
            ))}
            <path d="M54 61q6 7 12 0z" fill={SEED} stroke={SEED} strokeWidth="1.5" strokeLinejoin="round" />
          </>
        ) : (
          <>
            <path
              d="M45.5 55q3.5 3 7 0M67.5 55q3.5 3 7 0"
              fill="none"
              stroke={SEED}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <ellipse cx="60" cy="62.5" rx="2" ry="2.4" fill={SEED} />
          </>
        )}

        {/* Headphones. */}
        <g className="text-neutral-700 dark:text-neutral-300">
          <path d="M19 42C19 4 101 4 101 42" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="12" y="36" width="13" height="24" rx="6" fill="currentColor" />
          <rect x="95" y="36" width="13" height="24" rx="6" fill="currentColor" />
        </g>
      </g>
    </svg>
  );
}
