import "server-only";
import type { FieldSpec, RowValues } from "./resources";
import type { SettingKey } from "@/server/settings";

export interface SettingsForm {
  key: SettingKey;
  title: string;
  description: string;
  fields: FieldSpec[];
}

const LONG = 20000;

const bilingual = (name: string, label: string, type: FieldSpec["type"] = "text", required = true): FieldSpec[] => [
  { name: `${name}Vi`, label: `${label} (VI)`, type, required, max: type === "text" ? 300 : LONG, wide: type !== "text" },
  { name: `${name}En`, label: `${label} (EN)`, type, required, max: type === "text" ? 300 : LONG, wide: type !== "text" },
];

export const SETTINGS_FORMS: readonly SettingsForm[] = [
  {
    key: "contact",
    title: "Thông tin liên hệ",
    description: "Hiện ở chân trang, trang Liên hệ và email gửi khách.",
    fields: [
      { name: "companyName", label: "Tên hiển thị", type: "text", required: true, max: 200 },
      { name: "phone", label: "Số điện thoại", type: "text", required: true, max: 40 },
      { name: "email", label: "Email", type: "text", required: true, max: 200 },
      { name: "taxCode", label: "Mã số thuế", type: "text", max: 40 },
      { name: "zalo", label: "Đường dẫn Zalo", type: "text", max: 200, hint: "Dạng https://zalo.me/..." },
      { name: "facebook", label: "Đường dẫn Facebook", type: "text", max: 300 },
      ...bilingual("address", "Địa chỉ"),
      ...bilingual("hours", "Giờ làm việc"),
    ],
  },
  {
    key: "about",
    title: "Trang Giới thiệu",
    description: "Hai đoạn văn đầu trang Giới thiệu.",
    fields: [...bilingual("story", "Câu chuyện", "textarea"), ...bilingual("mission", "Sứ mệnh", "textarea")],
  },
  {
    key: "payment",
    title: "Thanh toán",
    description: "Mức cọc dùng cho mọi dịch vụ không đặt cọc riêng.",
    fields: [{ name: "defaultDepositPercent", label: "Cọc mặc định (%)", type: "number", required: true, min: 0, max: 100 }],
  },
  {
    key: "policies",
    title: "Chính sách",
    description: "Nội dung Markdown của ba trang chính sách. Để trống thì trang đó báo đang cập nhật.",
    fields: [
      { name: "updatedOn", label: "Ngày cập nhật", type: "text", max: 20, hint: "Hiện dưới tiêu đề, ví dụ 02/12/2026." },
      ...bilingual("privacy", "Bảo mật", "markdown", false),
      ...bilingual("terms", "Điều khoản", "markdown", false),
      ...bilingual("refund", "Đổi trả & hoàn tiền", "markdown", false),
    ],
  },
];

export function getSettingsForm(key: string): SettingsForm | null {
  return SETTINGS_FORMS.find((form) => form.key === key) ?? null;
}

type LocalizedPair = { vi: string; en: string };
export type SettingShape = Record<string, string | number | LocalizedPair>;

function isLocalized(value: unknown): value is LocalizedPair {
  return typeof value === "object" && value !== null && "vi" in value && "en" in value;
}

/** Flattens { address: { vi, en } } into addressVi / addressEn for the form. */
export function settingToForm(setting: SettingShape): Record<string, string> {
  return Object.fromEntries(
    Object.entries(setting).flatMap(([name, value]) =>
      isLocalized(value) ? [[`${name}Vi`, value.vi], [`${name}En`, value.en]] : [[name, String(value)]],
    ),
  );
}

/** Rebuilds the nested setting object from flat form values, using the current setting as the shape. */
export function formToSetting(shape: SettingShape, values: RowValues): SettingShape {
  return Object.fromEntries(
    Object.entries(shape).map(([name, current]) => {
      if (isLocalized(current)) return [name, { vi: String(values[`${name}Vi`] ?? ""), en: String(values[`${name}En`] ?? "") }];
      const value = values[name];
      return [name, typeof current === "number" ? Number(value) : String(value ?? "")];
    }),
  );
}
