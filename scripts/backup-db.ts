/**
 * Online SQLite backup (safe while the app is writing): copies the live database through the
 * SQLite backup API into BACKUP_DIR and deletes copies older than BACKUP_KEEP_DAYS.
 * In the container: node dist-scripts/backup-db.cjs (scripts/backup.sh calls it).
 */
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

const DAY_MS = 86_400_000;
const DEFAULT_KEEP_DAYS = 14;

function timestamp(now: Date): string {
  return now.toISOString().replace(/[:.]/g, "-").replace("T", "_").slice(0, 19);
}

function pruneOld(directory: string, keepDays: number, now: number): string[] {
  const removed: string[] = [];
  for (const name of fs.readdirSync(directory)) {
    if (!/^vinta-.*\.db$/.test(name)) continue;
    const file = path.join(directory, name);
    if (now - fs.statSync(file).mtimeMs > keepDays * DAY_MS) {
      fs.rmSync(file);
      removed.push(name);
    }
  }
  return removed;
}

async function main(): Promise<void> {
  const source = path.resolve(process.env.DATABASE_PATH ?? "./data/vinta.db");
  const directory = path.resolve(process.env.BACKUP_DIR ?? "./data/backups");
  const keepDays = Number(process.env.BACKUP_KEEP_DAYS ?? DEFAULT_KEEP_DAYS);
  if (!fs.existsSync(source)) throw new Error(`Database not found at ${source}`);
  fs.mkdirSync(directory, { recursive: true });

  const now = new Date();
  const target = path.join(directory, `vinta-${timestamp(now)}.db`);
  const db = new Database(source, { readonly: true, fileMustExist: true });
  try {
    await db.backup(target);
  } finally {
    db.close();
  }
  const removed = pruneOld(directory, keepDays, now.getTime());
  process.stdout.write(`${JSON.stringify({ event: "backup.done", target, bytes: fs.statSync(target).size, removed })}\n`);
}

main().catch((error: unknown) => {
  process.stderr.write(`${JSON.stringify({ event: "backup.failed", error: error instanceof Error ? error.message : String(error) })}\n`);
  process.exitCode = 1;
});
