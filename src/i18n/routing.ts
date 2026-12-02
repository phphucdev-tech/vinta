import { defineRouting } from "next-intl/routing";

export const LOCALES = ["vi", "en"] as const;
export type AppLocale = (typeof LOCALES)[number];

export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: "vi",
  // Vietnamese lives at "/", English at "/en/...".
  localePrefix: "as-needed",
  localeDetection: false,
});

export function isAppLocale(value: string): value is AppLocale {
  return (LOCALES as readonly string[]).includes(value);
}
