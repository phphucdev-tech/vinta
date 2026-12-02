/**
 * "Mã", VINTA's hippo ("Hà Mã viết mã"): blush body so raspberry stays a small accent (the bow tie).
 * Sticker style: thick ink outline, flat fills. Decorative (aria-hidden); motion lives in globals.css
 * (.mascot-bob, .mascot-wave, .mascot-eyes) and stops under prefers-reduced-motion.
 */
type MascotPose = "wave" | "point" | "sign" | "celebrate" | "laptop";

interface MascotProps {
  pose?: MascotPose;
  className?: string;
  /** Short label on the board for the "sign" pose, e.g. "-50%". */
  signText?: string;
}

const INK = "var(--c-ink)";
const RASPBERRY = "var(--c-raspberry)";
const BLUSH = "var(--c-blush)";
const ROSE = "var(--c-rose-200)";
const CREAM = "var(--c-cream)";
const WHITE = "var(--c-white)";
const LINE = 5;

/** A limb drawn as an ink tube with a blush core, ending in a round hand. */
function Limb({ d, hand }: { d: string; hand: [number, number] }) {
  return (
    <g>
      <path d={d} fill="none" stroke={INK} strokeWidth={17} strokeLinecap="round" />
      <path d={d} fill="none" stroke={BLUSH} strokeWidth={8} strokeLinecap="round" />
      <circle cx={hand[0]} cy={hand[1]} r={10} fill={BLUSH} stroke={INK} strokeWidth={4} />
    </g>
  );
}

function Eye({ x }: { x: number }) {
  return (
    <g>
      <circle cx={x} cy={66} r={9.5} fill={WHITE} stroke={INK} strokeWidth={3} />
      <circle cx={x + 1} cy={67} r={5.2} fill={INK} />
      <circle cx={x + 3} cy={64} r={1.9} fill={WHITE} />
    </g>
  );
}

function Head() {
  return (
    <g>
      {[64, 136].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={48} rx={11} ry={9} fill={BLUSH} stroke={INK} strokeWidth={4} />
          <ellipse cx={x} cy={49} rx={5} ry={4} fill={ROSE} />
        </g>
      ))}
      <ellipse cx={100} cy={82} rx={52} ry={40} fill={BLUSH} stroke={INK} strokeWidth={LINE} />
      <ellipse cx={100} cy={104} rx={46} ry={26} fill={ROSE} stroke={INK} strokeWidth={LINE} />
      <ellipse cx={85} cy={96} rx={4.5} ry={6} fill={INK} />
      <ellipse cx={115} cy={96} rx={4.5} ry={6} fill={INK} />
      <path d="M86 114 Q100 124 114 114" fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
      <rect x={92} y={117} width={7} height={7} rx={1.5} fill={WHITE} stroke={INK} strokeWidth={2} />
      <rect x={101} y={117} width={7} height={7} rx={1.5} fill={WHITE} stroke={INK} strokeWidth={2} />
      <g className="mascot-eyes">
        <Eye x={80} />
        <Eye x={120} />
      </g>
      <ellipse cx={58} cy={90} rx={7} ry={5} fill={RASPBERRY} opacity={0.4} />
      <ellipse cx={142} cy={90} rx={7} ry={5} fill={RASPBERRY} opacity={0.4} />
    </g>
  );
}

function Body() {
  return (
    <g>
      <rect x={72} y={186} width={24} height={18} rx={8} fill={BLUSH} stroke={INK} strokeWidth={LINE} />
      <rect x={104} y={186} width={24} height={18} rx={8} fill={BLUSH} stroke={INK} strokeWidth={LINE} />
      <ellipse cx={100} cy={160} rx={52} ry={38} fill={BLUSH} stroke={INK} strokeWidth={LINE} />
      <ellipse cx={100} cy={168} rx={30} ry={22} fill={CREAM} opacity={0.75} />
      <path d="M100 132 l-16 -9 v18 z M100 132 l16 -9 v18 z" fill={RASPBERRY} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <circle cx={100} cy={132} r={4.5} fill={RASPBERRY} stroke={INK} strokeWidth={3} />
    </g>
  );
}

const RESTING_LEFT = <Limb d="M56 152 C44 160 40 170 42 178" hand={[43, 182]} />;

function Arms({ pose, signText }: { pose: MascotPose; signText?: string }) {
  if (pose === "point") {
    return (
      <g>
        {RESTING_LEFT}
        <Limb d="M146 150 C160 146 172 142 184 136" hand={[188, 134]} />
      </g>
    );
  }
  if (pose === "celebrate") {
    return (
      <g>
        <Limb d="M56 146 C42 132 36 116 34 100" hand={[33, 95]} />
        <Limb d="M144 146 C158 132 164 116 166 100" hand={[167, 95]} />
      </g>
    );
  }
  if (pose === "laptop") {
    return (
      <g>
        <path d="M50 196 h100 l-8 -34 h-84 z" fill={CREAM} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <rect x={62} y={170} width={76} height={18} rx={3} fill={ROSE} />
        <Limb d="M58 154 C60 166 66 172 72 176" hand={[75, 178]} />
        <Limb d="M142 154 C140 166 134 172 128 176" hand={[125, 178]} />
      </g>
    );
  }
  if (pose === "sign") {
    return (
      <g>
        <rect x={46} y={140} width={108} height={52} rx={10} fill={INK} transform="translate(5 5)" />
        <rect x={46} y={140} width={108} height={52} rx={10} fill={WHITE} stroke={INK} strokeWidth={4} />
        {signText ? (
          <text x={100} y={175} textAnchor="middle" fontSize={26} fontWeight={700} fill={RASPBERRY} fontFamily="var(--font-body)">
            {signText}
          </text>
        ) : null}
        <circle cx={44} cy={160} r={10} fill={BLUSH} stroke={INK} strokeWidth={4} />
        <circle cx={156} cy={160} r={10} fill={BLUSH} stroke={INK} strokeWidth={4} />
      </g>
    );
  }
  return (
    <g>
      {RESTING_LEFT}
      <g className="mascot-wave">
        <Limb d="M146 150 C160 140 166 126 168 114" hand={[168, 110]} />
      </g>
    </g>
  );
}

export function Mascot({ pose = "wave", className, signText }: MascotProps) {
  // Arms that sit in front of the body (sign, laptop) are drawn after it; the rest behind the head.
  const isFrontProp = pose === "sign" || pose === "laptop";
  return (
    <svg viewBox="0 0 210 216" className={`mascot ${className ?? ""}`} aria-hidden="true" focusable="false">
      <ellipse cx={100} cy={208} rx={52} ry={6} fill={INK} opacity={0.12} />
      <g className="mascot-bob">
        <Body />
        {isFrontProp ? null : <Arms pose={pose} />}
        <Head />
        {isFrontProp ? <Arms pose={pose} signText={signText} /> : null}
      </g>
    </svg>
  );
}
