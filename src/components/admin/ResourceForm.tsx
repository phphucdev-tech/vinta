"use client";

import { useActionState, useRef } from "react";
import type { AdminFormState } from "@/app/actions/admin-resources";
import { ImageUploadButton } from "./ImageUpload";

export interface ClientField {
  name: string;
  label: string;
  type: "text" | "slug" | "textarea" | "markdown" | "number" | "checkbox" | "image" | "select" | "date";
  required: boolean;
  max?: number;
  min?: number;
  hint?: string;
  wide: boolean;
  options?: { value: string; label: string }[];
}

type FormValues = Record<string, string | boolean>;

interface ResourceFormProps {
  /** A server action already bound to its target (resource row or settings key). */
  action: (previous: AdminFormState, formData: FormData) => Promise<AdminFormState>;
  fields: ClientField[];
  initial: FormValues;
  submitLabel: string;
}

const IDLE: AdminFormState = { status: "idle" };

interface ControlProps {
  field: ClientField;
  value: string | boolean;
  controlId: string;
  describedBy?: string;
  isInvalid: boolean;
}

function TextControl({ field, value, controlId, describedBy, isInvalid }: ControlProps) {
  const common = {
    id: controlId,
    name: field.name,
    required: field.required,
    "aria-describedby": describedBy,
    "aria-invalid": isInvalid || undefined,
    defaultValue: String(value),
  };
  if (field.type === "textarea") return <textarea className="textarea" rows={4} maxLength={field.max} {...common} />;
  if (field.type === "number") return <input className="input" inputMode="numeric" min={field.min} max={field.max} {...common} />;
  if (field.type === "date") return <input className="input" type="date" {...common} />;
  if (field.type === "select") {
    return (
      <select className="select" {...common}>
        {field.required ? <option value="">Chọn…</option> : null}
        {field.options?.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }
  const isSlug = field.type === "slug";
  return <input className={`input${isSlug ? " mono" : ""}`} maxLength={field.max} spellCheck={!isSlug} autoComplete="off" {...common} />;
}

function ImageControl({ field, value, controlId, describedBy, isInvalid }: ControlProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div className="admin-inline">
      <input
        ref={inputRef}
        id={controlId}
        name={field.name}
        className="input"
        defaultValue={String(value)}
        placeholder="/uploads/… hoặc https://…"
        aria-describedby={describedBy}
        aria-invalid={isInvalid || undefined}
      />
      <ImageUploadButton
        label="Tải ảnh"
        onUploaded={(url) => {
          if (inputRef.current) inputRef.current.value = url;
        }}
      />
    </div>
  );
}

function insertAtCursor(textarea: HTMLTextAreaElement, snippet: string): void {
  const { selectionStart, selectionEnd, value } = textarea;
  textarea.value = `${value.slice(0, selectionStart)}${snippet}${value.slice(selectionEnd)}`;
  const caret = selectionStart + snippet.length;
  textarea.setSelectionRange(caret, caret);
  textarea.focus();
}

function MarkdownControl({ field, value, controlId, describedBy, isInvalid }: ControlProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  return (
    <div className="stack-sm">
      <textarea
        ref={textareaRef}
        id={controlId}
        name={field.name}
        className="textarea textarea-tall mono"
        rows={12}
        maxLength={field.max}
        required={field.required}
        defaultValue={String(value)}
        aria-describedby={describedBy}
        aria-invalid={isInvalid || undefined}
      />
      <ImageUploadButton
        label="Chèn ảnh"
        onUploaded={(url) => {
          if (textareaRef.current) insertAtCursor(textareaRef.current, `\n![](${url})\n`);
        }}
      />
    </div>
  );
}

function FieldRow({ field, value, error }: { field: ClientField; value: string | boolean; error?: string }) {
  const controlId = `admin-${field.name}`;
  const hintId = field.hint ? `${controlId}-hint` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  const props: ControlProps = { field, value, controlId, describedBy, isInvalid: Boolean(error) };

  if (field.type === "checkbox") {
    return (
      <label className="check admin-check admin-wide">
        <input type="checkbox" name={field.name} defaultChecked={value === true} />
        <span>{field.label}</span>
      </label>
    );
  }

  const control =
    field.type === "image" ? <ImageControl {...props} /> : field.type === "markdown" ? <MarkdownControl {...props} /> : <TextControl {...props} />;

  return (
    <div className={`field${field.wide ? " admin-wide" : ""}`}>
      <label htmlFor={controlId}>
        {field.label}
        {field.required ? <span aria-hidden="true"> *</span> : null}
      </label>
      {control}
      {field.hint ? (
        <p id={hintId} className="hint">
          {field.hint}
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

/** One generic editor for admin tables and settings; field specs come from src/server/admin/. */
export function ResourceForm({ action, fields, initial, submitLabel }: ResourceFormProps) {
  const [state, formAction, isPending] = useActionState(action, IDLE);
  const values = state.values ?? initial;

  return (
    <form action={formAction} className="admin-form" noValidate>
      {state.error ? (
        <p className="form-alert admin-wide" role="alert">
          {state.error}
        </p>
      ) : null}
      {fields.map((field) => (
        <FieldRow key={field.name} field={field} value={values[field.name] ?? ""} error={state.fieldErrors?.[field.name]} />
      ))}
      <div className="admin-wide admin-form-foot">
        <button type="submit" className="btn btn-primary" disabled={isPending}>
          {isPending ? "Đang lưu…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
