"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { lookupOrderAction, payOrderAction } from "@/app/actions/order";
import { IDLE_STATE } from "@/lib/action-state";
import { Field } from "@/components/forms/Field";

export function LookupForm({ defaultCode }: { defaultCode: string }) {
  const t = useTranslations("lookup");
  const te = useTranslations("errors");
  const [state, formAction, isPending] = useActionState(lookupOrderAction, IDLE_STATE);
  const errorFor = (field: string) => (state.fieldErrors?.[field] ? te(state.fieldErrors[field]) : undefined);

  return (
    <form action={formAction} className="form" noValidate>
      {state.error ? (
        <p className="form-alert" role="alert">
          {te(state.error)}
        </p>
      ) : null}
      <Field
        name="code"
        label={t("code")}
        required
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        placeholder="VT-261202-K7QM"
        defaultValue={state.values?.code ?? defaultCode}
        error={errorFor("code")}
      />
      <Field name="contact" label={t("contact")} required autoComplete="email" defaultValue={state.values?.contact ?? ""} error={errorFor("contact")} />
      <div>
        <button type="submit" className="btn btn-primary" disabled={isPending}>
          {t("submit")}
        </button>
      </div>
    </form>
  );
}

export function PayButton({ orderCode, label }: { orderCode: string; label: string }) {
  const te = useTranslations("errors");
  const ta = useTranslations("auth");
  const [state, formAction, isPending] = useActionState(payOrderAction, IDLE_STATE);
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="code" value={orderCode} />
      <button type="submit" className="btn btn-primary" disabled={isPending}>
        {isPending ? ta("working") : label}
      </button>
      {state.error ? (
        <p className="form-alert" role="alert">
          {te(state.error)}
        </p>
      ) : null}
    </form>
  );
}
