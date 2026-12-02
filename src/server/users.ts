import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { orders, passwordResetTokens, users, type User, type UserRole } from "@/server/db/schema";
import { getEnv } from "@/server/env";
import { logger } from "@/server/logger";
import { normalizeEmail } from "@/lib/validation";

const RESET_TOKEN_TTL_MS = 30 * 60_000;
const RESET_TOKEN_BYTES = 32;
// Verified against a throwaway hash when the email is unknown, so timing does not reveal accounts.
const DUMMY_HASH_INPUT = "vinta-timing-equalizer";
let dummyHash: string | undefined;

export type PublicUser = Pick<User, "id" | "email" | "name" | "phone" | "role" | "locale">;

function toPublicUser(user: User): PublicUser {
  return { id: user.id, email: user.email, name: user.name, phone: user.phone, role: user.role, locale: user.locale };
}

export async function hashPassword(password: string): Promise<string> {
  return hash(password);
}

export function findUserByEmail(email: string): User | null {
  return getDb().select().from(users).where(eq(users.email, normalizeEmail(email))).get() ?? null;
}

export function findUserById(id: number): PublicUser | null {
  const user = getDb().select().from(users).where(eq(users.id, id)).get();
  return user ? toPublicUser(user) : null;
}

export async function verifyCredentials(email: string, password: string): Promise<PublicUser | null> {
  const user = findUserByEmail(email);
  if (!user) {
    dummyHash ??= await hash(DUMMY_HASH_INPUT);
    await verify(dummyHash, password);
    return null;
  }
  return (await verify(user.passwordHash, password)) ? toPublicUser(user) : null;
}

export class EmailTakenError extends Error {
  constructor() {
    super("email_taken");
    this.name = "EmailTakenError";
  }
}

interface NewUser {
  email: string;
  name: string;
  phone?: string;
  password: string;
  role?: UserRole;
  locale?: string;
}

/** New accounts adopt earlier guest orders placed with the same email. */
export async function createUser(input: NewUser): Promise<PublicUser> {
  const email = normalizeEmail(input.email);
  if (findUserByEmail(email)) throw new EmailTakenError();
  const passwordHash = await hashPassword(input.password);
  const db = getDb();
  const user = db.transaction((tx) => {
    const created = tx
      .insert(users)
      .values({ email, name: input.name, phone: input.phone ?? null, passwordHash, role: input.role ?? "customer", locale: input.locale ?? "vi" })
      .returning()
      .get();
    tx.update(orders).set({ userId: created.id }).where(and(eq(orders.customerEmail, email), isNull(orders.userId))).run();
    return created;
  });
  return toPublicUser(user);
}

export async function updatePassword(userId: number, password: string): Promise<void> {
  const passwordHash = await hashPassword(password);
  getDb().update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, userId)).run();
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Returns the raw token for the email link; only its hash is stored. Null when the email is unknown. */
export function createPasswordResetToken(email: string): { token: string; user: User } | null {
  const user = findUserByEmail(email);
  if (!user) return null;
  const token = randomBytes(RESET_TOKEN_BYTES).toString("base64url");
  getDb()
    .insert(passwordResetTokens)
    .values({ userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS) })
    .run();
  return { token, user };
}

export async function resetPasswordWithToken(token: string, password: string): Promise<boolean> {
  const db = getDb();
  const row = db
    .select()
    .from(passwordResetTokens)
    .where(
      and(
        eq(passwordResetTokens.tokenHash, hashToken(token)),
        isNull(passwordResetTokens.usedAt),
        gt(passwordResetTokens.expiresAt, new Date()),
      ),
    )
    .get();
  if (!row) return false;
  const consumed = db
    .update(passwordResetTokens)
    .set({ usedAt: new Date() })
    .where(and(eq(passwordResetTokens.id, row.id), isNull(passwordResetTokens.usedAt)))
    .run();
  if (consumed.changes === 0) return false;
  await updatePassword(row.userId, password);
  return true;
}

/** Creates the admin from ADMIN_EMAIL / ADMIN_PASSWORD once; never overwrites an existing password. */
export async function ensureAdminFromEnv(): Promise<void> {
  const env = getEnv();
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
    logger.warn("admin.bootstrap_skipped", { reason: "ADMIN_EMAIL or ADMIN_PASSWORD missing" });
    return;
  }
  const existing = findUserByEmail(env.ADMIN_EMAIL);
  if (existing) {
    if (existing.role !== "admin") {
      getDb().update(users).set({ role: "admin" }).where(eq(users.id, existing.id)).run();
      logger.info("admin.promoted", { email: existing.email });
    }
    return;
  }
  await createUser({ email: env.ADMIN_EMAIL, name: env.ADMIN_NAME, password: env.ADMIN_PASSWORD, role: "admin" });
  logger.info("admin.created", { email: normalizeEmail(env.ADMIN_EMAIL) });
}

export function listUsers(role?: UserRole): PublicUser[] {
  const db = getDb();
  const rows = role ? db.select().from(users).where(eq(users.role, role)).all() : db.select().from(users).all();
  return rows.map(toPublicUser);
}

export function setUserRole(userId: number, role: UserRole): void {
  getDb().update(users).set({ role, updatedAt: new Date() }).where(eq(users.id, userId)).run();
}
