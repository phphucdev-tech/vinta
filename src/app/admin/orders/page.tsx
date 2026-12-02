import type { Metadata } from "next";
import Link from "next/link";
import { ORDER_STATUSES, type Order, type OrderStatus } from "@/server/db/schema";
import { listOrders } from "@/server/orders";
import { AdminHeader, dateTime, EmptyRow, Flash, StatusTag, statusLabel, vnd } from "@/components/admin/AdminUi";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Đơn hàng" };

const PAGE_SIZE = 30;
const MAX_QUERY = 80;

function readStatus(raw: unknown): OrderStatus | undefined {
  return typeof raw === "string" && (ORDER_STATUSES as readonly string[]).includes(raw) ? (raw as OrderStatus) : undefined;
}

function filterQuery(status: OrderStatus | undefined, query: string, page = 0): string {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (query) params.set("q", query);
  if (page > 0) params.set("page", String(page));
  const search = params.toString();
  return search ? `?${search}` : "";
}

function priceText(order: Order): string {
  if (order.quotedPrice !== null) return vnd(order.quotedPrice);
  return order.estimatedPrice !== null ? vnd(order.estimatedPrice) : "Báo giá sau";
}

export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  // Layouts are skipped on client navigations, so every page re-checks the role itself.
  await requireAdmin();
  const { status: rawStatus, q, page: rawPage, ok, err } = await searchParams;
  const status = readStatus(rawStatus);
  const query = typeof q === "string" ? q.trim().slice(0, MAX_QUERY) : "";
  const page = typeof rawPage === "string" && /^\d{1,4}$/.test(rawPage) ? Number(rawPage) : 0;
  const { rows, total } = listOrders({ status, query, limit: PAGE_SIZE, offset: page * PAGE_SIZE });
  const lastPage = Math.max(0, Math.ceil(total / PAGE_SIZE) - 1);
  const isFiltered = Boolean(status || query);

  return (
    <>
      <AdminHeader title="Đơn hàng">
        <a href={`/admin/orders/export${filterQuery(status, query)}`} className="btn btn-ghost btn-small" download>
          Tải CSV
        </a>
      </AdminHeader>
      <Flash ok={ok} err={err} />
      <form className="admin-toolbar" role="search">
        <div className="field">
          <label htmlFor="order-q">Tìm</label>
          <input id="order-q" name="q" className="input" defaultValue={query} placeholder="Mã đơn, tên, SĐT, email" maxLength={MAX_QUERY} />
        </div>
        <div className="field">
          <label htmlFor="order-status">Trạng thái</label>
          <select id="order-status" name="status" className="select" defaultValue={status ?? ""}>
            <option value="">Tất cả</option>
            {ORDER_STATUSES.map((value) => (
              <option key={value} value={value}>
                {statusLabel(value)}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn btn-ink btn-small">
          Lọc
        </button>
        {isFiltered ? (
          <Link href="/admin/orders" className="text-link">
            Bỏ lọc
          </Link>
        ) : null}
      </form>
      <p className="muted">{total} đơn</p>
      <div className="table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th scope="col">Mã đơn</th>
              <th scope="col">Khách</th>
              <th scope="col">Dịch vụ</th>
              <th scope="col">Giá</th>
              <th scope="col">Đã trả</th>
              <th scope="col">Ngày tạo</th>
              <th scope="col">Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <EmptyRow colSpan={7}>{isFiltered ? "Không có đơn khớp bộ lọc." : "Chưa có đơn nào."}</EmptyRow>
            ) : (
              rows.map((order) => (
                <tr key={order.id}>
                  <th scope="row">
                    <Link href={`/admin/orders/${order.id}`} className="text-link mono">
                      {order.code}
                    </Link>
                  </th>
                  <td>
                    {order.customerName}
                    <span className="admin-sub">{order.customerPhone}</span>
                  </td>
                  <td>{order.serviceName}</td>
                  <td className="num">{priceText(order)}</td>
                  <td className="num">{vnd(order.paidAmount)}</td>
                  <td>{dateTime(order.createdAt)}</td>
                  <td>
                    <StatusTag status={order.status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {lastPage > 0 ? (
        <nav className="admin-pager" aria-label="Phân trang">
          {page > 0 ? <Link href={`/admin/orders${filterQuery(status, query, page - 1)}`}>Trang trước</Link> : <span />}
          <span className="muted">
            Trang {page + 1}/{lastPage + 1}
          </span>
          {page < lastPage ? <Link href={`/admin/orders${filterQuery(status, query, page + 1)}`}>Trang sau</Link> : <span />}
        </nav>
      ) : null}
    </>
  );
}
