import { createHmac, timingSafeEqual } from "node:crypto";

type SignableValue = string | number | boolean | null | undefined | readonly Record<string, unknown>[];
export type SignableData = Readonly<Record<string, SignableValue>>;

function sortKeys<T extends Record<string, unknown>>(input: T): T {
  return Object.fromEntries(Object.keys(input).sort().map((key) => [key, input[key]])) as T;
}

function serializeValue(value: SignableValue): string {
  if (Array.isArray(value)) return JSON.stringify(value.map((item) => sortKeys(item)));
  if (value === null || value === undefined || value === "null" || value === "undefined") return "";
  return String(value);
}

/**
 * PayOS checksum: HMAC-SHA256 over `key=value` pairs sorted by key and joined with `&`.
 * Mirrors @payos/node createSignatureFromObj so we can verify without trusting payload fields.
 */
export function createWebhookSignature(data: SignableData, checksumKey: string): string {
  const query = Object.keys(data)
    .sort()
    .filter((key) => data[key] !== undefined)
    .map((key) => `${key}=${serializeValue(data[key])}`)
    .join("&");
  return createHmac("sha256", checksumKey).update(query).digest("hex");
}

export function isValidWebhookSignature(data: SignableData, signature: string, checksumKey: string): boolean {
  if (!/^[0-9a-f]{64}$/i.test(signature)) return false;
  const expected = Buffer.from(createWebhookSignature(data, checksumKey), "hex");
  const received = Buffer.from(signature, "hex");
  return expected.length === received.length && timingSafeEqual(expected, received);
}
