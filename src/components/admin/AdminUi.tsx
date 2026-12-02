import Link from "next/link";
import type { ReactNode } from "react";

/** Fixed messages only: query strings pick a key, never supply text. */
const OK_MESSAGES: Record<string, string> = {
  saved: "Đã lưu.",
  deleted: "Đã xóa.",
  status: "Đã đổi trạng thái đơn.",
  quoted: "Đã chốt giá và gửi email báo giá cho khách.",
  quoted_no_mail: "Đã chốt giá. Email chưa gửi được (SMTP chưa cấu hình hoặc lỗi), hãy báo khách qua điện thoại.",
  note: "Đã lưu ghi chú.",
  role: "Đã cập nhật quyền.",
  created: "Đã tạo tài khoản.",
  reconciled: "Đã đối soát với PayOS.",
};

const ERROR_MESSAGES: Record<string, string> = {
  delete_blocked: "Không xóa được vì mục này đang được dùng ở nơi khác.",
  invalid_transition: "Không chuyển được sang trạng thái đó từ trạng thái hiện tại.",
  invalid_price: "Giá chốt phải là số nguyên dương.",
  invalid_input: "Dữ liệu chưa hợp lệ, kiểm tra lại.",
  self_demote: "Không thể tự gỡ quyền của chính mình.",
  last_admin: "Phải còn ít nhất một tài khoản quản trị.",
  email_taken: "Email này đã có tài khoản.",
  not_found: "Không tìm thấy mục cần sửa.",
};

type SearchValue = string | string[] | undefined;

export function Flash({ ok, err }: { ok?: SearchValue; err?: SearchValue }) {
  const okMessage = typeof ok === "string" ? OK_MESSAGES[ok] : undefined;
  const errorMessage = typeof err === "string" ? ERROR_MESSAGES[err] : undefined;
  if (errorMessage) {
    return (
      <p className="form-alert" role="alert">
        {errorMessage}
      </p>
    );
  }
  if (!okMessage) return null;
  return (
    <p className="admin-flash" role="status">
      {okMessage}
    </p>
  );
}

interface AdminHeaderProps {
  title: string;
  crumbs?: { href: string; label: string }[];
  children?: ReactNode;
}

export function AdminHeader({ title, crumbs = [], children }: AdminHeaderProps) {
  return (
    <header className="admin-head">
      <div className="stack-sm">
        {crumbs.length > 0 ? (
          <nav aria-label="Vị trí" className="admin-crumbs">
            {crumbs.map((crumb) => (
              <Link key={crumb.href} href={crumb.href}>
                {crumb.label}
              </Link>
            ))}
          </nav>
        ) : null}
        <h1>{title}</h1>
      </div>
      {children ? <div className="btn-row">{children}</div> : null}
    </header>
  );
}

export function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="admin-empty">
        {children}
      </td>
    </tr>
  );
}

const STATUS_LABELS: Record<string, string> = {
  new: "Mới",
  awaiting_deposit: "Chờ cọc",
  deposited: "Đã cọc",
  quoted: "Đã chốt giá",
  in_progress: "Đang làm",
  completed: "Hoàn tất",
  cancelled: "Đã hủy",
  pending: "Đang chờ",
  paid: "Đã trả",
  expired: "Hết hạn",
  failed: "Lỗi",
  contacted: "Đã liên hệ",
  converted: "Thành đơn",
  closed: "Đóng",
  deposit: "Tiền cọc",
  balance: "Phần còn lại",
  full: "Trả đủ",
};

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

export function StatusTag({ status }: { status: string }) {
  return <span className={`status status-${status}`}>{statusLabel(status)}</span>;
}

const VND = new Intl.NumberFormat("vi-VN");

export function vnd(amount: number | null | undefined): string {
  return amount === null || amount === undefined ? "–" : `${VND.format(amount)} đ`;
}

const DATE_TIME = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function dateTime(value: Date | null | undefined): string {
  return value ? DATE_TIME.format(value) : "–";
}
