import type { Metadata, Viewport } from "next";
import { Lexend } from "next/font/google";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { getEnv } from "@/server/env";
import { getSetting } from "@/server/settings";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { RevealOnScroll } from "@/components/motion/RevealOnScroll";
import { CloudIntro } from "@/components/motion/CloudIntro";
import { VinTai } from "@/components/vintai/VinTai";
import "../globals.css";

// Pages read SQLite synchronously on every request; admin edits must show up immediately.
export const dynamic = "force-dynamic";

const lexend = Lexend({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-lexend",
});

export const viewport: Viewport = {
  themeColor: "#c8174f",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    metadataBase: new URL(getEnv().SITE_URL),
    title: { default: t("defaultTitle"), template: "%s · VINTA" },
    description: t("defaultDescription"),
    applicationName: "VINTA",
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "nav" });
  const contact = getSetting("contact");

  return (
    <html lang={locale} className={lexend.variable}>
      <body>
        <CloudIntro />
        <NextIntlClientProvider>
          <a className="skip-link" href="#main">
            {t("skip")}
          </a>
          <SiteHeader />
          <main id="main">{children}</main>
          <SiteFooter locale={locale} contact={contact} />
          <RevealOnScroll />
          <VinTai zaloUrl={contact.zalo} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
