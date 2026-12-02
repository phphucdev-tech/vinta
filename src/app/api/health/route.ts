import { NextResponse } from "next/server";
import { getSqlite } from "@/server/db/client";
import { logger } from "@/server/logger";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

/** Used by the Docker healthcheck and uptime monitors. Exposes no configuration. */
export function GET(): NextResponse {
  try {
    getSqlite().prepare("SELECT 1").get();
    return NextResponse.json({ status: "ok", time: new Date().toISOString() }, { headers: NO_STORE });
  } catch (error) {
    logger.error("health.db_failed", { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ status: "error" }, { status: 503, headers: NO_STORE });
  }
}
