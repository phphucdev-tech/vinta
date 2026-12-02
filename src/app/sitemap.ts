import type { MetadataRoute } from "next";
import { LOCALES } from "@/i18n/routing";
import { localePath } from "@/lib/seo";
import { getEnv } from "@/server/env";
import { listActiveServices } from "@/server/catalog";
import { listPostCategories, listPublishedPosts } from "@/server/content";
import { getSetting, POLICY_SLUGS } from "@/server/settings";

export const dynamic = "force-dynamic";

const STATIC_PATHS = ["/", "/services", "/pricing", "/process", "/projects", "/about", "/blog", "/faq", "/contact"] as const;
const SITEMAP_POST_LIMIT = 500;

interface SitemapPath {
  path: string;
  lastModified?: Date;
}

function entriesFor(baseUrl: string, { path, lastModified }: SitemapPath): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(LOCALES.map((locale) => [locale, `${baseUrl}${localePath(locale, path)}`]));
  return LOCALES.map((locale) => ({
    url: `${baseUrl}${localePath(locale, path)}`,
    lastModified,
    alternates: { languages },
  }));
}

function policyPaths(): SitemapPath[] {
  const policies = getSetting("policies");
  return POLICY_SLUGS.filter((slug) => policies[slug].vi.trim().length > 0).map((slug) => ({ path: `/policies/${slug}` }));
}

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getEnv().SITE_URL.replace(/\/$/, "");
  const paths: SitemapPath[] = [
    ...STATIC_PATHS.map((path) => ({ path })),
    ...listActiveServices().map((service) => ({ path: `/services/${service.slug}`, lastModified: service.updatedAt })),
    ...listPostCategories().map((category) => ({ path: `/blog/category/${category.slug}` })),
    ...listPublishedPosts(undefined, SITEMAP_POST_LIMIT).map((post) => ({ path: `/blog/${post.slug}`, lastModified: post.updatedAt })),
    ...policyPaths(),
  ];
  return paths.flatMap((entry) => entriesFor(baseUrl, entry));
}
