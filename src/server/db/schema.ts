import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const createdAt = () =>
  integer("created_at", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`);
const updatedAt = () =>
  integer("updated_at", { mode: "timestamp_ms" }).notNull().default(sql`(unixepoch() * 1000)`);

export const USER_ROLES = ["customer", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const users = sqliteTable(
  "users",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    email: text("email").notNull(),
    name: text("name").notNull(),
    phone: text("phone"),
    passwordHash: text("password_hash").notNull(),
    role: text("role", { enum: USER_ROLES }).notNull().default("customer"),
    locale: text("locale").notNull().default("vi"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("users_email_uq").on(t.email)],
);

export const passwordResetTokens = sqliteTable(
  "password_reset_tokens",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    usedAt: integer("used_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("prt_token_uq").on(t.tokenHash)],
);

export const SERVICE_CATEGORIES = ["ai", "operations", "infrastructure"] as const;
export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number];

export const services = sqliteTable(
  "services",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    slug: text("slug").notNull(),
    category: text("category", { enum: SERVICE_CATEGORIES }).notNull(),
    nameVi: text("name_vi").notNull(),
    nameEn: text("name_en").notNull(),
    summaryVi: text("summary_vi").notNull(),
    summaryEn: text("summary_en").notNull(),
    bodyVi: text("body_vi").notNull().default(""),
    bodyEn: text("body_en").notNull().default(""),
    /** Base price in VND; null means "quote after survey". */
    basePrice: integer("base_price"),
    unitVi: text("unit_vi").notNull().default("dự án"),
    unitEn: text("unit_en").notNull().default("project"),
    /** Deposit percent override; null falls back to the site default. */
    depositPercent: integer("deposit_percent"),
    /** Infrastructure items (domain, VPS, SSL) are paid in full upfront. */
    requiresFullPayment: integer("requires_full_payment", { mode: "boolean" }).notNull().default(false),
    deliveryVi: text("delivery_vi").notNull().default(""),
    deliveryEn: text("delivery_en").notNull().default(""),
    icon: text("icon").notNull().default("loop"),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("services_slug_uq").on(t.slug), index("services_active_sort_idx").on(t.isActive, t.sortOrder)],
);

export const OPTION_KINDS = ["tier", "quantity", "addon"] as const;
export type OptionKind = (typeof OPTION_KINDS)[number];

export const serviceOptions = sqliteTable(
  "service_options",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    serviceId: integer("service_id").notNull().references(() => services.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: OPTION_KINDS }).notNull(),
    key: text("key").notNull(),
    labelVi: text("label_vi").notNull(),
    labelEn: text("label_en").notNull(),
    helpVi: text("help_vi").notNull().default(""),
    helpEn: text("help_en").notNull().default(""),
    /** quantity: price per unit above `included`; addon: flat price. */
    unitPrice: integer("unit_price").notNull().default(0),
    included: integer("included").notNull().default(0),
    minQty: integer("min_qty").notNull().default(0),
    maxQty: integer("max_qty").notNull().default(0),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [uniqueIndex("service_options_key_uq").on(t.serviceId, t.key)],
);

export const optionChoices = sqliteTable(
  "option_choices",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    optionId: integer("option_id").notNull().references(() => serviceOptions.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    labelVi: text("label_vi").notNull(),
    labelEn: text("label_en").notNull(),
    /** Added on top of the service base price. */
    priceDelta: integer("price_delta").notNull().default(0),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [uniqueIndex("option_choices_key_uq").on(t.optionId, t.key)],
);

export const ORDER_STATUSES = [
  "new",
  "awaiting_deposit",
  "deposited",
  "quoted",
  "in_progress",
  "completed",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const orders = sqliteTable(
  "orders",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    code: text("code").notNull(),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    serviceId: integer("service_id").notNull().references(() => services.id),
    serviceName: text("service_name").notNull(),
    status: text("status", { enum: ORDER_STATUSES }).notNull().default("new"),
    locale: text("locale").notNull().default("vi"),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone").notNull(),
    customerEmail: text("customer_email").notNull(),
    company: text("company"),
    requirements: text("requirements").notNull().default(""),
    /** JSON snapshot of the selected options with resolved prices. */
    selections: text("selections").notNull().default("[]"),
    estimatedPrice: integer("estimated_price"),
    depositPercent: integer("deposit_percent").notNull(),
    depositAmount: integer("deposit_amount").notNull().default(0),
    quotedPrice: integer("quoted_price"),
    paidAmount: integer("paid_amount").notNull().default(0),
    needsInvoice: integer("needs_invoice", { mode: "boolean" }).notNull().default(false),
    invoiceCompany: text("invoice_company"),
    invoiceTaxCode: text("invoice_tax_code"),
    invoiceAddress: text("invoice_address"),
    invoiceEmail: text("invoice_email"),
    adminNote: text("admin_note").notNull().default(""),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("orders_code_uq").on(t.code),
    index("orders_status_created_idx").on(t.status, t.createdAt),
    index("orders_user_idx").on(t.userId),
    index("orders_email_idx").on(t.customerEmail),
  ],
);

export const orderEvents = sqliteTable(
  "order_events",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    fromStatus: text("from_status"),
    toStatus: text("to_status").notNull(),
    note: text("note").notNull().default(""),
    actor: text("actor").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("order_events_order_idx").on(t.orderId)],
);

export const PAYMENT_KINDS = ["deposit", "balance", "full"] as const;
export type PaymentKind = (typeof PAYMENT_KINDS)[number];
export const PAYMENT_STATUSES = ["pending", "paid", "cancelled", "expired", "failed"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const payments = sqliteTable(
  "payments",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    /** PayOS orderCode: unique positive integer per payment link. */
    payosOrderCode: integer("payos_order_code").notNull(),
    kind: text("kind", { enum: PAYMENT_KINDS }).notNull(),
    amount: integer("amount").notNull(),
    status: text("status", { enum: PAYMENT_STATUSES }).notNull().default("pending"),
    paymentLinkId: text("payment_link_id"),
    checkoutUrl: text("checkout_url"),
    reference: text("reference"),
    paidAt: integer("paid_at", { mode: "timestamp_ms" }),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }),
    lastCheckedAt: integer("last_checked_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("payments_payos_code_uq").on(t.payosOrderCode),
    index("payments_order_idx").on(t.orderId),
    index("payments_status_idx").on(t.status, t.createdAt),
  ],
);

export const webhookLogs = sqliteTable(
  "webhook_logs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    source: text("source").notNull(),
    payosOrderCode: integer("payos_order_code"),
    signatureValid: integer("signature_valid", { mode: "boolean" }).notNull(),
    outcome: text("outcome").notNull(),
    payload: text("payload").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("webhook_logs_created_idx").on(t.createdAt)],
);

export const LEAD_STATUSES = ["new", "contacted", "converted", "closed"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const leads = sqliteTable(
  "leads",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    company: text("company"),
    topic: text("topic"),
    message: text("message").notNull().default(""),
    locale: text("locale").notNull().default("vi"),
    status: text("status", { enum: LEAD_STATUSES }).notNull().default("new"),
    note: text("note").notNull().default(""),
    createdAt: createdAt(),
  },
  (t) => [index("leads_status_created_idx").on(t.status, t.createdAt)],
);

export const postCategories = sqliteTable(
  "post_categories",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    slug: text("slug").notNull(),
    nameVi: text("name_vi").notNull(),
    nameEn: text("name_en").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [uniqueIndex("post_categories_slug_uq").on(t.slug)],
);

export const posts = sqliteTable(
  "posts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    slug: text("slug").notNull(),
    categoryId: integer("category_id").references(() => postCategories.id, { onDelete: "set null" }),
    titleVi: text("title_vi").notNull(),
    titleEn: text("title_en").notNull(),
    excerptVi: text("excerpt_vi").notNull().default(""),
    excerptEn: text("excerpt_en").notNull().default(""),
    bodyVi: text("body_vi").notNull().default(""),
    bodyEn: text("body_en").notNull().default(""),
    coverUrl: text("cover_url"),
    isPublished: integer("is_published", { mode: "boolean" }).notNull().default(false),
    publishedAt: integer("published_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("posts_slug_uq").on(t.slug), index("posts_pub_idx").on(t.isPublished, t.publishedAt)],
);

export const faqs = sqliteTable(
  "faqs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    groupKey: text("group_key").notNull().default("general"),
    questionVi: text("question_vi").notNull(),
    questionEn: text("question_en").notNull(),
    answerVi: text("answer_vi").notNull(),
    answerEn: text("answer_en").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  },
  (t) => [index("faqs_active_sort_idx").on(t.isActive, t.sortOrder)],
);

export const projects = sqliteTable("projects", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  titleVi: text("title_vi").notNull(),
  titleEn: text("title_en").notNull(),
  clientVi: text("client_vi").notNull(),
  clientEn: text("client_en").notNull(),
  summaryVi: text("summary_vi").notNull(),
  summaryEn: text("summary_en").notNull(),
  resultVi: text("result_vi").notNull().default(""),
  resultEn: text("result_en").notNull().default(""),
  tags: text("tags").notNull().default(""),
  imageUrl: text("image_url"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
});

export const teamMembers = sqliteTable("team_members", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  roleVi: text("role_vi").notNull(),
  roleEn: text("role_en").notNull(),
  bioVi: text("bio_vi").notNull().default(""),
  bioEn: text("bio_en").notNull().default(""),
  avatarUrl: text("avatar_url"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
});

/** Free-form site settings (contact info, deposit default, about copy). Values are JSON. */
export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: updatedAt(),
});

/** Fixed-window rate limit counters shared by every request in the single app process. */
export const rateLimits = sqliteTable("rate_limits", {
  bucket: text("bucket").primaryKey(),
  count: integer("count").notNull(),
  resetAt: integer("reset_at").notNull(),
});

export type User = typeof users.$inferSelect;
export type Service = typeof services.$inferSelect;
export type ServiceOption = typeof serviceOptions.$inferSelect;
export type OptionChoice = typeof optionChoices.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type Lead = typeof leads.$inferSelect;
export type Post = typeof posts.$inferSelect;
export type PostCategory = typeof postCategories.$inferSelect;
export type Faq = typeof faqs.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type TeamMember = typeof teamMembers.$inferSelect;
