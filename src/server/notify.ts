import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { getEnv } from "@/server/env";
import { logger } from "@/server/logger";

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
}

const TELEGRAM_TIMEOUT_MS = 8000;
const TELEGRAM_MAX_LENGTH = 4000;

let cachedTransport: Transporter | null | undefined;

function getTransport(): Transporter | null {
  if (cachedTransport !== undefined) return cachedTransport;
  const env = getEnv();
  if (!env.SMTP_HOST) {
    cachedTransport = null;
    return null;
  }
  cachedTransport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } : undefined,
    // Never let message content pull in local files or remote URLs.
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  return cachedTransport;
}

/** Returns false instead of throwing: a mail outage must not fail an order or a webhook. */
export async function sendMail(message: MailMessage): Promise<boolean> {
  const transport = getTransport();
  if (!transport) {
    logger.warn("mail.skipped_no_smtp", { to: message.to, subject: message.subject });
    return false;
  }
  try {
    await transport.sendMail({ from: getEnv().MAIL_FROM, ...message });
    return true;
  } catch (error: unknown) {
    logger.error("mail.send_failed", { to: message.to, subject: message.subject, error });
    return false;
  }
}

export async function sendTelegram(text: string): Promise<boolean> {
  const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: chatId } = getEnv();
  if (!token || !chatId) return false;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TELEGRAM_TIMEOUT_MS);
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: text.slice(0, TELEGRAM_MAX_LENGTH), disable_web_page_preview: true }),
      signal: controller.signal,
    });
    if (!response.ok) {
      logger.error("telegram.send_failed", { status: response.status });
      return false;
    }
    return true;
  } catch (error: unknown) {
    logger.error("telegram.send_failed", { error });
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** Email + Telegram to the shop owner. Both channels are best effort and run in parallel. */
export async function notifyAdmin(subject: string, lines: readonly string[]): Promise<void> {
  const env = getEnv();
  const text = lines.join("\n");
  const tasks: Promise<boolean>[] = [sendTelegram(`${subject}\n\n${text}`)];
  if (env.ADMIN_NOTIFY_EMAIL) {
    tasks.push(
      sendMail({
        to: env.ADMIN_NOTIFY_EMAIL,
        subject,
        text,
        html: `<pre style="font-family:inherit;white-space:pre-wrap">${escapeHtml(text)}</pre>`,
      }),
    );
  }
  await Promise.all(tasks);
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
