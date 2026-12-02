import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/lib/seo";
import { listActiveServicesWithOptions } from "@/server/catalog";
import { listActiveFaqs } from "@/server/content";
import { ChatPhone, SheetPhone } from "@/components/home/PhoneMockups";
import { Mascot } from "@/components/brand/Mascot";
import { Illustration } from "@/components/brand/Illustration";
import { Cloud, PROBLEM_ICONS, Sparkle } from "@/components/brand/Decor";
import { MenuBoard } from "@/components/services/MenuBoard";
import { FaqList } from "@/components/content/FaqList";

const HOME_MENU_SIZE = 6;
const HOME_FAQ_SIZE = 4;

interface Problem {
  title: string;
  body: string;
}

interface Step {
  title: string;
  body: string;
}

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { ...pageMetadata({ locale, path: "/", title: t("defaultTitle"), description: t("defaultDescription") }), title: { absolute: t("defaultTitle") } };
}

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const processT = await getTranslations("process");
  const menu = listActiveServicesWithOptions().slice(0, HOME_MENU_SIZE);
  const faqs = listActiveFaqs(HOME_FAQ_SIZE);
  const ticker = t.raw("ticker") as string[];
  const stickers = t.raw("stickers") as string[];
  const problems = t.raw("problems") as Problem[];
  const steps = processT.raw("steps") as Step[];
  const bold = (chunks: ReactNode) => <b>{chunks}</b>;

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">{t("eyebrow")}</p>
            <h1 id="hero-title" className="hero-title">
              {t("titleLead")} <em>{t("titleAccent")}</em>
            </h1>
            <p className="lede">{t("lede")}</p>
            <div className="hero-actions">
              <Link href="/services" className="btn btn-primary">
                {t("ctaOrder")}
              </Link>
              <Link href="/contact" className="btn">
                {t("ctaTalk")}
              </Link>
            </div>
            <ul className="hero-facts">
              <li>{t.rich("factWarranty", { b: bold })}</li>
              <li>{t.rich("factDeposit", { b: bold })}</li>
              <li>{t.rich("factLowtech", { b: bold })}</li>
            </ul>
          </div>
          <div className="hero-stage">
            <Cloud className="hero-cloud hero-cloud-a" />
            <Cloud className="hero-cloud hero-cloud-b" />
            <Sparkle className="hero-sparkle hero-sparkle-a" />
            <Sparkle className="hero-sparkle hero-sparkle-b" tone="ink" />
            <ChatPhone />
            <SheetPhone />
            <ul className="hero-stickers" aria-hidden="true">
              {stickers.map((sticker, index) => (
                <li key={sticker} className={`sticker sticker-${index + 1}`}>
                  {sticker}
                </li>
              ))}
            </ul>
            <Mascot className="hero-mascot" />
          </div>
        </div>
      </section>

      <div className="street-band" aria-hidden="true">
        <Illustration name="hero-scene" sizes="(min-width: 1200px) 1160px, 100vw" className="street-art" />
      </div>

      <div className="ticker" aria-hidden="true">
        <div className="ticker-track">
          {[...ticker, ...ticker].map((item, index) => (
            <span key={`${item}-${index}`}>{item}</span>
          ))}
        </div>
      </div>

      <section className="section block-ink" aria-labelledby="problems-title">
        <div className="wrap split">
          <div className="section-head">
            <p className="eyebrow">{t("problemsEyebrow")}</p>
            <h2 id="problems-title">{t("problemsTitle")}</h2>
          </div>
          <ol className="steps steps-single">
            {problems.map((problem, index) => {
              const Icon = PROBLEM_ICONS[index % PROBLEM_ICONS.length];
              return (
                <li key={problem.title} className="step problem" data-reveal>
                  <Icon className="problem-icon" />
                  <div>
                    <h3>{problem.title}</h3>
                    <p className="muted">{problem.body}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section className="section block-cream menu-section" aria-labelledby="menu-title">
        <Cloud className="section-cloud section-cloud-left" />
        <Cloud className="section-cloud section-cloud-right" />
        <div className="wrap">
          <div className="section-head" data-reveal>
            <p className="ribbon">{t("menuEyebrow")}</p>
            <h2 id="menu-title">{t("menuTitle")}</h2>
            <p className="lede">{t("menuLede")}</p>
          </div>
          <div className="menu-card" data-reveal>
            <MenuBoard services={menu} locale={locale} />
          </div>
          <p className="section-foot">
            <Link href="/services" className="btn btn-ink">
              {t("menuAll")}
            </Link>
          </p>
        </div>
      </section>

      <section className="section block-blush" aria-labelledby="process-title">
        <div className="wrap">
          <div className="section-head process-head" data-reveal>
            <p className="ribbon">{t("processEyebrow")}</p>
            <h2 id="process-title">{t("processTitle")}</h2>
            <Mascot pose="point" className="process-mascot" />
          </div>
          <ol className="steps steps-ink">
            {steps.map((step) => (
              <li key={step.title} className="step" data-reveal>
                <div>
                  <h3>{step.title}</h3>
                  <p className="muted">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="section-foot">
            <Link href="/process" className="text-link">
              {t("processLink")}
            </Link>
          </p>
        </div>
      </section>

      {faqs.length > 0 ? (
        <section className="section" aria-labelledby="faq-title">
          <div className="wrap split">
            <div className="section-head">
              <h2 id="faq-title">{t("faqTitle")}</h2>
              <Link href="/faq" className="text-link">
                {t("faqAll")}
              </Link>
            </div>
            <FaqList faqs={faqs} locale={locale} />
          </div>
        </section>
      ) : null}

      <section className="section block-ink" aria-labelledby="cta-title">
        <div className="wrap">
          <div className="cta-band" data-reveal>
            <Mascot className="cta-mascot" />
            <h2 id="cta-title">{t("ctaTitle")}</h2>
            <p className="lede">{t("ctaBody")}</p>
            <div>
              <Link href="/contact" className="btn btn-primary">
                {t("ctaButton")}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
