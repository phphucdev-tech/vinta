import { NextResponse } from "next/server";
import { vintaiRequestSchema } from "@/lib/vintai";
import { getEnv } from "@/server/env";
import { logger } from "@/server/logger";
import { consumeRateLimit, RATE_LIMITS } from "@/server/rate-limit";
import { clientIp } from "@/server/request-meta";
import { buildSystemPrompt, loadVintaiKnowledge } from "@/server/vintai/knowledge";
import { askVintai, VintaiUnavailableError } from "@/server/vintai/providers";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };
const MAX_BODY_CHARS = 16_000;
const VINTAI_GLOBAL_BUCKET = "vintai:global";

function fail(status: number, error: string): NextResponse {
  return NextResponse.json({ error }, { status, headers: NO_STORE });
}

function hostOf(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).host;
  } catch {
    return null;
  }
}

/** Browsers send Origin on every fetch POST; only our own pages may spend the AI quota. */
function isForeignOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const originHost = hostOf(origin);
  const allowedHosts = [hostOf(getEnv().SITE_URL), request.headers.get("host")];
  return !originHost || !allowedHosts.includes(originHost);
}

async function readJsonBody(request: Request): Promise<unknown> {
  const text = await request.text();
  if (text.length > MAX_BODY_CHARS) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** POST {locale, messages} → {reply, action}. 429 when rate limited, 503 when no AI provider answers. */
export async function POST(request: Request): Promise<NextResponse> {
  if (isForeignOrigin(request)) return fail(403, "forbidden");
  const ip = await clientIp();
  if (!consumeRateLimit(`vintai:${ip}`, RATE_LIMITS.vintai)) return fail(429, "rate_limited");

  const parsed = vintaiRequestSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return fail(400, "invalid_request");

  // Counted only for valid requests, so junk traffic cannot burn the shared daily budget on its own.
  if (!consumeRateLimit(VINTAI_GLOBAL_BUCKET, RATE_LIMITS.vintaiGlobal)) return fail(503, "unavailable");

  const { locale, messages } = parsed.data;
  try {
    const systemPrompt = buildSystemPrompt(await loadVintaiKnowledge(locale));
    const answer = await askVintai(systemPrompt, messages);
    logger.info("vintai.reply", { provider: answer.provider, action: answer.action, turns: messages.length });
    return NextResponse.json({ reply: answer.reply, action: answer.action }, { headers: NO_STORE });
  } catch (error) {
    if (error instanceof VintaiUnavailableError) return fail(503, "unavailable");
    logger.error("vintai.failed", { error: error instanceof Error ? error.message : String(error) });
    return fail(500, "generic");
  }
}
