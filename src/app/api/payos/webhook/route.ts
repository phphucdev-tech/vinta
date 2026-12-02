import { NextResponse } from "next/server";
import { handlePayosWebhook } from "@/server/payments/webhook";
import { logger } from "@/server/logger";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 64 * 1024;

function tooLarge(): NextResponse {
  return NextResponse.json({ success: false, outcome: "too_large" }, { status: 413 });
}

/** PayOS posts JSON here; the raw text is verified so re-serialisation can't change the checksum input. */
export async function POST(request: Request): Promise<NextResponse> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return tooLarge();
  try {
    const rawBody = await request.text();
    if (rawBody.length > MAX_BODY_BYTES) return tooLarge();
    const { status, body } = await handlePayosWebhook(rawBody);
    return NextResponse.json(body, { status });
  } catch (error) {
    logger.error("webhook.unhandled", { error: error instanceof Error ? error.message : String(error) });
    // 500 makes PayOS retry; the handler is idempotent so a retry is safe.
    return NextResponse.json({ success: false, outcome: "error" }, { status: 500 });
  }
}
