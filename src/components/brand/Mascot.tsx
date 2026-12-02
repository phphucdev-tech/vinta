/**
 * VINTA's helper bot: a screen-faced robot whose antenna is the open loop from the logo.
 * Sticker style (thick ink outline, flat fills) so it sits with the comic panels around it.
 * Decorative only: always aria-hidden. Motion lives in globals.css (.mascot-*) and stops
 * under prefers-reduced-motion.
 */
type MascotPose = "wave" | "point";

interface MascotProps {
  pose?: MascotPose;
  className?: string;
}

const INK = "var(--c-ink)";
const RASPBERRY = "var(--c-raspberry)";
const BLUSH = "var(--c-blush)";
const WHITE = "var(--c-white)";
const STROKE = 5;

function Antenna() {
  // The logo's loop: a stem that curls once and runs out to the right.
  return (
    <path
      d="M100 42 V30 C100 14 120 12 121 25 C122 36 104 37 104 26 C104 18 114 14 126 17"
      fill="none"
      stroke={RASPBERRY}
      strokeWidth={6}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

function Face() {
  return (
    <g>
      <rect x="40" y="42" width="120" height="94" rx="38" fill={WHITE} stroke={INK} strokeWidth={STROKE} />
      <rect x="57" y="60" width="86" height="56" rx="22" fill={INK} />
      <g className="mascot-eyes">
        <ellipse cx="84" cy="85" rx="7" ry="9" fill={WHITE} />
        <ellipse cx="116" cy="85" rx="7" ry="9" fill={WHITE} />
      </g>
      <path d="M89 101 Q100 109 111 101" fill="none" stroke={WHITE} strokeWidth={4} strokeLinecap="round" />
      <ellipse cx="49" cy="104" rx="6" ry="4.5" fill={RASPBERRY} opacity="0.55" />
      <ellipse cx="151" cy="104" rx="6" ry="4.5" fill={RASPBERRY} opacity="0.55" />
    </g>
  );
}

function Body() {
  return (
    <g>
      <rect x="74" y="184" width="20" height="13" rx="6" fill={INK} />
      <rect x="106" y="184" width="20" height="13" rx="6" fill={INK} />
      <rect x="62" y="134" width="76" height="56" rx="22" fill={BLUSH} stroke={INK} strokeWidth={STROKE} />
      <path
        d="M86 163 C86 151 100 151 100 160 C100 169 114 169 114 157"
        fill="none"
        stroke={RASPBERRY}
        strokeWidth={4.5}
        strokeLinecap="round"
      />
    </g>
  );
}

function Arms({ pose }: { pose: MascotPose }) {
  const restingArm = (
    <g>
      <path d="M65 152 C50 158 42 168 40 178" fill="none" stroke={INK} strokeWidth={STROKE} strokeLinecap="round" />
      <circle cx="39" cy="181" r="8" fill={WHITE} stroke={INK} strokeWidth={4} />
    </g>
  );
  if (pose === "point") {
    return (
      <g>
        {restingArm}
        <path d="M135 152 C152 150 164 146 174 140" fill="none" stroke={INK} strokeWidth={STROKE} strokeLinecap="round" />
        <circle cx="177" cy="138" r="8" fill={WHITE} stroke={INK} strokeWidth={4} />
      </g>
    );
  }
  return (
    <g>
      {restingArm}
      <g className="mascot-wave">
        <path d="M135 150 C150 140 160 128 164 116" fill="none" stroke={INK} strokeWidth={STROKE} strokeLinecap="round" />
        <circle cx="165" cy="111" r="9" fill={WHITE} stroke={INK} strokeWidth={4} />
      </g>
    </g>
  );
}

export function Mascot({ pose = "wave", className }: MascotProps) {
  return (
    <svg viewBox="0 0 200 214" className={`mascot ${className ?? ""}`} aria-hidden="true" focusable="false">
      <ellipse cx="100" cy="206" rx="48" ry="6" fill={INK} opacity="0.12" />
      <g className="mascot-bob">
        <Body />
        <Arms pose={pose} />
        <Antenna />
        <Face />
      </g>
    </svg>
  );
}
