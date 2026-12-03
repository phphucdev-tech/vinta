import { LogoMark } from "@/components/brand/Logo";

const SEEN_KEY = "vinta-intro-seen";

/**
 * Opening curtain: two puffy cloud banks cover the page, then drift apart to reveal it.
 * Pure CSS animation rendered on the server, so it plays from the first paint without waiting for
 * hydration. A tiny inline script skips it after the first view in a browser session; reduced-motion
 * users never see it (CSS). pointer-events: none keeps the page usable underneath the whole time.
 */
const SKIP_SCRIPT = `try{if(sessionStorage.getItem("${SEEN_KEY}")){document.documentElement.classList.add("intro-seen")}else{sessionStorage.setItem("${SEEN_KEY}","1")}}catch(e){}`;

/** Hand-drawn cloud wall (local FLUX.2 klein, cut along its bumpy edge); the right bank mirrors it. */
const WALL = { src: "/illustrations/scene/cloud-wall-832.webp", width: 832, height: 1472 };

function Bank({ side }: { side: "left" | "right" }) {
  return (
    <div className={`cloud-bank cloud-bank-${side}`}>
      {/* Above-the-fold decorative art with fixed intrinsic size. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={WALL.src} width={WALL.width} height={WALL.height} alt="" className="bank-wall" fetchPriority="high" />
    </div>
  );
}

export function CloudIntro() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SKIP_SCRIPT }} />
      <div className="cloud-intro" aria-hidden="true">
        <Bank side="left" />
        <Bank side="right" />
        <div className="cloud-intro-mark">
          <LogoMark />
        </div>
      </div>
    </>
  );
}
