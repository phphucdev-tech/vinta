import { Cloud } from "@/components/brand/Decor";
import { LogoMark } from "@/components/brand/Logo";

const SEEN_KEY = "vinta-intro-seen";

/**
 * Opening curtain: two banks of ink-outlined clouds cover the page, then drift apart to reveal it.
 * Pure CSS animation rendered on the server, so it plays from the first paint without waiting for
 * hydration. A tiny inline script skips it after the first view in a browser session; reduced-motion
 * users never see it (CSS). pointer-events: none keeps the page usable underneath the whole time.
 */
const SKIP_SCRIPT = `try{if(sessionStorage.getItem("${SEEN_KEY}")){document.documentElement.classList.add("intro-seen")}else{sessionStorage.setItem("${SEEN_KEY}","1")}}catch(e){}`;

const BANK = [0, 1, 2, 3, 4];

export function CloudIntro() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SKIP_SCRIPT }} />
      <div className="cloud-intro" aria-hidden="true">
        <div className="cloud-bank cloud-bank-left">
          {BANK.map((index) => (
            <Cloud key={index} className={`bank-cloud bank-cloud-${index}`} />
          ))}
        </div>
        <div className="cloud-bank cloud-bank-right">
          {BANK.map((index) => (
            <Cloud key={index} className={`bank-cloud bank-cloud-${index}`} />
          ))}
        </div>
        <div className="cloud-intro-mark">
          <LogoMark />
        </div>
      </div>
    </>
  );
}
