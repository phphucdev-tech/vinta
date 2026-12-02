import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { formatDate, pick } from "@/lib/localize";
import { readingMinutes } from "@/server/markdown";
import type { Post, PostCategory } from "@/server/db/schema";
import { PageHead } from "./PageHead";

interface BlogIndexProps {
  locale: string;
  posts: (Post & { category: PostCategory | null })[];
  categories: PostCategory[];
  activeCategory?: PostCategory;
}

/** Shared by /blog and /blog/category/[slug]; the category pill row doubles as the filter. */
export async function BlogIndex({ locale, posts, categories, activeCategory }: BlogIndexProps) {
  const t = await getTranslations("blog");
  const title = activeCategory ? pick(locale, activeCategory.nameVi, activeCategory.nameEn) : t("title");

  return (
    <>
      <PageHead eyebrow={activeCategory ? t("title") : undefined} title={title} lede={t("lede")} />
      <section className="section">
        <div className="wrap">
          <ul className="pill-nav">
            <li>
              <Link href="/blog" aria-current={activeCategory ? undefined : "page"}>
                {t("all")}
              </Link>
            </li>
            {categories.map((category) => (
              <li key={category.id}>
                <Link href={`/blog/category/${category.slug}`} aria-current={activeCategory?.id === category.id ? "page" : undefined}>
                  {pick(locale, category.nameVi, category.nameEn)}
                </Link>
              </li>
            ))}
          </ul>
          {posts.length === 0 ? (
            <p className="empty-state">{t("empty")}</p>
          ) : (
            <div className="grid-auto">
              {posts.map((post) => (
                <Link key={post.id} href={`/blog/${post.slug}`} className="post-card">
                  {post.coverUrl ? (
                    <div className="post-cover">
                      {/* Covers come from admin (uploads or bundled art) with unknown sizes; the 16:9 box fixes layout. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={post.coverUrl} alt="" loading="lazy" decoding="async" width={1200} height={675} />
                    </div>
                  ) : null}
                  <p className="eyebrow">{post.category ? pick(locale, post.category.nameVi, post.category.nameEn) : t("title")}</p>
                  <h2 className="post-card-title">{pick(locale, post.titleVi, post.titleEn)}</h2>
                  <p className="muted">{pick(locale, post.excerptVi, post.excerptEn)}</p>
                  <p className="post-meta">
                    {post.publishedAt ? <time dateTime={post.publishedAt.toISOString()}>{formatDate(post.publishedAt, locale)}</time> : null}
                    <span>{t("minutes", { count: readingMinutes(pick(locale, post.bodyVi, post.bodyEn)) })}</span>
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
