import "server-only";
import { getEnv, type AppEnv } from "@/server/env";
import { logger } from "@/server/logger";
import { parseModelReply, type VintaiMessage, type VintaiReply } from "@/lib/vintai";

/**
 * Both providers speak the OpenAI chat-completions dialect, so one request shape serves both.
 * Order: Groq (fast, free tier, no training on prompts) → Cloudflare Workers AI (free daily
 * allowance) when Groq is rate limited, down or returns nothing usable.
 */
const REQUEST_TIMEOUT_MS = 20_000;
const TEMPERATURE = 0.3;
const MAX_OUTPUT_TOKENS = 700;

interface ChatProvider {
  name: "groq" | "cloudflare";
  url: string;
  apiKey: string;
  body: Record<string, unknown>;
}

export class VintaiUnavailableError extends Error {
  constructor() {
    super("No VinTAI provider answered");
    this.name = "VintaiUnavailableError";
  }
}

export function configuredProviders(env: AppEnv, chat: { role: string; content: string }[]): ChatProvider[] {
  const providers: ChatProvider[] = [];
  if (env.GROQ_API_KEY) {
    providers.push({
      name: "groq",
      url: "https://api.groq.com/openai/v1/chat/completions",
      apiKey: env.GROQ_API_KEY,
      // gpt-oss models spend tokens on reasoning first; "low" keeps answers quick and inside the budget.
      body: {
        model: env.GROQ_MODEL,
        messages: chat,
        temperature: TEMPERATURE,
        max_completion_tokens: MAX_OUTPUT_TOKENS,
        response_format: { type: "json_object" },
        ...(env.GROQ_MODEL.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : {}),
      },
    });
  }
  if (env.CF_ACCOUNT_ID && env.CF_API_TOKEN) {
    providers.push({
      name: "cloudflare",
      url: `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(env.CF_ACCOUNT_ID)}/ai/v1/chat/completions`,
      apiKey: env.CF_API_TOKEN,
      body: { model: env.CF_AI_MODEL, messages: chat, temperature: TEMPERATURE, max_tokens: MAX_OUTPUT_TOKENS },
    });
  }
  return providers;
}

function completionText(payload: unknown): string {
  const choices = (payload as { choices?: { message?: { content?: unknown } }[] })?.choices;
  const content = choices?.[0]?.message?.content;
  return typeof content === "string" ? content : "";
}

async function callProvider(provider: ChatProvider, fetchImpl: typeof fetch): Promise<VintaiReply | null> {
  const response = await fetchImpl(provider.url, {
    method: "POST",
    headers: { Authorization: `Bearer ${provider.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(provider.body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    logger.warn("vintai.provider_http_error", { provider: provider.name, status: response.status });
    return null;
  }
  return parseModelReply(completionText(await response.json()));
}

export interface VintaiAnswer extends VintaiReply {
  provider: ChatProvider["name"];
}

/** Tries each configured provider in order; throws VintaiUnavailableError when none answers. */
export async function askVintai(
  systemPrompt: string,
  messages: readonly VintaiMessage[],
  { env = getEnv(), fetchImpl = fetch }: { env?: AppEnv; fetchImpl?: typeof fetch } = {},
): Promise<VintaiAnswer> {
  const chat = [{ role: "system", content: systemPrompt }, ...messages.map(({ role, content }) => ({ role, content }))];
  for (const provider of configuredProviders(env, chat)) {
    try {
      const reply = await callProvider(provider, fetchImpl);
      if (reply) return { ...reply, provider: provider.name };
    } catch (error) {
      logger.warn("vintai.provider_failed", { provider: provider.name, error: error instanceof Error ? error.message : String(error) });
    }
  }
  throw new VintaiUnavailableError();
}
