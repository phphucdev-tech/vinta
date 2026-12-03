import { describe, expect, it } from "vitest";
import { clientIpFrom } from "@/server/request-meta";

function headersOf(values: Record<string, string>): Headers {
  return new Headers(values);
}

describe("clientIpFrom", () => {
  it("uses CF-Connecting-IP behind Cloudflare and ignores a forged X-Real-IP", () => {
    const request = headersOf({ "cf-connecting-ip": "203.0.113.7", "x-real-ip": "1.2.3.4", "x-forwarded-for": "9.9.9.9" });
    expect(clientIpFrom(request, "cloudflare")).toBe("203.0.113.7");
  });

  it("never falls back to visitor-controlled headers when Cloudflare's header is missing", () => {
    expect(clientIpFrom(headersOf({ "x-real-ip": "1.2.3.4", "x-forwarded-for": "5.6.7.8" }), "cloudflare")).toBe("unknown");
  });

  it("uses the last X-Forwarded-For hop behind Caddy, not the visitor-supplied first entries", () => {
    const request = headersOf({ "x-forwarded-for": "1.1.1.1, 2.2.2.2, 198.51.100.9", "x-real-ip": "1.2.3.4" });
    expect(clientIpFrom(request, "proxy")).toBe("198.51.100.9");
  });

  it("returns unknown when no trusted header is present", () => {
    expect(clientIpFrom(headersOf({}), "proxy")).toBe("unknown");
  });
});
