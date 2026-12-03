"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { submitLeadAction } from "@/app/actions/lead";
import { IDLE_STATE } from "@/lib/action-state";
import type { VintaiMessage } from "@/lib/vintai";
import { Field, Honeypot } from "@/components/forms/Field";

const LEAD_MESSAGE_MAX_CHARS = 3000;

type VinTaiLeadProps = {
  messages: VintaiMessage[];
};

/** What the visitor asked, so whoever calls back already knows the context. */
function transcriptOf(messages: VintaiMessage[], prefix: string): string {
  const questions = messages.filter((message) => message.role === "user").map((message) => `- ${message.content}`);
  return `${prefix}\n${questions.join("\n")}`.slice(0, LEAD_MESSAGE_MAX_CHARS);
}

/** Phone capture inside the chat. Reuses the contact form's server action (validation, rate limit, admin alert). */
export function VinTaiLead({ messages }: VinTaiLeadProps) {
  const t = useTranslations("vintai");
  const te = useTranslations("errors");
  const [state, formAction, isPending] = useActionState(submitLeadAction, IDLE_STATE);
  const errorFor = (field: string) => {
    const key = state.fieldErrors?.[field];
    return key ? te(key) : undefined;
  };

  if (state.status === "success") {
    return (
      <p className="vintai-note vintai-note-ok" role="status">
        {t("leadSuccess")}
      </p>
    );
  }

  return (
    <form action={formAction} className="vintai-lead" noValidate>
      <p className="vintai-lead-title">{t("leadTitle")}</p>
      {state.error ? (
        <p className="form-alert" role="alert">
          {te(state.error)}
        </p>
      ) : null}
      <Field id="vintai-name" name="name" label={t("leadName")} autoComplete="name" required maxLength={120} defaultValue={state.values?.name ?? ""} error={errorFor("name")} />
      <Field id="vintai-phone" name="phone" label={t("leadPhone")} type="tel" autoComplete="tel" inputMode="tel" required defaultValue={state.values?.phone ?? ""} error={errorFor("phone")} />
      <input type="hidden" name="topic" value={t("leadTopic")} />
      <input type="hidden" name="message" value={transcriptOf(messages, t("leadMessagePrefix"))} />
      <Honeypot />
      <button type="submit" className="btn btn-primary vintai-lead-submit" disabled={isPending}>
        {isPending ? t("leadSending") : t("leadSubmit")}
      </button>
    </form>
  );
}
