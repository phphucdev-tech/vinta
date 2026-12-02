import "server-only";
import { and, desc, eq, like, or, sql, type SQL } from "drizzle-orm";
import { getDb, type AppDb } from "@/server/db/client";
import { orderEvents, orders, payments, users, type Order, type OrderStatus, type Payment } from "@/server/db/schema";
import { getActiveServiceBySlug, toPricingService } from "@/server/catalog";
import { getSetting } from "@/server/settings";
import { calculateDeposit, calculateEstimate, resolveDepositPercent, type PriceLine } from "@/lib/pricing";
import { generateOrderCode, isOrderCode, normalizeOrderCode } from "@/lib/order-code";
import { normalizeEmail, normalizePhone, type OrderInput } from "@/lib/validation";

const ORDER_CODE_ATTEMPTS = 5;

export class OrderError extends Error {
  constructor(readonly code: "service_not_found" | "invalid_selection" | "code_exhausted" | "not_payable" | "invalid_transition") {
    super(code);
    this.name = "OrderError";
  }
}

export interface SelectionSnapshot extends PriceLine {
  label: { vi: string; en: string };
  valueLabel: { vi: string; en: string } | null;
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Error && /UNIQUE constraint failed: orders\.code/.test(error.message);
}

export function recordOrderEvent(
  db: Pick<AppDb, "insert">,
  orderId: number,
  fromStatus: OrderStatus | null,
  toStatus: OrderStatus,
  actor: string,
  note = "",
): void {
  db.insert(orderEvents).values({ orderId, fromStatus, toStatus, actor, note }).run();
}

function snapshotSelections(service: NonNullable<ReturnType<typeof getActiveServiceBySlug>>, lines: PriceLine[]): SelectionSnapshot[] {
  return lines.map((line) => {
    const option = service.options.find((o) => o.key === line.optionKey);
    const choice = option?.kind === "tier" ? option.choices.find((c) => c.key === line.value) : undefined;
    return {
      ...line,
      label: { vi: option?.labelVi ?? line.optionKey, en: option?.labelEn ?? line.optionKey },
      valueLabel: choice ? { vi: choice.labelVi, en: choice.labelEn } : null,
    };
  });
}

/** Server-authoritative order creation: the client-side estimate is never trusted. */
export function createOrder(input: OrderInput, sessionUserId: number | null = null): Order {
  const service = getActiveServiceBySlug(input.serviceSlug);
  if (!service) throw new OrderError("service_not_found");
  const estimate = calculateEstimate(toPricingService(service), input.selections);
  if (!estimate.ok) throw new OrderError("invalid_selection");

  const depositPercent = resolveDepositPercent(service, getSetting("payment").defaultDepositPercent);
  const depositAmount = estimate.total === null ? 0 : calculateDeposit(estimate.total, depositPercent);
  const db = getDb();
  const email = normalizeEmail(input.email);
  const linkedUserId = sessionUserId ?? db.select({ id: users.id }).from(users).where(eq(users.email, email)).get()?.id ?? null;
  const serviceName = input.locale === "en" ? service.nameEn : service.nameVi;

  for (let attempt = 0; attempt < ORDER_CODE_ATTEMPTS; attempt += 1) {
    try {
      return db.transaction((tx) => {
        const order = tx
          .insert(orders)
          .values({
            code: generateOrderCode(),
            userId: linkedUserId,
            serviceId: service.id,
            serviceName,
            status: "new",
            locale: input.locale,
            customerName: input.name,
            customerPhone: input.phone,
            customerEmail: email,
            company: input.company ?? null,
            requirements: input.requirements,
            selections: JSON.stringify(snapshotSelections(service, estimate.lines)),
            estimatedPrice: estimate.total,
            depositPercent,
            depositAmount,
            needsInvoice: input.needsInvoice,
            invoiceCompany: input.needsInvoice ? (input.invoiceCompany ?? null) : null,
            invoiceTaxCode: input.needsInvoice ? (input.invoiceTaxCode ?? null) : null,
            invoiceAddress: input.needsInvoice ? (input.invoiceAddress ?? null) : null,
            invoiceEmail: input.needsInvoice ? (input.invoiceEmail ?? null) : null,
          })
          .returning()
          .get();
        recordOrderEvent(tx, order.id, null, "new", "customer");
        return order;
      });
    } catch (error: unknown) {
      if (!isUniqueViolation(error)) throw error;
    }
  }
  throw new OrderError("code_exhausted");
}

export function getOrderByCode(code: string): Order | null {
  return getDb().select().from(orders).where(eq(orders.code, code)).get() ?? null;
}

export function getOrderById(id: number): Order | null {
  return getDb().select().from(orders).where(eq(orders.id, id)).get() ?? null;
}

/** Guest lookup needs the code plus the email or phone used on the order. */
export function lookupOrder(rawCode: string, contact: string): Order | null {
  const code = normalizeOrderCode(rawCode);
  if (!isOrderCode(code)) return null;
  const order = getOrderByCode(code);
  if (!order) return null;
  const trimmed = contact.trim();
  const matchesEmail = normalizeEmail(trimmed) === order.customerEmail;
  const matchesPhone = normalizePhone(trimmed) === order.customerPhone;
  return matchesEmail || matchesPhone ? order : null;
}

export function listOrdersForUser(userId: number, email: string): Order[] {
  return getDb()
    .select()
    .from(orders)
    .where(or(eq(orders.userId, userId), eq(orders.customerEmail, normalizeEmail(email))))
    .orderBy(desc(orders.createdAt))
    .all();
}

export function listPaymentsForOrder(orderId: number): Payment[] {
  return getDb().select().from(payments).where(eq(payments.orderId, orderId)).orderBy(desc(payments.createdAt)).all();
}

export function listOrderEvents(orderId: number) {
  return getDb().select().from(orderEvents).where(eq(orderEvents.orderId, orderId)).orderBy(desc(orderEvents.createdAt), desc(orderEvents.id)).all();
}

export interface OrderFilter {
  status?: OrderStatus;
  query?: string;
  limit?: number;
  offset?: number;
}

export function listOrders(filter: OrderFilter = {}): { rows: Order[]; total: number } {
  const conditions: SQL[] = [];
  if (filter.status) conditions.push(eq(orders.status, filter.status));
  if (filter.query) {
    const pattern = `%${filter.query.replace(/[%_]/g, "")}%`;
    const match = or(
      like(orders.code, pattern),
      like(orders.customerName, pattern),
      like(orders.customerEmail, pattern),
      like(orders.customerPhone, pattern),
    );
    if (match) conditions.push(match);
  }
  const where = conditions.length ? and(...conditions) : undefined;
  const db = getDb();
  const rows = db
    .select()
    .from(orders)
    .where(where)
    .orderBy(desc(orders.createdAt))
    .limit(filter.limit ?? 50)
    .offset(filter.offset ?? 0)
    .all();
  const total = db.select({ count: sql<number>`count(*)` }).from(orders).where(where).get()?.count ?? 0;
  return { rows, total };
}

export function parseSelections(order: Order): SelectionSnapshot[] {
  try {
    const parsed: unknown = JSON.parse(order.selections);
    return Array.isArray(parsed) ? (parsed as SelectionSnapshot[]) : [];
  } catch {
    // Snapshot is written by createOrder; a malformed value only hides the breakdown.
    return [];
  }
}
