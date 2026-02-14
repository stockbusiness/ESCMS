type LogLevel = "info" | "warn" | "error" | "debug";

interface LogEntry {
  timestamp: string;
  layer: "os-engine" | "front-saas";
  module: string;
  level: LogLevel;
  message: string;
  orgId?: string;
  meta?: Record<string, unknown>;
}

function formatLog(entry: LogEntry): string {
  const prefix = `[${entry.layer}][${entry.module}]`;
  const orgTag = entry.orgId ? ` org=${entry.orgId}` : "";
  const metaStr = entry.meta ? ` ${JSON.stringify(entry.meta)}` : "";
  return `${prefix}${orgTag} ${entry.message}${metaStr}`;
}

function createLogger(layer: LogEntry["layer"], module: string) {
  function log(level: LogLevel, message: string, orgId?: string, meta?: Record<string, unknown>) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      layer,
      module,
      level,
      message,
      orgId,
      meta,
    };
    const formatted = formatLog(entry);
    switch (level) {
      case "error":
        console.error(formatted);
        break;
      case "warn":
        console.warn(formatted);
        break;
      case "debug":
        if (process.env.NODE_ENV === "development") console.log(formatted);
        break;
      default:
        console.log(formatted);
    }
  }

  return {
    info: (message: string, orgId?: string, meta?: Record<string, unknown>) => log("info", message, orgId, meta),
    warn: (message: string, orgId?: string, meta?: Record<string, unknown>) => log("warn", message, orgId, meta),
    error: (message: string, orgId?: string, meta?: Record<string, unknown>) => log("error", message, orgId, meta),
    debug: (message: string, orgId?: string, meta?: Record<string, unknown>) => log("debug", message, orgId, meta),
  };
}

export function osLogger(module: string) {
  return createLogger("os-engine", module);
}

export function saasLogger(module: string) {
  return createLogger("front-saas", module);
}
