import "server-only";
import { eq } from "drizzle-orm";
import { calculateBalance } from "@/lib/pricing";
import { getDb } from "@/server/db/client";
import { orders, type Order, type OrderStatus } from "@/server/db/schema";
import { quoteReadyEmail } from "@/server/emails";
import { logger } from "@/server/logger";
import { sendMail } from "@/server/notify";
import { getOrderById, OrderError, recordOrderEvent } from "@/server/orders";

/** Moves an admin may make by hand; payments move orders forward on their own. */
export const ADMIN_TRANSITIONS: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  new: ["awaiting_deposit", "quoted", "in_progress", "cancelled"],
  awaiting_deposit: ["deposited", "quoted", "in_progress", "cancelled"],
  deposited: ["quoted", "in_progress", "cancelled"],
  quoted: ["in_progress", "cancelled"],
  in_progress: ["completed", "cancelled"],
  completed: ["in_progress"],
  cancelled: ["new"],
};

const QUOTABLE: readonly OrderStatus[] = ["new", "awaiting_deposit", "deposited", "quoted"];

function requireOrder(orderId: number): Order {
  const order = getOrderById(orderId);
  if (!order) throw new OrderError("invalid_transition");
  return order;
}

export function changeOrderStatus(orderId: number, toStatus: OrderStatus, actor: string, note = ""): Order {
  const order = requireOrder(orderId);
  if (!ADMIN_TRANSITIONS[order.status].includes(toStatus)) throw new OrderError("invalid_transition");
  return getDb().transaction((tx) => {
    const updated = tx.update(orders).set({ status: toStatus, updatedAt: new Date() }).where(eq(orders.id, orderId)).returning().get();
    recordOrderEvent(tx, orderId, order.status, toStatus, actor, note);
    return updated;
  });
}

export function saveAdminNote(orderId: number, note: string): void {
  requireOrder(orderId);
  getDb().update(orders).set({ adminNote: note, updatedAt: new Date() }).where(eq(orders.id, orderId)).run();
}

/**
 * Sets the final price after the survey. The order moves to "quoted" and the customer is
 * emailed the remaining balance, which they pay from the lookup page.
 */
export async function setQuotedPrice(orderId: number, quotedPrice: number, actor: string): Promise<{ order: Order; isEmailed: boolean }> {
  const order = requireOrder(orderId);
  if (!QUOTABLE.includes(order.status)) throw new OrderError("invalid_transition");
  const updated = getDb().transaction((tx) => {
    const saved = tx
      .update(orders)
      .set({ quotedPrice, status: "quoted", updatedAt: new Date() })
      .where(eq(orders.id, orderId))
      .returning()
      .get();
    recordOrderEvent(tx, orderId, order.status, "quoted", actor, `quote ${quotedPrice}`);
    return saved;
  });
  const balance = calculateBalance(quotedPrice, updated.paidAmount);
  let isEmailed = false;
  try {
    isEmailed = await sendMail(quoteReadyEmail(updated, balance));
  } catch (error) {
    logger.error("order.quote_email_failed", { orderCode: updated.code, error: error instanceof Error ? error.message : String(error) });
  }
  return { order: updated, isEmailed };
}

const CSV_COLUMNS: readonly [string, (order: Order) => string | number | null][] = [
  ["Mã đơn", (o) => o.code],
  ["Ngày tạo", (o) => o.createdAt.toISOString()],
  ["Trạng thái", (o) => o.status],
  ["Dịch vụ", (o) => o.serviceName],
  ["Khách", (o) => o.customerName],
  ["SĐT", (o) => o.customerPhone],
  ["Email", (o) => o.customerEmail],
  ["Công ty", (o) => o.company],
  ["Giá mặt bằng", (o) => o.estimatedPrice],
  ["Giá chốt", (o) => o.quotedPrice],
  ["Cọc %", (o) => o.depositPercent],
  ["Đã trả", (o) => o.paidAmount],
  ["Xuất hóa đơn", (o) => (o.needsInvoice ? "có" : "")],
  ["Tên công ty HĐ", (o) => o.invoiceCompany],
  ["MST", (o) => o.invoiceTaxCode],
  ["Địa chỉ HĐ", (o) => o.invoiceAddress],
  ["Email HĐ", (o) => o.invoiceEmail],
  ["Ghi chú", (o) => o.adminNote],
];

/** Quotes every cell and neutralises spreadsheet formulas (=, +, -, @) from customer-typed text. */
export function csvCell(value: string | number | null): string {
  if (value === null) return "";
  const text = String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function ordersToCsv(rows: readonly Order[]): string {
  const header = CSV_COLUMNS.map(([label]) => csvCell(label)).join(",");
  const lines = rows.map((order) => CSV_COLUMNS.map(([, read]) => csvCell(read(order))).join(","));
  // BOM so Excel opens Vietnamese text as UTF-8.
  return `﻿${[header, ...lines].join("\r\n")}\r\n`;
}
