import "server-only";
import { asc, desc, type SQL } from "drizzle-orm";
import type { SQLiteColumn, SQLiteTable } from "drizzle-orm/sqlite-core";
import { getDb } from "@/server/db/client";
import {
  faqs,
  OPTION_KINDS,
  optionChoices,
  postCategories,
  posts,
  projects,
  SERVICE_CATEGORIES,
  serviceOptions,
  services,
  teamMembers,
} from "@/server/db/schema";

export type FieldType = "text" | "slug" | "textarea" | "markdown" | "number" | "checkbox" | "image" | "select" | "date";

export interface SelectOption {
  value: string;
  label: string;
}

export interface FieldSpec {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  /** Max characters for text, upper bound for numbers. */
  max?: number;
  min?: number;
  hint?: string;
  /** Spans both columns of the form grid. */
  wide?: boolean;
  options?: () => SelectOption[];
  /** Empty number fields store null instead of 0. */
  nullable?: boolean;
}

export type FormValue = string | number | boolean | Date | null;
export type RowValues = Record<string, FormValue>;

export interface ResourceSpec {
  key: string;
  title: string;
  singular: string;
  table: SQLiteTable;
  idColumn: SQLiteColumn;
  orderBy: (SQLiteColumn | SQL)[];
  fields: FieldSpec[];
  /** Field names shown as list columns; the first one links to the edit page. */
  listColumns: string[];
  /** Child rows are edited on their own page and listed under the parent. */
  parent?: { resource: string; column: SQLiteColumn; field: string };
  children?: { resource: string; column: SQLiteColumn; title: string }[];
  canDelete: boolean;
  /** Returns a Vietnamese error message, or null when the row is consistent. */
  validate?: (values: RowValues) => string | null;
  /** Fills derived columns before insert/update. */
  prepare?: (values: RowValues) => RowValues;
  publicPath?: (values: RowValues) => string | null;
}

const LONG_TEXT = 20000;
const SHORT_TEXT = 300;
const MAX_PRICE = 10_000_000_000;

const yesNo = (name: string, label = "Đang hiển thị"): FieldSpec => ({ name, label, type: "checkbox" });
const sortField: FieldSpec = { name: "sortOrder", label: "Thứ tự", type: "number", min: -9999, max: 9999, hint: "Số nhỏ đứng trước." };
const pair = (name: string, label: string, type: FieldType = "text", required = true): FieldSpec[] => {
  const isLong = type !== "text";
  return [
    { name: `${name}Vi`, label: `${label} (VI)`, type, required, max: isLong ? LONG_TEXT : SHORT_TEXT, wide: isLong },
    { name: `${name}En`, label: `${label} (EN)`, type, required, max: isLong ? LONG_TEXT : SHORT_TEXT, wide: isLong },
  ];
};

function postCategoryOptions(): SelectOption[] {
  const rows = getDb().select().from(postCategories).orderBy(asc(postCategories.sortOrder)).all();
  return [{ value: "", label: "Không có chuyên mục" }, ...rows.map((row) => ({ value: String(row.id), label: row.nameVi }))];
}

const CATEGORY_LABELS: Record<(typeof SERVICE_CATEGORIES)[number], string> = {
  ai: "AI",
  operations: "Vận hành",
  infrastructure: "Hạ tầng",
};

const KIND_LABELS: Record<(typeof OPTION_KINDS)[number], string> = {
  tier: "Gói (chọn 1)",
  quantity: "Số lượng",
  addon: "Bật/tắt thêm",
};

const servicesSpec: ResourceSpec = {
  key: "services",
  title: "Dịch vụ",
  singular: "dịch vụ",
  table: services,
  idColumn: services.id,
  orderBy: [services.sortOrder, services.id],
  listColumns: ["nameVi", "category", "basePrice", "isActive"],
  canDelete: false,
  fields: [
    ...pair("name", "Tên"),
    { name: "slug", label: "Đường dẫn", type: "slug", required: true, max: 80 },
    {
      name: "category",
      label: "Nhóm",
      type: "select",
      required: true,
      options: () => SERVICE_CATEGORIES.map((value) => ({ value, label: CATEGORY_LABELS[value] })),
    },
    { name: "basePrice", label: "Giá gốc (đ)", type: "number", nullable: true, min: 0, max: MAX_PRICE, hint: "Để trống nếu báo giá sau khảo sát." },
    { name: "depositPercent", label: "Cọc riêng (%)", type: "number", nullable: true, min: 0, max: 100, hint: "Để trống để dùng mức cọc mặc định ở trang Nội dung chung." },
    { name: "requiresFullPayment", label: "Thanh toán 100% trước (tên miền, VPS, SSL)", type: "checkbox" },
    ...pair("unit", "Đơn vị tính"),
    ...pair("summary", "Mô tả ngắn", "textarea"),
    ...pair("body", "Nội dung chi tiết (Markdown)", "markdown", false),
    ...pair("delivery", "Thời gian bàn giao", "text", false),
    { name: "icon", label: "Biểu tượng", type: "text", max: 40, hint: "Tên biểu tượng nội bộ, mặc định loop." },
    sortField,
    yesNo("isActive"),
  ],
  children: [{ resource: "service-options", column: serviceOptions.serviceId, title: "Tùy chọn giá" }],
  prepare: (values) => ({ ...values, updatedAt: new Date() }),
  publicPath: (values) => `/services/${String(values.slug)}`,
};

const serviceOptionsSpec: ResourceSpec = {
  key: "service-options",
  title: "Tùy chọn giá",
  singular: "tùy chọn",
  table: serviceOptions,
  idColumn: serviceOptions.id,
  orderBy: [serviceOptions.sortOrder, serviceOptions.id],
  listColumns: ["labelVi", "kind", "unitPrice", "sortOrder"],
  canDelete: true,
  parent: { resource: "services", column: serviceOptions.serviceId, field: "serviceId" },
  fields: [
    {
      name: "kind",
      label: "Loại",
      type: "select",
      required: true,
      options: () => OPTION_KINDS.map((value) => ({ value, label: KIND_LABELS[value] })),
    },
    { name: "key", label: "Mã", type: "slug", required: true, max: 40, hint: "Lưu trong đơn hàng, không nên đổi khi đã có đơn." },
    ...pair("label", "Nhãn"),
    ...pair("help", "Giải thích", "text", false),
    {
      name: "unitPrice",
      label: "Đơn giá (đ)",
      type: "number",
      min: 0,
      max: MAX_PRICE,
      hint: "Số lượng: giá mỗi đơn vị vượt mức có sẵn. Bật/tắt: giá cộng thêm. Gói: để 0, giá nằm ở từng lựa chọn.",
    },
    { name: "included", label: "Số lượng có sẵn", type: "number", min: 0, max: 100000 },
    { name: "minQty", label: "Tối thiểu", type: "number", min: 0, max: 100000 },
    { name: "maxQty", label: "Tối đa", type: "number", min: 0, max: 100000 },
    sortField,
  ],
  children: [{ resource: "option-choices", column: optionChoices.optionId, title: "Lựa chọn trong gói" }],
  validate: (values) =>
    values.kind === "quantity" && Number(values.maxQty) < Number(values.minQty) ? "Số lượng tối đa phải lớn hơn hoặc bằng tối thiểu." : null,
};

const optionChoicesSpec: ResourceSpec = {
  key: "option-choices",
  title: "Lựa chọn",
  singular: "lựa chọn",
  table: optionChoices,
  idColumn: optionChoices.id,
  orderBy: [optionChoices.sortOrder, optionChoices.id],
  listColumns: ["labelVi", "priceDelta", "sortOrder"],
  canDelete: true,
  parent: { resource: "service-options", column: optionChoices.optionId, field: "optionId" },
  fields: [
    { name: "key", label: "Mã", type: "slug", required: true, max: 40 },
    ...pair("label", "Nhãn"),
    { name: "priceDelta", label: "Cộng thêm vào giá gốc (đ)", type: "number", min: 0, max: MAX_PRICE },
    sortField,
  ],
};

const postsSpec: ResourceSpec = {
  key: "posts",
  title: "Bài viết",
  singular: "bài viết",
  table: posts,
  idColumn: posts.id,
  orderBy: [desc(posts.createdAt)],
  listColumns: ["titleVi", "isPublished", "publishedAt"],
  canDelete: true,
  fields: [
    ...pair("title", "Tiêu đề"),
    { name: "slug", label: "Đường dẫn", type: "slug", required: true, max: 120 },
    { name: "categoryId", label: "Chuyên mục", type: "select", nullable: true, options: postCategoryOptions },
    { name: "coverUrl", label: "Ảnh bìa", type: "image", max: 500, wide: true },
    ...pair("excerpt", "Tóm tắt", "textarea", false),
    ...pair("body", "Nội dung (Markdown)", "markdown", false),
    { name: "publishedAt", label: "Ngày đăng", type: "date", hint: "Để trống thì lấy ngày bấm xuất bản." },
    yesNo("isPublished", "Xuất bản"),
  ],
  prepare: (values) => ({
    ...values,
    publishedAt: values.isPublished && !values.publishedAt ? new Date() : values.publishedAt,
    updatedAt: new Date(),
  }),
  publicPath: (values) => (values.isPublished ? `/blog/${String(values.slug)}` : null),
};

const postCategoriesSpec: ResourceSpec = {
  key: "post-categories",
  title: "Chuyên mục blog",
  singular: "chuyên mục",
  table: postCategories,
  idColumn: postCategories.id,
  orderBy: [postCategories.sortOrder, postCategories.id],
  listColumns: ["nameVi", "slug", "sortOrder"],
  canDelete: true,
  fields: [...pair("name", "Tên"), { name: "slug", label: "Đường dẫn", type: "slug", required: true, max: 80 }, sortField],
};

const faqsSpec: ResourceSpec = {
  key: "faqs",
  title: "Câu hỏi thường gặp",
  singular: "câu hỏi",
  table: faqs,
  idColumn: faqs.id,
  orderBy: [faqs.sortOrder, faqs.id],
  listColumns: ["questionVi", "groupKey", "isActive"],
  canDelete: true,
  fields: [
    ...pair("question", "Câu hỏi"),
    ...pair("answer", "Trả lời (Markdown)", "markdown"),
    { name: "groupKey", label: "Nhóm", type: "slug", required: true, max: 40, hint: "Các nhóm đang dùng: general, payment, warranty." },
    sortField,
    yesNo("isActive"),
  ],
};

const projectsSpec: ResourceSpec = {
  key: "projects",
  title: "Dự án",
  singular: "dự án",
  table: projects,
  idColumn: projects.id,
  orderBy: [projects.sortOrder, projects.id],
  listColumns: ["titleVi", "clientVi", "isActive"],
  canDelete: true,
  fields: [
    ...pair("title", "Tên dự án"),
    { name: "slug", label: "Mã", type: "slug", required: true, max: 80 },
    ...pair("client", "Khách hàng"),
    ...pair("summary", "Mô tả", "textarea"),
    ...pair("result", "Kết quả", "textarea", false),
    { name: "tags", label: "Thẻ", type: "text", max: SHORT_TEXT, hint: "Cách nhau bằng dấu phẩy." },
    { name: "imageUrl", label: "Ảnh", type: "image", max: 500, wide: true },
    sortField,
    yesNo("isActive"),
  ],
};

const teamSpec: ResourceSpec = {
  key: "team",
  title: "Đội ngũ",
  singular: "thành viên",
  table: teamMembers,
  idColumn: teamMembers.id,
  orderBy: [teamMembers.sortOrder, teamMembers.id],
  listColumns: ["name", "roleVi", "isActive"],
  canDelete: true,
  fields: [
    { name: "name", label: "Họ tên", type: "text", required: true, max: 120 },
    ...pair("role", "Vai trò"),
    ...pair("bio", "Giới thiệu", "textarea", false),
    { name: "avatarUrl", label: "Ảnh đại diện", type: "image", max: 500, wide: true },
    sortField,
    yesNo("isActive"),
  ],
};

const RESOURCES: readonly ResourceSpec[] = [
  servicesSpec,
  serviceOptionsSpec,
  optionChoicesSpec,
  postsSpec,
  postCategoriesSpec,
  faqsSpec,
  projectsSpec,
  teamSpec,
];

export function getResource(key: string): ResourceSpec | null {
  return RESOURCES.find((resource) => resource.key === key) ?? null;
}

export function fieldLabel(resource: ResourceSpec, name: string): string {
  return resource.fields.find((field) => field.name === name)?.label ?? name;
}
