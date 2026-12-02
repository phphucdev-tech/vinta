import type { Metadata } from "next";
import Link from "next/link";
import { updateLeadAction } from "@/app/actions/admin-ops";
import { listLeads } from "@/server/admin/queries";
import { LEAD_STATUSES, type Lead, type LeadStatus } from "@/server/db/schema";
import { AdminHeader, dateTime, Flash, StatusTag, statusLabel } from "@/components/admin/AdminUi";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Yêu cầu liên hệ" };

function readStatus(raw: unknown): LeadStatus | undefined {
  return typeof raw === "string" && (LEAD_STATUSES as readonly string[]).includes(raw) ? (raw as LeadStatus) : undefined;
}

function LeadCard({ lead }: { lead: Lead }) {
  return (
    <li id={`lead-${lead.id}`} className="admin-panel">
      <div className="admin-head">
        <div>
          <h2>{lead.name}</h2>
          <p className="muted">
            {dateTime(lead.createdAt)}
            {lead.topic ? ` · ${lead.topic}` : ""} · {lead.locale.toUpperCase()}
          </p>
        </div>
        <StatusTag status={lead.status} />
      </div>
      <dl className="admin-dl">
        <dt>Điện thoại</dt>
        <dd>
          <a href={`tel:${lead.phone}`} className="text-link">
            {lead.phone}
          </a>
        </dd>
        <dt>Email</dt>
        <dd>
          {lead.email ? (
            <a href={`mailto:${lead.email}`} className="text-link">
              {lead.email}
            </a>
          ) : (
            "–"
          )}
        </dd>
        <dt>Công ty</dt>
        <dd>{lead.company || "–"}</dd>
      </dl>
      <p className="admin-pre">{lead.message || "Không có lời nhắn."}</p>
      <form action={updateLeadAction.bind(null, lead.id)} className="admin-inline">
        <select name="status" className="select" defaultValue={lead.status} aria-label="Trạng thái">
          {LEAD_STATUSES.map((value) => (
            <option key={value} value={value}>
              {statusLabel(value)}
            </option>
          ))}
        </select>
        <input name="note" className="input" defaultValue={lead.note} placeholder="Ghi chú nội bộ" maxLength={4000} aria-label="Ghi chú" />
        <button type="submit" className="btn btn-ink btn-small">
          Lưu
        </button>
      </form>
    </li>
  );
}

export default async function AdminLeadsPage({ searchParams }: PageProps<"/admin/leads">) {
  // Layouts are skipped on client navigations, so every page re-checks the role itself.
  await requireAdmin();
  const { status: rawStatus, ok, err } = await searchParams;
  const status = readStatus(rawStatus);
  const leads = listLeads(status);

  return (
    <>
      <AdminHeader title="Yêu cầu liên hệ" />
      <Flash ok={ok} err={err} />
      <nav className="admin-chips" aria-label="Lọc theo trạng thái">
        <Link href="/admin/leads" aria-current={status ? undefined : "page"}>
          Tất cả
        </Link>
        {LEAD_STATUSES.map((value) => (
          <Link key={value} href={`/admin/leads?status=${value}`} aria-current={status === value ? "page" : undefined}>
            {statusLabel(value)}
          </Link>
        ))}
      </nav>
      {leads.length === 0 ? (
        <p className="admin-empty">{status ? "Không có yêu cầu nào ở trạng thái này." : "Chưa có ai gửi form liên hệ."}</p>
      ) : (
        <ul className="admin-cards">
          {leads.map((lead) => (
            <LeadCard key={lead.id} lead={lead} />
          ))}
        </ul>
      )}
    </>
  );
}
