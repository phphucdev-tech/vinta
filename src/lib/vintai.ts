import { z } from "zod";

/**
 * VinTAI, the site assistant. Shared between the API route (validation) and the widget (types).
 * The model never writes to the database: it only picks an action, and the widget then shows a
 * real form (phone) or a Zalo link.
 */
export const VINTAI_MAX_MESSAGES = 12;
export const VINTAI_MAX_MESSAGE_CHARS = 800;
export const VINTAI_MAX_REPLY_CHARS = 1200;

export const VINTAI_ACTIONS = ["none", "collect_phone", "handoff_zalo"] as const;
export type VintaiAction = (typeof VINTAI_ACTIONS)[number];

export const vintaiMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(VINTAI_MAX_MESSAGE_CHARS),
});

export type VintaiMessage = z.infer<typeof vintaiMessageSchema>;

export const vintaiRequestSchema = z.object({
  locale: z.enum(["vi", "en"]).default("vi"),
  messages: z
    .array(vintaiMessageSchema)
    .min(1)
    .max(VINTAI_MAX_MESSAGES)
    .refine((messages) => messages.at(-1)?.role === "user", "last_message_must_be_user"),
});

export type VintaiRequest = z.infer<typeof vintaiRequestSchema>;

export interface VintaiReply {
  reply: string;
  action: VintaiAction;
}

const modelReplySchema = z.object({
  reply: z.string().trim().min(1),
  action: z.enum(VINTAI_ACTIONS).catch("none"),
});

/** Outermost {...} span; models sometimes wrap the JSON in prose or ``` fences. */
function extractJsonObject(raw: string): string | null {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  return start >= 0 && end > start ? raw.slice(start, end + 1) : null;
}

function tryParseJson(candidate: string): unknown {
  try {
    return JSON.parse(candidate);
  } catch {
    return null;
  }
}

/**
 * Turns the model output into a reply. Plain text that ignores the JSON instruction is still used
 * as the answer (action "none"). Returns null for empty output so the caller can try another provider.
 */
export function parseModelReply(raw: string): VintaiReply | null {
  const text = raw.trim();
  if (!text) return null;
  const candidate = extractJsonObject(text);
  const parsed = candidate ? modelReplySchema.safeParse(tryParseJson(candidate)) : null;
  if (parsed?.success) return { reply: parsed.data.reply.slice(0, VINTAI_MAX_REPLY_CHARS), action: parsed.data.action };
  return { reply: text.slice(0, VINTAI_MAX_REPLY_CHARS), action: "none" };
}
