import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { serveStatic } from "./static";
import { createServer } from "http";
import { startScheduler } from "./services/scheduler";
import { seedInitialAdmin, runDataMigrations } from "./seed";
import { storage } from "./storage";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

const app = express();
const httpServer = createServer(app);

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

app.set("trust proxy", 1);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      imgSrc: ["'self'", "data:", "blob:"],
      connectSrc: ["'self'", "wss:", "ws:"],
      fontSrc: ["'self'", "data:", "https://fonts.gstatic.com"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      upgradeInsecureRequests: [],
    },
  },
  referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  permittedCrossDomainPolicies: false,
  crossOriginEmbedderPolicy: false,
}));

app.use((_req, res, next) => {
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  next();
});

const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "リクエスト数が上限に達しました。しばらくお待ちください。" },
  skip: (req) => {
    if (!req.path.startsWith("/api")) return true;
    if (req.path.startsWith("/api/stripe/webhook")) return true;
    return false;
  },
});
app.get("/api/health", async (_req, res) => {
  try {
    const { db } = await import("./db");
    const { sql } = await import("drizzle-orm");
    await db.execute(sql`SELECT 1`);
    res.json({ status: "ok", uptime: process.uptime(), timestamp: new Date().toISOString(), db: "ok" });
  } catch {
    res.status(503).json({ status: "degraded", uptime: process.uptime(), timestamp: new Date().toISOString(), db: "error" });
  }
});

app.use(apiLimiter);

const strictAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "試行回数が上限に達しました。15分後に再試行してください。" },
  skip: (req) => !req.path.startsWith("/api/auth/login") && !req.path.startsWith("/api/auth/register"),
});
app.use(strictAuthLimiter);

const adminLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "管理APIのリクエスト数が上限に達しました。" },
  skip: (req) => !req.path.startsWith("/api/admin"),
});
app.use(adminLimiter);

app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use(express.urlencoded({ extended: false }));

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        const piiPaths = [
          "/customers", "/orders", "/shipments", "/export/",
          "/carrier/export", "/auth/",
        ];
        const isPiiPath = piiPaths.some(p => path.includes(p));
        if (isPiiPath) {
          if (capturedJsonResponse.total !== undefined) {
            logLine += ` :: total=${capturedJsonResponse.total} count=${Array.isArray(capturedJsonResponse.data) ? capturedJsonResponse.data.length : "?"}`;
          } else if (Array.isArray(capturedJsonResponse)) {
            logLine += ` :: count=${capturedJsonResponse.length}`;
          } else if (capturedJsonResponse.error) {
            logLine += ` :: error=${capturedJsonResponse.error}`;
          }
        } else {
          const raw = JSON.stringify(capturedJsonResponse);
          logLine += ` :: ${raw.length > 200 ? raw.slice(0, 200) + "…" : raw}`;
        }
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  await registerRoutes(httpServer, app);

  // Seed initial admin account if none exists
  await seedInitialAdmin();

  // Run data migrations
  await runDataMigrations();

  // Seed default plugins
  await storage.seedDefaultPlugins();

  // Repair orphaned stores (stores missing organization_id)
  await storage.repairOrphanedStores();

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (process.env.NODE_ENV === "production") {
    serveStatic(app);
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || "5000", 10);
  httpServer.listen(
    {
      port,
      host: "0.0.0.0",
      reusePort: true,
    },
    () => {
      log(`serving on port ${port}`);
      
      // Start the auto-sync scheduler
      startScheduler();
    },
  );
})();

process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err);
});

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Rejection:", reason);
});

function gracefulShutdown(signal: string) {
  console.log(`${signal} received. Shutting down gracefully...`);
  httpServer.close(() => {
    console.log("Server closed");
    process.exit(0);
  });
  setTimeout(() => {
    console.error("Forced shutdown after timeout");
    process.exit(1);
  }, 10000);
}

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));
