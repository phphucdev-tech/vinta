import "server-only";
import { and, desc, eq, gte, isNull, lt, or } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { orders, payments, type Order, type OrderStatus, type Payment, type PaymentKind } from "@/server/db/schema";
import { getEnv } from "@/server/env";
import { logger } from "@/server/logger";
import { notifyAdmin, sendMail } from "@/server/notify";
import { paymentReceivedEmail } from "@/server/emails";
import { OrderError, recordOrderEvent } from "@/server/orders";
import { getPaymentGateway } from "@/server/payments/gateway";
import { generatePayosOrderCode } from "@/lib/order-code";
import { calculateBalance } from "@/lib/pricing";
import { formatVnd } from "@/lib/money";

export interface AmountDue {
  amount: number;
  kind: PaymentKind;
}

const CLOSED_STATUSES: readonly OrderStatus[] = ["cancelled", "completed"];
const DEPOSIT_STAGE: readonly OrderStatus[] = ["new", "awaiting_deposit"];

export function amountDue(order: Order): AmountDue | null {
  if (CLOSED_STATUSES.includes(order.status)) return null;
  if (order.quotedPrice !== null) {
    const balance = calculateBalance(order.quotedPrice, order.paidAmount);
    if (balance <= 0) return null;
    return { amount: balance, kind: order.paidAmount === 0 ? "full" : "balance" };
  }
  if (!DEPOSIT_STAGE.includes(order.status)) return null;
  const remainingDeposit = order.depositAmount - order.paidAmount;
  if (remainingDeposit <= 0) return null;
  return { amount: remainingDeposit, kind: order.depositPercent >= 100 ? "full" : "deposit" };
}

function paymentDescription(order: Order, kind: PaymentKind): string {
  const suffix = { deposit: "COC", balance: "TT", full: "TT" }[kind];
  return `${order.code.replaceAll("-", "")} ${suffix}`;
}

function localePrefix(order: Order): string {
  return order.locale === "en" ? "/en" : "";
}

function moveToAwaitingDeposit(order: Order): void {
  getDb().transaction((tx) => {
    tx.update(orders).set({ status: "awaiting_deposit", updatedAt: new Date() }).where(eq(orders.id, order.id)).run();
    recordOrderEvent(tx, order.id, order.status, "awaiting_deposit", "system");
  });
}

/** Creates a fresh PayOS link for whatever is currently owed. Older pending links stay valid until they expire. */
export async function startPayment(order: Order): Promise<{ checkoutUrl: string; payment: Payment }> {
  const due = amountDue(order);
  if (!due) throw new OrderError("not_payable");
  const env = getEnv();
  const db = getDb();
  const expiresAt = new Date(Date.now() + env.PAYOS_LINK_TTL_MINUTES * 60_000);
  const payment = db
    .insert(payments)
    .values({ orderId: order.id, payosOrderCode: generatePayosOrderCode(), kind: due.kind, amount: due.amount, expiresAt })
    .returning()
    .get();
  const base = `${env.SITE_URL}${localePrefix(order)}`;
  const query = `order=${encodeURIComponent(order.code)}`;
  try {
    const link = await getPaymentGateway().createLink({
      orderCode: payment.payosOrderCode,
      amount: due.amount,
      description: paymentDescription(order, due.kind),
      returnUrl: `${base}/payment/success?${query}`,
      cancelUrl: `${base}/payment/cancel?${query}`,
      buyerName: order.customerName,
      buyerEmail: order.customerEmail,
      buyerPhone: order.customerPhone,
      itemName: order.serviceName,
      expiresAt,
    });
    const updated = db
      .update(payments)
      .set({ checkoutUrl: link.checkoutUrl, paymentLinkId: link.paymentLinkId, updatedAt: new Date() })
      .where(eq(payments.id, payment.id))
      .returning()
      .get();
    if (order.status === "new") moveToAwaitingDeposit(order);
    return { checkoutUrl: link.checkoutUrl, payment: updated };
  } catch (error: unknown) {
    db.update(payments).set({ status: "failed", updatedAt: new Date() }).where(eq(payments.id, payment.id)).run();
    logger.error("payment.create_link_failed", { orderCode: order.code, error });
    throw error;
  }
}

export interface PaidEvent {
  amount: number;
  reference: string | null;
  paidAt: Date;
}

export type ApplyOutcome =
  | { outcome: "unknown_payment" }
  | { outcome: "duplicate"; payment: Payment }
  | { outcome: "applied" | "underpaid"; payment: Payment; order: Order; amount: number };

function nextStatusAfterPayment(order: Order, isFullyPaid: boolean): OrderStatus {
  if (!isFullyPaid) return order.status;
  if (DEPOSIT_STAGE.includes(order.status)) return "deposited";
  if (order.status === "quoted") return "in_progress";
  return order.status;
}

/** Idempotent: the payment row flips to `paid` exactly once inside one SQLite transaction. */
export function applyPaidPayment(payosOrderCode: number, event: PaidEvent, actor: string): ApplyOutcome {
  return getDb().transaction((tx): ApplyOutcome => {
    const payment = tx.select().from(payments).where(eq(payments.payosOrderCode, payosOrderCode)).get();
    if (!payment) return { outcome: "unknown_payment" };
    if (payment.status === "paid") return { outcome: "duplicate", payment };
    const order = tx.select().from(orders).where(eq(orders.id, payment.orderId)).get();
    if (!order) return { outcome: "unknown_payment" };

    const isFullyPaid = event.amount >= payment.amount;
    const now = new Date();
    const updatedPayment = tx
      .update(payments)
      .set({ status: "paid", amount: event.amount, reference: event.reference, paidAt: event.paidAt, updatedAt: now })
      .where(eq(payments.id, payment.id))
      .returning()
      .get();
    const nextStatus = nextStatusAfterPayment(order, isFullyPaid);
    const updatedOrder = tx
      .update(orders)
      .set({ paidAmount: order.paidAmount + event.amount, status: nextStatus, updatedAt: now })
      .where(eq(orders.id, order.id))
      .returning()
      .get();
    const note = `${payment.kind} ${event.amount}${event.reference ? ` ref ${event.reference}` : ""}`;
    recordOrderEvent(tx, order.id, order.status, nextStatus, actor, note);
    return { outcome: isFullyPaid ? "applied" : "underpaid", payment: updatedPayment, order: updatedOrder, amount: event.amount };
  });
}

/** Customer + admin notifications after a payment lands. Never throws. */
export async function announcePayment(result: Extract<ApplyOutcome, { order: Order }>): Promise<void> {
  const { order, amount, outcome } = result;
  const title = outcome === "underpaid" ? `Thiếu tiền ${order.code}` : `Đã nhận ${formatVnd(amount, "vi")} – ${order.code}`;
  try {
    await Promise.all([
      sendMail(paymentReceivedEmail(order, amount)),
      notifyAdmin(title, [
        `Khách: ${order.customerName} – ${order.customerPhone}`,
        `Dịch vụ: ${order.serviceName}`,
        `Đã trả tổng: ${formatVnd(order.paidAmount, "vi")}`,
        `Trạng thái: ${order.status}`,
      ]),
    ]);
  } catch (error: unknown) {
    logger.error("payment.announce_failed", { orderCode: order.code, error });
  }
}

export function closePendingPayment(payosOrderCode: number, status: "cancelled" | "expired"): boolean {
  const result = getDb()
    .update(payments)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(payments.payosOrderCode, payosOrderCode), eq(payments.status, "pending")))
    .run();
  return result.changes > 0;
}

const RECONCILE_LOOKBACK_MS = 7 * 24 * 60 * 60_000;
const RECONCILE_RECHECK_MS = 60_000;
const RECONCILE_BATCH = 50;

export interface ReconcileSummary {
  checked: number;
  paid: number;
  closed: number;
  errors: number;
}

async function reconcileOne(payment: Payment, now: Date, summary: ReconcileSummary): Promise<void> {
  try {
    const remote = await getPaymentGateway().getLinkStatus(payment.payosOrderCode);
    getDb().update(payments).set({ lastCheckedAt: now }).where(eq(payments.id, payment.id)).run();
    if (remote.status === "PAID") {
      const result = applyPaidPayment(
        payment.payosOrderCode,
        { amount: remote.amountPaid, reference: remote.reference, paidAt: remote.paidAt ?? now },
        "reconcile",
      );
      if (result.outcome === "applied" || result.outcome === "underpaid") {
        summary.paid += 1;
        await announcePayment(result);
      }
      return;
    }
    if (remote.status === "CANCELLED" || remote.status === "EXPIRED") {
      const status = remote.status === "CANCELLED" ? "cancelled" : "expired";
      if (closePendingPayment(payment.payosOrderCode, status)) summary.closed += 1;
    }
  } catch (error: unknown) {
    summary.errors += 1;
    logger.error("payment.reconcile_failed", { payosOrderCode: payment.payosOrderCode, error });
  }
}

function duePendingPayments(now: Date, orderId?: number): Payment[] {
  const filters = [
    eq(payments.status, "pending"),
    gte(payments.createdAt, new Date(now.getTime() - RECONCILE_LOOKBACK_MS)),
    or(isNull(payments.lastCheckedAt), lt(payments.lastCheckedAt, new Date(now.getTime() - RECONCILE_RECHECK_MS))),
  ];
  if (orderId !== undefined) filters.push(eq(payments.orderId, orderId));
  return getDb().select().from(payments).where(and(...filters)).limit(RECONCILE_BATCH).all();
}

/**
 * Polls PayOS for pending links so a missed webhook never leaves an order stuck.
 * With `orderId`, only that order's links are checked (used by the payment return page).
 */
export async function reconcilePendingPayments(now: Date = new Date(), orderId?: number): Promise<ReconcileSummary> {
  const summary: ReconcileSummary = { checked: 0, paid: 0, closed: 0, errors: 0 };
  for (const payment of duePendingPayments(now, orderId)) {
    summary.checked += 1;
    await reconcileOne(payment, now, summary);
  }
  if (summary.checked > 0) logger.info("payment.reconcile", { ...summary, orderId });
  return summary;
}

export function getPaymentByPayosCode(payosOrderCode: number): Payment | null {
  return getDb().select().from(payments).where(eq(payments.payosOrderCode, payosOrderCode)).get() ?? null;
}

export function latestPaymentForOrder(orderId: number): Payment | null {
  return (
    getDb().select().from(payments).where(eq(payments.orderId, orderId)).orderBy(desc(payments.createdAt), desc(payments.id)).get() ?? null
  );
}
