import type { Metadata } from "next";
import { LOCALES, type AppLocale } from "@/i18n/routing";

/** Public path for a locale under `localePrefix: "as-needed"`: Vietnamese at "/", English at "/en". */
export function localePath(locale: string, path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (locale !== "en") return normalized;
  return normalized === "/" ? "/en" : `/en${normalized}`;
}

interface PageMetaInput {
  locale: string;
  path: string;
  title: string;
  description?: string;
  /** Pages behind a login or carrying an order code stay out of search results. */
  noIndex?: boolean;
}

export function pageMetadata({ locale, path, title, description, noIndex = false }: PageMetaInput): Metadata {
  const languages = Object.fromEntries(LOCALES.map((code: AppLocale) => [code, localePath(code, path)]));
  return {
    title,
    description,
    alternates: {
      canonical: localePath(locale, path),
      languages: { ...languages, "x-default": localePath("vi", path) },
    },
    openGraph: {
      title,
      description,
      url: localePath(locale, path),
      locale: locale === "en" ? "en_US" : "vi_VN",
      siteName: "VINTA",
      type: "website",
    },
    robots: noIndex ? { index: false, follow: false } : undefined,
  };
}
