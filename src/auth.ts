import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { loginSchema } from "@/lib/validation";
import { verifyCredentials } from "@/server/users";
import { consumeRateLimit, RATE_LIMITS } from "@/server/rate-limit";
import type { UserRole } from "@/server/db/schema";
import { logger } from "@/server/logger";

declare module "next-auth" {
  interface Session {
    user: { id: string; role: UserRole } & DefaultSession["user"];
  }
  interface User {
    role?: UserRole;
  }
}

const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  session: { strategy: "jwt", maxAge: SESSION_MAX_AGE_SECONDS },
  pages: { signIn: "/login" },
  // A wrong password is expected traffic, not an error; everything else goes to the app logger.
  logger: {
    error(error) {
      if (error.name === "CredentialsSignin") return;
      logger.error("auth.error", { name: error.name, message: error.message });
    },
    warn(code) {
      logger.warn("auth.warn", { code });
    },
  },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = loginSchema.safeParse(raw);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;
        // Per-account throttle; the login action also throttles per IP before calling signIn.
        if (!consumeRateLimit(`login:${email}`, RATE_LIMITS.login)) return null;
        const user = await verifyCredentials(email, password);
        if (!user) return null;
        return { id: String(user.id), email: user.email, name: user.name, role: user.role };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.role = user.role ?? "customer";
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.sub ?? "";
      session.user.role = (token.role as UserRole | undefined) ?? "customer";
      return session;
    },
  },
});
