"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { ORDER_STATUSES, LEAD_STATUSES, USER_ROLES } from "@/server/db/schema";
import { changeOrderStatus, saveAdminNote, setQuotedPrice } from "@/server/admin/orders-admin";
import { updateLead } from "@/server/admin/queries";
import { parseFields } from "@/server/admin/resource-store";
import { formToSetting, getSettingsForm } from "@/server/admin/settings-forms";
import { logger } from "@/server/logger";
import { OrderError } from "@/server/orders";
import { reconcilePendingPayments } from "@/server/payments/service";
import { assertAdmin } from "@/server/session";
import { getSetting, saveSetting, type SettingKey, type SettingValue } from "@/server/settings";
import { createUser, EmailTakenError, findUserByEmail, listUsers, setUserRole } from "@/server/users";
import { emailSchema, nameSchema, passwordSchema } from "@/lib/validation";
import { formText } from "@/lib/action-state";
import type { AdminFormState } from "./admin-resources";

const MAX_NOTE = 4000;
const MAX_QUOTE = 10_000_000_000;

const orderPath = (orderId: number) => `/admin/orders/${orderId}`;

export async function changeOrderStatusAction(orderId: number, formData: FormData): Promise<void> {
  const admin = await assertAdmin();
  const parsed = z.enum(ORDER_STATUSES).safeParse(formText(formData, "status"));
  if (!parsed.success) redirect(`${orderPath(orderId)}?err=invalid_input`);
  const note = formText(formData, "note").trim().slice(0, MAX_NOTE);
  try {
    changeOrderStatus(orderId, parsed.data, `admin:${admin.id}`, note);
  } catch (error) {
    if (!(error instanceof OrderError)) throw error;
    redirect(`${orderPath(orderId)}?err=invalid_transition`);
  }
  logger.info("admin.order_status", { orderId, to: parsed.data, adminId: admin.id });
  redirect(`${orderPath(orderId)}?ok=status`);
}

export async function quoteOrderAction(orderId: number, formData: FormData): Promise<void> {
  const admin = await assertAdmin();
  const digits = formText(formData, "quotedPrice").replace(/[.\s,đ]/g, "");
  const price = /^\d{1,11}$/.test(digits) ? Number(digits) : 0;
  if (price <= 0 || price > MAX_QUOTE) redirect(`${orderPath(orderId)}?err=invalid_price`);
  let isEmailed = false;
  try {
    ({ isEmailed } = await setQuotedPrice(orderId, price, `admin:${admin.id}`));
  } catch (error) {
    if (!(error instanceof OrderError)) throw error;
    redirect(`${orderPath(orderId)}?err=invalid_transition`);
  }
  logger.info("admin.order_quoted", { orderId, price, adminId: admin.id, isEmailed });
  redirect(`${orderPath(orderId)}?ok=${isEmailed ? "quoted" : "quoted_no_mail"}`);
}

export async function saveOrderNoteAction(orderId: number, formData: FormData): Promise<void> {
  await assertAdmin();
  saveAdminNote(orderId, formText(formData, "adminNote").trim().slice(0, MAX_NOTE));
  redirect(`${orderPath(orderId)}?ok=note`);
}

export async function updateLeadAction(leadId: number, formData: FormData): Promise<void> {
  await assertAdmin();
  const status = z.enum(LEAD_STATUSES).safeParse(formText(formData, "status"));
  if (!status.success) redirect("/admin/leads?err=invalid_input");
  updateLead(leadId, status.data, formText(formData, "note").trim().slice(0, MAX_NOTE));
  redirect(`/admin/leads?ok=saved#lead-${leadId}`);
}

export async function reconcileNowAction(): Promise<void> {
  const admin = await assertAdmin();
  const summary = await reconcilePendingPayments();
  logger.info("admin.reconcile", { adminId: admin.id, ...summary });
  redirect("/admin/payments?ok=reconciled");
}

export async function setUserRoleAction(userId: number, formData: FormData): Promise<void> {
  const admin = await assertAdmin();
  const role = z.enum(USER_ROLES).safeParse(formText(formData, "role"));
  if (!role.success) redirect("/admin/accounts?err=invalid_input");
  if (role.data !== "admin") {
    if (userId === admin.id) redirect("/admin/accounts?err=self_demote");
    if (listUsers("admin").length <= 1) redirect("/admin/accounts?err=last_admin");
  }
  setUserRole(userId, role.data);
  logger.info("admin.role_changed", { userId, role: role.data, adminId: admin.id });
  redirect("/admin/accounts?ok=role");
}

const newAdminSchema = z.object({ name: nameSchema, email: emailSchema, password: passwordSchema });

/** Promotes an existing account by email, or creates a new admin account. */
export async function addAdminAction(formData: FormData): Promise<void> {
  const admin = await assertAdmin();
  const email = formText(formData, "email");
  const existing = emailSchema.safeParse(email).success ? findUserByEmail(email) : null;
  if (existing) {
    setUserRole(existing.id, "admin");
    logger.info("admin.role_changed", { userId: existing.id, role: "admin", adminId: admin.id });
    redirect("/admin/accounts?ok=role");
  }
  const parsed = newAdminSchema.safeParse({ name: formText(formData, "name"), email, password: formText(formData, "password") });
  if (!parsed.success) redirect("/admin/accounts?err=invalid_input");
  try {
    const created = await createUser({ ...parsed.data, role: "admin" });
    logger.info("admin.account_created", { userId: created.id, adminId: admin.id });
  } catch (error) {
    if (!(error instanceof EmailTakenError)) throw error;
    redirect("/admin/accounts?err=email_taken");
  }
  redirect("/admin/accounts?ok=created");
}

/** Maps a zod path like ["address", "vi"] back to the flat form field "addressVi". */
function settingFieldName(path: readonly PropertyKey[]): string {
  const [name, locale] = path.map(String);
  return locale === "vi" || locale === "en" ? `${name}${locale === "vi" ? "Vi" : "En"}` : name;
}

function echoSettings(formData: FormData, names: readonly string[]): Record<string, string> {
  return Object.fromEntries(names.map((name) => [name, formText(formData, name)]));
}

export async function saveSettingsAction(key: SettingKey, _previous: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const admin = await assertAdmin();
  const form = getSettingsForm(key);
  if (!form) return { status: "error", error: "Không có nhóm cài đặt này." };
  const values = echoSettings(formData, form.fields.map((field) => field.name));
  const parsed = parseFields(form.fields, formData);
  if (Object.keys(parsed.errors).length > 0) {
    return { status: "error", error: "Kiểm tra lại các ô báo lỗi.", fieldErrors: parsed.errors, values };
  }
  const next = formToSetting(getSetting(key), parsed.values);
  try {
    saveSetting(key, next as SettingValue<typeof key>);
  } catch (error) {
    if (!(error instanceof z.ZodError)) throw error;
    const fieldErrors = Object.fromEntries(error.issues.map((issue) => [settingFieldName(issue.path), "Giá trị chưa hợp lệ."]));
    return { status: "error", error: "Kiểm tra lại các ô báo lỗi.", fieldErrors, values };
  }
  logger.info("admin.settings_saved", { key, adminId: admin.id });
  redirect(`/admin/settings?ok=saved#${key}`);
}
