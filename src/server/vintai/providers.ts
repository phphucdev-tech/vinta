import "server-only";
import { getEnv, type AppEnv } from "@/server/env";
import { logger } from "@/server/logger";
import { parseModelReply, type VintaiMessage, type VintaiReply } from "@/lib/vintai";

/**
 * Both providers speak the OpenAI chat-completions dialect, so one request shape serves both.
 * Order: Groq models (qwen3.8 answered Vietnamese questions best in testing) → Cloudflare Workers AI (free daily
 * allowance) when Groq is rate limited, down or returns nothing usable.
 */
const REQUEST_TIMEOUT_MS = 20_000;
const TEMPERATURE = 0.3;
const MAX_OUTPUT_TOKENS = 700;
/** Older turns add tokens without changing the answer much; the free tier is billed per token. */
const MODEL_HISTORY_MESSAGES = 6;

interface ChatProvider {
  name: "groq" | "cloudflare";
  model: string;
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

/** Reasoning tokens count against the free tier: keep gpt-oss brief and switch qwen's thinking off. */
function reasoningOptions(model: string): Record<string, string> {
  if (model.startsWith("openai/gpt-oss")) return { reasoning_effort: "low" };
  if (model.startsWith("qwen/")) return { reasoning_effort: "none" };
  return {};
}

export function configuredProviders(env: AppEnv, chat: { role: string; content: string }[]): ChatProvider[] {
  const groqKey = env.GROQ_API_KEY;
  const providers: ChatProvider[] = groqKey
    ? env.GROQ_MODELS.map((model) => ({
        name: "groq" as const,
        model,
        url: "https://api.groq.com/openai/v1/chat/completions",
        apiKey: groqKey,
        body: {
          model,
          messages: chat,
          temperature: TEMPERATURE,
          max_completion_tokens: MAX_OUTPUT_TOKENS,
          response_format: { type: "json_object" },
          ...reasoningOptions(model),
        },
      }))
    : [];
  if (env.CF_ACCOUNT_ID && env.CF_API_TOKEN) {
    providers.push({
      name: "cloudflare",
      model: env.CF_AI_MODEL,
      url: `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(env.CF_ACCOUNT_ID)}/ai/v1/chat/completions`,
      apiKey: env.CF_API_TOKEN,
      body: { model: env.CF_AI_MODEL, messages: chat, temperature: TEMPERATURE, max_tokens: MAX_OUTPUT_TOKENS },
    });
  }
  return providers;
}

interface CompletionPayload {
  choices?: { message?: { content?: unknown } }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number };
}

function completionText(payload: CompletionPayload): string {
  const content = payload?.choices?.[0]?.message?.content;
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
    logger.warn("vintai.provider_http_error", { provider: provider.name, model: provider.model, status: response.status });
    return null;
  }
  const payload = (await response.json()) as CompletionPayload;
  // Free tiers cap tokens per minute and per day; this is what to watch when tuning the prompt.
  logger.info("vintai.usage", { provider: provider.name, model: provider.model, promptTokens: payload?.usage?.prompt_tokens, completionTokens: payload?.usage?.completion_tokens });
  return parseModelReply(completionText(payload));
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
  const recent = messages.slice(-MODEL_HISTORY_MESSAGES).map(({ role, content }) => ({ role, content }));
  const chat = [{ role: "system", content: systemPrompt }, ...recent];
  for (const provider of configuredProviders(env, chat)) {
    try {
      const reply = await callProvider(provider, fetchImpl);
      if (reply) return { ...reply, provider: provider.name };
    } catch (error) {
      logger.warn("vintai.provider_failed", { provider: provider.name, model: provider.model, error: error instanceof Error ? error.message : String(error) });
    }
  }
  throw new VintaiUnavailableError();
}
