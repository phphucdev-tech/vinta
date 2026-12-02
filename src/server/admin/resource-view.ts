import "server-only";
import type { ClientField } from "@/components/admin/ResourceForm";
import { getResourceRow } from "./resource-store";
import { getResource, type FormValue, type ResourceSpec } from "./resources";

const VND = new Intl.NumberFormat("vi-VN");
const DATE = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" });
const MONEY_FIELDS = new Set(["basePrice", "unitPrice", "priceDelta"]);
const MAX_CELL_CHARS = 90;

/** Field specs stripped of server-only callbacks so they can cross into the client form. */
export function toClientFields(resource: ResourceSpec): ClientField[] {
  return resource.fields.map((field) => ({
    name: field.name,
    label: field.label,
    type: field.type,
    required: field.required ?? false,
    max: field.max,
    min: field.min,
    hint: field.hint,
    wide: field.wide ?? false,
    options: field.options?.(),
  }));
}

export function formatCell(resource: ResourceSpec, name: string, value: FormValue | undefined): string {
  const field = resource.fields.find((candidate) => candidate.name === name);
  if (value === null || value === undefined || value === "") return field?.nullable && MONEY_FIELDS.has(name) ? "Báo giá sau" : "–";
  if (field?.type === "checkbox") return value ? "Có" : "Không";
  if (value instanceof Date) return DATE.format(value);
  if (typeof value === "number" && MONEY_FIELDS.has(name)) return `${VND.format(value)} đ`;
  if (field?.type === "select") {
    return field.options?.().find((option) => option.value === String(value))?.label ?? String(value);
  }
  const text = String(value);
  return text.length > MAX_CELL_CHARS ? `${text.slice(0, MAX_CELL_CHARS)}…` : text;
}

export interface Crumb {
  href: string;
  label: string;
}

/** Walks up parent links (choice → option → service) to build breadcrumbs. */
export function resourceCrumbs(resource: ResourceSpec, parentId: number | null): Crumb[] {
  if (!resource.parent || parentId === null) return [{ href: `/admin/${resource.key}`, label: resource.title }];
  const parentResource = getResource(resource.parent.resource);
  if (!parentResource) return [];
  const parentRow = getResourceRow(parentResource, parentId);
  if (!parentRow) return [];
  const grandParentId = parentResource.parent ? Number(parentRow[parentResource.parent.field]) : null;
  return [
    ...resourceCrumbs(parentResource, grandParentId),
    { href: `/admin/${parentResource.key}/${parentId}`, label: rowTitle(parentResource, parentRow) },
  ];
}

export function rowTitle(resource: ResourceSpec, row: Record<string, FormValue>): string {
  const [titleField] = resource.listColumns;
  const value = titleField ? row[titleField] : null;
  return typeof value === "string" && value ? value : `#${String(row.id)}`;
}
