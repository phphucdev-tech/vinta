import "server-only";
import { getDb } from "@/server/db/client";
import { leads, type Lead } from "@/server/db/schema";
import type { LeadInput } from "@/lib/validation";
import { notifyAdmin } from "@/server/notify";
import { getEnv } from "@/server/env";
import { logger } from "@/server/logger";

export function createLead(input: LeadInput): Lead {
  return getDb()
    .insert(leads)
    .values({
      name: input.name,
      phone: input.phone,
      email: input.email ?? null,
      company: input.company ?? null,
      topic: input.topic ?? null,
      message: input.message,
      locale: input.locale,
    })
    .returning()
    .get();
}

/** Best effort: a failed alert must not lose the lead, which is already stored. */
export async function announceLead(lead: Lead): Promise<void> {
  try {
    await notifyAdmin(`[VINTA] Lead mới #${lead.id}: ${lead.name}`, [
      `Tên: ${lead.name}`,
      `SĐT: ${lead.phone}`,
      `Email: ${lead.email ?? "-"}`,
      `Công ty: ${lead.company ?? "-"}`,
      `Quan tâm: ${lead.topic ?? "-"}`,
      `Nội dung: ${lead.message}`,
      `Xem: ${getEnv().SITE_URL}/admin/leads`,
    ]);
  } catch (error) {
    logger.error("lead.notify_failed", { leadId: lead.id, error: error instanceof Error ? error.message : String(error) });
  }
}
