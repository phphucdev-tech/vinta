"use client";

import { useActionState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { forgotPasswordAction, loginAction, registerAction, resetPasswordAction } from "@/app/actions/auth";
import { Link } from "@/i18n/navigation";
import { IDLE_STATE, type ActionState } from "@/lib/action-state";
import { Field, Honeypot } from "./Field";

type FormAction = (previous: ActionState, formData: FormData) => Promise<ActionState>;

/** Shared state wiring: translated error lookup, echoed values and the pending flag. */
function useAuthForm(action: FormAction) {
  const te = useTranslations("errors");
  const [state, formAction, isPending] = useActionState(action, IDLE_STATE);
  const errorFor = (field: string) => (state.fieldErrors?.[field] ? te(state.fieldErrors[field]) : undefined);
  const valueOf = (field: string) => state.values?.[field] ?? "";
  const formError = state.error ? te(state.error) : null;
  return { state, formAction, isPending, errorFor, valueOf, formError };
}

function FormAlert({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p className="form-alert" role="alert">
      {message}
    </p>
  );
}

function SubmitButton({ isPending, children }: { isPending: boolean; children: ReactNode }) {
  const t = useTranslations("auth");
  return (
    <button type="submit" className="btn btn-primary" disabled={isPending}>
      {isPending ? t("working") : children}
    </button>
  );
}

export function LoginForm({ nextPath }: { nextPath: string }) {
  const t = useTranslations("auth");
  const { formAction, isPending, errorFor, valueOf, formError } = useAuthForm(loginAction);
  return (
    <form action={formAction} className="form" noValidate>
      <FormAlert message={formError} />
      <input type="hidden" name="next" value={nextPath} />
      <Field name="email" label={t("email")} type="email" autoComplete="email" required defaultValue={valueOf("email")} error={errorFor("email")} />
      <Field name="password" label={t("password")} type="password" autoComplete="current-password" required error={errorFor("password")} />
      <div className="btn-row">
        <SubmitButton isPending={isPending}>{t("loginSubmit")}</SubmitButton>
        <Link href="/forgot-password" className="text-link">
          {t("forgot")}
        </Link>
      </div>
      <p className="muted">{t.rich("noAccount", { link: (chunks) => <Link href="/register" className="text-link">{chunks}</Link> })}</p>
    </form>
  );
}

export function RegisterForm() {
  const t = useTranslations("auth");
  const { formAction, isPending, errorFor, valueOf, formError } = useAuthForm(registerAction);
  return (
    <form action={formAction} className="form" noValidate>
      <FormAlert message={formError} />
      <Field name="name" label={t("name")} autoComplete="name" required maxLength={120} defaultValue={valueOf("name")} error={errorFor("name")} />
      <Field name="email" label={t("email")} type="email" autoComplete="email" required defaultValue={valueOf("email")} error={errorFor("email")} />
      <Field name="phone" label={t("phone")} type="tel" inputMode="tel" autoComplete="tel" defaultValue={valueOf("phone")} error={errorFor("phone")} />
      <Field name="password" label={t("password")} type="password" autoComplete="new-password" required minLength={8} hint={t("passwordHint")} error={errorFor("password")} />
      <Honeypot />
      <div>
        <SubmitButton isPending={isPending}>{t("registerSubmit")}</SubmitButton>
      </div>
      <p className="muted">{t.rich("haveAccount", { link: (chunks) => <Link href="/login" className="text-link">{chunks}</Link> })}</p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const t = useTranslations("auth");
  const { state, formAction, isPending, errorFor, valueOf, formError } = useAuthForm(forgotPasswordAction);
  if (state.status === "success") {
    return (
      <p className="form-success" role="status">
        {t("forgotSent")}
      </p>
    );
  }
  return (
    <form action={formAction} className="form" noValidate>
      <FormAlert message={formError} />
      <Field name="email" label={t("email")} type="email" autoComplete="email" required defaultValue={valueOf("email")} error={errorFor("email")} />
      <div>
        <SubmitButton isPending={isPending}>{t("forgotSubmit")}</SubmitButton>
      </div>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const t = useTranslations("auth");
  const { state, formAction, isPending, errorFor, formError } = useAuthForm(resetPasswordAction);
  if (state.status === "success") {
    return (
      <div className="stack">
        <p className="form-success" role="status">
          {t("resetDone")}
        </p>
        <div>
          <Link href="/login" className="btn btn-primary">
            {t("loginSubmit")}
          </Link>
        </div>
      </div>
    );
  }
  return (
    <form action={formAction} className="form" noValidate>
      <FormAlert message={state.error === "token_invalid" ? t("resetInvalid") : formError} />
      <input type="hidden" name="token" value={token} />
      <Field name="password" label={t("password")} type="password" autoComplete="new-password" required minLength={8} hint={t("passwordHint")} error={errorFor("password")} />
      <div>
        <SubmitButton isPending={isPending}>{t("resetSubmit")}</SubmitButton>
      </div>
    </form>
  );
}
