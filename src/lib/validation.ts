import { z } from "zod";

/** Error messages are i18n keys under the "errors" namespace, resolved in the UI. */
const PHONE_PATTERN = /^(?:\+?84|0)(?:3|5|7|8|9)\d{8}$/;
const TAX_CODE_PATTERN = /^(?:\d{10}(?:-?\d{3})?|\d{12})$/;

export function normalizePhone(input: string): string {
  return input.replace(/[\s.()-]/g, "");
}

export function normalizeEmail(input: string): string {
  return input.trim().toLowerCase();
}

const trimmed = (max: number) => z.string().trim().max(max, "too_long");
const optionalTrimmed = (max: number) =>
  z
    .string()
    .trim()
    .max(max, "too_long")
    .optional()
    .transform((value) => (value ? value : undefined));

export const nameSchema = trimmed(120).min(2, "name_required");
export const phoneSchema = z
  .string()
  .transform(normalizePhone)
  .pipe(z.string().regex(PHONE_PATTERN, "phone_invalid"));
export const emailSchema = z
  .string()
  .transform(normalizeEmail)
  .pipe(z.string().email("email_invalid").max(200, "too_long"));

const checkbox = z
  .union([z.boolean(), z.literal("on"), z.literal("true"), z.literal("false"), z.literal("")])
  .optional()
  .transform((value) => value === true || value === "on" || value === "true");

const selectionValue = z.union([z.string().max(60), z.number().int().min(0).max(100000), z.boolean()]);

export const orderInputSchema = z
  .object({
    serviceSlug: z.string().trim().regex(/^[a-z0-9-]{2,80}$/, "service_invalid"),
    selections: z.record(z.string().regex(/^[a-z0-9_-]{1,40}$/), selectionValue).default({}),
    name: nameSchema,
    phone: phoneSchema,
    email: emailSchema,
    company: optionalTrimmed(200),
    requirements: trimmed(3000).default(""),
    needsInvoice: checkbox,
    invoiceCompany: optionalTrimmed(200),
    invoiceTaxCode: optionalTrimmed(20),
    invoiceAddress: optionalTrimmed(300),
    invoiceEmail: optionalTrimmed(200),
    acceptTerms: checkbox.refine((value) => value, "terms_required"),
    locale: z.enum(["vi", "en"]).default("vi"),
  })
  .superRefine((value, ctx) => {
    if (!value.needsInvoice) return;
    if (!value.invoiceCompany) ctx.addIssue({ code: "custom", path: ["invoiceCompany"], message: "invoice_company_required" });
    if (!value.invoiceTaxCode || !TAX_CODE_PATTERN.test(value.invoiceTaxCode)) {
      ctx.addIssue({ code: "custom", path: ["invoiceTaxCode"], message: "tax_code_invalid" });
    }
    if (!value.invoiceAddress) ctx.addIssue({ code: "custom", path: ["invoiceAddress"], message: "invoice_address_required" });
    if (!value.invoiceEmail || !z.string().email().safeParse(value.invoiceEmail).success) {
      ctx.addIssue({ code: "custom", path: ["invoiceEmail"], message: "email_invalid" });
    }
  });

export type OrderInput = z.infer<typeof orderInputSchema>;

export const leadInputSchema = z.object({
  name: nameSchema,
  phone: phoneSchema,
  email: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? normalizeEmail(value) : undefined))
    .pipe(z.string().email("email_invalid").optional()),
  company: optionalTrimmed(200),
  topic: optionalTrimmed(80),
  message: trimmed(3000).min(5, "message_required"),
  locale: z.enum(["vi", "en"]).default("vi"),
});

export type LeadInput = z.infer<typeof leadInputSchema>;

export const lookupInputSchema = z.object({
  code: z
    .string()
    .transform((value) => value.trim().toUpperCase().replace(/\s+/g, ""))
    .pipe(z.string().regex(/^VT-\d{6}-[2-9A-HJ-NP-Z]{4}$/, "order_code_invalid")),
  contact: z.string().trim().min(5, "contact_required").max(200, "too_long"),
});

export const passwordSchema = z.string().min(8, "password_too_short").max(128, "too_long");

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: z
    .string()
    .optional()
    .transform((value) => (value ? normalizePhone(value) : undefined))
    .pipe(z.string().regex(PHONE_PATTERN, "phone_invalid").optional()),
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "password_required").max(128, "too_long"),
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{32,128}$/, "token_invalid"),
  password: passwordSchema,
});

/** Flattens zod issues to `{ field: errorKey }` for form rendering. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "form");
    if (!result[field]) result[field] = issue.message;
  }
  return result;
}
