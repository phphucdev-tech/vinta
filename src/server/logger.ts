type LogLevel = "debug" | "info" | "warn" | "error";
type LogContext = Record<string, unknown>;

const LEVEL_ORDER: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };

function minimumLevel(): number {
  const configured = (process.env.LOG_LEVEL ?? "info") as LogLevel;
  return LEVEL_ORDER[configured] ?? LEVEL_ORDER.info;
}

function serializeError(error: unknown): unknown {
  if (error instanceof Error) return { name: error.name, message: error.message, stack: error.stack };
  return error;
}

/** One JSON line per event; Docker collects stdout/stderr, so no file handling here. */
function write(level: LogLevel, message: string, context: LogContext = {}): void {
  if (LEVEL_ORDER[level] < minimumLevel()) return;
  const entry = {
    time: new Date().toISOString(),
    level,
    message,
    ...Object.fromEntries(Object.entries(context).map(([key, value]) => [key, key === "error" ? serializeError(value) : value])),
  };
  const line = `${JSON.stringify(entry)}\n`;
  if (level === "error" || level === "warn") process.stderr.write(line);
  else process.stdout.write(line);
}

export const logger = {
  debug: (message: string, context?: LogContext) => write("debug", message, context),
  info: (message: string, context?: LogContext) => write("info", message, context),
  warn: (message: string, context?: LogContext) => write("warn", message, context),
  error: (message: string, context?: LogContext) => write("error", message, context),
};
