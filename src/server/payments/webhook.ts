import "server-only";
import { z } from "zod";
import { getDb } from "@/server/db/client";
import { webhookLogs } from "@/server/db/schema";
import { getEnv } from "@/server/env";
import { logger } from "@/server/logger";
import { isValidWebhookSignature, type SignableData } from "@/server/payments/signature";
import { announcePayment, applyPaidPayment } from "@/server/payments/service";

const MAX_LOGGED_PAYLOAD = 8000;
const PAYOS_SUCCESS_CODE = "00";

const webhookSchema = z.object({
  code: z.string(),
  desc: z.string().optional(),
  success: z.boolean().optional(),
  signature: z.string(),
  data: z
    .object({
      orderCode: z.number().int().positive(),
      amount: z.number().int().nonnegative(),
      reference: z.string().nullish(),
      transactionDateTime: z.string().nullish(),
      code: z.string().nullish(),
    })
    .passthrough(),
});

export interface WebhookResponse {
  status: number;
  body: { success: boolean; outcome: string };
}

function logWebhook(orderCode: number | null, signatureValid: boolean, outcome: string, payload: string): void {
  try {
    getDb()
      .insert(webhookLogs)
      .values({ source: "payos", payosOrderCode: orderCode, signatureValid, outcome, payload: payload.slice(0, MAX_LOGGED_PAYLOAD) })
      .run();
  } catch (error: unknown) {
    logger.error("webhook.log_failed", { error });
  }
}

/** PayOS sends "YYYY-MM-DD HH:mm:ss" in Vietnam time. */
export function parsePayosDateTime(value: string | null | undefined, fallback: Date): Date {
  if (!value) return fallback;
  const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value) ? `${value.replace(" ", "T")}+07:00` : value;
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

function result(status: number, success: boolean, outcome: string): WebhookResponse {
  return { status, body: { success, outcome } };
}

/**
 * Verifies the checksum over `data`, then applies the payment once.
 * Unknown order codes return 200: PayOS sends a test event when the webhook URL is registered.
 */
export async function handlePayosWebhook(rawBody: string): Promise<WebhookResponse> {
  const checksumKey = getEnv().PAYOS_CHECKSUM_KEY;
  if (!checksumKey) {
    logger.error("webhook.no_checksum_key");
    return result(503, false, "not_configured");
  }
  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    logWebhook(null, false, "invalid_json", rawBody);
    return result(400, false, "invalid_json");
  }
  const parsed = webhookSchema.safeParse(json);
  if (!parsed.success) {
    logWebhook(null, false, "invalid_shape", rawBody);
    return result(400, false, "invalid_shape");
  }
  const { data, signature, code } = parsed.data;
  if (!isValidWebhookSignature(data as SignableData, signature, checksumKey)) {
    logWebhook(data.orderCode, false, "invalid_signature", rawBody);
    return result(400, false, "invalid_signature");
  }
  if (code !== PAYOS_SUCCESS_CODE || (data.code && data.code !== PAYOS_SUCCESS_CODE)) {
    logWebhook(data.orderCode, true, "ignored_non_success", rawBody);
    return result(200, true, "ignored");
  }
  const applied = applyPaidPayment(
    data.orderCode,
    { amount: data.amount, reference: data.reference ?? null, paidAt: parsePayosDateTime(data.transactionDateTime, new Date()) },
    "payos_webhook",
  );
  logWebhook(data.orderCode, true, applied.outcome, rawBody);
  if (applied.outcome === "applied" || applied.outcome === "underpaid") await announcePayment(applied);
  return result(200, true, applied.outcome);
}
