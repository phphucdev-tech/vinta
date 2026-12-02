import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pick } from "@/lib/localize";
import { pageMetadata } from "@/lib/seo";
import { getPostCategory, listPostCategories, listPublishedPosts } from "@/server/content";
import { BlogIndex } from "@/components/content/BlogIndex";

export async function generateMetadata({ params }: PageProps<"/[locale]/blog/category/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const category = getPostCategory(slug);
  if (!category) return {};
  const t = await getTranslations({ locale, namespace: "blog" });
  return pageMetadata({
    locale,
    path: `/blog/category/${slug}`,
    title: `${pick(locale, category.nameVi, category.nameEn)} · ${t("title")}`,
    description: t("lede"),
  });
}

export default async function BlogCategoryPage({ params }: PageProps<"/[locale]/blog/category/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const category = getPostCategory(slug);
  if (!category) notFound();
  return (
    <BlogIndex locale={locale} posts={listPublishedPosts(slug)} categories={listPostCategories()} activeCategory={category} />
  );
}
