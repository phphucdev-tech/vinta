import { ARROW_PATH, LOCKUP_VIEWBOX, LOOP_PATH, WORDMARK_PATH, WORDMARK_TRANSFORM } from "./logo-paths";

const MARK_STROKE = 9;
const MARK_VIEWBOX = "1.5 29.19 91 53.31";
const MARK_BOUNDS = { x: 0.5, y: 28.19, width: 93, height: 55.31 };

interface LogoProps {
  variant?: "color" | "reverse" | "mono";
  /** Plays the brand stroke reveal once: a cover the colour of the background scales away. */
  revealOn?: string;
  className?: string;
  title?: string;
}

const COLORS = {
  color: { mark: "var(--c-raspberry)", word: "var(--c-ink)" },
  reverse: { mark: "var(--c-white)", word: "var(--c-white)" },
  mono: { mark: "var(--c-ink)", word: "var(--c-ink)" },
} as const;

function MarkStrokes({ color }: { color: string }) {
  const stroke = {
    fill: "none",
    stroke: color,
    strokeWidth: MARK_STROKE,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <>
      <path d={LOOP_PATH} {...stroke} />
      <path d={ARROW_PATH} {...stroke} />
    </>
  );
}

export function Logo({ variant = "color", revealOn, className, title = "VINTA" }: LogoProps) {
  const colors = COLORS[variant];
  return (
    <svg viewBox={LOCKUP_VIEWBOX} className={className} role="img" aria-label={title}>
      <title>{title}</title>
      <MarkStrokes color={colors.mark} />
      <path transform={WORDMARK_TRANSFORM} fill={colors.word} d={WORDMARK_PATH} />
      {revealOn ? <rect className="logo-reveal" {...MARK_BOUNDS} fill={revealOn} /> : null}
    </svg>
  );
}

export function LogoMark({ variant = "color", className, title = "VINTA" }: Omit<LogoProps, "revealOn">) {
  return (
    <svg viewBox={MARK_VIEWBOX} className={className} role="img" aria-label={title}>
      <title>{title}</title>
      <MarkStrokes color={COLORS[variant].mark} />
    </svg>
  );
}
