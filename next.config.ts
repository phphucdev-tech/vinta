import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");
const isDev = process.env.NODE_ENV !== "production";

/**
 * form-action must allow PayOS: server actions answer with a redirect to the checkout page,
 * and browsers apply form-action to redirects that follow a form submission.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self' https://pay.payos.vn",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  serverExternalPackages: ["better-sqlite3", "@node-rs/argon2"],
  // Read with fs at runtime: OG image fonts and SQL migrations must ship inside the standalone bundle.
  outputFileTracingIncludes: {
    "/**": ["./src/assets/fonts/**", "./drizzle/**"],
  },
  // process.cwd()-relative reads make the tracer copy the whole repo; keep runtime data,
  // brand sources and tests out of the bundle (the SQLite file must never ship in an image).
  outputFileTracingExcludes: {
    "/**": ["./data/**", "./backups/**", "./brand/**", "./research/**", "./tests/**", "./.vitest/**", "./scripts/**", "./public/**"],
  },
  experimental: {
    // Uploads go through a route handler; server action bodies only carry form fields.
    serverActions: { bodySizeLimit: "1mb" },
  },
  images: {
    formats: ["image/avif", "image/webp"],
  },
  // Tailwind v4 compiles through its Turbopack loader (no PostCSS config in this repo).
  turbopack: {
    // A stray package-lock.json in the home folder would otherwise be picked as the workspace root.
    root: path.resolve(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default withNextIntl(nextConfig);
