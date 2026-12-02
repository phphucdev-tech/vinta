import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pick } from "@/lib/localize";
import { pageMetadata } from "@/lib/seo";
import { listActiveFaqs } from "@/server/content";
import { PageHead } from "@/components/content/PageHead";
import { FaqList } from "@/components/content/FaqList";

const FAQ_GROUPS = ["general", "payment", "technical"] as const;

export async function generateMetadata({ params }: PageProps<"/[locale]/faq">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "faq" });
  return pageMetadata({ locale, path: "/faq", title: t("title"), description: t("lede") });
}

export default async function FaqPage({ params }: PageProps<"/[locale]/faq">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("faq");
  const faqs = listActiveFaqs();
  const known = new Set<string>(FAQ_GROUPS);
  const groups = FAQ_GROUPS.map((group) => ({
    group,
    // A group key typed freely in admin falls back to "general" instead of disappearing.
    items: faqs.filter((faq) => faq.groupKey === group || (group === "general" && !known.has(faq.groupKey))),
  })).filter((entry) => entry.items.length > 0);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: pick(locale, faq.questionVi, faq.questionEn),
      acceptedAnswer: { "@type": "Answer", text: pick(locale, faq.answerVi, faq.answerEn) },
    })),
  };

  return (
    <>
      <PageHead title={t("title")} lede={t("lede")} />
      <section className="section">
        <div className="wrap stack-lg">
          {groups.length === 0 ? <p className="empty-state">{t("empty")}</p> : null}
          {groups.map(({ group, items }) => (
            <div key={group} className="split">
              <h2 className="group-title">{t(`groups.${group}`)}</h2>
              <FaqList faqs={items} locale={locale} />
            </div>
          ))}
        </div>
      </section>
      {faqs.length > 0 ? (
        <script
          type="application/ld+json"
          // "<" is escaped so stored text can never close the script element.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      ) : null}
    </>
  );
}
