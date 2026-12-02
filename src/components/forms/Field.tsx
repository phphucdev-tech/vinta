import type { InputHTMLAttributes, ReactNode } from "react";
import { HONEYPOT_FIELD } from "@/lib/action-state";

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  name: string;
  label: string;
  hint?: ReactNode;
  /** Already-translated message. */
  error?: string;
  multiline?: boolean;
}

/** Label, control, hint and error wired together with ids so screen readers announce the error. */
export function Field({ name, label, hint, error, multiline = false, id, ...inputProps }: FieldProps) {
  const controlId = id ?? `field-${name}`;
  const hintId = hint ? `${controlId}-hint` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  const shared = { id: controlId, name, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy };

  return (
    <div className="field">
      <label htmlFor={controlId}>{label}</label>
      {multiline ? (
        <textarea
          className="textarea"
          {...shared}
          required={inputProps.required}
          maxLength={inputProps.maxLength}
          defaultValue={inputProps.defaultValue as string | undefined}
        />
      ) : (
        <input className="input" {...shared} {...inputProps} />
      )}
      {hint ? (
        <p id={hintId} className="hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="field-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function Honeypot() {
  return (
    <div className="hp-field" aria-hidden="true">
      <label htmlFor={`hp-${HONEYPOT_FIELD}`}>Website</label>
      <input id={`hp-${HONEYPOT_FIELD}`} name={HONEYPOT_FIELD} type="text" tabIndex={-1} autoComplete="off" />
    </div>
  );
}
