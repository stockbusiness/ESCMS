import express, { type Express, type Request, type Response, type NextFunction } from "express";
import { createServer, type Server } from "http";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./auth";
import { registerSplitRoutes } from "./routes/index";
import { db } from "./db";
import { attributionLinks, conversionEvents } from "@shared/schema";
import { eq, sql } from "drizzle-orm";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  setupAuth(app);
  registerAuthRoutes(app);

  // 公開エンドポイント: SNSコンバージョン計測（認証不要）
  // グローバル認証ミドルウェアより前に登録することで認証バイパス
  app.post("/api/sns/conversion", async (req: Request, res: Response) => {
    try {
      const { trackingCode, eventType, sessionId, revenue, currency, metadata } = req.body;
      if (!trackingCode || !eventType) return res.status(400).json({ error: "trackingCode / eventType は必須です" });
      const [link] = await db.select().from(attributionLinks).where(eq(attributionLinks.trackingCode, trackingCode));
      if (!link) return res.status(404).json({ error: "トラッキングコードが見つかりません" });
      if (eventType === "click") {
        await db.update(attributionLinks).set({ clickCount: sql`${attributionLinks.clickCount} + 1` }).where(eq(attributionLinks.id, link.id));
      }
      await db.insert(conversionEvents).values({
        organizationId: link.organizationId,
        attributionLinkId: link.id,
        eventType,
        sourceService: "escms",
        sessionId: sessionId || null,
        revenue: revenue || null,
        currency: currency || "JPY",
        metadata: metadata || null,
      });
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: "記録に失敗しました" });
    }
  });

  const publicSubPaths = new Set([
    "/auth/login",
    "/auth/register",
    "/auth/logout",
    "/auth/user",
    "/auth/request-reset",
    "/auth/reset-password",
    "/stripe/webhook",
    "/inquiries",
    "/applications",
    "/yupuri/oauth/callback",
    "/amazon/oauth/callback",
    "/base/oauth/callback",
    "/shopify/oauth/callback",
    "/ebay/oauth/callback",
    "/etsy/oauth/callback",
    "/colorme/oauth/callback",
    "/colorme/install",
    "/colorme/install/callback",
    "/tokusho",
    "/webhooks/hubsrev",
  ]);

  app.use("/api", (req: Request, res: Response, next: NextFunction) => {
    const cleanPath = req.path.replace(/\/+$/, "") || "/";
    if (publicSubPaths.has(cleanPath)) {
      return next();
    }
    if (cleanPath.startsWith("/v1/") || cleanPath === "/v1") {
      return next();
    }
    if (cleanPath.startsWith("/auth/")) {
      return next();
    }
    if (cleanPath === "/system/timezone") {
      return next();
    }
    if (cleanPath.startsWith("/public/")) {
      return next();
    }
    return isAuthenticated(req, res, next);
  });

  registerSplitRoutes(app);

  return httpServer;
}
