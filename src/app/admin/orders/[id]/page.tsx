import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { changeOrderStatusAction, quoteOrderAction, saveOrderNoteAction } from "@/app/actions/admin-ops";
import { ADMIN_TRANSITIONS } from "@/server/admin/orders-admin";
import type { Order } from "@/server/db/schema";
import { getOrderById, listOrderEvents, listPaymentsForOrder, parseSelections } from "@/server/orders";
import { amountDue } from "@/server/payments/service";
import { AdminHeader, dateTime, Flash, StatusTag, statusLabel, vnd } from "@/components/admin/AdminUi";
import { requireAdmin } from "@/server/session";

const QUOTABLE = new Set(["new", "awaiting_deposit", "deposited", "quoted"]);

function parseId(raw: string): number | null {
  return /^\d{1,9}$/.test(raw) ? Number(raw) : null;
}

export async function generateMetadata({ params }: PageProps<"/admin/orders/[id]">): Promise<Metadata> {
  const { id } = await params;
  const orderId = parseId(id);
  const order = orderId === null ? null : getOrderById(orderId);
  return { title: order ? `Đơn ${order.code}` : "Không tìm thấy đơn" };
}

function CustomerPanel({ order }: { order: Order }) {
  return (
    <section className="admin-panel" aria-labelledby="customer-title">
      <h2 id="customer-title">Khách hàng</h2>
      <dl className="admin-dl">
        <dt>Họ tên</dt>
        <dd>{order.customerName}</dd>
        <dt>Điện thoại</dt>
        <dd>
          <a href={`tel:${order.customerPhone}`} className="text-link">
            {order.customerPhone}
          </a>
        </dd>
        <dt>Email</dt>
        <dd>
          <a href={`mailto:${order.customerEmail}`} className="text-link">
            {order.customerEmail}
          </a>
        </dd>
        <dt>Công ty</dt>
        <dd>{order.company || "–"}</dd>
        <dt>Ngôn ngữ</dt>
        <dd>{order.locale === "en" ? "English" : "Tiếng Việt"}</dd>
      </dl>
      {order.needsInvoice ? (
        <>
          <h3>Xuất hóa đơn</h3>
          <dl className="admin-dl">
            <dt>Tên công ty</dt>
            <dd>{order.invoiceCompany}</dd>
            <dt>MST</dt>
            <dd className="mono">{order.invoiceTaxCode}</dd>
            <dt>Địa chỉ</dt>
            <dd>{order.invoiceAddress}</dd>
            <dt>Email nhận HĐ</dt>
            <dd>{order.invoiceEmail}</dd>
          </dl>
        </>
      ) : null}
      <h3>Yêu cầu của khách</h3>
      <p className="admin-pre">{order.requirements || "Khách không ghi thêm."}</p>
    </section>
  );
}

function selectionText(line: ReturnType<typeof parseSelections>[number]): string {
  if (line.valueLabel) return `${line.label.vi}: ${line.valueLabel.vi}`;
  if (typeof line.value === "number") return `${line.label.vi}: ${line.value}`;
  return line.label.vi;
}

function MoneyPanel({ order }: { order: Order }) {
  const due = amountDue(order);
  const selections = parseSelections(order).filter((line) => line.value !== false && line.value !== 0);
  return (
    <section className="admin-panel" aria-labelledby="money-title">
      <h2 id="money-title">Giá & thanh toán</h2>
      <dl className="admin-dl">
        <dt>Giá mặt bằng</dt>
        <dd className="num">{order.estimatedPrice === null ? "Báo giá sau khảo sát" : vnd(order.estimatedPrice)}</dd>
        <dt>Giá chốt</dt>
        <dd className="num">{order.quotedPrice === null ? "Chưa chốt" : vnd(order.quotedPrice)}</dd>
        <dt>Cọc</dt>
        <dd className="num">
          {order.depositPercent}% · {vnd(order.depositAmount)}
        </dd>
        <dt>Đã trả</dt>
        <dd className="num">{vnd(order.paidAmount)}</dd>
        <dt>Khách cần trả tiếp</dt>
        <dd className="num">{due ? `${vnd(due.amount)} (${statusLabel(due.kind)})` : "–"}</dd>
      </dl>
      {selections.length > 0 ? (
        <>
          <h3>Tùy chọn khách chọn</h3>
          <ul className="admin-lines">
            {selections.map((line) => (
              <li key={line.optionKey}>
                <span>{selectionText(line)}</span>
                <span className="num">{line.amount === null ? "Báo giá sau" : vnd(line.amount)}</span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}

function QuoteForm({ order }: { order: Order }) {
  return (
    <form action={quoteOrderAction.bind(null, order.id)} className="admin-panel stack">
      <h2>Chốt giá sau khảo sát</h2>
      <p className="muted">Đơn chuyển sang “Đã chốt giá” và khách nhận email kèm link trả phần còn lại.</p>
      <div className="field">
        <label htmlFor="quotedPrice">Giá chốt (đ)</label>
        <input
          id="quotedPrice"
          name="quotedPrice"
          className="input num"
          inputMode="numeric"
          required
          defaultValue={order.quotedPrice ?? order.estimatedPrice ?? ""}
        />
      </div>
      <div>
        <button type="submit" className="btn btn-primary btn-small">
          Chốt giá và gửi khách
        </button>
      </div>
    </form>
  );
}

function StatusForm({ order }: { order: Order }) {
  const transitions = ADMIN_TRANSITIONS[order.status];
  return (
    <form action={changeOrderStatusAction.bind(null, order.id)} className="admin-panel stack">
      <h2>Đổi trạng thái</h2>
      {transitions.length === 0 ? (
        <p className="muted">Không có bước chuyển tay nào từ trạng thái này.</p>
      ) : (
        <>
          <div className="field">
            <label htmlFor="status">Chuyển sang</label>
            <select id="status" name="status" className="select" required defaultValue="">
              <option value="" disabled>
                Chọn…
              </option>
              {transitions.map((status) => (
                <option key={status} value={status}>
                  {statusLabel(status)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="status-note">Ghi chú cho lịch sử (khách không thấy)</label>
            <input id="status-note" name="note" className="input" maxLength={500} />
          </div>
          <div>
            <button type="submit" className="btn btn-ink btn-small">
              Lưu trạng thái
            </button>
          </div>
        </>
      )}
    </form>
  );
}

function HistoryPanels({ order }: { order: Order }) {
  const payments = listPaymentsForOrder(order.id);
  const events = listOrderEvents(order.id);
  return (
    <div className="admin-columns">
      <section className="admin-panel" aria-labelledby="payments-title">
        <h2 id="payments-title">Giao dịch</h2>
        {payments.length === 0 ? (
          <p className="muted">Chưa tạo link thanh toán nào.</p>
        ) : (
          <ul className="admin-lines">
            {payments.map((payment) => (
              <li key={payment.id}>
                <span>
                  {statusLabel(payment.kind)} · <span className="mono">{payment.payosOrderCode}</span>
                  <span className="admin-sub">{dateTime(payment.paidAt ?? payment.createdAt)}</span>
                </span>
                <span className="btn-row">
                  <span className="num">{vnd(payment.amount)}</span>
                  <StatusTag status={payment.status} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="admin-panel" aria-labelledby="events-title">
        <h2 id="events-title">Lịch sử</h2>
        <ol className="timeline">
          {events.map((event) => (
            <li key={event.id}>
              <strong>{statusLabel(event.toStatus)}</strong>
              <span className="muted">
                {" "}
                · {dateTime(event.createdAt)} · {event.actor}
              </span>
              {event.note ? <span className="admin-sub">{event.note}</span> : null}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

export default async function AdminOrderPage({ params, searchParams }: PageProps<"/admin/orders/[id]">) {
  // Layouts are skipped on client navigations, so every page re-checks the role itself.
  await requireAdmin();
  const { id } = await params;
  const { ok, err } = await searchParams;
  const orderId = parseId(id);
  const order = orderId === null ? null : getOrderById(orderId);
  if (!order) notFound();

  return (
    <>
      <AdminHeader title={`Đơn ${order.code}`} crumbs={[{ href: "/admin/orders", label: "Đơn hàng" }]}>
        <StatusTag status={order.status} />
      </AdminHeader>
      <Flash ok={ok} err={err} />
      <p className="muted">
        {order.serviceName} · tạo lúc {dateTime(order.createdAt)}
      </p>
      <div className="admin-columns">
        <CustomerPanel order={order} />
        <MoneyPanel order={order} />
      </div>
      <div className="admin-columns">
        {QUOTABLE.has(order.status) ? <QuoteForm order={order} /> : null}
        <StatusForm order={order} />
      </div>
      <form action={saveOrderNoteAction.bind(null, order.id)} className="admin-panel stack">
        <h2>Ghi chú nội bộ</h2>
        <textarea name="adminNote" className="textarea" rows={4} maxLength={4000} defaultValue={order.adminNote} aria-label="Ghi chú nội bộ" />
        <div>
          <button type="submit" className="btn btn-ghost btn-small">
            Lưu ghi chú
          </button>
        </div>
      </form>
      <HistoryPanels order={order} />
      <p>
        <Link href={`/order-lookup?code=${order.code}`} className="text-link" target="_blank" rel="noopener noreferrer">
          Xem trang đơn như khách thấy
        </Link>
      </p>
    </>
  );
}
