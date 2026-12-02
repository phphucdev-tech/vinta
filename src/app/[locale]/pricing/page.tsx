import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { pick } from "@/lib/localize";
import { formatVnd } from "@/lib/money";
import { resolveDepositPercent } from "@/lib/pricing";
import { pageMetadata } from "@/lib/seo";
import { listActiveServicesWithOptions, startingPrice } from "@/server/catalog";
import { getSetting } from "@/server/settings";
import { PageHead } from "@/components/content/PageHead";

export async function generateMetadata({ params }: PageProps<"/[locale]/pricing">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pricing" });
  return pageMetadata({ locale, path: "/pricing", title: t("title"), description: t("lede") });
}

export default async function PricingPage({ params }: PageProps<"/[locale]/pricing">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("pricing");
  const st = await getTranslations("services");
  const services = listActiveServicesWithOptions();
  const defaultPercent = getSetting("payment").defaultDepositPercent;

  return (
    <>
      <PageHead title={t("title")} lede={t("lede")} />
      <section className="section">
        <div className="wrap stack-lg">
          {services.length === 0 ? (
            <div className="empty-state">
              <p>{st("empty")}</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">{t("colService")}</th>
                    <th scope="col">{t("colUnit")}</th>
                    <th scope="col">{t("colPrice")}</th>
                    <th scope="col">{t("colPayment")}</th>
                  </tr>
                </thead>
                <tbody>
                  {services.map((service) => {
                    const price = startingPrice(service);
                    const percent = resolveDepositPercent(service, defaultPercent);
                    return (
                      <tr key={service.id}>
                        <th scope="row">
                          <Link href={`/services/${service.slug}`} className="text-link">
                            {pick(locale, service.nameVi, service.nameEn)}
                          </Link>
                        </th>
                        <td>{pick(locale, service.unitVi, service.unitEn)}</td>
                        <td className="num">
                          {price === null ? st("quoteAfterSurvey") : `${st("from")} ${formatVnd(price, locale)}`}
                        </td>
                        <td>{service.requiresFullPayment ? st("fullPayment") : st("deposit", { percent })}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <div className="panel-flat stack">
            <h2 className="group-title">{t("rules")}</h2>
            <ul className="rule-list">
              <li>{t("rule1", { percent: defaultPercent })}</li>
              <li>{t("rule2")}</li>
              <li>{t("rule3")}</li>
              <li>{t("rule4")}</li>
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
