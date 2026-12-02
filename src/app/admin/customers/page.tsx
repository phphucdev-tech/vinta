import type { Metadata } from "next";
import Link from "next/link";
import { listCustomers } from "@/server/admin/queries";
import { AdminHeader, dateTime, EmptyRow, vnd } from "@/components/admin/AdminUi";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Khách hàng" };

const MAX_QUERY = 80;

export default async function AdminCustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  // Layouts are skipped on client navigations, so every page re-checks the role itself.
  await requireAdmin();
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, MAX_QUERY) : "";
  const customers = listCustomers(query);

  return (
    <>
      <AdminHeader title="Khách hàng" />
      <p className="muted">Gộp theo email đặt hàng, gồm cả khách mua không cần tài khoản.</p>
      <form className="admin-toolbar" role="search">
        <div className="field">
          <label htmlFor="customer-q">Tìm</label>
          <input id="customer-q" name="q" className="input" defaultValue={query} placeholder="Tên, SĐT, email" maxLength={MAX_QUERY} />
        </div>
        <button type="submit" className="btn btn-ink btn-small">
          Tìm
        </button>
      </form>
      <div className="table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th scope="col">Khách</th>
              <th scope="col">Liên hệ</th>
              <th scope="col">Số đơn</th>
              <th scope="col">Đã trả</th>
              <th scope="col">Đơn gần nhất</th>
              <th scope="col">Tài khoản</th>
            </tr>
          </thead>
          <tbody>
            {customers.length === 0 ? (
              <EmptyRow colSpan={6}>{query ? "Không tìm thấy khách khớp." : "Chưa có khách nào đặt đơn."}</EmptyRow>
            ) : (
              customers.map((customer) => (
                <tr key={customer.email}>
                  <th scope="row">
                    <Link href={`/admin/orders?q=${encodeURIComponent(customer.email)}`} className="text-link">
                      {customer.name}
                    </Link>
                  </th>
                  <td>
                    {customer.phone}
                    <span className="admin-sub">{customer.email}</span>
                  </td>
                  <td className="num">{customer.orderCount}</td>
                  <td className="num">{vnd(customer.paidTotal)}</td>
                  <td>{dateTime(customer.lastOrderAt)}</td>
                  <td>{customer.hasAccount ? "Có" : "Khách vãng lai"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
