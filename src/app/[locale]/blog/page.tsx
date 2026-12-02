import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMetadata } from "@/lib/seo";
import { listPostCategories, listPublishedPosts } from "@/server/content";
import { BlogIndex } from "@/components/content/BlogIndex";

export async function generateMetadata({ params }: PageProps<"/[locale]/blog">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "blog" });
  return pageMetadata({ locale, path: "/blog", title: t("title"), description: t("lede") });
}

export default async function BlogPage({ params }: PageProps<"/[locale]/blog">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <BlogIndex locale={locale} posts={listPublishedPosts()} categories={listPostCategories()} />;
}
