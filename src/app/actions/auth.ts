"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { signIn, signOut } from "@/auth";
import { echoValues, formText, HONEYPOT_FIELD, type ActionState } from "@/lib/action-state";
import { localePath } from "@/lib/seo";
import { fieldErrors, forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema } from "@/lib/validation";
import { passwordResetEmail } from "@/server/emails";
import { getEnv } from "@/server/env";
import { logger } from "@/server/logger";
import { sendMail } from "@/server/notify";
import { consumeRateLimit, RATE_LIMITS } from "@/server/rate-limit";
import { clientIp } from "@/server/request-meta";
import { createPasswordResetToken, createUser, EmailTakenError, resetPasswordWithToken } from "@/server/users";

/** Only same-site relative paths survive as a post-login target; anything else falls back to the account page. */
function safeNextPath(raw: string, fallback: string): string {
  return raw.startsWith("/") && !raw.startsWith("//") && !raw.includes("\\") ? raw : fallback;
}

async function signInOrError(email: string, password: string): Promise<boolean> {
  try {
    await signIn("credentials", { email, password, redirect: false });
    return true;
  } catch (error) {
    if (error instanceof AuthError) return false;
    throw error;
  }
}

export async function loginAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const values = echoValues(formData, ["email"]);
  if (!consumeRateLimit(`login-ip:${await clientIp()}`, RATE_LIMITS.login)) return { status: "error", error: "rate_limited", values };

  const parsed = loginSchema.safeParse({ email: formText(formData, "email"), password: formText(formData, "password") });
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values };
  if (!(await signInOrError(parsed.data.email, parsed.data.password))) return { status: "error", error: "invalid_credentials", values };

  const locale = await getLocale();
  redirect(safeNextPath(formText(formData, "next"), localePath(locale, "/account")));
}

export async function registerAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  if (formText(formData, HONEYPOT_FIELD)) return { status: "error", error: "generic" };
  const values = echoValues(formData, ["name", "email", "phone"]);
  if (!consumeRateLimit(`register:${await clientIp()}`, RATE_LIMITS.register)) return { status: "error", error: "rate_limited", values };

  const parsed = registerSchema.safeParse({ ...values, password: formText(formData, "password") });
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values };
  const locale = await getLocale();
  try {
    await createUser({ ...parsed.data, locale });
  } catch (error) {
    if (error instanceof EmailTakenError) return { status: "error", fieldErrors: { email: "email_taken" }, values };
    logger.error("auth.register_failed", { error: error instanceof Error ? error.message : String(error) });
    return { status: "error", error: "generic", values };
  }
  await signInOrError(parsed.data.email, parsed.data.password);
  redirect(localePath(locale, "/account"));
}

/** Always answers the same way so the form can't be used to find out which emails have accounts. */
export async function forgotPasswordAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const values = echoValues(formData, ["email"]);
  if (!consumeRateLimit(`reset:${await clientIp()}`, RATE_LIMITS.passwordReset)) return { status: "error", error: "rate_limited", values };

  const parsed = forgotPasswordSchema.safeParse(values);
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values };
  const locale = await getLocale();
  try {
    const issued = createPasswordResetToken(parsed.data.email);
    if (issued) {
      const resetUrl = `${getEnv().SITE_URL}${localePath(locale, "/reset-password")}?token=${issued.token}`;
      await sendMail(passwordResetEmail(issued.user.email, locale, resetUrl));
    }
  } catch (error) {
    logger.error("auth.reset_request_failed", { error: error instanceof Error ? error.message : String(error) });
  }
  return { status: "success" };
}

export async function resetPasswordAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  if (!consumeRateLimit(`reset-use:${await clientIp()}`, RATE_LIMITS.passwordReset)) return { status: "error", error: "rate_limited" };
  const parsed = resetPasswordSchema.safeParse({ token: formText(formData, "token"), password: formText(formData, "password") });
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error) };
  const isReset = await resetPasswordWithToken(parsed.data.token, parsed.data.password);
  return isReset ? { status: "success" } : { status: "error", error: "token_invalid" };
}

export async function logoutAction(): Promise<void> {
  const locale = await getLocale();
  await signOut({ redirectTo: localePath(locale, "/") });
}
