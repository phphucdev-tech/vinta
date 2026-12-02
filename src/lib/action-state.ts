/** Result shape every form server action returns; error strings are i18n keys under "errors". */
export interface ActionState {
  status: "idle" | "success" | "error";
  /** Form-level error key, e.g. "rate_limited". */
  error?: string;
  /** Field name → error key. */
  fieldErrors?: Record<string, string>;
  /** Optional payload for the success view (e.g. an order code). */
  result?: Record<string, string>;
  /** Echo of submitted text fields so React 19's post-action form reset doesn't wipe them. */
  values?: Record<string, string>;
}

export const IDLE_STATE: ActionState = { status: "idle" };

export const HONEYPOT_FIELD = "website";

/** Text fields to echo back on a failed submit; never includes the honeypot. */
export function echoValues(formData: FormData, fields: readonly string[]): Record<string, string> {
  return Object.fromEntries(fields.filter((field) => field !== HONEYPOT_FIELD).map((field) => [field, formText(formData, field)]));
}

export function formText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}
