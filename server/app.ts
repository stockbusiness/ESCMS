import express, { type Request } from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}

export function createApp() {
  const app = express();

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

  app.use(rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "リクエスト数が上限に達しました。しばらくお待ちください。" },
    skip: (req) => !req.path.startsWith("/api") || req.path.startsWith("/api/stripe/webhook"),
  }));

  app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "試行回数が上限に達しました。15分後に再試行してください。" },
    skip: (req) => !req.path.startsWith("/api/auth/login") && !req.path.startsWith("/api/auth/register"),
  }));

  app.use(rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "管理APIのリクエスト数が上限に達しました。" },
    skip: (req) => !req.path.startsWith("/api/admin"),
  }));

  app.use(express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }));
  app.use(express.urlencoded({ extended: false }));

  app.use((req: Request, res, next) => {
    const start = Date.now();
    const requestPath = req.path;
    let capturedJsonResponse: Record<string, any> | undefined;
    const originalResJson = res.json;
    res.json = function (bodyJson, ...args) {
      capturedJsonResponse = bodyJson;
      return originalResJson.apply(res, [bodyJson, ...args]);
    };

    res.on("finish", () => {
      if (!requestPath.startsWith("/api")) return;
      const duration = Date.now() - start;
      let logLine = `${req.method} ${requestPath} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        const piiPaths = ["/customers", "/orders", "/shipments", "/export/", "/carrier/export", "/auth/"];
        const isPiiPath = piiPaths.some((path) => requestPath.includes(path));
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
          logLine += ` :: ${raw.length > 200 ? `${raw.slice(0, 200)}…` : raw}`;
        }
      }
      log(logLine);
    });
    next();
  });

  return app;
}
