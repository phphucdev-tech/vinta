import type { Metadata } from "next";
import { getEnv, isPayosConfigured, type AppEnv } from "@/server/env";
import { AdminHeader } from "@/components/admin/AdminUi";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Cấu hình máy chủ" };

/** Secrets are reported as set / not set only; their values never reach the page. */
const SECRET_KEYS = new Set<keyof AppEnv>([
  "AUTH_SECRET",
  "ADMIN_PASSWORD",
  "PAYOS_CLIENT_ID",
  "PAYOS_API_KEY",
  "PAYOS_CHECKSUM_KEY",
  "SMTP_PASSWORD",
  "TELEGRAM_BOT_TOKEN",
  "CRON_SECRET",
]);

interface ConfigGroup {
  title: string;
  keys: (keyof AppEnv)[];
}

const GROUPS: readonly ConfigGroup[] = [
  { title: "Chung", keys: ["NODE_ENV", "SITE_URL", "DATABASE_PATH", "UPLOAD_DIR", "AUTH_SECRET"] },
  { title: "Tài khoản quản trị đầu tiên", keys: ["ADMIN_EMAIL", "ADMIN_NAME", "ADMIN_PASSWORD"] },
  { title: "PayOS", keys: ["PAYOS_MODE", "PAYOS_CLIENT_ID", "PAYOS_API_KEY", "PAYOS_CHECKSUM_KEY", "PAYOS_LINK_TTL_MINUTES"] },
  { title: "Email (SMTP)", keys: ["SMTP_HOST", "SMTP_PORT", "SMTP_SECURE", "SMTP_USER", "SMTP_PASSWORD", "MAIL_FROM", "ADMIN_NOTIFY_EMAIL"] },
  { title: "Telegram", keys: ["TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID"] },
  { title: "Đối soát", keys: ["CRON_SECRET", "RECONCILE_INTERVAL_SECONDS"] },
];

function displayValue(env: AppEnv, key: keyof AppEnv): { text: string; isMissing: boolean } {
  const value = env[key];
  const isMissing = value === undefined || value === "";
  if (SECRET_KEYS.has(key)) return { text: isMissing ? "Chưa đặt" : "Đã đặt (ẩn)", isMissing };
  return { text: isMissing ? "Chưa đặt" : String(value), isMissing };
}

function payosSummary(env: AppEnv): string {
  if (env.PAYOS_MODE === "mock") return "giả lập, không thu tiền thật";
  return isPayosConfigured(env) ? "thật, đủ khóa" : "thật nhưng thiếu khóa";
}

export default async function AdminConfigPage() {
  // Layouts are skipped on client navigations, so every page re-checks the role itself.
  await requireAdmin();
  const env = getEnv();
  return (
    <>
      <AdminHeader title="Cấu hình máy chủ" />
      <p className="muted">
        Chỉ xem. Các giá trị này nằm trong tệp <code>.env</code> trên máy chủ; sửa ở đó rồi khởi động lại dịch vụ. Khóa bí mật chỉ báo đã đặt
        hay chưa.
      </p>
      <p>
        PayOS: <strong>{payosSummary(env)}</strong>
      </p>
      <div className="admin-columns">
        {GROUPS.map((group) => (
          <section key={group.title} className="admin-panel" aria-label={group.title}>
            <h2>{group.title}</h2>
            <dl className="admin-dl">
              {group.keys.map((key) => {
                const { text, isMissing } = displayValue(env, key);
                return (
                  <div key={key} className="admin-dl-row">
                    <dt className="mono">{key}</dt>
                    <dd className={isMissing ? "muted" : undefined}>{text}</dd>
                  </div>
                );
              })}
            </dl>
          </section>
        ))}
      </div>
    </>
  );
}
