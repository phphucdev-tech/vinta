import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { pick } from "@/lib/localize";
import { formatVnd } from "@/lib/money";
import { calculateDeposit, resolveDepositPercent } from "@/lib/pricing";
import { pageMetadata } from "@/lib/seo";
import { listActiveServicesWithOptions, startingPrice, type ServiceWithOptions } from "@/server/catalog";
import { SERVICE_CATEGORIES } from "@/server/db/schema";
import { getSetting } from "@/server/settings";
import { PageHead } from "@/components/content/PageHead";
import { Mascot } from "@/components/brand/Mascot";
import { Illustration } from "@/components/brand/Illustration";

const FEATURED_SLUG = "website";

export async function generateMetadata({ params }: PageProps<"/[locale]/pricing">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pricing" });
  return pageMetadata({ locale, path: "/pricing", title: t("title"), description: t("lede") });
}

interface Tier {
  key: string;
  name: string;
  price: number;
  deposit: number;
}

/** The website service's package choices, priced as base + choice delta. */
function featuredTiers(service: ServiceWithOptions | undefined, locale: string, defaultPercent: number): Tier[] {
  const tierOption = service?.options.find((option) => option.kind === "tier");
  if (!service || !tierOption) return [];
  const percent = resolveDepositPercent(service, defaultPercent);
  return tierOption.choices.map((choice) => {
    const price = (service.basePrice ?? 0) + choice.priceDelta;
    return { key: choice.key, name: pick(locale, choice.labelVi, choice.labelEn), price, deposit: calculateDeposit(price, percent) };
  });
}

export default async function PricingPage({ params }: PageProps<"/[locale]/pricing">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("pricing");
  const st = await getTranslations("services");
  const services = listActiveServicesWithOptions();
  const defaultPercent = getSetting("payment").defaultDepositPercent;
  const tiers = featuredTiers(
    services.find((service) => service.slug === FEATURED_SLUG),
    locale,
    defaultPercent,
  );
  const groups = SERVICE_CATEGORIES.map((category) => ({
    category,
    items: services.filter((service) => service.category === category),
  })).filter((group) => group.items.length > 0);
  const rules = [t("rule1", { percent: defaultPercent }), t("rule2"), t("rule3"), t("rule4")];

  return (
    <>
      <PageHead
        eyebrow={t("ribbon")}
        title={t("title")}
        lede={t("lede")}
        art={<Mascot pose="sign" signText={t("sign")} className="head-mascot" />}
      />

      {tiers.length > 0 ? (
        <section className="section block-cream tiers-scene" aria-labelledby="tiers-title">
          <Illustration name="bg-market" className="scene-bg market-bg" sizes="100vw" />
          <div className="wrap">
            <div className="section-head" data-reveal>
              <h2 id="tiers-title">{t("featuredTitle")}</h2>
              <p className="lede">{t("featuredLede")}</p>
            </div>
            <ol className="tier-grid">
              {tiers.map((tier, index) => (
                <li key={tier.key} className={`tier-card tier-${index + 1}`} data-reveal>
                  <p className="tier-no">{String(index + 1).padStart(2, "0")}</p>
                  <h3>{tier.name}</h3>
                  <p className="tier-price">
                    <small>{st("from")}</small> {formatVnd(tier.price, locale)}
                  </p>
                  <p className="tier-deposit">{t("depositToday", { amount: formatVnd(tier.deposit, locale) })}</p>
                  <Link href={`/order/${FEATURED_SLUG}`} className="btn btn-primary btn-small">
                    {t("orderTier")}
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>
      ) : null}

      <section className="section" aria-labelledby="menu-title">
        <div className="wrap stack-lg">
          <div className="section-head" data-reveal>
            <h2 id="menu-title">{t("menuTitle")}</h2>
            <p className="lede">{t("menuLede")}</p>
          </div>
          {groups.length === 0 ? (
            <div className="empty-state">
              <p>{st("empty")}</p>
            </div>
          ) : (
            groups.map((group) => (
              <article key={group.category} className="price-group" data-reveal aria-labelledby={`price-${group.category}`}>
                <div className="group-head">
                  <Illustration name={`cat-${group.category}`} className="group-art" sizes="150px" />
                  <h3 id={`price-${group.category}`} className="group-title">
                    {st(`categories.${group.category}`)}
                  </h3>
                </div>
                <ul className="price-list menu-card">
                  {group.items.map((service) => {
                    const price = startingPrice(service);
                    const percent = resolveDepositPercent(service, defaultPercent);
                    return (
                      <li key={service.id}>
                        <Link href={`/services/${service.slug}`} className="price-row">
                          <span className="price-name">{pick(locale, service.nameVi, service.nameEn)}</span>
                          <span className="price-unit muted">{pick(locale, service.unitVi, service.unitEn)}</span>
                          <span className="price-amount">
                            {price === null ? st("quoteAfterSurvey") : `${st("from")} ${formatVnd(price, locale)}`}
                          </span>
                          <span className={service.requiresFullPayment ? "chip chip-ink" : "chip"}>
                            {service.requiresFullPayment ? st("fullPayment") : st("deposit", { percent })}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </article>
            ))
          )}
        </div>
      </section>

      <section className="section block-blush" aria-labelledby="rules-title">
        <div className="wrap">
          <div className="section-head" data-reveal>
            <h2 id="rules-title">{t("rules")}</h2>
            <p className="lede">{t("rulesLede")}</p>
          </div>
          <ol className="rule-cards">
            {rules.map((rule) => (
              <li key={rule} data-reveal>
                {rule}
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
