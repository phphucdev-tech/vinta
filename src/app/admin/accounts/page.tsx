import type { Metadata } from "next";
import { addAdminAction, setUserRoleAction } from "@/app/actions/admin-ops";
import { getSessionUser, requireAdmin } from "@/server/session";
import { listUsers } from "@/server/users";
import { AdminHeader, EmptyRow, Flash } from "@/components/admin/AdminUi";

export const metadata: Metadata = { title: "Tài khoản quản trị" };

export default async function AdminAccountsPage({ searchParams }: PageProps<"/admin/accounts">) {
  // Layouts are skipped on client navigations, so every page re-checks the role itself.
  await requireAdmin();
  const { ok, err } = await searchParams;
  const me = await getSessionUser();
  const admins = listUsers("admin");
  const customerCount = listUsers("customer").length;

  return (
    <>
      <AdminHeader title="Tài khoản quản trị" />
      <Flash ok={ok} err={err} />
      <div className="table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th scope="col">Tên</th>
              <th scope="col">Email</th>
              <th scope="col">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {admins.length === 0 ? (
              <EmptyRow colSpan={3}>Chưa có tài khoản quản trị.</EmptyRow>
            ) : (
              admins.map((admin) => (
                <tr key={admin.id}>
                  <th scope="row">
                    {admin.name}
                    {admin.id === me?.id ? <span className="admin-sub">Bạn</span> : null}
                  </th>
                  <td>{admin.email}</td>
                  <td>
                    {admin.id === me?.id || admins.length <= 1 ? (
                      <span className="muted">–</span>
                    ) : (
                      <form action={setUserRoleAction.bind(null, admin.id)}>
                        <input type="hidden" name="role" value="customer" />
                        <button type="submit" className="btn btn-ghost btn-small">
                          Gỡ quyền quản trị
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <form action={addAdminAction} className="admin-panel admin-form">
        <h2 className="admin-wide">Thêm người quản trị</h2>
        <p className="muted admin-wide">
          Nhập email đã có tài khoản ({customerCount} tài khoản khách) để cấp quyền. Email mới thì cần thêm tên và mật khẩu tạm (ít nhất 8 ký tự),
          gửi riêng cho người đó và nhắc đổi ngay.
        </p>
        <div className="field">
          <label htmlFor="admin-email">Email</label>
          <input id="admin-email" name="email" type="email" className="input" required autoComplete="off" />
        </div>
        <div className="field">
          <label htmlFor="admin-name">Tên</label>
          <input id="admin-name" name="name" className="input" autoComplete="off" />
        </div>
        <div className="field">
          <label htmlFor="admin-password">Mật khẩu tạm</label>
          <input id="admin-password" name="password" type="password" className="input" autoComplete="new-password" minLength={8} />
        </div>
        <div className="admin-wide">
          <button type="submit" className="btn btn-primary btn-small">
            Cấp quyền quản trị
          </button>
        </div>
      </form>
    </>
  );
}
