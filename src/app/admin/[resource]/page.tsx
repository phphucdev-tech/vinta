import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listResourceRows } from "@/server/admin/resource-store";
import { formatCell } from "@/server/admin/resource-view";
import { fieldLabel, getResource } from "@/server/admin/resources";
import { AdminHeader, EmptyRow, Flash } from "@/components/admin/AdminUi";
import { requireAdmin } from "@/server/session";

export async function generateMetadata({ params }: PageProps<"/admin/[resource]">): Promise<Metadata> {
  const { resource: key } = await params;
  return { title: getResource(key)?.title ?? "Không tìm thấy" };
}

export default async function ResourceListPage({ params, searchParams }: PageProps<"/admin/[resource]">) {
  // Layouts are skipped on client navigations, so every page re-checks the role itself.
  await requireAdmin();
  const { resource: key } = await params;
  const { ok, err } = await searchParams;
  const resource = getResource(key);
  // Child resources (service options, choices) are only reachable from their parent's page.
  if (!resource || resource.parent) notFound();
  const rows = listResourceRows(resource);
  const [titleColumn, ...otherColumns] = resource.listColumns;

  return (
    <>
      <AdminHeader title={resource.title}>
        <Link href={`/admin/${resource.key}/new`} className="btn btn-primary btn-small">
          Thêm {resource.singular}
        </Link>
      </AdminHeader>
      <Flash ok={ok} err={err} />
      <div className="table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              {resource.listColumns.map((column) => (
                <th key={column} scope="col">
                  {fieldLabel(resource, column)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <EmptyRow colSpan={resource.listColumns.length}>
                Chưa có {resource.singular} nào. Bấm “Thêm {resource.singular}” để tạo mục đầu tiên.
              </EmptyRow>
            ) : (
              rows.map((row) => (
                <tr key={String(row.id)}>
                  <th scope="row">
                    <Link href={`/admin/${resource.key}/${String(row.id)}`} className="text-link">
                      {formatCell(resource, titleColumn, row[titleColumn])}
                    </Link>
                  </th>
                  {otherColumns.map((column) => (
                    <td key={column}>{formatCell(resource, column, row[column])}</td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
