import { beforeEach, describe, expect, it } from "vitest";
import { createOrder, getOrderById, lookupOrder } from "@/server/orders";
import { amountDue, reconcilePendingPayments, startPayment } from "@/server/payments/service";
import { handlePayosWebhook } from "@/server/payments/webhook";
import { buildSignedWebhookBody } from "@/server/payments/mock-webhook";
import { getPaymentGateway, type MockPayosGateway } from "@/server/payments/gateway";
import { getDb } from "@/server/db/client";
import { webhookLogs } from "@/server/db/schema";
import { orderInput, resetDatabase, seedWebsiteService } from "../support/fixtures";

const CHECKSUM_KEY = process.env.PAYOS_CHECKSUM_KEY ?? "";
const LATER = () => new Date(Date.now() + 120_000);

function webhookBody(orderCode: number, amount: number, overrides: { key?: string; code?: string } = {}): string {
  return buildSignedWebhookBody(orderCode, amount, overrides.key ?? CHECKSUM_KEY, {
    code: overrides.code,
    now: new Date("2026-12-02T03:15:00Z"),
  });
}

async function pendingOrder() {
  const order = createOrder(orderInput());
  const { payment, checkoutUrl } = await startPayment(order);
  expect(checkoutUrl).toContain("/payos-mock?orderCode=");
  expect(getOrderById(order.id)?.status).toBe("awaiting_deposit");
  return { order, payment };
}

beforeEach(() => {
  resetDatabase();
  seedWebsiteService();
});

describe("order creation", () => {
  it("computes price and 30% deposit on the server", () => {
    const order = createOrder(orderInput({ selections: { type: "company" } }));
    expect(order.code).toMatch(/^VT-\d{6}-[2-9A-HJ-NP-Z]{4}$/);
    expect(order.status).toBe("new");
    expect(order.estimatedPrice).toBe(5_490_000);
    expect(order.depositAmount).toBe(1_647_000);
  });

  it("rejects an invalid tier selection", () => {
    expect(() => createOrder(orderInput({ selections: { type: "castle" } }))).toThrow("invalid_selection");
  });

  it("finds the order by code plus email or phone, never by code alone", () => {
    const order = createOrder(orderInput());
    expect(lookupOrder(order.code.toLowerCase(), "LAN@example.com")?.id).toBe(order.id);
    expect(lookupOrder(order.code, "0912 345 678")?.id).toBe(order.id);
    expect(lookupOrder(order.code, "someone@else.com")).toBeNull();
  });

  it("charges 100% upfront for infrastructure services", () => {
    resetDatabase();
    seedWebsiteService({ requiresFullPayment: true, basePrice: 495_000 });
    const order = createOrder(orderInput({ selections: { type: "landing" } }));
    expect(order.depositPercent).toBe(100);
    expect(amountDue(order)).toEqual({ amount: 495_000, kind: "full" });
  });
});

describe("PayOS webhook", () => {
  it("marks the order deposited on a correctly signed webhook", async () => {
    const { order, payment } = await pendingOrder();
    const response = await handlePayosWebhook(webhookBody(payment.payosOrderCode, payment.amount));
    expect(response).toEqual({ status: 200, body: { success: true, outcome: "applied" } });
    const updated = getOrderById(order.id);
    expect(updated?.status).toBe("deposited");
    expect(updated?.paidAmount).toBe(payment.amount);
  });

  it("rejects a bad signature and leaves the order untouched", async () => {
    const { order, payment } = await pendingOrder();
    const response = await handlePayosWebhook(webhookBody(payment.payosOrderCode, payment.amount, { key: "forged" }));
    expect(response.status).toBe(400);
    expect(getOrderById(order.id)?.status).toBe("awaiting_deposit");
    const logged = getDb().select().from(webhookLogs).all();
    expect(logged.at(-1)).toMatchObject({ signatureValid: false, outcome: "invalid_signature" });
  });

  it("processes a duplicated webhook only once", async () => {
    const { order, payment } = await pendingOrder();
    const body = webhookBody(payment.payosOrderCode, payment.amount);
    await handlePayosWebhook(body);
    const second = await handlePayosWebhook(body);
    expect(second.body.outcome).toBe("duplicate");
    expect(getOrderById(order.id)?.paidAmount).toBe(payment.amount);
  });

  it("acknowledges unknown order codes so PayOS URL verification succeeds", async () => {
    const response = await handlePayosWebhook(webhookBody(123, 2000));
    expect(response).toEqual({ status: 200, body: { success: true, outcome: "unknown_payment" } });
  });

  it("rejects malformed JSON", async () => {
    expect((await handlePayosWebhook("{nope")).status).toBe(400);
  });
});

describe("reconcile", () => {
  it("applies payments PayOS reports as paid when the webhook never arrived", async () => {
    const { order, payment } = await pendingOrder();
    const gateway = getPaymentGateway() as MockPayosGateway;
    gateway.settle(payment.payosOrderCode, { status: "PAID", amountPaid: payment.amount, reference: "FT1", paidAt: new Date() });
    const summary = await reconcilePendingPayments(LATER());
    expect(summary).toMatchObject({ checked: 1, paid: 1, errors: 0 });
    expect(getOrderById(order.id)?.status).toBe("deposited");
  });

  it("closes expired links and keeps the order payable again", async () => {
    const { order, payment } = await pendingOrder();
    const gateway = getPaymentGateway() as MockPayosGateway;
    gateway.settle(payment.payosOrderCode, { status: "EXPIRED", amountPaid: 0, reference: null, paidAt: null });
    const summary = await reconcilePendingPayments(LATER());
    expect(summary.closed).toBe(1);
    const reloaded = getOrderById(order.id);
    expect(reloaded?.status).toBe("awaiting_deposit");
    expect(reloaded && amountDue(reloaded)?.amount).toBe(order.depositAmount);
  });
});
