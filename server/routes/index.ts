import type { Express } from "express";
import { Router } from "express";
import { createApiV1Router } from "../api-v1";
import osRouter from "./os-routes";
import adminRouter from "./admin-routes";
import { getSystemTimezone } from "../lib/timezone";
import { storage } from "../storage";
import { supportRouter, adminSupportRouter } from "./support-routes";
import productRouter from "./product-routes";
import platformRouter from "./platform-routes";
import storeRouter from "./store-routes";
import orderRouter from "./order-routes";
import customerRouter from "./customer-routes";
import analyticsRouter from "./analytics-routes";
import automationRouter from "./automation-routes";
import commitrevRouter from "./commitrev-routes";
import carrierRouter from "./carrier-routes";
import purchaseOrderRouter from "./purchase-order-routes";
import inventorySyncRouter from "./inventory-sync-routes";
import productListingRouter from "./product-listing-routes";
import priceUpdateRouter from "./price-update-routes";
import messageRouter from "./message-routes";
import reviewRouter from "./review-routes";
import returnRefundRouter from "./return-refund-routes";
import yupuriRouter from "./yupuri-routes";
import carrierAutoRouter from "./carrier-automation-routes";
import applicationRouter from "./application-routes";
import upsellRouter from "./upsell-routes";
import downloadRouter from "./download-routes";
import priceRuleRouter from "./price-rule-routes";
import warehouseRouter from "./warehouse-routes";
import listingTemplateRouter from "./listing-template-routes";
import featureUnlockRouter from "./feature-unlock-routes";
import activityRouter from "./activity-routes";
import notificationRouter from "./notification-routes";
import globalTriggerRouter from "./global-trigger-routes";
import hubsrevWebhookRouter from "./hubsrev-webhook-routes";
import totpRouter from "./totp-routes";
import lpRouter from "./lp-routes";
import snsRouter from "./sns-routes";
import aioRouter from "./aio-routes";
import searchRouter from "./search-routes";

export function registerSplitRoutes(app: Express) {
  const systemRouter = Router();
  systemRouter.get("/timezone", async (_req, res) => {
    try {
      const timezone = await getSystemTimezone();
      res.json({ timezone });
    } catch (error) {
      res.status(500).json({ error: "タイムゾーンの取得に失敗しました" });
    }
  });
  app.use("/api/system", systemRouter);

  app.get("/api/tokusho", async (_req, res) => {
    try {
      const setting = await storage.getSystemSetting("tokusho_data");
      if (!setting?.value) return res.json({});
      try {
        return res.json(JSON.parse(setting.value));
      } catch {
        return res.json({});
      }
    } catch (error) {
      console.error("Failed to get tokusho data:", error);
      res.status(500).json({ error: "データの取得に失敗しました" });
    }
  });

  app.use("/api/v1", createApiV1Router());
  app.use("/api/os/v1", osRouter);
  app.use("/api", productRouter);
  app.use("/api", platformRouter);
  app.use("/api", storeRouter);
  app.use("/api", orderRouter);
  app.use("/api", customerRouter);
  app.use("/api/analytics", analyticsRouter);
  app.use("/api", automationRouter);
  app.use("/api", commitrevRouter);
  app.use("/api", carrierRouter);
  app.use("/api", purchaseOrderRouter);
  app.use("/api/inventory-sync", inventorySyncRouter);
  app.use("/api/product-listing", productListingRouter);
  app.use("/api/price-update", priceUpdateRouter);
  app.use("/api/messages", messageRouter);
  app.use("/api/reviews", reviewRouter);
  app.use("/api/returns", returnRefundRouter);
  app.use("/api", yupuriRouter);
  app.use("/api", carrierAutoRouter);
  app.use("/api", applicationRouter);
  app.use("/api/admin", adminRouter);
  app.use("/api/support", supportRouter);
  app.use("/api/admin", adminSupportRouter);
  app.use("/api", upsellRouter);
  app.use("/api", downloadRouter);
  app.use("/api", warehouseRouter);
  app.use("/api", priceRuleRouter);
  app.use("/api/listing-templates", listingTemplateRouter);
  app.use("/api", featureUnlockRouter);
  app.use("/api", activityRouter);
  app.use("/api", notificationRouter);
  app.use("/api", globalTriggerRouter);
  app.use("/api", hubsrevWebhookRouter);
  app.use("/api", totpRouter);
  app.use("/api", lpRouter);
  app.use("/api", snsRouter);
  app.use("/api/admin/aio", aioRouter);
  app.use("/api", searchRouter);
}
