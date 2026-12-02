import "server-only";
import { eq } from "drizzle-orm";
import type { SQLiteTable } from "drizzle-orm/sqlite-core";
import { getDb } from "@/server/db/client";
import type { FieldSpec, FormValue, ResourceSpec, RowValues } from "./resources";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
/** Uploaded files live under /uploads, bundled art under /illustrations; external images must be https. */
const IMAGE_URL_PATTERN = /^(\/(uploads|illustrations)\/[a-z0-9-]+\.[a-z0-9]+|https:\/\/\S+)$/i;
const VN_DAY_OFFSET = "T09:00:00+07:00";

export type FieldErrors = Record<string, string>;

export interface ParsedForm {
  values: RowValues;
  errors: FieldErrors;
}

export class ResourceWriteError extends Error {
  constructor(
    message: string,
    readonly field?: string,
  ) {
    super(message);
    this.name = "ResourceWriteError";
  }
}

// Drizzle's generic table type cannot express "any of our tables"; rows are validated by FieldSpec instead.
type LooseTable = SQLiteTable & Record<string, never>;

function readText(formData: FormData, name: string): string {
  const raw = formData.get(name);
  return typeof raw === "string" ? raw.trim() : "";
}

function parseNumber(field: FieldSpec, raw: string): { value: FormValue; error?: string } {
  if (raw === "") {
    if (field.required) return { value: null, error: "Bắt buộc nhập." };
    return { value: field.nullable ? null : 0 };
  }
  const normalized = raw.replace(/[.\s,]/g, "");
  if (!/^-?\d+$/.test(normalized)) return { value: null, error: "Chỉ nhập số nguyên." };
  const value = Number(normalized);
  if (field.min !== undefined && value < field.min) return { value, error: `Tối thiểu ${field.min}.` };
  if (field.max !== undefined && value > field.max) return { value, error: `Tối đa ${field.max}.` };
  return { value };
}

function parseSelect(field: FieldSpec, raw: string): { value: FormValue; error?: string } {
  if (raw === "") return field.required ? { value: null, error: "Bắt buộc chọn." } : { value: null };
  const allowed = field.options?.().map((option) => option.value) ?? [];
  if (!allowed.includes(raw)) return { value: null, error: "Lựa chọn không hợp lệ." };
  // Foreign-key selects (categoryId) carry numeric ids; enum selects carry strings.
  return { value: field.name.endsWith("Id") ? Number(raw) : raw };
}

function parseDate(raw: string): { value: FormValue; error?: string } {
  if (raw === "") return { value: null };
  if (!DATE_PATTERN.test(raw)) return { value: null, error: "Ngày không hợp lệ." };
  const value = new Date(`${raw}${VN_DAY_OFFSET}`);
  return Number.isNaN(value.getTime()) ? { value: null, error: "Ngày không hợp lệ." } : { value };
}

function parseTextual(field: FieldSpec, raw: string): { value: FormValue; error?: string } {
  if (raw === "") {
    if (field.required) return { value: "", error: "Bắt buộc nhập." };
    return { value: field.type === "image" ? null : "" };
  }
  if (field.max !== undefined && raw.length > field.max) return { value: raw, error: `Tối đa ${field.max} ký tự.` };
  if (field.type === "slug" && !SLUG_PATTERN.test(raw)) return { value: raw, error: "Chỉ dùng chữ thường không dấu, số và dấu gạch ngang." };
  if (field.type === "image" && !IMAGE_URL_PATTERN.test(raw)) return { value: raw, error: "Dùng ảnh đã tải lên hoặc đường dẫn https." };
  return { value: raw };
}

function parseField(field: FieldSpec, formData: FormData): { value: FormValue; error?: string } {
  if (field.type === "checkbox") return { value: formData.get(field.name) === "on" };
  const raw = readText(formData, field.name);
  if (field.type === "number") return parseNumber(field, raw);
  if (field.type === "select") return parseSelect(field, raw);
  if (field.type === "date") return parseDate(raw);
  return parseTextual(field, raw);
}

export function parseFields(fields: readonly FieldSpec[], formData: FormData): ParsedForm {
  const entries = fields.map((field) => [field.name, parseField(field, formData)] as const);
  const values: RowValues = Object.fromEntries(entries.map(([name, parsed]) => [name, parsed.value]));
  const errors: FieldErrors = Object.fromEntries(
    entries.filter(([, parsed]) => parsed.error).map(([name, parsed]) => [name, parsed.error as string]),
  );
  return { values, errors };
}

export function parseResourceForm(resource: ResourceSpec, formData: FormData): ParsedForm {
  const parsed = parseFields(resource.fields, formData);
  if (Object.keys(parsed.errors).length > 0) return parsed;
  const rowError = resource.validate?.(parsed.values);
  return rowError ? { ...parsed, errors: { _form: rowError } } : parsed;
}

export function listResourceRows(resource: ResourceSpec, parentId?: number): RowValues[] {
  const query = getDb().select().from(resource.table as LooseTable);
  const filtered = resource.parent && parentId !== undefined ? query.where(eq(resource.parent.column, parentId)) : query;
  return filtered.orderBy(...resource.orderBy).all() as RowValues[];
}

export function getResourceRow(resource: ResourceSpec, id: number): RowValues | null {
  const row = getDb()
    .select()
    .from(resource.table as LooseTable)
    .where(eq(resource.idColumn, id))
    .get();
  return (row as RowValues | undefined) ?? null;
}

function sqliteCode(error: unknown): string {
  return typeof error === "object" && error !== null && "code" in error ? String((error as { code: unknown }).code) : "";
}

function uniqueField(resource: ResourceSpec): string | undefined {
  return resource.fields.find((field) => field.type === "slug" && field.name !== "groupKey")?.name;
}

/** Inserts or updates one row and returns its id. Unique and FK violations become field errors. */
export function saveResourceRow(resource: ResourceSpec, id: number | null, values: RowValues, parentId?: number): number {
  const prepared = resource.prepare ? resource.prepare(values) : values;
  const withParent = resource.parent && parentId !== undefined ? { ...prepared, [resource.parent.field]: parentId } : prepared;
  const table = resource.table as LooseTable;
  try {
    if (id === null) {
      const inserted = getDb().insert(table).values(withParent as never).returning().get() as RowValues;
      return Number(inserted.id);
    }
    getDb().update(table).set(withParent as never).where(eq(resource.idColumn, id)).run();
    return id;
  } catch (error) {
    if (sqliteCode(error) === "SQLITE_CONSTRAINT_UNIQUE") {
      throw new ResourceWriteError("Mã này đã được dùng ở một mục khác.", uniqueField(resource));
    }
    if (sqliteCode(error) === "SQLITE_CONSTRAINT_FOREIGNKEY") {
      throw new ResourceWriteError("Mục cha không còn tồn tại.");
    }
    throw error;
  }
}

export function deleteResourceRow(resource: ResourceSpec, id: number): void {
  if (!resource.canDelete) throw new ResourceWriteError("Mục này không xóa được, hãy tắt hiển thị.");
  try {
    getDb()
      .delete(resource.table as LooseTable)
      .where(eq(resource.idColumn, id))
      .run();
  } catch (error) {
    if (sqliteCode(error) === "SQLITE_CONSTRAINT_FOREIGNKEY") {
      throw new ResourceWriteError("Mục này đang được dùng ở nơi khác nên không xóa được.");
    }
    throw error;
  }
}

/** Converts DB values into what form inputs expect: dates as YYYY-MM-DD, nulls as empty. */
export function toFormValues(resource: ResourceSpec, row: RowValues | null): Record<string, string | boolean> {
  return Object.fromEntries(
    resource.fields.map((field) => {
      const value = row?.[field.name] ?? null;
      if (field.type === "checkbox") return [field.name, row ? Boolean(value) : field.name === "isActive"];
      if (value instanceof Date) return [field.name, formatVnDate(value)];
      return [field.name, value === null ? "" : String(value)];
    }),
  );
}

function formatVnDate(value: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(value);
}
