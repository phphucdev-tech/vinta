/**
 * Small hand-drawn props for the "sticker world" look: clouds, sparkles and problem icons.
 * All decorative (aria-hidden); colours come from the brand tokens.
 */
interface DecorProps {
  className?: string;
}

const INK = "var(--c-ink)";
const RASPBERRY = "var(--c-raspberry)";
const BLUSH = "var(--c-blush)";
const WHITE = "var(--c-white)";

export function Cloud({ className }: DecorProps) {
  return (
    <svg viewBox="0 0 160 80" className={`decor-cloud ${className ?? ""}`} aria-hidden="true" focusable="false">
      <path
        d="M30 68 C10 68 6 46 24 42 C22 24 44 16 56 28 C62 10 92 8 100 26 C114 16 136 24 132 42 C150 44 152 68 132 68 Z"
        fill={WHITE}
        stroke={INK}
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Sparkle({ className, tone = "raspberry" }: DecorProps & { tone?: "raspberry" | "ink" }) {
  return (
    <svg viewBox="0 0 40 40" className={`decor-sparkle ${className ?? ""}`} aria-hidden="true" focusable="false">
      <path
        d="M20 2 C22 14 26 18 38 20 C26 22 22 26 20 38 C18 26 14 22 2 20 C14 18 18 14 20 2 Z"
        fill={tone === "ink" ? INK : RASPBERRY}
      />
    </svg>
  );
}

const ICON_STROKE = 3.5;

/** Late-night customer message: moon over a chat bubble. */
export function IconNightChat({ className }: DecorProps) {
  return (
    <svg viewBox="0 0 64 64" className={`decor-icon ${className ?? ""}`} aria-hidden="true" focusable="false">
      <path d="M8 18 h36 a6 6 0 0 1 6 6 v16 a6 6 0 0 1 -6 6 H24 l-10 9 v-9 H8 a6 6 0 0 1 -6 -6 V24 a6 6 0 0 1 6 -6 z" fill={WHITE} stroke={INK} strokeWidth={ICON_STROKE} strokeLinejoin="round" />
      <circle cx="16" cy="32" r="2.5" fill={INK} />
      <circle cx="26" cy="32" r="2.5" fill={INK} />
      <circle cx="36" cy="32" r="2.5" fill={INK} />
      <path d="M54 4 a10 10 0 1 0 8 14 a8 8 0 0 1 -8 -14 z" fill={RASPBERRY} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
    </svg>
  );
}

/** Orders copied by hand: notebook with a pencil. */
export function IconNotebook({ className }: DecorProps) {
  return (
    <svg viewBox="0 0 64 64" className={`decor-icon ${className ?? ""}`} aria-hidden="true" focusable="false">
      <rect x="8" y="6" width="38" height="52" rx="5" fill={BLUSH} stroke={INK} strokeWidth={ICON_STROKE} />
      <path d="M17 20 h20 M17 30 h20 M17 40 h12" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <path d="M44 52 L58 22 L63 25 L49 55 L43 58 Z" fill={WHITE} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <path d="M58 22 L63 25" stroke={RASPBERRY} strokeWidth={5} strokeLinecap="round" />
    </svg>
  );
}

/** Reminders kept in someone's head: alarm bell. */
export function IconBell({ className }: DecorProps) {
  return (
    <svg viewBox="0 0 64 64" className={`decor-icon ${className ?? ""}`} aria-hidden="true" focusable="false">
      <path d="M32 8 c-12 0 -18 9 -18 20 v10 l-6 8 h48 l-6 -8 V28 c0 -11 -6 -20 -18 -20 z" fill={WHITE} stroke={INK} strokeWidth={ICON_STROKE} strokeLinejoin="round" />
      <path d="M26 50 a6 6 0 0 0 12 0" fill={RASPBERRY} stroke={INK} strokeWidth={3} />
      <path d="M8 14 l-4 -4 M56 14 l4 -4 M4 26 h-3 M60 26 h3" stroke={RASPBERRY} strokeWidth={3} strokeLinecap="round" />
    </svg>
  );
}

export const PROBLEM_ICONS = [IconNightChat, IconNotebook, IconBell] as const;
