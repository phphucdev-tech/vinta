import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pick, pickLocalized } from "@/lib/localize";
import { safeExternalUrl, telHref } from "@/lib/safe-url";
import { pageMetadata } from "@/lib/seo";
import { listActiveServices } from "@/server/catalog";
import { getSetting } from "@/server/settings";
import { PageHead } from "@/components/content/PageHead";
import { Illustration } from "@/components/brand/Illustration";
import { LeadForm } from "@/components/forms/LeadForm";

export async function generateMetadata({ params }: PageProps<"/[locale]/contact">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });
  return pageMetadata({ locale, path: "/contact", title: t("title"), description: t("lede") });
}

export default async function ContactPage({ params, searchParams }: PageProps<"/[locale]/contact">) {
  const { locale } = await params;
  const { topic } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("contact");
  const contact = getSetting("contact");
  const zaloUrl = safeExternalUrl(contact.zalo);
  const topics = listActiveServices().map((service) => ({
    value: service.slug,
    label: pick(locale, service.nameVi, service.nameEn),
  }));
  const defaultTopic = typeof topic === "string" && topics.some((item) => item.value === topic) ? topic : undefined;

  return (
    <>
      <PageHead title={t("title")} lede={t("lede")} art={<Illustration name="contact-scene" isPriority sizes="(min-width: 960px) 420px, 80vw" />} />
      <section className="section">
        <div className="wrap split-wide">
          <div className="panel stack-lg">
            <h2 className="group-title">{t("formTitle")}</h2>
            <LeadForm topics={topics} defaultTopic={defaultTopic} />
          </div>
          <dl className="contact-list">
            <div>
              <dt>{t("phoneLabel")}</dt>
              <dd>
                <a href={telHref(contact.phone)}>{contact.phone}</a>
              </dd>
            </div>
            <div>
              <dt>{t("emailLabel")}</dt>
              <dd>
                <a href={`mailto:${contact.email}`}>{contact.email}</a>
              </dd>
            </div>
            {zaloUrl ? (
              <div>
                <dt>{t("zaloLabel")}</dt>
                <dd>
                  <a href={zaloUrl} target="_blank" rel="noopener noreferrer">
                    {contact.phone}
                  </a>
                </dd>
              </div>
            ) : null}
            <div>
              <dt>{t("addressLabel")}</dt>
              <dd>{pickLocalized(locale, contact.address)}</dd>
            </div>
            <div>
              <dt>{t("hoursLabel")}</dt>
              <dd>{pickLocalized(locale, contact.hours)}</dd>
            </div>
          </dl>
        </div>
      </section>
    </>
  );
}
