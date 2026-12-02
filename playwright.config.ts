import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { E2E_ADMIN, E2E_PORT } from "./tests/e2e/constants";

/**
 * E2E runs against a production build on its own port and its own SQLite file, with PayOS in
 * mock mode: no real money moves and the dev database is never touched.
 * Run `npm run build` first (CI does), then `npm run test:e2e`.
 * The webServer command wipes data/e2e before the server opens it.
 */
const BASE_URL = `http://localhost:${E2E_PORT}`;

const serverEnv = {
  NODE_ENV: "production",
  SITE_URL: BASE_URL,
  // Absolute: the standalone server chdirs into .next/standalone.
  DATABASE_PATH: path.resolve("data/e2e/vinta-e2e.db"),
  UPLOAD_DIR: path.resolve("data/e2e/uploads"),
  PORT: String(E2E_PORT),
  HOSTNAME: "localhost",
  AUTH_SECRET: "e2e-auth-secret-e2e-auth-secret-0123456789",
  ADMIN_EMAIL: E2E_ADMIN.email,
  ADMIN_PASSWORD: E2E_ADMIN.password,
  ADMIN_NAME: "E2E Admin",
  PAYOS_MODE: "mock",
  PAYOS_CLIENT_ID: "e2e-client",
  PAYOS_API_KEY: "e2e-api-key",
  PAYOS_CHECKSUM_KEY: "e2e-checksum-key-0123456789abcdef",
  RECONCILE_INTERVAL_SECONDS: "0",
  SMTP_HOST: "",
  TELEGRAM_BOT_TOKEN: "",
};

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    locale: "vi-VN",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /public\.spec\.ts/ },
  ],
  webServer: {
    command: "node tests/e2e/reset-db.mjs && npm run db:seed && node .next/standalone/server.js",
    url: `${BASE_URL}/api/health`,
    env: serverEnv,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
