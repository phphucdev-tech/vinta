import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteResourceAction, saveResourceAction } from "@/app/actions/admin-resources";
import { getResourceRow, listResourceRows, toFormValues } from "@/server/admin/resource-store";
import { formatCell, resourceCrumbs, rowTitle, toClientFields } from "@/server/admin/resource-view";
import { fieldLabel, getResource, type ResourceSpec, type RowValues } from "@/server/admin/resources";
import { AdminHeader, EmptyRow, Flash } from "@/components/admin/AdminUi";
import { ResourceForm } from "@/components/admin/ResourceForm";
import { requireAdmin } from "@/server/session";

const NEW_ID = "new";

function parseId(raw: string): number | null {
  return /^\d{1,9}$/.test(raw) ? Number(raw) : null;
}

export async function generateMetadata({ params }: PageProps<"/admin/[resource]/[id]">): Promise<Metadata> {
  const { resource: key, id } = await params;
  const resource = getResource(key);
  return { title: resource ? `${id === NEW_ID ? "Thêm" : "Sửa"} ${resource.singular}` : "Không tìm thấy" };
}

type ChildLink = NonNullable<ResourceSpec["children"]>[number];

function ChildSection({ parent, parentId, child }: { parent: ResourceSpec; parentId: number; child: ChildLink }) {
  const childResource = getResource(child.resource);
  if (!childResource) return null;
  const rows = listResourceRows(childResource, parentId);
  const [titleColumn, ...otherColumns] = childResource.listColumns;
  return (
    <section className="admin-section" aria-labelledby={`child-${child.resource}`}>
      <div className="admin-head">
        <h2 id={`child-${child.resource}`}>{child.title}</h2>
        <Link href={`/admin/${childResource.key}/new?parent=${parentId}`} className="btn btn-ghost btn-small">
          Thêm {childResource.singular}
        </Link>
      </div>
      <div className="table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              {childResource.listColumns.map((column) => (
                <th key={column} scope="col">
                  {fieldLabel(childResource, column)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <EmptyRow colSpan={childResource.listColumns.length}>Chưa có {childResource.singular} nào cho {parent.singular} này.</EmptyRow>
            ) : (
              rows.map((row) => (
                <tr key={String(row.id)}>
                  <th scope="row">
                    <Link href={`/admin/${childResource.key}/${String(row.id)}`} className="text-link">
                      {formatCell(childResource, titleColumn, row[titleColumn])}
                    </Link>
                  </th>
                  {otherColumns.map((column) => (
                    <td key={column}>{formatCell(childResource, column, row[column])}</td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function resolveParentId(resource: ResourceSpec, row: RowValues | null, rawParent: unknown): number | null {
  if (!resource.parent) return null;
  if (row) return Number(row[resource.parent.field]);
  return typeof rawParent === "string" ? parseId(rawParent) : null;
}

export default async function ResourceEditPage({ params, searchParams }: PageProps<"/admin/[resource]/[id]">) {
  // Layouts are skipped on client navigations, so every page re-checks the role itself.
  await requireAdmin();
  const { resource: key, id: rawId } = await params;
  const { ok, err, parent: rawParent } = await searchParams;
  const resource = getResource(key);
  if (!resource) notFound();

  const isNew = rawId === NEW_ID;
  const id = isNew ? null : parseId(rawId);
  if (!isNew && id === null) notFound();
  const row = id === null ? null : getResourceRow(resource, id);
  if (!isNew && !row) notFound();

  const parentId = resolveParentId(resource, row, rawParent);
  if (resource.parent && parentId === null) notFound();
  const crumbs = resourceCrumbs(resource, parentId);
  const backPath = crumbs.at(-1)?.href ?? `/admin/${resource.key}`;
  const publicPath = row ? resource.publicPath?.(row) : null;
  const title = row ? rowTitle(resource, row) : `Thêm ${resource.singular}`;

  return (
    <>
      <AdminHeader title={title} crumbs={crumbs}>
        {publicPath ? (
          <Link href={publicPath} className="btn btn-ghost btn-small" target="_blank" rel="noopener noreferrer">
            Xem trên web
          </Link>
        ) : null}
      </AdminHeader>
      <Flash ok={ok} err={err} />
      <ResourceForm
        key={`${resource.key}-${id ?? NEW_ID}`}
        action={saveResourceAction.bind(null, resource.key, id, parentId)}
        fields={toClientFields(resource)}
        initial={toFormValues(resource, row)}
        submitLabel={isNew ? `Tạo ${resource.singular}` : "Lưu thay đổi"}
      />
      {id !== null
        ? resource.children?.map((child) => <ChildSection key={child.resource} parent={resource} parentId={id} child={child} />)
        : null}
      {id !== null && resource.canDelete ? (
        <form action={deleteResourceAction.bind(null, resource.key, id, backPath)} className="admin-danger">
          <p>Xóa {resource.singular} này. Không hoàn tác được.</p>
          <label className="check">
            <input type="checkbox" name="confirm" required />
            <span>Tôi chắc chắn</span>
          </label>
          <button type="submit" className="btn btn-ghost btn-small admin-danger-btn">
            Xóa {resource.singular}
          </button>
        </form>
      ) : null}
    </>
  );
}
