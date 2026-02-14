import type { Express } from "express";
import osRouter from "./os-routes";
import adminRouter from "./admin-routes";
import { supportRouter, adminSupportRouter } from "./support-routes";

export function registerSplitRoutes(app: Express) {
  app.use("/api", osRouter);
  app.use("/api/admin", adminRouter);
  app.use("/api/support", supportRouter);
  app.use("/api/admin", adminSupportRouter);
}
