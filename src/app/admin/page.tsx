import type { Metadata } from "next";
import Link from "next/link";
import { getDashboardStats } from "@/server/admin/queries";
import { ORDER_STATUSES } from "@/server/db/schema";
import { isPayosConfigured, getEnv } from "@/server/env";
import { AdminHeader, dateTime, EmptyRow, StatusTag, statusLabel, vnd } from "@/components/admin/AdminUi";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Tổng quan" };

/** Statuses that need someone at VINTA to act next. */
const ACTION_STATUSES = ["new", "deposited", "quoted", "in_progress"] as const;

function SetupWarnings() {
  const env = getEnv();
  const warnings = [
    env.PAYOS_MODE === "mock" ? "PayOS đang ở chế độ giả lập (PAYOS_MODE=mock): khách chưa trả tiền thật được." : null,
    env.PAYOS_MODE === "live" && !isPayosConfigured(env) ? "Chưa nhập khóa PayOS: nút thanh toán sẽ báo lỗi." : null,
    env.SMTP_HOST ? null : "Chưa cấu hình SMTP: email xác nhận, báo giá và quên mật khẩu không gửi đi.",
    env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID ? null : "Chưa cấu hình Telegram: không có thông báo tức thì khi có đơn hoặc tiền về.",
  ].filter((warning): warning is string => warning !== null);
  if (warnings.length === 0) return null;
  return (
    <section className="admin-warn" aria-label="Cần cấu hình">
      <ul>
        {warnings.map((warning) => (
          <li key={warning}>{warning}</li>
        ))}
      </ul>
      <Link href="/admin/config" className="text-link">
        Xem cấu hình máy chủ
      </Link>
    </section>
  );
}

export default async function AdminDashboardPage() {
  // Layouts are skipped on client navigations, so every page re-checks the role itself.
  await requireAdmin();
  const stats = getDashboardStats();
  const totalOrders = ORDER_STATUSES.reduce((sum, status) => sum + (stats.ordersByStatus[status] ?? 0), 0);

  return (
    <>
      <AdminHeader title="Tổng quan" />
      <SetupWarnings />
      <dl className="admin-stats">
        <div>
          <dt>Tiền về tháng này</dt>
          <dd className="num">{vnd(stats.paidThisMonth)}</dd>
        </div>
        <div>
          <dt>Tổng đã thu</dt>
          <dd className="num">{vnd(stats.paidAllTime)}</dd>
        </div>
        <div>
          <dt>Liên hệ chưa gọi</dt>
          <dd className="num">
            <Link href="/admin/leads?status=new">{stats.newLeads}</Link>
          </dd>
        </div>
        <div>
          <dt>Link thanh toán đang chờ</dt>
          <dd className="num">
            <Link href="/admin/payments?status=pending">{stats.pendingPayments}</Link>
          </dd>
        </div>
      </dl>

      <section className="admin-section" aria-labelledby="todo-title">
        <h2 id="todo-title">Đơn cần xử lý</h2>
        <ul className="admin-pipeline">
          {ACTION_STATUSES.map((status) => (
            <li key={status}>
              <Link href={`/admin/orders?status=${status}`}>
                <span className="num">{stats.ordersByStatus[status] ?? 0}</span>
                <span>{statusLabel(status)}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="muted">Tổng {totalOrders} đơn từ trước tới nay.</p>
      </section>

      <section className="admin-section" aria-labelledby="recent-title">
        <div className="admin-head">
          <h2 id="recent-title">Đơn mới nhất</h2>
          <Link href="/admin/orders" className="text-link">
            Tất cả đơn
          </Link>
        </div>
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">Mã đơn</th>
                <th scope="col">Khách</th>
                <th scope="col">Dịch vụ</th>
                <th scope="col">Ngày tạo</th>
                <th scope="col">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {stats.recentOrders.length === 0 ? (
                <EmptyRow colSpan={5}>Chưa có đơn nào. Đơn đầu tiên sẽ hiện ở đây ngay khi khách đặt.</EmptyRow>
              ) : (
                stats.recentOrders.map((order) => (
                  <tr key={order.id}>
                    <th scope="row">
                      <Link href={`/admin/orders/${order.id}`} className="text-link mono">
                        {order.code}
                      </Link>
                    </th>
                    <td>{order.customerName}</td>
                    <td>{order.serviceName}</td>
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
      </section>
    </>
  );
}
