import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Illustration } from "@/components/brand/Illustration";
import { Logo } from "@/components/brand/Logo";
import { pickLocalized } from "@/lib/localize";
import { safeExternalUrl, telHref } from "@/lib/safe-url";
import type { SettingValue } from "@/server/settings";

interface SiteFooterProps {
  locale: string;
  contact: SettingValue<"contact">;
}

export async function SiteFooter({ locale, contact }: SiteFooterProps) {
  const t = await getTranslations("footer");
  const nav = await getTranslations("nav");
  const zaloUrl = safeExternalUrl(contact.zalo);
  const facebookUrl = safeExternalUrl(contact.facebook);
  const year = new Date().getFullYear();

  return (
    <>
      <div className="ground-band" aria-hidden="true">
        <Illustration name="ground-band" sizes="100vw" className="ground-band-art" />
      </div>
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-grid">
          <div className="stack">
            <Logo variant="reverse" className="footer-logo" />
            <p className="footer-slogan">{t("slogan")}</p>
          </div>
          <div>
            <h2>{t("explore")}</h2>
            <ul>
              <li><Link href="/services">{nav("services")}</Link></li>
              <li><Link href="/pricing">{nav("pricing")}</Link></li>
              <li><Link href="/process">{nav("process")}</Link></li>
              <li><Link href="/projects">{nav("projects")}</Link></li>
              <li><Link href="/about">{nav("about")}</Link></li>
              <li><Link href="/blog">{nav("blog")}</Link></li>
            </ul>
          </div>
          <div>
            <h2>{t("support")}</h2>
            <ul>
              <li><Link href="/faq">{nav("faq")}</Link></li>
              <li><Link href="/order-lookup">{nav("lookup")}</Link></li>
              <li><Link href="/account">{nav("account")}</Link></li>
              <li><Link href="/policies/privacy">{t("privacy")}</Link></li>
              <li><Link href="/policies/terms">{t("terms")}</Link></li>
              <li><Link href="/policies/refund">{t("refund")}</Link></li>
            </ul>
          </div>
          <div>
            <h2>{t("contact")}</h2>
            <ul>
              <li><a href={telHref(contact.phone)}>{contact.phone}</a></li>
              <li><a href={`mailto:${contact.email}`}>{contact.email}</a></li>
              {zaloUrl ? <li><a href={zaloUrl} target="_blank" rel="noopener noreferrer">Zalo</a></li> : null}
              {facebookUrl ? <li><a href={facebookUrl} target="_blank" rel="noopener noreferrer">Facebook</a></li> : null}
              <li>{pickLocalized(locale, contact.address)}</li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>{t("rights", { year })}</span>
          <span>{t("payNote")}</span>
        </div>
      </div>
    </footer>
    </>
  );
}
