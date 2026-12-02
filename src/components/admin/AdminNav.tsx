"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface NavGroup {
  title: string;
  items: { href: string; label: string }[];
}

const NAV_GROUPS: readonly NavGroup[] = [
  {
    title: "Bán hàng",
    items: [
      { href: "/admin", label: "Tổng quan" },
      { href: "/admin/orders", label: "Đơn hàng" },
      { href: "/admin/payments", label: "Giao dịch PayOS" },
      { href: "/admin/leads", label: "Yêu cầu liên hệ" },
      { href: "/admin/customers", label: "Khách hàng" },
    ],
  },
  {
    title: "Nội dung",
    items: [
      { href: "/admin/services", label: "Dịch vụ & giá" },
      { href: "/admin/posts", label: "Bài viết" },
      { href: "/admin/post-categories", label: "Chuyên mục blog" },
      { href: "/admin/faqs", label: "Câu hỏi thường gặp" },
      { href: "/admin/projects", label: "Dự án" },
      { href: "/admin/team", label: "Đội ngũ" },
      { href: "/admin/settings", label: "Nội dung chung" },
    ],
  },
  {
    title: "Hệ thống",
    items: [
      { href: "/admin/config", label: "Cấu hình máy chủ" },
      { href: "/admin/accounts", label: "Tài khoản quản trị" },
    ],
  },
];

/** Child resources (service options, choices) highlight their top-level section. */
const SECTION_ALIASES: Record<string, string> = {
  "/admin/service-options": "/admin/services",
  "/admin/option-choices": "/admin/services",
};

function sectionOf(pathname: string): string {
  const [, , section] = pathname.split("/");
  const base = section ? `/admin/${section}` : "/admin";
  return SECTION_ALIASES[base] ?? base;
}

export function AdminNav() {
  const activeSection = sectionOf(usePathname());
  return (
    <nav className="admin-nav" aria-label="Quản trị">
      {NAV_GROUPS.map((group) => (
        <div key={group.title} className="admin-nav-group">
          <p className="admin-nav-title">{group.title}</p>
          <ul>
            {group.items.map((item) => (
              <li key={item.href}>
                <Link href={item.href} aria-current={item.href === activeSection ? "page" : undefined}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
