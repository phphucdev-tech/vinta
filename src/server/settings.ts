import "server-only";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/server/db/client";
import { settings } from "@/server/db/schema";
import { DEFAULT_DEPOSIT_PERCENT } from "@/lib/pricing";

const localizedText = z.object({ vi: z.string(), en: z.string() });

export const contactSettingsSchema = z.object({
  companyName: z.string().max(200),
  phone: z.string().max(40),
  email: z.string().email().max(200),
  zalo: z.string().max(200),
  facebook: z.string().max(300),
  address: localizedText,
  hours: localizedText,
  taxCode: z.string().max(40),
});

export const aboutSettingsSchema = z.object({
  story: localizedText,
  mission: localizedText,
});

export const paymentSettingsSchema = z.object({
  defaultDepositPercent: z.number().int().min(0).max(100),
});

export const POLICY_SLUGS = ["privacy", "terms", "refund"] as const;
export type PolicySlug = (typeof POLICY_SLUGS)[number];

/** Markdown bodies per policy and locale; editable in admin. */
export const policySettingsSchema = z.object({
  privacy: localizedText,
  terms: localizedText,
  refund: localizedText,
  updatedOn: z.string().max(20),
});

const settingSchemas = {
  contact: contactSettingsSchema,
  about: aboutSettingsSchema,
  payment: paymentSettingsSchema,
  policies: policySettingsSchema,
} as const;

export type SettingKey = keyof typeof settingSchemas;
export type SettingValue<K extends SettingKey> = z.infer<(typeof settingSchemas)[K]>;

export const SETTING_DEFAULTS: { [K in SettingKey]: SettingValue<K> } = {
  contact: {
    companyName: "VINTA – Việt Nam Tự động hóa",
    phone: "0900 000 000",
    email: "hello@vinta.store",
    zalo: "https://zalo.me/0900000000",
    facebook: "https://facebook.com/vinta.store",
    address: { vi: "Quận 1, TP. Hồ Chí Minh", en: "District 1, Ho Chi Minh City" },
    hours: { vi: "Thứ 2 – Thứ 7, 8:30 – 18:00", en: "Mon – Sat, 8:30 – 18:00" },
    taxCode: "",
  },
  about: {
    story: {
      vi: "VINTA bắt đầu từ những lần ngồi cạnh chủ shop, thấy họ chép đơn từ Messenger sang sổ, trả lời cùng một câu hỏi hàng chục lần mỗi ngày. Chúng tôi làm công cụ để những việc lặp lại đó tự chạy.",
      en: "VINTA started next to shop owners copying orders from Messenger into notebooks and answering the same question dozens of times a day. We build tools so that repeated work runs on its own.",
    },
    mission: {
      vi: "Đưa tự động hóa và AI tới cá nhân, hộ kinh doanh, doanh nghiệp nhỏ với mức giá rõ ràng và người hướng dẫn tận nơi.",
      en: "Bring automation and AI to individuals, household businesses and small companies, with clear pricing and a person who walks you through it.",
    },
  },
  payment: { defaultDepositPercent: DEFAULT_DEPOSIT_PERCENT },
  policies: {
    privacy: { vi: "", en: "" },
    terms: { vi: "", en: "" },
    refund: { vi: "", en: "" },
    updatedOn: "",
  },
};

export function getSetting<K extends SettingKey>(key: K): SettingValue<K> {
  const row = getDb().select().from(settings).where(eq(settings.key, key)).get();
  if (!row) return SETTING_DEFAULTS[key];
  try {
    const parsed = settingSchemas[key].safeParse(JSON.parse(row.value));
    return parsed.success ? (parsed.data as SettingValue<K>) : SETTING_DEFAULTS[key];
  } catch {
    // A hand-edited, malformed row must not take the site down; defaults keep pages rendering.
    return SETTING_DEFAULTS[key];
  }
}

export function saveSetting<K extends SettingKey>(key: K, value: SettingValue<K>): void {
  const validated = settingSchemas[key].parse(value);
  const json = JSON.stringify(validated);
  getDb()
    .insert(settings)
    .values({ key, value: json })
    .onConflictDoUpdate({ target: settings.key, set: { value: json, updatedAt: sql`(unixepoch() * 1000)` } })
    .run();
}
