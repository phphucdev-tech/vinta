const formatters = new Map<string, Intl.NumberFormat>();

function formatterFor(locale: string): Intl.NumberFormat {
  const existing = formatters.get(locale);
  if (existing) return existing;
  const created = new Intl.NumberFormat(locale === "en" ? "en-US" : "vi-VN", { maximumFractionDigits: 0 });
  formatters.set(locale, created);
  return created;
}

/** "1.500.000 đ" in Vietnamese, "1,500,000 VND" in English. */
export function formatVnd(amount: number, locale: string): string {
  const digits = formatterFor(locale).format(amount);
  return locale === "en" ? `${digits} VND` : `${digits} đ`;
}
