import "server-only";
import { getEnv } from "@/server/env";
import { escapeHtml, type MailMessage } from "@/server/notify";
import { formatVnd } from "@/lib/money";
import type { Order } from "@/server/db/schema";

type Locale = "vi" | "en";

interface EmailBlock {
  heading: string;
  paragraphs: string[];
  rows: [string, string][];
  cta?: { label: string; url: string };
}

const BRAND = { raspberry: "#C8174F", ink: "#1E1424", blush: "#FBE9EF", muted: "#6A5D68" };

function asLocale(value: string): Locale {
  return value === "en" ? "en" : "vi";
}

function renderHtml(block: EmailBlock): string {
  const rows = block.rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:6px 0;color:${BRAND.muted}">${escapeHtml(label)}</td><td style="padding:6px 0;text-align:right;font-weight:600">${escapeHtml(value)}</td></tr>`,
    )
    .join("");
  const paragraphs = block.paragraphs.map((p) => `<p style="margin:0 0 12px">${escapeHtml(p)}</p>`).join("");
  const cta = block.cta
    ? `<p style="margin:20px 0"><a href="${escapeHtml(block.cta.url)}" style="background:${BRAND.raspberry};color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600">${escapeHtml(block.cta.label)}</a></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#FAF6F7;font-family:Lexend,Segoe UI,Arial,sans-serif;color:${BRAND.ink}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:14px;border:1px solid #EADFE4">
<tr><td style="background:${BRAND.raspberry};color:#fff;padding:18px 24px;font-weight:700;font-size:20px;border-radius:14px 14px 0 0">VINTA</td></tr>
<tr><td style="padding:24px">
<h1 style="font-size:20px;margin:0 0 16px">${escapeHtml(block.heading)}</h1>${paragraphs}
<table role="presentation" width="100%" style="border-top:1px solid #EADFE4;margin-top:8px">${rows}</table>${cta}
</td></tr></table></td></tr></table></body></html>`;
}

function renderText(block: EmailBlock): string {
  const rows = block.rows.map(([label, value]) => `${label}: ${value}`).join("\n");
  const cta = block.cta ? `\n${block.cta.label}: ${block.cta.url}` : "";
  return `${block.heading}\n\n${block.paragraphs.join("\n\n")}\n\n${rows}${cta}\n\n— VINTA`;
}

function lookupUrl(order: Order): string {
  const base = getEnv().SITE_URL;
  const prefix = order.locale === "en" ? "/en" : "";
  return `${base}${prefix}/order-lookup?code=${encodeURIComponent(order.code)}`;
}

function build(to: string, subject: string, block: EmailBlock): MailMessage {
  return { to, subject, html: renderHtml(block), text: renderText(block) };
}

export function paymentReceivedEmail(order: Order, amount: number): MailMessage {
  const locale = asLocale(order.locale);
  const money = (value: number) => formatVnd(value, locale);
  if (locale === "en") {
    return build(order.customerEmail, `VINTA received your payment – ${order.code}`, {
      heading: `Thanks ${order.customerName}, payment received`,
      paragraphs: [
        "We have your payment and the order is now in our queue. Someone from VINTA will call you within one working day to confirm the scope.",
        "Keep this email: the order code is what you use to look up progress.",
      ],
      rows: [
        ["Order code", order.code],
        ["Service", order.serviceName],
        ["Paid this time", money(amount)],
        ["Paid in total", money(order.paidAmount)],
      ],
      cta: { label: "Track your order", url: lookupUrl(order) },
    });
  }
  return build(order.customerEmail, `VINTA đã nhận thanh toán – ${order.code}`, {
    heading: `Cảm ơn ${order.customerName}, VINTA đã nhận tiền`,
    paragraphs: [
      "Đơn của bạn đã vào hàng làm việc. Trong vòng 1 ngày làm việc, VINTA sẽ gọi để chốt lại phạm vi với bạn.",
      "Bạn giữ lại email này nhé: mã đơn dùng để tra cứu tiến độ.",
    ],
    rows: [
      ["Mã đơn", order.code],
      ["Dịch vụ", order.serviceName],
      ["Lần này đã trả", money(amount)],
      ["Tổng đã trả", money(order.paidAmount)],
    ],
    cta: { label: "Xem tiến độ đơn", url: lookupUrl(order) },
  });
}

export function quoteReadyEmail(order: Order, balance: number): MailMessage {
  const locale = asLocale(order.locale);
  const money = (value: number) => formatVnd(value, locale);
  const quoted = order.quotedPrice ?? 0;
  if (locale === "en") {
    return build(order.customerEmail, `Your final quote is ready – ${order.code}`, {
      heading: "Your final quote is ready",
      paragraphs: [
        "After the survey, VINTA has set the final price for your order. You can pay the remaining amount online from the order page.",
      ],
      rows: [
        ["Order code", order.code],
        ["Final price", money(quoted)],
        ["Already paid", money(order.paidAmount)],
        ["Remaining", money(balance)],
      ],
      cta: { label: "View and pay", url: lookupUrl(order) },
    });
  }
  return build(order.customerEmail, `VINTA gửi báo giá chốt – ${order.code}`, {
    heading: "Báo giá chốt cho đơn của bạn",
    paragraphs: ["Sau khi khảo sát, VINTA đã chốt giá cho đơn của bạn. Bạn có thể thanh toán phần còn lại ngay trên trang đơn hàng."],
    rows: [
      ["Mã đơn", order.code],
      ["Giá chốt", money(quoted)],
      ["Đã trả", money(order.paidAmount)],
      ["Còn lại", money(balance)],
    ],
    cta: { label: "Xem và thanh toán", url: lookupUrl(order) },
  });
}

export function passwordResetEmail(to: string, locale: string, resetUrl: string): MailMessage {
  if (asLocale(locale) === "en") {
    return build(to, "Reset your VINTA password", {
      heading: "Reset your password",
      paragraphs: ["Someone asked to reset the password for this email. The link works for 30 minutes. If it wasn't you, ignore this email."],
      rows: [],
      cta: { label: "Set a new password", url: resetUrl },
    });
  }
  return build(to, "Đặt lại mật khẩu VINTA", {
    heading: "Đặt lại mật khẩu",
    paragraphs: ["Có yêu cầu đặt lại mật khẩu cho email này. Đường dẫn dùng được trong 30 phút. Nếu không phải bạn, cứ bỏ qua email này."],
    rows: [],
    cta: { label: "Đặt mật khẩu mới", url: resetUrl },
  });
}
