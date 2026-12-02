"use server";

import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { fieldErrors, lookupInputSchema, orderInputSchema } from "@/lib/validation";
import { echoValues, formText, HONEYPOT_FIELD, type ActionState } from "@/lib/action-state";
import { formatVnd } from "@/lib/money";
import { consumeRateLimit, RATE_LIMITS } from "@/server/rate-limit";
import { clientIp } from "@/server/request-meta";
import { getSessionUser } from "@/server/session";
import { createOrder, getOrderByCode, lookupOrder, OrderError } from "@/server/orders";
import { canAccessOrder, grantOrderAccess } from "@/server/order-access";
import { amountDue, startPayment } from "@/server/payments/service";
import { notifyAdmin } from "@/server/notify";
import { getEnv } from "@/server/env";
import { logger } from "@/server/logger";
import type { Order } from "@/server/db/schema";

const OPTION_PREFIX = "opt_";
const ORDER_FIELDS = [
  "serviceSlug",
  "name",
  "phone",
  "email",
  "company",
  "requirements",
  "needsInvoice",
  "invoiceCompany",
  "invoiceTaxCode",
  "invoiceAddress",
  "invoiceEmail",
  "acceptTerms",
] as const;

function readSelections(formData: FormData): Record<string, string> {
  const selections: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (key.startsWith(OPTION_PREFIX) && typeof value === "string") selections[key.slice(OPTION_PREFIX.length)] = value;
  }
  return selections;
}

async function announceNewOrder(order: Order): Promise<void> {
  try {
    const estimate = order.estimatedPrice === null ? "Báo giá sau khảo sát" : formatVnd(order.estimatedPrice, "vi");
    await notifyAdmin(`[VINTA] Đơn mới ${order.code}: ${order.serviceName}`, [
      `Khách: ${order.customerName} – ${order.customerPhone}`,
      `Email: ${order.customerEmail}`,
      `Giá mặt bằng: ${estimate}`,
      `Nhu cầu: ${order.requirements || "-"}`,
      `Xem: ${getEnv().SITE_URL}/admin/orders/${order.id}`,
    ]);
  } catch (error) {
    logger.error("order.notify_failed", { orderCode: order.code, error: error instanceof Error ? error.message : String(error) });
  }
}

/** Returns the checkout URL, or an error key when the link could not be created (the order itself is kept). */
async function checkoutFor(order: Order): Promise<{ url: string } | { error: string }> {
  try {
    const { checkoutUrl } = await startPayment(order);
    return { url: checkoutUrl };
  } catch (error) {
    if (error instanceof OrderError) return { error: error.code };
    logger.error("order.checkout_failed", { orderCode: order.code, error: error instanceof Error ? error.message : String(error) });
    return { error: "payment_unavailable" };
  }
}

export async function placeOrderAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  if (formText(formData, HONEYPOT_FIELD)) return { status: "error", error: "generic" };
  const values = echoValues(formData, ORDER_FIELDS);
  const ip = await clientIp();
  if (!consumeRateLimit(`order:${ip}`, RATE_LIMITS.order)) return { status: "error", error: "rate_limited", values };

  const raw = Object.fromEntries(ORDER_FIELDS.map((field) => [field, formText(formData, field)]));
  const parsed = orderInputSchema.safeParse({ ...raw, selections: readSelections(formData), locale: await getLocale() });
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values };

  let order: Order;
  try {
    const sessionUser = await getSessionUser();
    order = createOrder(parsed.data, sessionUser?.id ?? null);
  } catch (error) {
    if (error instanceof OrderError) return { status: "error", error: error.code, values };
    logger.error("order.create_failed", { error: error instanceof Error ? error.message : String(error) });
    return { status: "error", error: "generic", values };
  }
  logger.info("order.created", { orderCode: order.code });
  await announceNewOrder(order);

  if (!amountDue(order)) return { status: "success", result: { code: order.code } };
  const checkout = await checkoutFor(order);
  if ("error" in checkout) return { status: "error", error: checkout.error, result: { code: order.code } };
  redirect(checkout.url);
}

/** Guest lookup: code + email/phone grants a short-lived access cookie, then the detail page renders. */
export async function lookupOrderAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const values = echoValues(formData, ["code", "contact"]);
  const ip = await clientIp();
  if (!consumeRateLimit(`lookup:${ip}`, RATE_LIMITS.lookup)) return { status: "error", error: "rate_limited", values };

  const parsed = lookupInputSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values };
  const order = lookupOrder(parsed.data.code, parsed.data.contact);
  if (!order) return { status: "error", error: "lookup_not_found", values };

  await grantOrderAccess(order.code);
  const locale = await getLocale();
  redirect(`${locale === "en" ? "/en" : ""}/order-lookup?code=${encodeURIComponent(order.code)}`);
}

/** Pay again from the lookup page or account: only for someone who may already view the order. */
export async function payOrderAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const ip = await clientIp();
  if (!consumeRateLimit(`payment:${ip}`, RATE_LIMITS.payment)) return { status: "error", error: "rate_limited" };

  const order = getOrderByCode(formText(formData, "code").trim().toUpperCase());
  if (!order || !(await canAccessOrder(order, await getSessionUser()))) return { status: "error", error: "not_payable" };
  if (!amountDue(order)) return { status: "error", error: "not_payable" };

  const checkout = await checkoutFor(order);
  if ("error" in checkout) return { status: "error", error: checkout.error };
  redirect(checkout.url);
}
