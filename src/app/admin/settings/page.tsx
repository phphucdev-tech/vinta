import type { Metadata } from "next";
import { saveSettingsAction } from "@/app/actions/admin-ops";
import { SETTINGS_FORMS, settingToForm, type SettingsForm } from "@/server/admin/settings-forms";
import { getSetting } from "@/server/settings";
import { ResourceForm, type ClientField } from "@/components/admin/ResourceForm";
import { AdminHeader, Flash } from "@/components/admin/AdminUi";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Nội dung chung" };

function clientFields(form: SettingsForm): ClientField[] {
  return form.fields.map((field) => ({
    name: field.name,
    label: field.label,
    type: field.type,
    required: field.required ?? false,
    max: field.max,
    min: field.min,
    hint: field.hint,
    wide: field.wide ?? false,
  }));
}

export default async function AdminSettingsPage({ searchParams }: PageProps<"/admin/settings">) {
  // Layouts are skipped on client navigations, so every page re-checks the role itself.
  await requireAdmin();
  const { ok, err } = await searchParams;
  return (
    <>
      <AdminHeader title="Nội dung chung" />
      <Flash ok={ok} err={err} />
      <nav className="admin-chips" aria-label="Nhóm nội dung">
        {SETTINGS_FORMS.map((form) => (
          <a key={form.key} href={`#${form.key}`}>
            {form.title}
          </a>
        ))}
      </nav>
      {SETTINGS_FORMS.map((form) => (
        <section key={form.key} id={form.key} className="admin-section" aria-labelledby={`${form.key}-title`}>
          <h2 id={`${form.key}-title`}>{form.title}</h2>
          <p className="muted">{form.description}</p>
          <ResourceForm
            action={saveSettingsAction.bind(null, form.key)}
            fields={clientFields(form)}
            initial={settingToForm(getSetting(form.key))}
            submitLabel={`Lưu ${form.title.toLowerCase()}`}
          />
        </section>
      ))}
    </>
  );
}
