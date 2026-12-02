import "server-only";
import { headers } from "next/headers";

/**
 * Caddy sets X-Real-IP to the TCP peer; X-Forwarded-For can be spoofed by clients,
 * so only its last hop (appended by our proxy) is used as a fallback.
 */
export async function clientIp(): Promise<string> {
  const requestHeaders = await headers();
  const realIp = requestHeaders.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = requestHeaders.get("x-forwarded-for");
  const lastHop = forwarded?.split(",").at(-1)?.trim();
  return lastHop || "unknown";
}
