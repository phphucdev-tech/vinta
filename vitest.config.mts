import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      // server-only throws outside the React server condition; tests run plain Node.
      "server-only": path.resolve(import.meta.dirname, "tests/support/server-only-stub.ts"),
    },
  },
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    environment: "node",
    env: {
      NODE_ENV: "test",
      DATABASE_PATH: ":memory:",
      AUTH_SECRET: "test-secret-test-secret-test-secret-1234",
      SITE_URL: "http://localhost:3100",
      PAYOS_MODE: "mock",
      PAYOS_CLIENT_ID: "test-client",
      PAYOS_API_KEY: "test-api-key",
      PAYOS_CHECKSUM_KEY: "test-checksum-key-0123456789abcdef",
      LOG_LEVEL: "error",
    },
    pool: "forks",
  },
});
