import "server-only";
import { createWebhookSignature } from "@/server/payments/signature";

const SUCCESS_CODE = "00";
const VIETNAM_OFFSET_MS = 7 * 60 * 60_000;

/** PayOS timestamps are Vietnam local time without an offset: "YYYY-MM-DD HH:mm:ss". */
function vietnamTimestamp(now: Date): string {
  return new Date(now.getTime() + VIETNAM_OFFSET_MS).toISOString().slice(0, 19).replace("T", " ");
}

/**
 * Builds a webhook body shaped like PayOS's and signed with the configured checksum key, so the
 * mock gateway and the tests run the same verification path that production webhooks hit.
 */
export function buildSignedWebhookBody(
  orderCode: number,
  amount: number,
  checksumKey: string,
  options: { code?: string; now?: Date } = {},
): string {
  const code = options.code ?? SUCCESS_CODE;
  const data = {
    orderCode,
    amount,
    description: "VINTA",
    accountNumber: "0000000000",
    reference: `MOCK${orderCode}`,
    transactionDateTime: vietnamTimestamp(options.now ?? new Date()),
    currency: "VND",
    paymentLinkId: `mock-${orderCode}`,
    code,
    desc: code === SUCCESS_CODE ? "success" : "failed",
  };
  return JSON.stringify({
    code,
    desc: data.desc,
    success: code === SUCCESS_CODE,
    data,
    signature: createWebhookSignature(data, checksumKey),
  });
}
