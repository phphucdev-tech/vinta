import type { Metadata } from "next";
import Link from "next/link";
import { reconcileNowAction } from "@/app/actions/admin-ops";
import { listPayments, listWebhookLogs } from "@/server/admin/queries";
import { PAYMENT_STATUSES, type PaymentStatus } from "@/server/db/schema";
import { AdminHeader, dateTime, EmptyRow, Flash, StatusTag, statusLabel, vnd } from "@/components/admin/AdminUi";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Giao dịch PayOS" };

const TABS = [
  { key: "payments", label: "Giao dịch", href: "/admin/payments" },
  { key: "webhooks", label: "Nhật ký webhook", href: "/admin/payments?tab=webhooks" },
] as const;

function readStatus(raw: unknown): PaymentStatus | undefined {
  return typeof raw === "string" && (PAYMENT_STATUSES as readonly string[]).includes(raw) ? (raw as PaymentStatus) : undefined;
}

function PaymentsTable({ status }: { status?: PaymentStatus }) {
  const rows = listPayments(status);
  return (
    <>
      <nav className="admin-chips" aria-label="Lọc theo trạng thái">
        <Link href="/admin/payments" aria-current={status ? undefined : "page"}>
          Tất cả
        </Link>
        {PAYMENT_STATUSES.map((value) => (
          <Link key={value} href={`/admin/payments?status=${value}`} aria-current={status === value ? "page" : undefined}>
            {statusLabel(value)}
          </Link>
        ))}
      </nav>
      <div className="table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th scope="col">Mã PayOS</th>
              <th scope="col">Đơn</th>
              <th scope="col">Loại</th>
              <th scope="col">Số tiền</th>
              <th scope="col">Tạo lúc</th>
              <th scope="col">Trả lúc</th>
              <th scope="col">Mã tham chiếu</th>
              <th scope="col">Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <EmptyRow colSpan={8}>Chưa có giao dịch{status ? ` ở trạng thái “${statusLabel(status)}”` : ""}.</EmptyRow>
            ) : (
              rows.map(({ payment, orderCode, orderId }) => (
                <tr key={payment.id}>
                  <th scope="row" className="mono">
                    {payment.payosOrderCode}
                  </th>
                  <td>
                    <Link href={`/admin/orders/${orderId}`} className="text-link mono">
                      {orderCode}
                    </Link>
                  </td>
                  <td>{statusLabel(payment.kind)}</td>
                  <td className="num">{vnd(payment.amount)}</td>
                  <td>{dateTime(payment.createdAt)}</td>
                  <td>{dateTime(payment.paidAt)}</td>
                  <td className="mono">{payment.reference ?? "–"}</td>
                  <td>
                    <StatusTag status={payment.status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

function WebhookTable() {
  const logs = listWebhookLogs();
  return (
    <div className="table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th scope="col">Lúc</th>
            <th scope="col">Nguồn</th>
            <th scope="col">Mã PayOS</th>
            <th scope="col">Chữ ký</th>
            <th scope="col">Kết quả</th>
            <th scope="col">Nội dung</th>
          </tr>
        </thead>
        <tbody>
          {logs.length === 0 ? (
            <EmptyRow colSpan={6}>PayOS chưa gọi webhook lần nào. Xem hướng dẫn cài webhook trong README.</EmptyRow>
          ) : (
            logs.map((log) => (
              <tr key={log.id}>
                <th scope="row">{dateTime(log.createdAt)}</th>
                <td>{log.source}</td>
                <td className="mono">{log.payosOrderCode ?? "–"}</td>
                <td>{log.signatureValid ? "Hợp lệ" : <strong className="admin-bad">Sai</strong>}</td>
                <td className="mono">{log.outcome}</td>
                <td>
                  <details>
                    <summary>Xem</summary>
                    <pre className="admin-code">{log.payload}</pre>
                  </details>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default async function AdminPaymentsPage({ searchParams }: PageProps<"/admin/payments">) {
  // Layouts are skipped on client navigations, so every page re-checks the role itself.
  await requireAdmin();
  const { tab, status, ok, err } = await searchParams;
  const activeTab = tab === "webhooks" ? "webhooks" : "payments";

  return (
    <>
      <AdminHeader title="Giao dịch PayOS">
        <form action={reconcileNowAction}>
          <button type="submit" className="btn btn-ghost btn-small">
            Đối soát ngay
          </button>
        </form>
      </AdminHeader>
      <Flash ok={ok} err={err} />
      <p className="muted">Giao dịch đang chờ được hỏi lại PayOS định kỳ. Bấm “Đối soát ngay” khi khách báo đã chuyển mà đơn chưa cập nhật.</p>
      <nav className="admin-tabs" aria-label="Mục">
        {TABS.map((item) => (
          <Link key={item.key} href={item.href} aria-current={activeTab === item.key ? "page" : undefined}>
            {item.label}
          </Link>
        ))}
      </nav>
      {activeTab === "payments" ? <PaymentsTable status={readStatus(status)} /> : <WebhookTable />}
    </>
  );
}
