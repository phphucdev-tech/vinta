"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const REVEAL_SELECTOR = "[data-reveal]:not(.is-revealed)";
const ROOT_MARGIN = "0px 0px -8% 0px";

/**
 * Adds .is-revealed to [data-reveal] elements as they scroll into view. Elements only start
 * hidden once <html> carries .reveal-ready (set here), so the page reads fine without JS and
 * reduced-motion users never see anything hidden. Anything already on screen is marked
 * revealed before hiding kicks in, so the first paint never flickers.
 */
export function RevealOnScroll() {
  const pathname = usePathname();

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion || !("IntersectionObserver" in window)) return;

    const targets = Array.from(document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR));
    const viewportBottom = window.innerHeight;
    const below = targets.filter((element) => {
      const isOnScreen = element.getBoundingClientRect().top < viewportBottom;
      if (isOnScreen) element.classList.add("is-revealed");
      return !isOnScreen;
    });
    document.documentElement.classList.add("reveal-ready");

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: ROOT_MARGIN },
    );
    below.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
