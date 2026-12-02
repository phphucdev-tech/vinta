import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getEnv } from "@/server/env";
import { logger } from "@/server/logger";
import { reconcilePendingPayments } from "@/server/payments/service";

export const dynamic = "force-dynamic";

function isAuthorized(request: Request, secret: string): boolean {
  const provided = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const expected = Buffer.from(secret);
  const actual = Buffer.from(provided);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** External trigger for the reconcile job: `curl -X POST -H "Authorization: Bearer $CRON_SECRET" .../api/cron/reconcile`. */
export async function POST(request: Request): Promise<NextResponse> {
  const secret = getEnv().CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "cron_disabled" }, { status: 404 });
  if (!isAuthorized(request, secret)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    return NextResponse.json(await reconcilePendingPayments());
  } catch (error) {
    logger.error("cron.reconcile_failed", { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: "reconcile_failed" }, { status: 500 });
  }
}
