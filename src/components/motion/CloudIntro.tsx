const SEEN_KEY = "vinta-intro-seen";

/**
 * Opening curtain, cloned from the Katinat app intro (frame-by-frame, see .reanimate/cloud-intro):
 * the page fades up from black under a milky fog, then soft cloud banks drift out to the left, right
 * and bottom and dissolve (~1.4s). Pure CSS rendered on the server, so it plays from the first paint.
 * A tiny inline script skips it after the first view in a browser session; reduced-motion users never
 * see it (CSS). pointer-events: none keeps the page usable underneath the whole time.
 */
const SKIP_SCRIPT = `try{if(sessionStorage.getItem("${SEEN_KEY}")){document.documentElement.classList.add("intro-seen")}else{sessionStorage.setItem("${SEEN_KEY}","1")}}catch(e){}`;

/** Soft cloud art (local FLUX.2 klein, cloud luminance turned into alpha). Decorative, fixed size. */
const FOG_SIDE = { src: "/illustrations/scene/fog-bank.webp", width: 384, height: 672 };
const FOG_BOTTOM = { src: "/illustrations/scene/fog-bottom.webp", width: 672, height: 320 };

function Bank({ side }: { side: "left" | "right" | "bottom" }) {
  const art = side === "bottom" ? FOG_BOTTOM : FOG_SIDE;
  return (
    <div className={`fog-bank fog-bank-${side}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={art.src} width={art.width} height={art.height} alt="" className="fog-art" fetchPriority="high" />
    </div>
  );
}

export function CloudIntro() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SKIP_SCRIPT }} />
      <div className="cloud-intro" aria-hidden="true">
        <div className="fog-veil" />
        <Bank side="left" />
        <Bank side="right" />
        <Bank side="bottom" />
        <div className="fog-black" />
      </div>
    </>
  );
}
