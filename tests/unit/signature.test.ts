import { PayOS } from "@payos/node";
import { describe, expect, it } from "vitest";
import { createWebhookSignature, isValidWebhookSignature } from "@/server/payments/signature";

const CHECKSUM_KEY = "unit-test-checksum-key";
const data = {
  orderCode: 1_764_633_600_123,
  amount: 924_000,
  description: "VT261202AB3K COC",
  accountNumber: "0000000000",
  reference: "FT26336000",
  transactionDateTime: "2026-12-02 10:00:00",
  currency: "VND",
  paymentLinkId: "abc",
  code: "00",
  desc: "success",
  counterAccountBankId: null,
  counterAccountName: null,
};

describe("webhook signature", () => {
  it("accepts a signature created with the same key", () => {
    const signature = createWebhookSignature(data, CHECKSUM_KEY);
    expect(isValidWebhookSignature(data, signature, CHECKSUM_KEY)).toBe(true);
  });

  it("rejects tampered data, other keys and malformed signatures", () => {
    const signature = createWebhookSignature(data, CHECKSUM_KEY);
    expect(isValidWebhookSignature({ ...data, amount: 1 }, signature, CHECKSUM_KEY)).toBe(false);
    expect(isValidWebhookSignature(data, signature, "another-key")).toBe(false);
    expect(isValidWebhookSignature(data, "not-hex", CHECKSUM_KEY)).toBe(false);
  });

  it("matches the official @payos/node verifier", async () => {
    const payos = new PayOS({ clientId: "c", apiKey: "a", checksumKey: CHECKSUM_KEY });
    const signature = createWebhookSignature(data, CHECKSUM_KEY);
    const verified = await payos.webhooks.verify({ code: "00", desc: "success", success: true, data, signature });
    expect(verified.orderCode).toBe(data.orderCode);
  });
});
