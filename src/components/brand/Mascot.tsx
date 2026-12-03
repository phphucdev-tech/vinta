import type { MascotPose } from "@/lib/illustrations";
import { Illustration } from "./Illustration";

/**
 * "Mã", VINTA's hippo ("Hà Mã viết mã"). Designer-vinyl 3D renders in denim overalls (local FLUX.2 klein,
 * every pose edited from one reference so the character stays identical; cut out with BiRefNet). Decorative;
 * the float/wiggle motion lives in globals.css (.mascot-art) and stops under reduced motion.
 */
interface MascotProps {
  pose?: MascotPose;
  className?: string;
  /** Short label printed on the board for the "sign" pose, e.g. "-50%". */
  signText?: string;
  isPriority?: boolean;
  sizes?: string;
}

export function Mascot({ pose = "wave", className, signText, isPriority = false, sizes = "(min-width: 960px) 240px, 40vw" }: MascotProps) {
  return (
    <span className={`mascot-art mascot-${pose} ${className ?? ""}`} aria-hidden="true">
      <Illustration name={`ma-${pose}`} sizes={sizes} isPriority={isPriority} className="mascot-img" />
      {pose === "sign" && signText ? <span className="mascot-sign-text">{signText}</span> : null}
    </span>
  );
}
