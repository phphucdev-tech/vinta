"use client";

import { useEffect, useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { LOCALES } from "@/i18n/routing";

const DESKTOP_LINKS = ["services", "pricing", "process", "projects", "blog", "contact"] as const;
const MOBILE_LINKS = ["services", "pricing", "process", "projects", "about", "blog", "faq", "contact", "lookup", "account"] as const;

type NavKey = (typeof MOBILE_LINKS)[number];

const HREFS: Record<NavKey, string> = {
  services: "/services",
  pricing: "/pricing",
  process: "/process",
  projects: "/projects",
  about: "/about",
  blog: "/blog",
  faq: "/faq",
  contact: "/contact",
  lookup: "/order-lookup",
  account: "/account",
};

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DesktopNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  return (
    <nav className="site-nav" aria-label={t("menu")}>
      <ul>
        {DESKTOP_LINKS.map((key) => (
          <li key={key}>
            <Link href={HREFS[key]} aria-current={isActive(pathname, HREFS[key]) ? "page" : undefined}>
              {t(key)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function LocaleSwitch() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const activeLocale = useLocale();
  return (
    <div className="locale-switch" role="group" aria-label={t("language")}>
      {LOCALES.map((code) =>
        code === activeLocale ? (
          <span key={code} aria-current="true">
            {code.toUpperCase()}
          </span>
        ) : (
          <Link key={code} href={pathname} locale={code} hrefLang={code} lang={code}>
            {code.toUpperCase()}
          </Link>
        ),
      )}
    </div>
  );
}

/** details/summary works before hydration; the effect only closes it after a client-side navigation. */
export function MobileNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const detailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (detailsRef.current) detailsRef.current.open = false;
  }, [pathname]);

  return (
    <details className="mobile-nav" ref={detailsRef}>
      <summary aria-label={t("menu")}>
        <svg width="20" height="14" viewBox="0 0 20 14" aria-hidden="true">
          <path d="M0 1h20M0 7h20M0 13h12" stroke="currentColor" strokeWidth="2" />
        </svg>
      </summary>
      <nav className="mobile-nav-panel" aria-label={t("menu")}>
        {MOBILE_LINKS.map((key) => (
          <Link key={key} href={HREFS[key]} aria-current={isActive(pathname, HREFS[key]) ? "page" : undefined}>
            {t(key)}
          </Link>
        ))}
      </nav>
    </details>
  );
}
