import createMiddleware from "next-intl/middleware";
import { routing } from "@/i18n/routing";

export default createMiddleware(routing);

export const config = {
  // Admin is Vietnamese-only; APIs, uploads and static files skip locale handling.
  matcher: ["/((?!api|admin|_next|_vercel|uploads|brand|.*\\..*).*)"],
};
