import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { formatDate, pick } from "@/lib/localize";
import { localePath, pageMetadata } from "@/lib/seo";
import { getEnv } from "@/server/env";
import { getPublishedPost, listRelatedPosts } from "@/server/content";
import { readingMinutes } from "@/server/markdown";
import { Markdown } from "@/components/content/Markdown";

export async function generateMetadata({ params }: PageProps<"/[locale]/blog/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const post = getPublishedPost(slug);
  if (!post) return {};
  const base = pageMetadata({
    locale,
    path: `/blog/${slug}`,
    title: pick(locale, post.titleVi, post.titleEn),
    description: pick(locale, post.excerptVi, post.excerptEn),
  });
  return {
    ...base,
    openGraph: {
      ...base.openGraph,
      type: "article",
      publishedTime: post.publishedAt?.toISOString(),
      images: post.coverUrl ? [post.coverUrl] : undefined,
    },
  };
}

export default async function BlogPostPage({ params }: PageProps<"/[locale]/blog/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const post = getPublishedPost(slug);
  if (!post) notFound();

  const t = await getTranslations("blog");
  const title = pick(locale, post.titleVi, post.titleEn);
  const body = pick(locale, post.bodyVi, post.bodyEn);
  const related = listRelatedPosts(post);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: title,
    description: pick(locale, post.excerptVi, post.excerptEn),
    datePublished: post.publishedAt?.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    inLanguage: locale,
    mainEntityOfPage: `${getEnv().SITE_URL}${localePath(locale, `/blog/${slug}`)}`,
    publisher: { "@type": "Organization", name: "VINTA" },
  };

  return (
    <article>
      <header className="wrap page-head">
        <p className="eyebrow">
          {post.category ? (
            <Link href={`/blog/category/${post.category.slug}`}>{pick(locale, post.category.nameVi, post.category.nameEn)}</Link>
          ) : (
            t("title")
          )}
        </p>
        <h1>{title}</h1>
        <p className="post-meta">
          {post.publishedAt ? <time dateTime={post.publishedAt.toISOString()}>{formatDate(post.publishedAt, locale)}</time> : null}
          <span>{t("minutes", { count: readingMinutes(body) })}</span>
        </p>
      </header>
      <section className="section">
        <div className="wrap stack-lg">
          {post.coverUrl ? (
            // Covers are admin uploads of arbitrary size; a plain img avoids guessing dimensions for next/image.
            // eslint-disable-next-line @next/next/no-img-element
            <img className="post-hero" src={post.coverUrl} alt="" />
          ) : null}
          <Markdown source={body} />
          <Link href="/blog" className="text-link">
            {t("back")}
          </Link>
        </div>
      </section>
      {related.length > 0 ? (
        <section className="section block-blush" aria-labelledby="related-title">
          <div className="wrap">
            <h2 id="related-title" className="group-title">
              {t("related")}
            </h2>
            <div className="grid-auto">
              {related.map((item) => (
                <Link key={item.id} href={`/blog/${item.slug}`} className="post-card">
                  <h3>{pick(locale, item.titleVi, item.titleEn)}</h3>
                  <p className="muted">{pick(locale, item.excerptVi, item.excerptEn)}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}
      <script
        type="application/ld+json"
        // "<" is escaped so stored text can never close the script element.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </article>
  );
}
