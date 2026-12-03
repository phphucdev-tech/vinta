import "server-only";
import { z } from "zod";

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : undefined));

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  SITE_URL: z.string().url().default("http://localhost:3000"),
  DATABASE_PATH: z.string().default("./data/vinta.db"),
  UPLOAD_DIR: z.string().default("./data/uploads"),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
  ADMIN_EMAIL: optionalText,
  ADMIN_PASSWORD: optionalText,
  ADMIN_NAME: z.string().default("VINTA Admin"),
  /** "mock" never calls PayOS: links point to a local simulator that posts signed webhooks. */
  PAYOS_MODE: z.enum(["live", "mock"]).default("live"),
  PAYOS_CLIENT_ID: optionalText,
  PAYOS_API_KEY: optionalText,
  PAYOS_CHECKSUM_KEY: optionalText,
  /** Payment link lifetime in minutes. */
  PAYOS_LINK_TTL_MINUTES: z.coerce.number().int().min(5).max(1440).default(30),
  SMTP_HOST: optionalText,
  SMTP_PORT: z.coerce.number().int().default(587),
  SMTP_SECURE: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  SMTP_USER: optionalText,
  SMTP_PASSWORD: optionalText,
  MAIL_FROM: z.string().default("VINTA <no-reply@vinta.store>"),
  ADMIN_NOTIFY_EMAIL: optionalText,
  TELEGRAM_BOT_TOKEN: optionalText,
  TELEGRAM_CHAT_ID: optionalText,
  CRON_SECRET: optionalText,
  /** 0 disables the in-process reconcile loop (use the cron endpoint instead). */
  RECONCILE_INTERVAL_SECONDS: z.coerce.number().int().min(0).default(300),
  /**
   * Which header carries the visitor IP for rate limits. "cloudflare": CF-Connecting-IP (Cloudflare Tunnel,
   * the production setup). "proxy": last X-Forwarded-For hop (Caddy profile). See server/request-meta.ts.
   */
  CLIENT_IP_SOURCE: z.enum(["cloudflare", "proxy"]).default("cloudflare"),
});

export type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | undefined;

export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

/** Tests mutate process.env between cases; this drops the memoized copy. */
export function resetEnvCache(): void {
  cachedEnv = undefined;
}

export function isPayosConfigured(env: AppEnv = getEnv()): boolean {
  return Boolean(env.PAYOS_CLIENT_ID && env.PAYOS_API_KEY && env.PAYOS_CHECKSUM_KEY);
}
