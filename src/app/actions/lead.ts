"use server";

import { getLocale } from "next-intl/server";
import { fieldErrors, leadInputSchema } from "@/lib/validation";
import { echoValues, formText, HONEYPOT_FIELD, type ActionState } from "@/lib/action-state";
import { consumeRateLimit, RATE_LIMITS } from "@/server/rate-limit";
import { clientIp } from "@/server/request-meta";
import { announceLead, createLead } from "@/server/leads";
import { logger } from "@/server/logger";

const LEAD_FIELDS = ["name", "phone", "email", "company", "topic", "message"] as const;

export async function submitLeadAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  // Bots fill every input; humans never see this one. Pretend success so bots don't retry.
  if (formText(formData, HONEYPOT_FIELD)) return { status: "success" };

  const values = echoValues(formData, LEAD_FIELDS);
  const ip = await clientIp();
  if (!consumeRateLimit(`lead:${ip}`, RATE_LIMITS.lead)) return { status: "error", error: "rate_limited", values };

  const raw = Object.fromEntries(LEAD_FIELDS.map((field) => [field, formText(formData, field)]));
  const parsed = leadInputSchema.safeParse({ ...raw, locale: await getLocale() });
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrors(parsed.error), values };

  try {
    const lead = createLead(parsed.data);
    await announceLead(lead);
    logger.info("lead.created", { leadId: lead.id });
    return { status: "success" };
  } catch (error) {
    logger.error("lead.create_failed", { error: error instanceof Error ? error.message : String(error) });
    return { status: "error", error: "generic", values };
  }
}
