import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Logo } from "@/components/brand/Logo";
import { DesktopNav, LocaleSwitch, MobileNav } from "./SiteNav";

export async function SiteHeader() {
  const t = await getTranslations("nav");
  return (
    <header className="site-header">
      <div className="wrap site-header-row">
        <Link href="/" className="brand-link" aria-label={t("home")}>
          <Logo revealOn="var(--c-paper)" />
        </Link>
        <DesktopNav />
        <div className="header-actions">
          <LocaleSwitch />
          <Link href="/services" className="btn btn-primary btn-small header-cta">
            {t("order")}
          </Link>
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
