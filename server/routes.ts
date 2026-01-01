import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertStoreSchema, insertShipmentSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Dashboard stats
  app.get("/api/dashboard/stats", async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Failed to get dashboard stats:", error);
      res.status(500).json({ error: "ダッシュボード情報の取得に失敗しました" });
    }
  });

  // Stores CRUD
  app.get("/api/stores", async (req, res) => {
    try {
      const stores = await storage.getStores();
      res.json(stores);
    } catch (error) {
      console.error("Failed to get stores:", error);
      res.status(500).json({ error: "店舗一覧の取得に失敗しました" });
    }
  });

  app.get("/api/stores/:id", async (req, res) => {
    try {
      const store = await storage.getStore(req.params.id);
      if (!store) {
        return res.status(404).json({ error: "店舗が見つかりません" });
      }
      res.json(store);
    } catch (error) {
      console.error("Failed to get store:", error);
      res.status(500).json({ error: "店舗情報の取得に失敗しました" });
    }
  });

  app.post("/api/stores", async (req, res) => {
    try {
      const parsed = insertStoreSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "入力データが不正です", details: parsed.error.errors });
      }
      const store = await storage.createStore(parsed.data);
      
      // Create connection record with mock token for MVP
      // In production, this would be null until OAuth is completed
      await storage.upsertConnection({
        storeId: store.id,
        accessToken: "mock_token_for_mvp",
        refreshToken: null,
        tokenExpiresAt: null,
        webhookSecret: null,
        additionalData: null,
        lastSyncAt: null,
      });
      
      // Log the store creation
      await storage.createSyncLog({
        storeId: store.id,
        action: "store_created",
        status: "success",
        message: `店舗「${store.name}」を作成しました`,
        details: { platform: store.platform },
        duration: null,
      });
      
      res.status(201).json(store);
    } catch (error) {
      console.error("Failed to create store:", error);
      res.status(500).json({ error: "店舗の作成に失敗しました" });
    }
  });

  app.delete("/api/stores/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteStore(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "店舗が見つかりません" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Failed to delete store:", error);
      res.status(500).json({ error: "店舗の削除に失敗しました" });
    }
  });

  // Store sync (mock implementation for MVP)
  app.post("/api/stores/:id/sync", async (req, res) => {
    try {
      const store = await storage.getStore(req.params.id);
      if (!store) {
        return res.status(404).json({ error: "店舗が見つかりません" });
      }

      const startTime = Date.now();
      
      // Mock sync - in real implementation, this would call Amazon/Shopify APIs
      // For MVP, we'll create some sample orders
      const sampleOrders = [
        {
          storeId: store.id,
          externalOrderId: `ORD-${Date.now()}-1`,
          platform: store.platform,
          status: "pending" as const,
          customerName: "田中 太郎",
          customerEmail: "tanaka@example.com",
          customerPhone: "090-1234-5678",
          shippingAddress: "東京都渋谷区1-2-3",
          shippingPostalCode: "150-0001",
          shippingCity: "渋谷区",
          shippingCountry: "日本",
          totalAmount: "12800",
          currency: store.platform === "amazon_us" ? "USD" : "JPY",
          orderDate: new Date(),
        },
        {
          storeId: store.id,
          externalOrderId: `ORD-${Date.now()}-2`,
          platform: store.platform,
          status: "pending" as const,
          customerName: "佐藤 花子",
          customerEmail: "sato@example.com",
          customerPhone: "080-9876-5432",
          shippingAddress: "大阪府大阪市北区4-5-6",
          shippingPostalCode: "530-0001",
          shippingCity: "大阪市",
          shippingCountry: "日本",
          totalAmount: "8500",
          currency: store.platform === "amazon_us" ? "USD" : "JPY",
          orderDate: new Date(),
        },
      ];

      for (const orderData of sampleOrders) {
        const order = await storage.createOrder(orderData);
        
        // Create sample order items
        await storage.createOrderItems([
          {
            orderId: order.id,
            productName: "サンプル商品A",
            sku: "SKU-001",
            quantity: 2,
            unitPrice: "4000",
            totalPrice: "8000",
          },
          {
            orderId: order.id,
            productName: "サンプル商品B",
            sku: "SKU-002",
            quantity: 1,
            unitPrice: parseFloat(orderData.totalAmount) > 10000 ? "4800" : "500",
            totalPrice: parseFloat(orderData.totalAmount) > 10000 ? "4800" : "500",
          },
        ]);
      }

      const duration = Date.now() - startTime;

      // Update last sync time
      await storage.upsertConnection({
        storeId: store.id,
        accessToken: store.connection?.accessToken || "mock_token",
        refreshToken: store.connection?.refreshToken,
        tokenExpiresAt: store.connection?.tokenExpiresAt,
        webhookSecret: store.connection?.webhookSecret,
        additionalData: store.connection?.additionalData,
        lastSyncAt: new Date(),
      });

      // Log the sync
      await storage.createSyncLog({
        storeId: store.id,
        action: "orders_sync",
        status: "success",
        message: `${sampleOrders.length}件の注文を取得しました`,
        details: { ordersCount: sampleOrders.length },
        duration,
      });

      res.json({ success: true, ordersCount: sampleOrders.length });
    } catch (error) {
      console.error("Failed to sync store:", error);
      
      // Log the error
      await storage.createSyncLog({
        storeId: req.params.id,
        action: "orders_sync",
        status: "error",
        message: "同期に失敗しました",
        details: { error: String(error) },
        duration: null,
      });
      
      res.status(500).json({ error: "同期に失敗しました" });
    }
  });

  // Orders
  app.get("/api/orders", async (req, res) => {
    try {
      const { platform, search } = req.query;
      const orders = await storage.getOrders({
        platform: platform as string,
        search: search as string,
      });
      res.json(orders);
    } catch (error) {
      console.error("Failed to get orders:", error);
      res.status(500).json({ error: "受注一覧の取得に失敗しました" });
    }
  });

  app.get("/api/orders/:id", async (req, res) => {
    try {
      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ error: "注文が見つかりません" });
      }
      res.json(order);
    } catch (error) {
      console.error("Failed to get order:", error);
      res.status(500).json({ error: "注文情報の取得に失敗しました" });
    }
  });

  // Shipments
  app.get("/api/shipments", async (req, res) => {
    try {
      const shipments = await storage.getShipments();
      res.json(shipments);
    } catch (error) {
      console.error("Failed to get shipments:", error);
      res.status(500).json({ error: "出荷一覧の取得に失敗しました" });
    }
  });

  app.post("/api/orders/:id/shipment", async (req, res) => {
    try {
      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ error: "注文が見つかりません" });
      }

      const shipmentSchema = z.object({
        carrier: z.string().min(1),
        trackingNumber: z.string().min(1),
      });

      const parsed = shipmentSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "入力データが不正です", details: parsed.error.errors });
      }

      const shipment = await storage.createShipment({
        orderId: req.params.id,
        carrier: parsed.data.carrier,
        trackingNumber: parsed.data.trackingNumber,
        shippedAt: new Date(),
        syncedToExternal: false,
      });

      // Log the shipment
      await storage.createSyncLog({
        storeId: order.storeId,
        action: "shipment_created",
        status: "success",
        message: `出荷を登録しました: ${parsed.data.trackingNumber}`,
        details: { orderId: order.id, carrier: parsed.data.carrier, trackingNumber: parsed.data.trackingNumber },
        duration: null,
      });

      res.status(201).json(shipment);
    } catch (error) {
      console.error("Failed to create shipment:", error);
      res.status(500).json({ error: "出荷登録に失敗しました" });
    }
  });

  // Sync Logs
  app.get("/api/sync-logs", async (req, res) => {
    try {
      const { status } = req.query;
      const logs = await storage.getSyncLogs({
        status: status as string,
      });
      res.json(logs);
    } catch (error) {
      console.error("Failed to get sync logs:", error);
      res.status(500).json({ error: "同期ログの取得に失敗しました" });
    }
  });

  return httpServer;
}
