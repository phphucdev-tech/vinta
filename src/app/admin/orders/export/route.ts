import { ordersToCsv } from "@/server/admin/orders-admin";
import { ORDER_STATUSES, type OrderStatus } from "@/server/db/schema";
import { logger } from "@/server/logger";
import { listOrders } from "@/server/orders";
import { getSessionUser } from "@/server/session";

/** Hard ceiling so one export cannot pin the 1 GB VPS. */
const MAX_EXPORT_ROWS = 10000;
const MAX_QUERY = 80;

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") return new Response("Forbidden", { status: 403 });

  const url = new URL(request.url);
  const rawStatus = url.searchParams.get("status") ?? "";
  const status = (ORDER_STATUSES as readonly string[]).includes(rawStatus) ? (rawStatus as OrderStatus) : undefined;
  const query = (url.searchParams.get("q") ?? "").trim().slice(0, MAX_QUERY);
  const { rows } = listOrders({ status, query, limit: MAX_EXPORT_ROWS });
  const stamp = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
  logger.info("admin.orders_exported", { adminId: user.id, rows: rows.length });

  return new Response(ordersToCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vinta-don-hang-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
