"use server";

import { redirect } from "next/navigation";
import { getResource, type ResourceSpec } from "@/server/admin/resources";
import { deleteResourceRow, parseResourceForm, ResourceWriteError, saveResourceRow } from "@/server/admin/resource-store";
import { logger } from "@/server/logger";
import { assertAdmin } from "@/server/session";

export interface AdminFormState {
  status: "idle" | "error";
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string | boolean>;
}

function echoForm(resource: ResourceSpec, formData: FormData): Record<string, string | boolean> {
  return Object.fromEntries(
    resource.fields.map((field) => {
      const raw = formData.get(field.name);
      if (field.type === "checkbox") return [field.name, raw === "on"];
      return [field.name, typeof raw === "string" ? raw : ""];
    }),
  );
}

function requireResource(key: string): ResourceSpec {
  const resource = getResource(key);
  if (!resource) throw new Error(`unknown admin resource ${key}`);
  return resource;
}

export async function saveResourceAction(
  resourceKey: string,
  id: number | null,
  parentId: number | null,
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  const admin = await assertAdmin();
  const resource = requireResource(resourceKey);
  if (resource.parent && parentId === null && id === null) return { status: "error", error: "Thiếu mục cha." };

  const { values, errors } = parseResourceForm(resource, formData);
  if (Object.keys(errors).length > 0) {
    const { _form: formError, ...fieldErrors } = errors;
    return { status: "error", error: formError ?? "Kiểm tra lại các ô báo lỗi.", fieldErrors, values: echoForm(resource, formData) };
  }

  let savedId: number;
  try {
    savedId = saveResourceRow(resource, id, values, parentId ?? undefined);
  } catch (error) {
    if (!(error instanceof ResourceWriteError)) throw error;
    return {
      status: "error",
      error: error.message,
      fieldErrors: error.field ? { [error.field]: error.message } : undefined,
      values: echoForm(resource, formData),
    };
  }
  logger.info("admin.resource_saved", { resource: resource.key, id: savedId, adminId: admin.id, created: id === null });
  redirect(`/admin/${resource.key}/${savedId}?ok=saved`);
}

export async function deleteResourceAction(resourceKey: string, id: number, backPath: string): Promise<void> {
  const admin = await assertAdmin();
  const resource = requireResource(resourceKey);
  // backPath is built server-side from the resource tree; still refuse anything outside /admin.
  const safeBack = backPath.startsWith("/admin/") ? backPath : `/admin/${resource.key}`;
  try {
    deleteResourceRow(resource, id);
  } catch (error) {
    if (!(error instanceof ResourceWriteError)) throw error;
    redirect(`/admin/${resource.key}/${id}?err=delete_blocked`);
  }
  logger.info("admin.resource_deleted", { resource: resource.key, id, adminId: admin.id });
  redirect(`${safeBack}?ok=deleted`);
}
