import "server-only";
import { headers } from "next/headers";
import { getEnv, type AppEnv } from "@/server/env";

type HeaderReader = Pick<Headers, "get">;

const UNKNOWN_IP = "unknown";

/**
 * The client IP that rate limits key on. Only headers our own edge overwrites are trusted:
 * - "cloudflare" (production: Cloudflare Tunnel → app): CF-Connecting-IP, set by Cloudflare's edge on every
 *   request; a visitor cannot forge it because the app only listens on loopback behind the tunnel.
 * - "proxy" (Caddy profile): the last X-Forwarded-For hop, appended by Caddy from the TCP peer.
 * X-Real-IP is never read: neither cloudflared nor our Caddyfile sets it, so it arrives straight from the visitor.
 */
export function clientIpFrom(requestHeaders: HeaderReader, source: AppEnv["CLIENT_IP_SOURCE"]): string {
  if (source === "cloudflare") return requestHeaders.get("cf-connecting-ip")?.trim() || UNKNOWN_IP;
  const lastHop = requestHeaders.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return lastHop || UNKNOWN_IP;
}

export async function clientIp(): Promise<string> {
  return clientIpFrom(await headers(), getEnv().CLIENT_IP_SOURCE);
}
