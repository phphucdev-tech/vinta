import type { Metadata, Viewport } from "next";
import { Lexend } from "next/font/google";
import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";
import { requireAdmin } from "@/server/session";
import { AdminNav } from "@/components/admin/AdminNav";
import { Logo } from "@/components/brand/Logo";
import "../globals.css";

// Every admin page reads live SQLite rows and the session.
export const dynamic = "force-dynamic";

const lexend = Lexend({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-lexend",
});

export const metadata: Metadata = {
  title: { default: "Quản trị", template: "%s · Quản trị VINTA" },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export const viewport: Viewport = { themeColor: "#1e1424", width: "device-width", initialScale: 1 };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdmin();
  return (
    <html lang="vi" className={lexend.variable}>
      <body className="admin-body">
        <a className="skip-link" href="#admin-main">
          Bỏ qua menu
        </a>
        <div className="admin-shell">
          <aside className="admin-side">
            <Link href="/admin" className="admin-brand" aria-label="Trang quản trị VINTA">
              <Logo variant="reverse" />
            </Link>
            <AdminNav />
            <div className="admin-side-foot">
              <p className="admin-who">{admin.name}</p>
              <p className="admin-who-mail">{admin.email}</p>
              <div className="btn-row">
                <Link href="/" className="admin-side-link">
                  Xem trang web
                </Link>
                <form action={logoutAction}>
                  <button type="submit" className="admin-side-link">
                    Đăng xuất
                  </button>
                </form>
              </div>
            </div>
          </aside>
          <main id="admin-main" className="admin-main">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
