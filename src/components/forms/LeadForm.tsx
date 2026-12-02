"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { submitLeadAction } from "@/app/actions/lead";
import { IDLE_STATE } from "@/lib/action-state";
import { Field, Honeypot } from "./Field";

interface TopicOption {
  value: string;
  label: string;
}

interface LeadFormProps {
  topics: TopicOption[];
  defaultTopic?: string;
}

export function LeadForm({ topics, defaultTopic }: LeadFormProps) {
  const t = useTranslations("contact");
  const te = useTranslations("errors");
  const [state, formAction, isPending] = useActionState(submitLeadAction, IDLE_STATE);
  const errorFor = (field: string) => {
    const key = state.fieldErrors?.[field];
    return key ? te(key) : undefined;
  };

  const valueOf = (field: string) => state.values?.[field] ?? "";

  if (state.status === "success") {
    return (
      <p className="form-success" role="status">
        {t("success")}
      </p>
    );
  }

  return (
    <form action={formAction} className="form" noValidate>
      {state.error ? (
        <p className="form-alert" role="alert">
          {te(state.error)}
        </p>
      ) : null}
      <div className="form-row">
        <Field name="name" label={t("name")} autoComplete="name" required maxLength={120} defaultValue={valueOf("name")} error={errorFor("name")} />
        <Field name="phone" label={t("phone")} type="tel" autoComplete="tel" inputMode="tel" required defaultValue={valueOf("phone")} error={errorFor("phone")} />
      </div>
      <div className="form-row">
        <Field name="email" label={t("email")} type="email" autoComplete="email" defaultValue={valueOf("email")} error={errorFor("email")} />
        <Field name="company" label={t("company")} autoComplete="organization" maxLength={200} defaultValue={valueOf("company")} error={errorFor("company")} />
      </div>
      <div className="field">
        <label htmlFor="field-topic">{t("topic")}</label>
        <select id="field-topic" name="topic" className="select" defaultValue={state.values?.topic || defaultTopic || ""}>
          <option value="">{t("topicNone")}</option>
          {topics.map((topic) => (
            <option key={topic.value} value={topic.value}>
              {topic.label}
            </option>
          ))}
        </select>
      </div>
      <Field name="message" label={t("message")} hint={t("messageHint")} multiline required maxLength={3000} defaultValue={valueOf("message")} error={errorFor("message")} />
      <Honeypot />
      <div>
        <button type="submit" className="btn btn-primary" disabled={isPending}>
          {isPending ? t("sending") : t("submit")}
        </button>
      </div>
    </form>
  );
}
