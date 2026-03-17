import express, { type Express, type Request, type Response, type NextFunction } from "express";
import { createServer, type Server } from "http";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./auth";
import { registerSplitRoutes } from "./routes/index";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  setupAuth(app);
  registerAuthRoutes(app);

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
