"use server";

import { notFound, redirect } from "next/navigation";
import { formText } from "@/lib/action-state";
import { getEnv } from "@/server/env";
import { logger } from "@/server/logger";
import { getOrderById } from "@/server/orders";
import { buildSignedWebhookBody } from "@/server/payments/mock-webhook";
import { closePendingPayment, getPaymentByPayosCode } from "@/server/payments/service";
import { handlePayosWebhook } from "@/server/payments/webhook";
import type { Payment } from "@/server/db/schema";

/** Resolves the pending payment named in the form, or 404s outside mock mode. */
function pendingMockPayment(formData: FormData): Payment {
  const env = getEnv();
  if (env.PAYOS_MODE !== "mock") notFound();
  const payosOrderCode = Number(formText(formData, "orderCode"));
  if (!Number.isSafeInteger(payosOrderCode) || payosOrderCode <= 0) notFound();
  const payment = getPaymentByPayosCode(payosOrderCode);
  if (!payment) notFound();
  return payment;
}

function returnPath(payment: Payment, outcome: "success" | "cancel"): string {
  const order = getOrderById(payment.orderId);
  if (!order) return "/";
  const prefix = order.locale === "en" ? "/en" : "";
  return `${prefix}/payment/${outcome}?order=${encodeURIComponent(order.code)}`;
}

export async function mockPayAction(formData: FormData): Promise<void> {
  const payment = pendingMockPayment(formData);
  if (payment.status === "pending") {
    // Same signed body and handler a real PayOS webhook hits, so the checksum path is exercised end to end.
    const rawBody = buildSignedWebhookBody(payment.payosOrderCode, payment.amount, getEnv().PAYOS_CHECKSUM_KEY ?? "");
    const { body } = await handlePayosWebhook(rawBody);
    logger.info("payos_mock.paid", { payosOrderCode: payment.payosOrderCode, outcome: body.outcome });
  }
  redirect(returnPath(payment, "success"));
}

export async function mockCancelAction(formData: FormData): Promise<void> {
  const payment = pendingMockPayment(formData);
  closePendingPayment(payment.payosOrderCode, "cancelled");
  redirect(returnPath(payment, "cancel"));
}
