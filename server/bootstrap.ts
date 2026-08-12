import type { Express, NextFunction, Request, Response } from "express";
import type { Server } from "http";
import { registerRoutes } from "./routes";
import { seedInitialAdmin, runDataMigrations } from "./seed";
import { storage } from "./storage";
import { serveStatic } from "./static";

export async function runStartupTasks(): Promise<void> {
  await seedInitialAdmin();
  await runDataMigrations();
  await storage.seedDefaultPlugins();
  await storage.repairOrphanedStores();
}

export async function bootstrapApplication(app: Express, httpServer: Server): Promise<void> {
  await registerRoutes(httpServer, app);
  await runStartupTasks();

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
    throw err;
  });

  if (process.env.NODE_ENV === "production") {
    serveStatic(app);
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }
}
