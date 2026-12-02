export type Locale = "vi" | "en";

/** Picks the field for the active locale, falling back to Vietnamese when the English copy is empty. */
export function pick(locale: string, vi: string, en: string): string {
  return locale === "en" && en.trim() ? en : vi;
}

export function pickLocalized(locale: string, value: { vi: string; en: string }): string {
  return pick(locale, value.vi, value.en);
}

const dateFormatters = new Map<string, Intl.DateTimeFormat>();

export function formatDate(value: Date | number, locale: string): string {
  const key = locale === "en" ? "en-GB" : "vi-VN";
  let formatter = dateFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(key, { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" });
    dateFormatters.set(key, formatter);
  }
  return formatter.format(value);
}

export function formatDateTime(value: Date | number, locale: string): string {
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(value);
}
