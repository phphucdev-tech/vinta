import "server-only";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema";

export type AppDb = BetterSQLite3Database<typeof schema>;

interface DbHandle {
  db: AppDb;
  sqlite: Database.Database;
}

const MIGRATIONS_DIR = path.join(process.cwd(), "drizzle");
const BUSY_TIMEOUT_MS = 5000;

// Survives Next dev hot reloads so we keep one connection per process.
const globalForDb = globalThis as unknown as { __vintaDb?: DbHandle };

export function openDatabase(filePath: string): DbHandle {
  if (filePath !== ":memory:") {
    fs.mkdirSync(path.dirname(path.resolve(filePath)), { recursive: true });
  }
  const sqlite = new Database(filePath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("synchronous = NORMAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma(`busy_timeout = ${BUSY_TIMEOUT_MS}`);
  return { db: drizzle(sqlite, { schema }), sqlite };
}

export function runMigrations(db: AppDb): void {
  migrate(db, { migrationsFolder: MIGRATIONS_DIR });
}

function databasePath(): string {
  return process.env.DATABASE_PATH ?? "./data/vinta.db";
}

export function getDb(): AppDb {
  if (!globalForDb.__vintaDb) {
    const handle = openDatabase(databasePath());
    runMigrations(handle.db);
    globalForDb.__vintaDb = handle;
  }
  return globalForDb.__vintaDb.db;
}

/** Used by tests and the backup script to swap or close the shared handle. */
export function setDbHandle(handle: DbHandle | undefined): void {
  globalForDb.__vintaDb?.sqlite.close();
  globalForDb.__vintaDb = handle;
}

export function getSqlite(): Database.Database {
  getDb();
  return globalForDb.__vintaDb!.sqlite;
}
