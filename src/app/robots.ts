import type { MetadataRoute } from "next";
import { getEnv } from "@/server/env";

export const dynamic = "force-dynamic";

/** Private flows (accounts, payments, order codes) stay out of crawlers; they are also marked noindex per page. */
const PRIVATE_PATHS = ["/admin", "/api/", "/account", "/order-lookup", "/payment/", "/payos-mock", "/login", "/register", "/en/account", "/en/order-lookup", "/en/payment/", "/en/login", "/en/register"];

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getEnv().SITE_URL.replace(/\/$/, "");
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: PRIVATE_PATHS }],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
