/**
 * Boot work for the single Node process: migrate, bootstrap the admin from env,
 * and run the PayOS reconcile loop so missed webhooks still settle.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { getDb } = await import("@/server/db/client");
  const { ensureAdminFromEnv } = await import("@/server/users");
  const { getEnv } = await import("@/server/env");
  const { logger } = await import("@/server/logger");
  const { reconcilePendingPayments } = await import("@/server/payments/service");
  const { pruneRateLimits } = await import("@/server/rate-limit");

  getDb();
  try {
    await ensureAdminFromEnv();
  } catch (error) {
    logger.error("boot.admin_failed", { error: error instanceof Error ? error.message : String(error) });
  }

  const intervalSeconds = getEnv().RECONCILE_INTERVAL_SECONDS;
  const globalForLoop = globalThis as unknown as { __vintaReconcile?: ReturnType<typeof setInterval> };
  if (intervalSeconds <= 0 || globalForLoop.__vintaReconcile) return;

  let isRunning = false;
  const tick = async (): Promise<void> => {
    if (isRunning) return;
    isRunning = true;
    try {
      await reconcilePendingPayments();
      pruneRateLimits();
    } catch (error) {
      logger.error("boot.reconcile_tick_failed", { error: error instanceof Error ? error.message : String(error) });
    } finally {
      isRunning = false;
    }
  };
  // Intentionally not awaited: the loop runs for the life of the process.
  globalForLoop.__vintaReconcile = setInterval(() => void tick(), intervalSeconds * 1000);
  globalForLoop.__vintaReconcile.unref?.();
  logger.info("boot.ready", { reconcileEverySeconds: intervalSeconds });
}
