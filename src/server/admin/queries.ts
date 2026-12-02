import "server-only";
import { and, desc, eq, gte, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import {
  leads,
  orders,
  payments,
  users,
  webhookLogs,
  type Lead,
  type LeadStatus,
  type Order,
  type OrderStatus,
  type Payment,
  type PaymentStatus,
} from "@/server/db/schema";

const PAGE_SIZE = 50;

export function listLeads(status?: LeadStatus): Lead[] {
  return getDb()
    .select()
    .from(leads)
    .where(status ? eq(leads.status, status) : undefined)
    .orderBy(desc(leads.createdAt))
    .limit(200)
    .all();
}

export function updateLead(leadId: number, status: LeadStatus, note: string): void {
  getDb().update(leads).set({ status, note }).where(eq(leads.id, leadId)).run();
}

export interface PaymentRow {
  payment: Payment;
  orderCode: string;
  orderId: number;
}

export function listPayments(status?: PaymentStatus, page = 0): PaymentRow[] {
  return getDb()
    .select({ payment: payments, orderCode: orders.code, orderId: orders.id })
    .from(payments)
    .innerJoin(orders, eq(payments.orderId, orders.id))
    .where(status ? eq(payments.status, status) : undefined)
    .orderBy(desc(payments.createdAt))
    .limit(PAGE_SIZE)
    .offset(page * PAGE_SIZE)
    .all();
}

export function listWebhookLogs(limit = PAGE_SIZE) {
  return getDb().select().from(webhookLogs).orderBy(desc(webhookLogs.createdAt)).limit(limit).all();
}

export interface CustomerRow {
  email: string;
  name: string;
  phone: string;
  orderCount: number;
  paidTotal: number;
  lastOrderAt: Date;
  hasAccount: boolean;
}

/** Customers are grouped by order email, so guest buyers show up next to registered ones. */
export function listCustomers(query = ""): CustomerRow[] {
  const pattern = `%${query.replace(/[%_]/g, "")}%`;
  const where: SQL | undefined = query
    ? sql`(${orders.customerEmail} like ${pattern} or ${orders.customerName} like ${pattern} or ${orders.customerPhone} like ${pattern})`
    : undefined;
  const rows = getDb()
    .select({
      email: orders.customerEmail,
      name: sql<string>`max(${orders.customerName})`,
      phone: sql<string>`max(${orders.customerPhone})`,
      orderCount: sql<number>`count(*)`,
      paidTotal: sql<number>`coalesce(sum(${orders.paidAmount}), 0)`,
      lastOrderAt: sql<number>`max(${orders.createdAt})`,
      accountId: sql<number | null>`max(${users.id})`,
    })
    .from(orders)
    .leftJoin(users, eq(users.email, orders.customerEmail))
    .where(where)
    .groupBy(orders.customerEmail)
    .orderBy(sql`max(${orders.createdAt}) desc`)
    .limit(200)
    .all();
  return rows.map((row) => ({
    email: row.email,
    name: row.name,
    phone: row.phone,
    orderCount: row.orderCount,
    paidTotal: row.paidTotal,
    lastOrderAt: new Date(row.lastOrderAt),
    hasAccount: row.accountId !== null,
  }));
}

export interface DashboardStats {
  ordersByStatus: Record<OrderStatus, number>;
  paidThisMonth: number;
  paidAllTime: number;
  newLeads: number;
  pendingPayments: number;
  recentOrders: Order[];
}

function startOfVnMonth(now: Date): Date {
  const [year, month] = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit" })
    .format(now)
    .split("-");
  return new Date(`${year}-${month}-01T00:00:00+07:00`);
}

export function getDashboardStats(now: Date = new Date()): DashboardStats {
  const db = getDb();
  const statusRows = db.select({ status: orders.status, count: sql<number>`count(*)` }).from(orders).groupBy(orders.status).all();
  const ordersByStatus = Object.fromEntries(statusRows.map((row) => [row.status, row.count])) as Record<OrderStatus, number>;
  const paidSum = (since?: Date) =>
    db
      .select({ total: sql<number>`coalesce(sum(${payments.amount}), 0)` })
      .from(payments)
      .where(since ? and(eq(payments.status, "paid"), gte(payments.paidAt, since)) : eq(payments.status, "paid"))
      .get()?.total ?? 0;
  const count = (rows: { count: number } | undefined) => rows?.count ?? 0;

  return {
    ordersByStatus,
    paidThisMonth: paidSum(startOfVnMonth(now)),
    paidAllTime: paidSum(),
    newLeads: count(db.select({ count: sql<number>`count(*)` }).from(leads).where(eq(leads.status, "new")).get()),
    pendingPayments: count(db.select({ count: sql<number>`count(*)` }).from(payments).where(eq(payments.status, "pending")).get()),
    recentOrders: db.select().from(orders).orderBy(desc(orders.createdAt)).limit(8).all(),
  };
}
