import { randomInt } from "node:crypto";

/** No 0/O/1/I so codes read cleanly over the phone. */
const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const SUFFIX_LENGTH = 4;
const BUSINESS_TIME_ZONE = "Asia/Ho_Chi_Minh";
export const ORDER_CODE_PATTERN = /^VT-\d{6}-[2-9A-HJ-NP-Z]{4}$/;

function datePart(now: Date): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: BUSINESS_TIME_ZONE,
    year: "2-digit",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return `${pick("year")}${pick("month")}${pick("day")}`;
}

/** VT-YYMMDD-XXXX, date in Vietnam time. Uniqueness is enforced by the DB index; callers retry. */
export function generateOrderCode(now: Date = new Date(), random: (max: number) => number = randomInt): string {
  let suffix = "";
  for (let i = 0; i < SUFFIX_LENGTH; i += 1) {
    suffix += CODE_ALPHABET[random(CODE_ALPHABET.length)];
  }
  return `VT-${datePart(now)}-${suffix}`;
}

export function normalizeOrderCode(input: string): string {
  return input.trim().toUpperCase().replace(/\s+/g, "");
}

export function isOrderCode(input: string): boolean {
  return ORDER_CODE_PATTERN.test(input);
}

const PAYOS_CODE_RANDOM_RANGE = 1000;

/**
 * PayOS needs a unique positive integer per payment link.
 * Unix seconds * 1000 + random(0..999) stays well below Number.MAX_SAFE_INTEGER.
 */
export function generatePayosOrderCode(nowMs: number = Date.now(), random: (max: number) => number = randomInt): number {
  return Math.floor(nowMs / 1000) * PAYOS_CODE_RANDOM_RANGE + random(PAYOS_CODE_RANDOM_RANGE);
}
