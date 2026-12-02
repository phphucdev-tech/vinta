import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/lib/seo";
import { listActiveServicesWithOptions } from "@/server/catalog";
import { SERVICE_CATEGORIES } from "@/server/db/schema";
import { PageHead } from "@/components/content/PageHead";
import { Illustration } from "@/components/brand/Illustration";
import { MenuBoard } from "@/components/services/MenuBoard";

export async function generateMetadata({ params }: PageProps<"/[locale]/services">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "services" });
  return pageMetadata({ locale, path: "/services", title: t("title"), description: t("lede") });
}

export default async function ServicesPage({ params }: PageProps<"/[locale]/services">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("services");
  const nav = await getTranslations("nav");
  const allServices = listActiveServicesWithOptions();

  const groups = SERVICE_CATEGORIES.map((category) => ({
    category,
    services: allServices.filter((service) => service.category === category),
  })).filter((group) => group.services.length > 0);

  const startNumbers = groups.reduce<number[]>((acc, group, index) => {
    acc.push(index === 0 ? 1 : acc[index - 1] + groups[index - 1].services.length);
    return acc;
  }, []);

  return (
    <>
      <PageHead title={t("title")} lede={t("lede")} />
      {groups.length === 0 ? (
        <section className="section">
          <div className="wrap empty-state">
            <p>{t("empty")}</p>
            <Link href="/contact" className="btn btn-primary">
              {nav("contact")}
            </Link>
          </div>
        </section>
      ) : (
        groups.map((group, index) => (
          <section
            key={group.category}
            className={index === 1 ? "section block-blush" : "section"}
            aria-labelledby={`group-${group.category}`}
          >
            <div className="wrap">
              <div className="group-head">
                <Illustration name={`cat-${group.category}`} className="group-art" sizes="180px" />
                <h2 id={`group-${group.category}`} className="group-title">
                  {t(`categories.${group.category}`)}
                </h2>
              </div>
              <MenuBoard services={group.services} locale={locale} startAt={startNumbers[index]} />
            </div>
          </section>
        ))
      )}
    </>
  );
}
