import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { pick } from "@/lib/localize";
import { formatVnd } from "@/lib/money";
import { resolveDepositPercent } from "@/lib/pricing";
import { pageMetadata } from "@/lib/seo";
import { getActiveServiceBySlug, startingPrice, type ServiceOptionWithChoices } from "@/server/catalog";
import { getSetting } from "@/server/settings";
import { PageHead } from "@/components/content/PageHead";
import { Markdown } from "@/components/content/Markdown";

export async function generateMetadata({ params }: PageProps<"/[locale]/services/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const service = getActiveServiceBySlug(slug);
  if (!service) return {};
  return pageMetadata({
    locale,
    path: `/services/${slug}`,
    title: pick(locale, service.nameVi, service.nameEn),
    description: pick(locale, service.summaryVi, service.summaryEn),
  });
}

interface OptionLineProps {
  option: ServiceOptionWithChoices;
  locale: string;
  quoteLabel: string;
}

function OptionLine({ option, locale, quoteLabel }: OptionLineProps) {
  const label = pick(locale, option.labelVi, option.labelEn);
  if (option.kind === "tier") {
    return (
      <li>
        <strong>{label}</strong>
        <ul className="option-choices">
          {option.choices.map((choice) => (
            <li key={choice.id}>
              <span>{pick(locale, choice.labelVi, choice.labelEn)}</span>
              <span className="num">{choice.priceDelta > 0 ? formatVnd(choice.priceDelta, locale) : quoteLabel}</span>
            </li>
          ))}
        </ul>
      </li>
    );
  }
  const price = option.unitPrice > 0 ? `+${formatVnd(option.unitPrice, locale)}` : quoteLabel;
  return (
    <li className="option-flat">
      <strong>{label}</strong>
      <span className="num">{price}</span>
    </li>
  );
}

export default async function ServiceDetailPage({ params }: PageProps<"/[locale]/services/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const service = getActiveServiceBySlug(slug);
  if (!service) notFound();

  const t = await getTranslations("services");
  const price = startingPrice(service);
  const depositPercent = resolveDepositPercent(service, getSetting("payment").defaultDepositPercent);
  const unit = pick(locale, service.unitVi, service.unitEn);
  const delivery = pick(locale, service.deliveryVi, service.deliveryEn);
  const paymentChip = service.requiresFullPayment ? t("fullPayment") : t("deposit", { percent: depositPercent });

  return (
    <>
      <PageHead
        eyebrow={t(`categories.${service.category}`)}
        title={pick(locale, service.nameVi, service.nameEn)}
        lede={pick(locale, service.summaryVi, service.summaryEn)}
      />
      <section className="section">
        <div className="wrap split-wide">
          <div className="stack-lg">
            <Markdown source={pick(locale, service.bodyVi, service.bodyEn)} />
            {service.options.length > 0 ? (
              <div className="stack">
                <h2 className="group-title">{t("options")}</h2>
                <ul className="option-list">
                  {service.options.map((option) => (
                    <OptionLine key={option.id} option={option} locale={locale} quoteLabel={t("quoteAfterSurvey")} />
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
          <aside className="panel summary" aria-label={t("orderThis")}>
            {price === null ? (
              <p className="summary-total">{t("quoteAfterSurvey")}</p>
            ) : (
              <p className="summary-total">
                <small className="muted">{t("from")} </small>
                {formatVnd(price, locale)}
                <small className="muted"> {t("per", { unit })}</small>
              </p>
            )}
            <div className="row">
              <span className="chip">{paymentChip}</span>
            </div>
            {delivery ? (
              <p className="muted">
                {t("delivery")}: <strong>{delivery}</strong>
              </p>
            ) : null}
            <Link href={`/order/${service.slug}`} className="btn btn-primary">
              {t("orderThis")}
            </Link>
            <Link href="/contact" className="text-link">
              {t("askFirst")}
            </Link>
          </aside>
        </div>
      </section>
    </>
  );
}
