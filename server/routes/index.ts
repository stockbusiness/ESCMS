import type { Express } from "express";
import osRouter from "./os-routes";
import adminRouter from "./admin-routes";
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

export function registerSplitRoutes(app: Express) {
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
  app.use("/api/admin", adminRouter);
  app.use("/api/support", supportRouter);
  app.use("/api/admin", adminSupportRouter);
}
