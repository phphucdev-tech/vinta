import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { findUserById, type PublicUser } from "@/server/users";

/**
 * The JWT only proves who signed in; the role is re-read from the database on every
 * check so demoting or deleting a user takes effect immediately.
 */
export async function getSessionUser(): Promise<PublicUser | null> {
  const session = await auth();
  const id = Number(session?.user?.id);
  if (!Number.isInteger(id) || id <= 0) return null;
  return findUserById(id);
}

export async function requireUser(loginPath: string): Promise<PublicUser> {
  const user = await getSessionUser();
  if (!user) redirect(loginPath);
  return user;
}

export async function requireAdmin(): Promise<PublicUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "admin") redirect("/");
  return user;
}

/** For server actions and route handlers, where redirecting is not the right failure. */
export async function assertAdmin(): Promise<PublicUser> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") throw new Error("forbidden");
  return user;
}
