import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { normalizeEmail } from "@/lib/validation";
import { getEnv } from "@/server/env";
import type { Order } from "@/server/db/schema";
import type { PublicUser } from "@/server/users";

const ACCESS_COOKIE = "vt_order_access";
const ACCESS_TTL_SECONDS = 2 * 60 * 60;

function sign(payload: string): string {
  return createHmac("sha256", getEnv().AUTH_SECRET).update(`order-access:${payload}`).digest("base64url");
}

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * After a guest proves code + email/phone, a signed cookie lets them view and pay that one order
 * for two hours, so contact details never travel in URLs.
 */
export async function grantOrderAccess(orderCode: string): Promise<void> {
  const expiresAt = Math.floor(Date.now() / 1000) + ACCESS_TTL_SECONDS;
  const payload = `${orderCode}.${expiresAt}`;
  const cookieStore = await cookies();
  cookieStore.set(ACCESS_COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: getEnv().NODE_ENV === "production",
    path: "/",
    maxAge: ACCESS_TTL_SECONDS,
  });
}

async function hasGuestAccess(orderCode: string): Promise<boolean> {
  const raw = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!raw) return false;
  const [code, expiresAt, signature] = raw.split(".");
  if (!code || !expiresAt || !signature || code !== orderCode) return false;
  if (Number(expiresAt) * 1000 < Date.now()) return false;
  return safeEqual(signature, sign(`${code}.${expiresAt}`));
}

export function ownsOrder(order: Order, user: PublicUser | null): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;
  return order.userId === user.id || order.customerEmail === normalizeEmail(user.email);
}

export async function canAccessOrder(order: Order, user: PublicUser | null): Promise<boolean> {
  return ownsOrder(order, user) || hasGuestAccess(order.code);
}
