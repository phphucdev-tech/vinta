import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pickLocalized } from "@/lib/localize";
import { pageMetadata } from "@/lib/seo";
import { getSetting, POLICY_SLUGS, type PolicySlug } from "@/server/settings";
import { PageHead } from "@/components/content/PageHead";
import { Markdown } from "@/components/content/Markdown";

function isPolicySlug(value: string): value is PolicySlug {
  return (POLICY_SLUGS as readonly string[]).includes(value);
}

export async function generateMetadata({ params }: PageProps<"/[locale]/policies/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isPolicySlug(slug)) return {};
  const t = await getTranslations({ locale, namespace: "policies" });
  return pageMetadata({ locale, path: `/policies/${slug}`, title: t(slug) });
}

export default async function PolicyPage({ params }: PageProps<"/[locale]/policies/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  if (!isPolicySlug(slug)) notFound();
  const policies = getSetting("policies");
  const body = pickLocalized(locale, policies[slug]);
  if (!body.trim()) notFound();
  const t = await getTranslations("policies");

  return (
    <>
      <PageHead title={t(slug)} lede={policies.updatedOn || undefined} />
      <section className="section">
        <div className="wrap">
          <Markdown source={body} />
        </div>
      </section>
    </>
  );
}
