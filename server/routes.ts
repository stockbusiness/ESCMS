import express, { type Express, type Request, type Response, type NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertStoreSchema, insertShipmentSchema, insertOrganizationSchema, insertPluginSchema, insertProductSchema, insertAutomationRuleSchema, insertEmailTemplateSchema, insertInquirySchema, insertSkuMappingSchema, insertCustomerIdentifierSchema, planLimits, planDisplayInfo, type PlanType } from "@shared/schema";
import { z } from "zod";
import { encryptToken, decryptToken } from "./encryption";
import { createAmazonClient, AmazonSpApiError } from "./services/amazon-sp-api";
import { createShopifyClient, ShopifyApiError } from "./services/shopify-api";
import { WixApiError } from "./services/wix-api";
import { syncStoreOrders } from "./services/sync-service";
import { confirmShipmentToExternalPlatform } from "./services/shipment-service";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./auth";
import { onOrderCreated, onOrderStatusChanged } from "./services/automation-engine";
import { createApiV1Router, generateApiKey, hashApiKey } from "./api-v1";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Setup authentication BEFORE other routes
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
    return isAuthenticated(req, res, next);
  });

  async function getUserOrgId(req: Request): Promise<string | undefined> {
    const user = req.user as { id: string } | undefined;
    if (!user) return undefined;
    const memberships = await storage.getMembershipsByUser(user.id);
    return memberships[0]?.organizationId || undefined;
  }

  async function getUserOrgRole(req: Request): Promise<{ orgId: string; role: string; allowedPages: string[] | null } | undefined> {
    const user = req.user as { id: string } | undefined;
    if (!user) return undefined;
    const memberships = await storage.getMembershipsByUser(user.id);
    if (memberships.length === 0) return undefined;
    return { orgId: memberships[0].organizationId, role: memberships[0].role, allowedPages: (memberships[0] as any).allowedPages || null };
  }

  async function getUserOrgPlan(req: Request): Promise<{ planType: PlanType; limits: typeof planLimits['free'] } | null> {
    const orgId = await getUserOrgId(req);
    if (!orgId) return null;
    const org = await storage.getOrganization(orgId);
    if (!org) return null;
    const pt = (org.planType || "free") as PlanType;
    return { planType: pt, limits: planLimits[pt] };
  }

  const requireOrgAdmin = async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: "認証が必要です" });
    }
    const user = req.user as { id: string };
    const isSystemAdmin = await storage.isSystemAdmin(user.id);
    if (isSystemAdmin) return next();
    const info = await getUserOrgRole(req);
    if (!info || info.role === "member" || info.role === "staff") {
      return res.status(403).json({ error: "組織管理者権限が必要です" });
    }
    next();
  };

  // Stripe webhook (needs raw body - must be before json parsing takes effect on this route)
  app.post("/api/stripe/webhook", express.raw({ type: "application/json" }), async (req, res) => {
    try {
      const { handleWebhookEvent } = await import("./services/stripe-service");
      const signature = req.headers["stripe-signature"] as string;
      await handleWebhookEvent(req.body as Buffer, signature);
      res.json({ received: true });
    } catch (error) {
      console.error("Stripe webhook error:", error);
      res.status(400).json({ error: "Webhook処理に失敗しました" });
    }
  });
  
  // CSV Import - Customers
  app.post("/api/import/customers", requireOrgAdmin, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      if (!orgId) {
        return res.status(403).json({ error: "組織に所属していません" });
      }
      const { rows } = req.body as {
        rows: Array<{
          name: string;
          email?: string;
          phone?: string;
          address?: string;
          postalCode?: string;
          city?: string;
          country?: string;
        }>;
      };

      let imported = 0;
      let skipped = 0;
      const errors: string[] = [];

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        try {
          if (!row.name || row.name.trim() === "") {
            skipped++;
            continue;
          }
          await storage.findOrCreateCustomer(
            row.name,
            row.email || null,
            row.phone || null,
            row.address || null,
            row.postalCode || null,
            row.city || null,
            row.country || null,
            orgId,
          );
          imported++;
        } catch (err) {
          errors.push(`行${i + 1}: ${err instanceof Error ? err.message : String(err)}`);
        }
      }

      res.json({ imported, skipped, errors });
    } catch (error) {
      console.error("Failed to import customers:", error);
      res.status(500).json({ error: "顧客のインポートに失敗しました" });
    }
  });

  // CSV Import - Orders
  app.post("/api/import/orders", requireOrgAdmin, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      if (!orgId) {
        return res.status(403).json({ error: "組織に所属していません" });
      }
      const { rows } = req.body as {
        rows: Array<{
          externalOrderId: string;
          platform: string;
          customerName: string;
          customerEmail?: string;
          totalAmount: number;
          currency?: string;
          status?: string;
          orderDate?: string;
          items?: Array<{ productName: string; quantity: number; unitPrice: number }>;
        }>;
      };

      let imported = 0;
      let skipped = 0;
      const errors: string[] = [];

      const allStores = await storage.getStores(orgId);

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        try {
          if (!row.externalOrderId || !row.platform || !row.customerName) {
            errors.push(`行${i + 1}: 注文ID、プラットフォーム、顧客名は必須です`);
            continue;
          }

          const existingOrders = await storage.getOrders({
            search: row.externalOrderId,
            limit: 1,
            organizationId: orgId,
          });
          const duplicate = existingOrders.data.find(
            (o) => o.externalOrderId === row.externalOrderId && o.platform === row.platform
          );
          if (duplicate) {
            skipped++;
            continue;
          }

          const customer = await storage.findOrCreateCustomer(
            row.customerName,
            row.customerEmail || null,
            null,
            undefined,
            undefined,
            undefined,
            undefined,
            orgId,
          );

          let storeId: string;
          const matchingStore = allStores.find((s) => s.platform === row.platform);
          if (matchingStore) {
            storeId = matchingStore.id;
          } else {
            const newStore = await storage.createStore({
              name: `${row.platform} (CSVインポート)`,
              platform: row.platform as any,
              isActive: true,
              organizationId: orgId,
            });
            allStores.push(newStore as any);
            storeId = newStore.id;
          }

          const order = await storage.createOrder({
            storeId,
            customerId: customer.id,
            externalOrderId: row.externalOrderId,
            platform: row.platform as any,
            status: (row.status as any) || "pending",
            customerName: row.customerName,
            customerEmail: row.customerEmail || null,
            totalAmount: String(row.totalAmount),
            currency: row.currency || "JPY",
            orderDate: row.orderDate ? new Date(row.orderDate) : new Date(),
          });

          if (row.items && row.items.length > 0) {
            await storage.createOrderItems(
              row.items.map((item) => ({
                orderId: order.id,
                productName: item.productName,
                quantity: item.quantity,
                unitPrice: String(item.unitPrice),
                totalPrice: String(item.quantity * item.unitPrice),
              }))
            );
          }

          imported++;
        } catch (err) {
          errors.push(`行${i + 1}: ${err instanceof Error ? err.message : String(err)}`);
        }
      }

      res.json({ imported, skipped, errors });
    } catch (error) {
      console.error("Failed to import orders:", error);
      res.status(500).json({ error: "注文のインポートに失敗しました" });
    }
  });

  // Dashboard stats
  app.get("/api/dashboard/stats", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const stats = await storage.getDashboardStats(orgId);
      res.json(stats);
    } catch (error) {
      console.error("Failed to get dashboard stats:", error);
      res.status(500).json({ error: "ダッシュボード情報の取得に失敗しました" });
    }
  });

  // Dashboard chart data - sales and order count by day (last 30 days)
  app.get("/api/dashboard/chart", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const chartData = await storage.getDashboardChartData(orgId);
      res.json(chartData);
    } catch (error) {
      console.error("Failed to get dashboard chart data:", error);
      res.status(500).json({ error: "チャートデータの取得に失敗しました" });
    }
  });

  // Stores CRUD
  app.get("/api/stores", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const stores = await storage.getStores(orgId);
      res.json(stores);
    } catch (error) {
      console.error("Failed to get stores:", error);
      res.status(500).json({ error: "店舗一覧の取得に失敗しました" });
    }
  });

  app.get("/api/stores/:id", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const store = await storage.getStore(req.params.id);
      if (!store) {
        return res.status(404).json({ error: "店舗が見つかりません" });
      }
      if (orgId && store.organizationId !== orgId) {
        return res.status(404).json({ error: "店舗が見つかりません" });
      }
      res.json(store);
    } catch (error) {
      console.error("Failed to get store:", error);
      res.status(500).json({ error: "店舗情報の取得に失敗しました" });
    }
  });

  app.post("/api/stores", requireOrgAdmin, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      if (!orgId) {
        return res.status(403).json({ error: "組織に所属していません" });
      }
      const planInfo = await getUserOrgPlan(req);
      if (planInfo) {
        const usage = await storage.recalculateUsageCounts(orgId);
        if (planInfo.limits.mallLimit !== -1 && usage.currentMallCount >= planInfo.limits.mallLimit) {
          return res.status(403).json({ error: "モール接続数の上限に達しました。プランをアップグレードしてください。", limitReached: true, limitType: "mall" });
        }
      }
      const parsed = insertStoreSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "入力データが不正です", details: parsed.error.errors });
      }
      parsed.data.organizationId = orgId;
      const store = await storage.createStore(parsed.data);
      await storage.incrementMallCount(orgId);
      
      // Create empty connection record - user needs to configure credentials
      await storage.upsertConnection({
        storeId: store.id,
        accessToken: null,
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

  app.delete("/api/stores/:id", requireOrgAdmin, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const store = await storage.getStore(req.params.id);
      if (!store) {
        return res.status(404).json({ error: "店舗が見つかりません" });
      }
      if (orgId && store.organizationId !== orgId) {
        return res.status(404).json({ error: "店舗が見つかりません" });
      }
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

  // Update store credentials
  app.put("/api/stores/:id/credentials", requireOrgAdmin, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const store = await storage.getStore(req.params.id);
      if (!store) {
        return res.status(404).json({ error: "店舗が見つかりません" });
      }
      if (orgId && store.organizationId !== orgId) {
        return res.status(404).json({ error: "店舗が見つかりません" });
      }

      const { credentials } = req.body;
      if (!credentials) {
        return res.status(400).json({ error: "認証情報が必要です" });
      }

      // Encrypt sensitive fields before storing
      const encryptedCredentials: Record<string, string | null> = {};
      const sensitiveFields = ["clientSecret", "refreshToken", "awsSecretAccessKey", "accessToken", "authToken", "apiKey", "serviceSecret", "licenseKey"];
      
      for (const [key, value] of Object.entries(credentials)) {
        if (sensitiveFields.includes(key) && typeof value === "string") {
          encryptedCredentials[key] = encryptToken(value);
        } else {
          encryptedCredentials[key] = value as string;
        }
      }

      await storage.upsertConnection({
        storeId: store.id,
        accessToken: encryptedCredentials.accessToken || store.connection?.accessToken || null,
        refreshToken: encryptedCredentials.refreshToken || store.connection?.refreshToken || null,
        tokenExpiresAt: store.connection?.tokenExpiresAt || null,
        webhookSecret: store.connection?.webhookSecret || null,
        additionalData: encryptedCredentials,
        lastSyncAt: store.connection?.lastSyncAt || null,
      });

      await storage.createSyncLog({
        storeId: store.id,
        action: "credentials_updated",
        status: "success",
        message: "認証情報を更新しました",
        details: { platform: store.platform },
        duration: null,
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Failed to update credentials:", error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      res.status(500).json({ error: `認証情報の更新に失敗しました: ${errorMessage}` });
    }
  });

  // Debug: fetch raw WIX order data
  app.post("/api/stores/:id/debug-raw-orders", requireOrgAdmin, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const store = await storage.getStore(req.params.id);
      if (!store || store.platform !== "wix") {
        return res.status(400).json({ error: "WIX店舗が見つかりません" });
      }
      if (orgId && store.organizationId !== orgId) {
        return res.status(404).json({ error: "店舗が見つかりません" });
      }

      const credentials = store.connection?.additionalData as Record<string, string> | null;
      if (!credentials) {
        return res.status(400).json({ error: "認証情報が設定されていません" });
      }

      const decryptedCreds: Record<string, string> = {};
      const sensitiveFields = ["clientSecret", "refreshToken", "awsSecretAccessKey", "accessToken", "authToken", "apiKey", "serviceSecret", "licenseKey"];
      for (const [key, value] of Object.entries(credentials)) {
        if (sensitiveFields.includes(key) && typeof value === "string") {
          decryptedCreds[key] = decryptToken(value) || value;
        } else {
          decryptedCreds[key] = value;
        }
      }

      const { createWixClient } = await import("./services/wix-api");
      const client = createWixClient({
        siteId: decryptedCreds.siteId,
        accessToken: decryptedCreds.accessToken,
      });

      const orders = await client.getOrders({ limit: 3 });
      
      res.json({
        orderCount: orders.length,
        rawOrders: orders,
      });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : String(error) });
    }
  });

  // Test store connection
  app.post("/api/stores/:id/test-connection", requireOrgAdmin, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const store = await storage.getStore(req.params.id);
      if (!store) {
        return res.status(404).json({ error: "店舗が見つかりません" });
      }
      if (orgId && store.organizationId !== orgId) {
        return res.status(404).json({ error: "店舗が見つかりません" });
      }

      const credentials = store.connection?.additionalData as Record<string, string> | null;
      if (!credentials) {
        return res.status(400).json({ error: "認証情報が設定されていません" });
      }

      // Decrypt sensitive fields
      const decryptedCreds: Record<string, string> = {};
      const sensitiveFields = ["clientSecret", "refreshToken", "awsSecretAccessKey", "accessToken", "authToken", "apiKey", "serviceSecret", "licenseKey"];
      
      for (const [key, value] of Object.entries(credentials)) {
        if (sensitiveFields.includes(key) && typeof value === "string") {
          decryptedCreds[key] = decryptToken(value) || value;
        } else {
          decryptedCreds[key] = value;
        }
      }

      if (store.platform === "amazon_jp" || store.platform === "amazon_us") {
        const client = createAmazonClient(store.platform, {
          clientId: decryptedCreds.clientId,
          clientSecret: decryptedCreds.clientSecret,
          refreshToken: decryptedCreds.refreshToken,
          awsAccessKeyId: decryptedCreds.awsAccessKeyId,
          awsSecretAccessKey: decryptedCreds.awsSecretAccessKey,
          sellerId: decryptedCreds.sellerId,
        });

        // Test by fetching recent orders
        await client.getOrders({ maxResultsPerPage: 1 });
      } else if (store.platform === "shopify") {
        const client = createShopifyClient({
          shopDomain: decryptedCreds.shopDomain,
          clientId: decryptedCreds.clientId,
          clientSecret: decryptedCreds.clientSecret,
        });

        // Test by fetching shop info
        await client.testConnection();
      } else if (store.platform === "wix") {
        const { createWixClient } = await import("./services/wix-api");
        const client = createWixClient({
          siteId: decryptedCreds.siteId,
          accessToken: decryptedCreds.accessToken,
        });

        // Test by fetching recent orders
        await client.getOrders({ limit: 1 });
      } else if (store.platform === "rakuten") {
        const { createRakutenClient } = await import("./services/rakuten-api");
        const client = createRakutenClient({ serviceSecret: decryptedCreds.serviceSecret, licenseKey: decryptedCreds.licenseKey });
        await client.testConnection();
      } else if (store.platform === "yahoo_shopping") {
        const { createYahooShoppingClient } = await import("./services/yahoo-shopping-api");
        const client = createYahooShoppingClient({ accessToken: decryptedCreds.accessToken, sellerId: decryptedCreds.sellerId });
        await client.testConnection();
      } else if (store.platform === "base") {
        const { createBaseClient } = await import("./services/base-api");
        const client = createBaseClient({ clientId: decryptedCreds.clientId, clientSecret: decryptedCreds.clientSecret, accessToken: decryptedCreds.accessToken, refreshToken: decryptedCreds.refreshToken || "" });
        await client.testConnection();
      } else if (store.platform === "color_me") {
        const { createColorMeClient } = await import("./services/colorme-api");
        const client = createColorMeClient({ accessToken: decryptedCreds.accessToken, clientId: decryptedCreds.clientId || "", clientSecret: decryptedCreds.clientSecret || "" });
        await client.testConnection();
      } else if (store.platform === "qoo10") {
        const { createQoo10Client } = await import("./services/qoo10-api");
        const client = createQoo10Client({ apiKey: decryptedCreds.apiKey, userInfo: decryptedCreds.userInfo || "" });
        await client.testConnection();
      } else if (store.platform === "ebay") {
        const { createEbayClient } = await import("./services/ebay-api");
        const client = createEbayClient({ clientId: decryptedCreds.clientId, clientSecret: decryptedCreds.clientSecret, refreshToken: decryptedCreds.refreshToken });
        await client.testConnection();
      } else if (store.platform === "etsy") {
        const { createEtsyClient } = await import("./services/etsy-api");
        const client = createEtsyClient({ apiKey: decryptedCreds.apiKey, accessToken: decryptedCreds.accessToken, shopId: decryptedCreds.shopId });
        await client.testConnection();
      } else if (store.platform === "makeshop") {
        const { createMakeShopClient } = await import("./services/makeshop-api");
        const client = createMakeShopClient({ shopId: decryptedCreds.shopId, authToken: decryptedCreds.authToken });
        await client.testConnection();
      } else if (store.platform === "au_pay") {
        const { createAuPayClient } = await import("./services/aupay-api");
        const client = createAuPayClient({ shopId: decryptedCreds.shopId, accessToken: decryptedCreds.accessToken, apiKey: decryptedCreds.apiKey || "" });
        await client.testConnection();
      } else if (store.platform === "mercari_shops") {
        const { createMercariClient } = await import("./services/mercari-api");
        const client = createMercariClient({ shopId: decryptedCreds.shopId, accessToken: decryptedCreds.accessToken });
        await client.testConnection();
      } else if (store.platform === "stores_jp") {
        const { createStoresClient } = await import("./services/stores-api");
        const client = createStoresClient({ accessToken: decryptedCreds.accessToken, storeId: decryptedCreds.storeId });
        await client.testConnection();
      } else if (store.platform === "futureshop") {
        const { createFutureshopClient } = await import("./services/futureshop-api");
        const client = createFutureshopClient({ shopId: decryptedCreds.shopId, apiKey: decryptedCreds.apiKey });
        await client.testConnection();
      }

      await storage.createSyncLog({
        storeId: store.id,
        action: "connection_test",
        status: "success",
        message: "接続テストに成功しました",
        details: { platform: store.platform },
        duration: null,
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Connection test failed:", error);
      
      let errorMessage = "接続テストに失敗しました";
      if (error instanceof WixApiError) {
        if (error.statusCode === 401) {
          errorMessage = "WIX認証エラー: APIキーまたはSite IDが無効です。正しい値が入力されているか確認してください。";
        } else if (error.statusCode === 403) {
          errorMessage = "WIX権限エラー: APIキーに注文の読み取り権限がありません。WIXダッシュボードでAPIキーの権限設定を確認し、「注文の読み取り」「注文の管理」権限を追加してください。";
        } else if (error.statusCode === 404) {
          errorMessage = "WIXサイトが見つかりません。Site IDを確認してください。";
        } else {
          errorMessage = error.message;
        }
      } else if (error instanceof AmazonSpApiError || error instanceof ShopifyApiError) {
        errorMessage = error.message;
      } else if (error instanceof Error) {
        if (error.message.includes("fetch failed") || error.message.includes("ENOTFOUND")) {
          errorMessage = "接続テストに失敗しました: APIサーバーに接続できません。ネットワーク接続を確認してください。";
        } else {
          errorMessage = `接続テストに失敗しました: ${error.message}`;
        }
      }

      const store = await storage.getStore(req.params.id);
      if (store) {
        await storage.createSyncLog({
          storeId: store.id,
          action: "connection_test",
          status: "error",
          message: errorMessage,
          details: { platform: store.platform, error: error instanceof Error ? error.message : String(error) },
          duration: null,
        });
      }

      res.status(400).json({ error: errorMessage });
    }
  });

  // Store sync
  app.post("/api/stores/:id/sync", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const store = await storage.getStore(req.params.id);
      if (!store) {
        return res.status(404).json({ error: "店舗が見つかりません" });
      }
      if (orgId && store.organizationId !== orgId) {
        return res.status(404).json({ error: "店舗が見つかりません" });
      }

      const startTime = Date.now();
      
      // Use sync service (real API with credentials)
      const result = await syncStoreOrders(store);
      
      const duration = Date.now() - startTime;

      // Update only the last sync time (preserves encrypted credentials)
      await storage.updateConnectionLastSyncAt(store.id);

      // Log the sync
      await storage.createSyncLog({
        storeId: store.id,
        action: "orders_sync",
        status: result.success ? "success" : "partial",
        message: result.success 
          ? `${result.newOrdersCount}件の新規注文を取得しました（全${result.ordersCount}件）`
          : `同期に一部失敗しました: ${result.errors.length}件のエラー`,
        details: { 
          ordersCount: result.ordersCount, 
          newOrdersCount: result.newOrdersCount,
          errors: result.errors,
        },
        duration,
      });

      res.json({ 
        success: result.success, 
        ordersCount: result.ordersCount,
        newOrdersCount: result.newOrdersCount,
        errors: result.errors,
      });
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
      const orgId = await getUserOrgId(req);
      const { platform, search, dateFrom, dateTo, minAmount, maxAmount, status, page, limit } = req.query;
      const result = await storage.getOrders({
        platform: platform as string,
        search: search as string,
        dateFrom: dateFrom as string,
        dateTo: dateTo as string,
        minAmount: minAmount ? Number(minAmount) : undefined,
        maxAmount: maxAmount ? Number(maxAmount) : undefined,
        status: status as string,
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
        organizationId: orgId,
      });
      res.json(result);
    } catch (error) {
      console.error("Failed to get orders:", error);
      res.status(500).json({ error: "受注一覧の取得に失敗しました" });
    }
  });

  app.get("/api/orders/:id", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ error: "注文が見つかりません" });
      }
      if (orgId) {
        const store = await storage.getStore(order.storeId);
        if (!store || store.organizationId !== orgId) {
          return res.status(404).json({ error: "注文が見つかりません" });
        }
      }
      res.json(order);
    } catch (error) {
      console.error("Failed to get order:", error);
      res.status(500).json({ error: "注文情報の取得に失敗しました" });
    }
  });

  // Bulk update order status
  app.post("/api/orders/bulk-status", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const bulkUpdateSchema = z.object({
        orderIds: z.array(z.string()).min(1, "注文を選択してください"),
        status: z.enum(["pending", "processing", "shipped", "cancelled"]),
      });

      const parsed = bulkUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "入力データが不正です", details: parsed.error.errors });
      }

      const { orderIds, status } = parsed.data;

      if (orgId) {
        for (const oid of orderIds) {
          const o = await storage.getOrder(oid);
          if (o) {
            const s = await storage.getStore(o.storeId);
            if (!s || s.organizationId !== orgId) {
              return res.status(404).json({ error: "注文が見つかりません" });
            }
          }
        }
      }

      const ordersBefore = await Promise.all(orderIds.map(id => storage.getOrder(id)));
      const updatedCount = await storage.updateOrderStatusBulk(orderIds, status);

      for (let i = 0; i < orderIds.length; i++) {
        const orderId = orderIds[i];
        const oldOrder = ordersBefore[i];
        const oldStatus = oldOrder?.status || "unknown";

        storage.createChangeHistory({
          entityType: "order",
          entityId: orderId,
          field: "status",
          oldValue: oldStatus,
          newValue: status,
          changedBy: (req.user as any)?.id || null,
          metadata: { bulk: true },
        }).catch(err => console.error(`[ChangeHistory] Error for order ${orderId}:`, err));

        const order = await storage.getOrder(orderId);
        if (order) {
          onOrderStatusChanged(order).catch(err => console.error(`[Automation] Error for order ${orderId}:`, err));
        }
      }

      res.json({ success: true, updatedCount });
    } catch (error) {
      console.error("Failed to bulk update order status:", error);
      res.status(500).json({ error: "ステータスの一括更新に失敗しました" });
    }
  });

  // Shipments
  app.get("/api/shipments", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const shipments = await storage.getShipments(orgId);
      res.json(shipments);
    } catch (error) {
      console.error("Failed to get shipments:", error);
      res.status(500).json({ error: "出荷一覧の取得に失敗しました" });
    }
  });

  app.post("/api/orders/:id/shipment", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ error: "注文が見つかりません" });
      }

      const store = await storage.getStore(order.storeId);
      if (!store) {
        return res.status(404).json({ error: "店舗が見つかりません" });
      }
      if (orgId && store.organizationId !== orgId) {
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

      // Create shipment record
      const shipment = await storage.createShipment({
        orderId: req.params.id,
        carrier: parsed.data.carrier,
        trackingNumber: parsed.data.trackingNumber,
        shippedAt: new Date(),
        syncedToExternal: false,
      });

      // Update order status to shipped
      const oldStatus = order.status;
      await storage.updateOrderStatus(order.id, "shipped");

      storage.createChangeHistory({
        entityType: "order",
        entityId: order.id,
        field: "status",
        oldValue: oldStatus,
        newValue: "shipped",
        changedBy: (req.user as any)?.id || null,
        metadata: { trigger: "shipment_created" },
      }).catch(err => console.error(`[ChangeHistory] Error for order ${order.id}:`, err));

      // Attempt to sync shipment to external platform
      const externalResult = await confirmShipmentToExternalPlatform(order, store, shipment);
      
      // Update shipment sync status
      if (externalResult.success) {
        await storage.updateShipmentSyncStatus(shipment.id, true, externalResult.externalFulfillmentId);
      }

      // Log the shipment
      await storage.createSyncLog({
        storeId: order.storeId,
        action: "shipment_created",
        status: externalResult.success ? "success" : "partial",
        message: externalResult.success 
          ? `出荷を登録しました: ${parsed.data.trackingNumber}`
          : `出荷を登録しましたが、外部連携に失敗しました: ${externalResult.error}`,
        details: { 
          orderId: order.id, 
          carrier: parsed.data.carrier, 
          trackingNumber: parsed.data.trackingNumber,
          externalSync: externalResult.success,
          externalFulfillmentId: externalResult.externalFulfillmentId,
          externalError: externalResult.error,
        },
        duration: null,
      });

      res.status(201).json({
        ...shipment,
        externalSyncSuccess: externalResult.success,
        externalFulfillmentId: externalResult.externalFulfillmentId,
      });
    } catch (error) {
      console.error("Failed to create shipment:", error);
      res.status(500).json({ error: "出荷登録に失敗しました" });
    }
  });

  // Bulk shipment registration
  app.post("/api/orders/bulk-shipment", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const bulkShipmentSchema = z.object({
        orderIds: z.array(z.string()).min(1, "注文を選択してください"),
        carrier: z.string().min(1, "配送業者を選択してください"),
        trackingNumber: z.string().min(1, "追跡番号を入力してください"),
      });

      const parsed = bulkShipmentSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "入力データが不正です", details: parsed.error.errors });
      }

      const { orderIds, carrier, trackingNumber } = parsed.data;
      const results: { orderId: string; success: boolean; error?: string }[] = [];

      for (const orderId of orderIds) {
        try {
          const order = await storage.getOrder(orderId);
          if (!order) {
            results.push({ orderId, success: false, error: "注文が見つかりません" });
            continue;
          }

          if (orgId) {
            const orderStore = await storage.getStore(order.storeId);
            if (!orderStore || orderStore.organizationId !== orgId) {
              results.push({ orderId, success: false, error: "注文が見つかりません" });
              continue;
            }
          }

          if (order.status === "shipped" || order.status === "cancelled") {
            results.push({ orderId, success: false, error: "出荷済みまたはキャンセル済みです" });
            continue;
          }

          const store = await storage.getStore(order.storeId);

          const shipment = await storage.createShipment({
            orderId,
            carrier,
            trackingNumber,
            shippedAt: new Date(),
            syncedToExternal: false,
          });

          const prevStatus = order.status;
          await storage.updateOrderStatus(orderId, "shipped");

          storage.createChangeHistory({
            entityType: "order",
            entityId: orderId,
            field: "status",
            oldValue: prevStatus,
            newValue: "shipped",
            changedBy: (req.user as any)?.id || null,
            metadata: { trigger: "bulk_shipment_created" },
          }).catch(err => console.error(`[ChangeHistory] Error for order ${orderId}:`, err));

          if (store) {
            const externalResult = await confirmShipmentToExternalPlatform(order, store, shipment);
            if (externalResult.success) {
              await storage.updateShipmentSyncStatus(shipment.id, true, externalResult.externalFulfillmentId);
            }

            await storage.createSyncLog({
              storeId: order.storeId,
              action: "shipment_created",
              status: externalResult.success ? "success" : "partial",
              message: externalResult.success
                ? `出荷を登録しました: ${trackingNumber}`
                : `出荷を登録しましたが、外部連携に失敗しました: ${externalResult.error}`,
              details: {
                orderId,
                carrier,
                trackingNumber,
                externalSync: externalResult.success,
                bulk: true,
              },
              duration: null,
            });
          }

          results.push({ orderId, success: true });
        } catch (err) {
          results.push({ orderId, success: false, error: "処理中にエラーが発生しました" });
        }
      }

      const successCount = results.filter((r) => r.success).length;
      const failCount = results.filter((r) => !r.success).length;

      res.json({ success: true, successCount, failCount, results });
    } catch (error) {
      console.error("Failed to bulk create shipments:", error);
      res.status(500).json({ error: "一括出荷登録に失敗しました" });
    }
  });

  // Sync Logs
  app.get("/api/sync-logs", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const { status } = req.query;
      const logs = await storage.getSyncLogs({
        status: status as string,
        organizationId: orgId,
      });
      res.json(logs);
    } catch (error) {
      console.error("Failed to get sync logs:", error);
      res.status(500).json({ error: "同期ログの取得に失敗しました" });
    }
  });

  // ============================================
  // Customer Management Routes (名寄せ)
  // ============================================

  app.get("/api/customers", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const { search, sortBy, sortOrder, status, page, limit } = req.query;
      const result = await storage.getCustomers({
        search: search as string,
        sortBy: sortBy as string,
        sortOrder: sortOrder as string,
        status: status as string,
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
        organizationId: orgId,
      });
      res.json(result);
    } catch (error) {
      console.error("Failed to get customers:", error);
      res.status(500).json({ error: "顧客一覧の取得に失敗しました" });
    }
  });

  app.get("/api/customers/stats", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const stats = await storage.getCustomerStats(orgId);
      res.json(stats);
    } catch (error) {
      console.error("Failed to get customer stats:", error);
      res.status(500).json({ error: "顧客統計の取得に失敗しました" });
    }
  });

  app.get("/api/customers/trend", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const period = (req.query.period as string) === 'yearly' ? 'yearly' : 'monthly';
      const trend = await storage.getCustomerTrend(period, orgId);
      res.json(trend);
    } catch (error) {
      console.error("Failed to get customer trend:", error);
      res.status(500).json({ error: "顧客推移データの取得に失敗しました" });
    }
  });

  app.get("/api/customers/duplicates/candidates", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const candidates = await storage.getDuplicateCandidates(orgId);
      res.json(candidates);
    } catch (error) {
      console.error("Failed to get duplicate candidates:", error);
      res.status(500).json({ error: "重複候補の取得に失敗しました" });
    }
  });

  app.get("/api/customers/merged-history", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const history = await storage.getMergedCustomerHistory(orgId);
      res.json(history);
    } catch (error) {
      console.error("Failed to get merged customer history:", error);
      res.status(500).json({ error: "名寄せ履歴の取得に失敗しました" });
    }
  });

  app.get("/api/customers/:id", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const customer = await storage.getCustomer(req.params.id);
      if (!customer) {
        return res.status(404).json({ error: "顧客が見つかりません" });
      }
      if (orgId && customer.organizationId !== orgId) {
        return res.status(404).json({ error: "顧客が見つかりません" });
      }
      res.json(customer);
    } catch (error) {
      console.error("Failed to get customer:", error);
      res.status(500).json({ error: "顧客情報の取得に失敗しました" });
    }
  });

  app.patch("/api/customers/:id", requireOrgAdmin, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const existing = await storage.getCustomer(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: "顧客が見つかりません" });
      }
      if (orgId && existing.organizationId !== orgId) {
        return res.status(404).json({ error: "顧客が見つかりません" });
      }
      const { canonicalName, email, phone, address, postalCode, city, country, note } = req.body;
      const updated = await storage.updateCustomer(req.params.id, {
        ...(canonicalName !== undefined && { canonicalName }),
        ...(email !== undefined && { email }),
        ...(phone !== undefined && { phone }),
        ...(address !== undefined && { address }),
        ...(postalCode !== undefined && { postalCode }),
        ...(city !== undefined && { city }),
        ...(country !== undefined && { country }),
        ...(note !== undefined && { note }),
      });
      if (!updated) {
        return res.status(404).json({ error: "顧客が見つかりません" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Failed to update customer:", error);
      res.status(500).json({ error: "顧客情報の更新に失敗しました" });
    }
  });

  app.post("/api/customers/merge", requireOrgAdmin, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const mergeSchema = z.object({
        targetId: z.string().min(1),
        sourceId: z.string().min(1),
      });

      const parsed = mergeSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "入力データが不正です" });
      }

      const { targetId, sourceId } = parsed.data;
      if (targetId === sourceId) {
        return res.status(400).json({ error: "同じ顧客を統合することはできません" });
      }

      if (orgId) {
        const targetCustomer = await storage.getCustomer(targetId);
        const sourceCustomer = await storage.getCustomer(sourceId);
        if (!targetCustomer || targetCustomer.organizationId !== orgId ||
            !sourceCustomer || sourceCustomer.organizationId !== orgId) {
          return res.status(404).json({ error: "顧客が見つかりません" });
        }
      }

      const result = await storage.mergeCustomers(targetId, sourceId);
      if (!result) {
        return res.status(404).json({ error: "顧客が見つかりません" });
      }

      res.json({ success: true, customer: result });
    } catch (error) {
      console.error("Failed to merge customers:", error);
      res.status(500).json({ error: "顧客の統合に失敗しました" });
    }
  });

  app.post("/api/customers/backfill", requireOrgAdmin, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const allOrdersResult = await storage.getOrders({ limit: 10000, organizationId: orgId });
      const allOrders = allOrdersResult.data;
      let linked = 0;
      let skipped = 0;

      for (const order of allOrders) {
        if (order.customerId) {
          skipped++;
          continue;
        }
        try {
          const customer = await storage.findOrCreateCustomer(
            order.customerName,
            order.customerEmail,
            order.customerPhone,
            order.shippingAddress,
            order.shippingPostalCode,
            order.shippingCity,
            order.shippingCountry,
          );
          await storage.updateOrder(order.id, { customerId: customer.id });
          await storage.recalcCustomerStats(customer.id);
          linked++;
        } catch (err) {
          console.error(`Failed to backfill customer for order ${order.id}:`, err);
        }
      }

      res.json({ success: true, linked, skipped, total: allOrdersResult.total });
    } catch (error) {
      console.error("Failed to backfill customers:", error);
      res.status(500).json({ error: "顧客データの一括紐付けに失敗しました" });
    }
  });

  // ============================================
  // CSV Export Routes
  // ============================================

  // Export orders as CSV
  app.get("/api/export/orders", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);

      if (orgId) {
        const orgPlan = await getUserOrgPlan(req);
        if (orgPlan) {
          const csvLimit = orgPlan.limits.csvExportMonthly;
          if (csvLimit !== -1) {
            let usage = await storage.getUsageCounters(orgId);
            if (!usage) {
              usage = await storage.initializeUsageCounters(orgId);
            }
            if (usage.csvExportCount >= csvLimit) {
              return res.status(403).json({
                error: "CSVエクスポートの月間上限に達しました。プランをアップグレードしてください。",
                limitReached: true,
                current: usage.csvExportCount,
                limit: csvLimit,
                planType: orgPlan.planType,
              });
            }
            await storage.incrementCsvExportCount(orgId);
          }
        }
      }

      const { platform, search, dateFrom, dateTo, minAmount, maxAmount, status } = req.query;
      const ordersResult = await storage.getOrders({
        platform: platform as string,
        search: search as string,
        dateFrom: dateFrom as string,
        dateTo: dateTo as string,
        minAmount: minAmount ? Number(minAmount) : undefined,
        maxAmount: maxAmount ? Number(maxAmount) : undefined,
        status: status as string,
        limit: 10000,
        organizationId: orgId,
      });
      const ordersData = ordersResult.data;

      const shipmentsData = await storage.getShipments(orgId);
      const shipmentsByOrderId = new Map(shipmentsData.map((s) => [s.orderId, s]));

      // Create CSV content
      const headers = [
        "注文ID",
        "外部注文ID",
        "プラットフォーム",
        "ステータス",
        "顧客名",
        "顧客メール",
        "顧客電話",
        "配送先住所",
        "郵便番号",
        "市区町村",
        "国",
        "合計金額",
        "通貨",
        "注文日",
        "出荷済み",
      ];

      const platformLabels: Record<string, string> = {
        amazon_jp: "Amazon JP",
        amazon_us: "Amazon US",
        shopify: "Shopify",
        wix: "WIX",
      };

      const statusLabels: Record<string, string> = {
        pending: "保留中",
        processing: "処理中",
        shipped: "発送済み",
        cancelled: "キャンセル",
      };

      let exportOrders = ordersData;
      if (orgId) {
        const orgPlan = await getUserOrgPlan(req);
        if (orgPlan && orgPlan.limits.csvRowLimit !== -1) {
          exportOrders = ordersData.slice(0, orgPlan.limits.csvRowLimit);
        }
      }

      const rows = exportOrders.map((order) => [
        order.id,
        order.externalOrderId,
        platformLabels[order.platform] || order.platform,
        statusLabels[order.status] || order.status,
        order.customerName,
        order.customerEmail || "",
        order.customerPhone || "",
        order.shippingAddress || "",
        order.shippingPostalCode || "",
        order.shippingCity || "",
        order.shippingCountry || "",
        order.totalAmount,
        order.currency,
        new Date(order.orderDate).toISOString().split("T")[0],
        shipmentsByOrderId.has(order.id) ? "はい" : "いいえ",
      ]);

      const csvContent = [
        headers.join(","),
        ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")),
      ].join("\n");

      // Add BOM for Excel compatibility with Japanese characters
      const bom = "\uFEFF";
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename=orders_${new Date().toISOString().split("T")[0]}.csv`);
      res.send(bom + csvContent);
    } catch (error) {
      console.error("Failed to export orders:", error);
      res.status(500).json({ error: "注文データのエクスポートに失敗しました" });
    }
  });

  app.get("/api/export/customers", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const customersResult = await storage.getCustomers({ limit: 10000, organizationId: orgId });
      const customersData = customersResult.data;

      const headers = [
        "顧客ID",
        "氏名",
        "メールアドレス",
        "電話番号",
        "住所",
        "郵便番号",
        "市区町村",
        "国",
        "注文回数",
        "累計購入金額",
        "累計利益",
        "平均注文額",
        "LTV",
        "初回注文日",
        "最終注文日",
        "備考",
      ];

      let exportCustomers = customersData;
      if (orgId) {
        const orgPlan = await getUserOrgPlan(req);
        if (orgPlan && orgPlan.limits.csvRowLimit !== -1) {
          exportCustomers = customersData.slice(0, orgPlan.limits.csvRowLimit);
        }
      }

      const rows = exportCustomers.map((c) => [
        c.id,
        c.canonicalName,
        c.email || "",
        c.phone || "",
        c.address || "",
        c.postalCode || "",
        c.city || "",
        c.country || "",
        c.totalOrders,
        c.totalSpent,
        c.totalProfit || "0",
        c.avgOrderValue || "0",
        c.ltv || "0",
        c.firstOrderDate ? new Date(c.firstOrderDate).toISOString().split("T")[0] : "",
        c.lastOrderDate ? new Date(c.lastOrderDate).toISOString().split("T")[0] : "",
        c.note || "",
      ]);

      const csvContent = [
        headers.join(","),
        ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")),
      ].join("\n");

      const bom = "\uFEFF";
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename=customers_${new Date().toISOString().split("T")[0]}.csv`);
      res.send(bom + csvContent);
    } catch (error) {
      console.error("Failed to export customers:", error);
      res.status(500).json({ error: "顧客データのエクスポートに失敗しました" });
    }
  });

  // Export shipments as CSV
  app.get("/api/export/shipments", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const shipments = await storage.getShipments(orgId);

      const headers = [
        "出荷ID",
        "注文ID",
        "外部注文ID",
        "運送業者",
        "追跡番号",
        "出荷日",
        "外部連携済み",
        "顧客名",
        "プラットフォーム",
      ];

      const platformLabels: Record<string, string> = {
        amazon_jp: "Amazon JP",
        amazon_us: "Amazon US",
        shopify: "Shopify",
        wix: "WIX",
      };

      const rows = shipments.map((shipment) => [
        shipment.id,
        shipment.orderId,
        shipment.order?.externalOrderId || "",
        shipment.carrier,
        shipment.trackingNumber,
        new Date(shipment.shippedAt).toISOString().split("T")[0],
        shipment.syncedToExternal ? "はい" : "いいえ",
        shipment.order?.customerName || "",
        shipment.order ? (platformLabels[shipment.order.platform] || shipment.order.platform) : "",
      ]);

      const csvContent = [
        headers.join(","),
        ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")),
      ].join("\n");

      const bom = "\uFEFF";
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename=shipments_${new Date().toISOString().split("T")[0]}.csv`);
      res.send(bom + csvContent);
    } catch (error) {
      console.error("Failed to export shipments:", error);
      res.status(500).json({ error: "出荷データのエクスポートに失敗しました" });
    }
  });

  // ============================================
  // Admin Routes - Organizations & Users
  // ============================================

  // Middleware to check if user is authenticated
  const requireAuth = (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: "認証が必要です" });
    }
    next();
  };

  // Middleware to check if user is system admin
  const requireSystemAdmin = async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: "認証が必要です" });
    }
    const user = req.user as { id: string };
    const isAdmin = await storage.isSystemAdmin(user.id);
    if (!isAdmin) {
      return res.status(403).json({ error: "システム管理者権限が必要です" });
    }
    next();
  };

  // Get all organizations (system admin only)
  app.get("/api/admin/organizations", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const orgs = await storage.getOrganizations();
      res.json(orgs);
    } catch (error) {
      console.error("Failed to get organizations:", error);
      res.status(500).json({ error: "組織一覧の取得に失敗しました" });
    }
  });

  // Create organization (system admin only)
  app.post("/api/admin/organizations", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const { name, description } = req.body;
      if (!name || typeof name !== "string") {
        return res.status(400).json({ error: "組織名は必須です" });
      }
      const org = await storage.createOrganization({ name, description });
      res.status(201).json(org);
    } catch (error) {
      console.error("Failed to create organization:", error);
      res.status(500).json({ error: "組織の作成に失敗しました" });
    }
  });

  // Update organization (system admin only)
  app.patch("/api/admin/organizations/:id", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const { name, description, isActive } = req.body;
      const org = await storage.updateOrganization(req.params.id, { name, description, isActive });
      if (!org) {
        return res.status(404).json({ error: "組織が見つかりません" });
      }
      res.json(org);
    } catch (error) {
      console.error("Failed to update organization:", error);
      res.status(500).json({ error: "組織の更新に失敗しました" });
    }
  });

  // Delete organization (system admin only)
  app.delete("/api/admin/organizations/:id", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const deleted = await storage.deleteOrganization(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "組織が見つかりません" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Failed to delete organization:", error);
      res.status(500).json({ error: "組織の削除に失敗しました" });
    }
  });

  // Get organization members
  app.get("/api/admin/organizations/:id/members", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const members = await storage.getOrganizationMembers(req.params.id);
      res.json(members);
    } catch (error) {
      console.error("Failed to get organization members:", error);
      res.status(500).json({ error: "メンバー一覧の取得に失敗しました" });
    }
  });

  // Add member to organization
  app.post("/api/admin/organizations/:id/members", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const { userId, role } = req.body;
      if (!userId || !role) {
        return res.status(400).json({ error: "ユーザーIDと権限は必須です" });
      }
      const member = await storage.addMember({
        organizationId: req.params.id,
        userId,
        role,
      });
      res.status(201).json(member);
    } catch (error) {
      console.error("Failed to add member:", error);
      res.status(500).json({ error: "メンバーの追加に失敗しました" });
    }
  });

  // Update member role
  app.patch("/api/admin/members/:id/role", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const { role } = req.body;
      if (!role) {
        return res.status(400).json({ error: "権限は必須です" });
      }
      const member = await storage.updateMemberRole(req.params.id, role);
      if (!member) {
        return res.status(404).json({ error: "メンバーが見つかりません" });
      }
      res.json(member);
    } catch (error) {
      console.error("Failed to update member role:", error);
      res.status(500).json({ error: "権限の更新に失敗しました" });
    }
  });

  // Remove member from organization
  app.delete("/api/admin/members/:id", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const removed = await storage.removeMember(req.params.id);
      if (!removed) {
        return res.status(404).json({ error: "メンバーが見つかりません" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Failed to remove member:", error);
      res.status(500).json({ error: "メンバーの削除に失敗しました" });
    }
  });

  // Get all users (system admin only)
  app.get("/api/admin/users", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Failed to get users:", error);
      res.status(500).json({ error: "ユーザー一覧の取得に失敗しました" });
    }
  });

  // Create user (system admin only)
  app.post("/api/admin/users", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      // Use Zod validation schema
      const createUserSchema = z.object({
        email: z.string().email("有効なメールアドレスを入力してください"),
        password: z.string().min(8, "パスワードは8文字以上で入力してください"),
        firstName: z.string().min(1, "名前を入力してください"),
        lastName: z.string().min(1, "姓を入力してください"),
      });

      const parsed = createUserSchema.safeParse(req.body);
      if (!parsed.success) {
        const errors = parsed.error.flatten().fieldErrors;
        const firstError = Object.values(errors).flat()[0] || "入力内容を確認してください";
        return res.status(400).json({ error: firstError });
      }

      const { email, password, firstName, lastName } = parsed.data;

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email.toLowerCase());
      if (existingUser) {
        return res.status(400).json({ error: "このメールアドレスは既に登録されています" });
      }

      // Hash password
      const bcrypt = await import("bcrypt");
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create user
      const newUser = await storage.createUser({
        email: email.toLowerCase(),
        password: hashedPassword,
        firstName,
        lastName,
      });

      // Return user without password
      const { password: _, ...userWithoutPassword } = newUser;
      res.status(201).json(userWithoutPassword);
    } catch (error) {
      console.error("Failed to create user:", error);
      res.status(500).json({ error: "ユーザーの作成に失敗しました" });
    }
  });

  // Get single user
  app.get("/api/admin/users/:id", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ error: "ユーザーが見つかりません" });
      }
      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Failed to get user:", error);
      res.status(500).json({ error: "ユーザーの取得に失敗しました" });
    }
  });

  // Update user
  app.patch("/api/admin/users/:id", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const updateUserSchema = z.object({
        email: z.string().email("有効なメールアドレスを入力してください").optional(),
        firstName: z.string().min(1, "名前を入力してください").optional(),
        lastName: z.string().min(1, "姓を入力してください").optional(),
        password: z.string().min(8, "パスワードは8文字以上で入力してください").optional(),
      });

      const parsed = updateUserSchema.safeParse(req.body);
      if (!parsed.success) {
        const errors = parsed.error.flatten().fieldErrors;
        const firstError = Object.values(errors).flat()[0] || "入力内容を確認してください";
        return res.status(400).json({ error: firstError });
      }

      const { email, firstName, lastName, password } = parsed.data;

      // If email is being changed, check it doesn't already exist
      if (email) {
        const existingUser = await storage.getUserByEmail(email.toLowerCase());
        if (existingUser && existingUser.id !== req.params.id) {
          return res.status(400).json({ error: "このメールアドレスは既に登録されています" });
        }
      }

      // Hash password if provided
      let hashedPassword: string | undefined;
      if (password) {
        const bcrypt = await import("bcrypt");
        hashedPassword = await bcrypt.hash(password, 10);
      }

      // Build update payload - only include fields that should be updated
      const updatePayload: { email?: string; firstName?: string; lastName?: string; password?: string } = {};
      if (email) updatePayload.email = email;
      if (firstName) updatePayload.firstName = firstName;
      if (lastName) updatePayload.lastName = lastName;
      if (hashedPassword) updatePayload.password = hashedPassword;

      const updated = await storage.updateUser(req.params.id, updatePayload);

      if (!updated) {
        return res.status(404).json({ error: "ユーザーが見つかりません" });
      }

      const { password: _, ...userWithoutPassword } = updated;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Failed to update user:", error);
      res.status(500).json({ error: "ユーザーの更新に失敗しました" });
    }
  });

  // Delete user
  app.delete("/api/admin/users/:id", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const deleted = await storage.deleteUser(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "ユーザーが見つかりません" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Failed to delete user:", error);
      res.status(500).json({ error: "ユーザーの削除に失敗しました" });
    }
  });

  // Get current user's organizations/memberships
  app.get("/api/user/organizations", requireAuth, async (req, res) => {
    try {
      const user = req.user as { id: string };
      const memberships = await storage.getMembershipsByUser(user.id);
      res.json(memberships);
    } catch (error) {
      console.error("Failed to get user organizations:", error);
      res.status(500).json({ error: "所属組織の取得に失敗しました" });
    }
  });

  // Check if current user is system admin
  app.get("/api/user/is-admin", requireAuth, async (req, res) => {
    try {
      const user = req.user as { id: string };
      const isAdmin = await storage.isSystemAdmin(user.id);
      res.json({ isSystemAdmin: isAdmin });
    } catch (error) {
      console.error("Failed to check admin status:", error);
      res.status(500).json({ error: "管理者権限の確認に失敗しました" });
    }
  });

  app.get("/api/user/role", requireAuth, async (req, res) => {
    try {
      const user = req.user as { id: string };
      const info = await getUserOrgRole(req);
      const isSystemAdmin = await storage.isSystemAdmin(user.id);
      const role = isSystemAdmin ? "system_admin" : (info?.role || "member");
      res.json({
        role,
        organizationId: info?.orgId || null,
        allowedPages: role === "staff" ? (info?.allowedPages || []) : null,
      });
    } catch (error) {
      console.error("Failed to get user role:", error);
      res.status(500).json({ error: "ユーザー権限の取得に失敗しました" });
    }
  });

  // ============================================
  // Org Member Management (org_admin or system_admin)
  // ============================================

  app.get("/api/org/members", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      if (!orgId) {
        return res.status(400).json({ error: "組織に所属していません" });
      }
      const members = await storage.getOrganizationMembers(orgId);
      res.json(members);
    } catch (error) {
      console.error("Failed to get org members:", error);
      res.status(500).json({ error: "メンバー一覧の取得に失敗しました" });
    }
  });

  app.post("/api/org/members", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      if (!orgId) {
        return res.status(400).json({ error: "組織に所属していません" });
      }
      const { userId, role } = req.body;
      if (!userId || !role) {
        return res.status(400).json({ error: "ユーザーIDとロールは必須です" });
      }
      if (role === "system_admin") {
        return res.status(403).json({ error: "システム管理者の追加はできません" });
      }
      const existing = await storage.getUserRole(userId, orgId);
      if (existing) {
        return res.status(400).json({ error: "このユーザーは既にメンバーです" });
      }
      const member = await storage.addMember({
        organizationId: orgId,
        userId,
        role: role as "org_admin" | "member",
      });
      res.status(201).json(member);
    } catch (error) {
      console.error("Failed to add org member:", error);
      res.status(500).json({ error: "メンバーの追加に失敗しました" });
    }
  });

  app.patch("/api/org/members/:id/role", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      if (!orgId) {
        return res.status(400).json({ error: "組織に所属していません" });
      }
      const { role, allowedPages } = req.body;
      if (!role) {
        return res.status(400).json({ error: "ロールは必須です" });
      }
      if (role === "system_admin") {
        return res.status(403).json({ error: "システム管理者への変更はできません" });
      }
      const currentUser = req.user as { id: string };
      const members = await storage.getOrganizationMembers(orgId);
      const targetMember = members.find(m => m.id === req.params.id);
      if (!targetMember) {
        return res.status(404).json({ error: "メンバーが見つかりません" });
      }
      if (targetMember.userId === currentUser.id) {
        return res.status(400).json({ error: "自分自身のロールは変更できません" });
      }
      if (targetMember.role === "system_admin") {
        return res.status(403).json({ error: "システム管理者のロールは変更できません" });
      }
      const updated = await storage.updateMemberRole(req.params.id, role, role === "staff" ? (allowedPages || []) : null);
      res.json(updated);
    } catch (error) {
      console.error("Failed to update member role:", error);
      res.status(500).json({ error: "ロールの更新に失敗しました" });
    }
  });

  app.patch("/api/org/members/:id/allowed-pages", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      if (!orgId) {
        return res.status(400).json({ error: "組織に所属していません" });
      }
      const { allowedPages } = req.body;
      if (!Array.isArray(allowedPages)) {
        return res.status(400).json({ error: "allowedPagesは配列である必要があります" });
      }
      const members = await storage.getOrganizationMembers(orgId);
      const targetMember = members.find(m => m.id === req.params.id);
      if (!targetMember) {
        return res.status(404).json({ error: "メンバーが見つかりません" });
      }
      if (targetMember.role !== "staff") {
        return res.status(400).json({ error: "スタッフ権限のメンバーのみページ権限を設定できます" });
      }
      const updated = await storage.updateMemberAllowedPages(req.params.id, allowedPages);
      res.json(updated);
    } catch (error) {
      console.error("Failed to update allowed pages:", error);
      res.status(500).json({ error: "ページ権限の更新に失敗しました" });
    }
  });

  app.delete("/api/org/members/:id", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      if (!orgId) {
        return res.status(400).json({ error: "組織に所属していません" });
      }
      const currentUser = req.user as { id: string };
      const members = await storage.getOrganizationMembers(orgId);
      const targetMember = members.find(m => m.id === req.params.id);
      if (!targetMember) {
        return res.status(404).json({ error: "メンバーが見つかりません" });
      }
      if (targetMember.userId === currentUser.id) {
        return res.status(400).json({ error: "自分自身を削除することはできません" });
      }
      if (targetMember.role === "system_admin") {
        return res.status(403).json({ error: "システム管理者は削除できません" });
      }
      const removed = await storage.removeMember(req.params.id);
      if (!removed) {
        return res.status(404).json({ error: "メンバーが見つかりません" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Failed to remove org member:", error);
      res.status(500).json({ error: "メンバーの削除に失敗しました" });
    }
  });

  // ============================================
  // Plugin Routes
  // ============================================

  // Plugin check middleware
  const requirePlugin = (pluginId: string) => {
    return async (req: Request, res: Response, next: NextFunction) => {
      if (!req.user) {
        return res.status(401).json({ error: "認証が必要です" });
      }
      const user = req.user as { id: string };
      const memberships = await storage.getMembershipsByUser(user.id);
      if (memberships.length === 0) {
        return res.status(403).json({ error: "この機能はプラグインが有効化されていません", pluginId });
      }
      const orgId = memberships[0].organizationId;
      const enabled = await storage.isPluginEnabled(orgId, pluginId);
      if (!enabled) {
        return res.status(403).json({ error: "この機能はプラグインが有効化されていません", pluginId });
      }
      next();
    };
  };

  // Admin plugin CRUD (system admin only)
  app.get("/api/admin/plugins", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const allPlugins = await storage.getPlugins();
      res.json(allPlugins);
    } catch (error) {
      console.error("Failed to get plugins:", error);
      res.status(500).json({ error: "プラグイン一覧の取得に失敗しました" });
    }
  });

  app.post("/api/admin/plugins", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const parsed = insertPluginSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "入力データが不正です", details: parsed.error.errors });
      }
      const plugin = await storage.createPlugin(parsed.data);
      res.status(201).json(plugin);
    } catch (error) {
      console.error("Failed to create plugin:", error);
      res.status(500).json({ error: "プラグインの作成に失敗しました" });
    }
  });

  app.patch("/api/admin/plugins/:id", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const updated = await storage.updatePlugin(req.params.id, req.body);
      if (!updated) {
        return res.status(404).json({ error: "プラグインが見つかりません" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Failed to update plugin:", error);
      res.status(500).json({ error: "プラグインの更新に失敗しました" });
    }
  });

  app.delete("/api/admin/plugins/:id", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const deleted = await storage.deletePlugin(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "プラグインが見つかりません" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Failed to delete plugin:", error);
      res.status(500).json({ error: "プラグインの削除に失敗しました" });
    }
  });

  // System Settings (admin only)
  app.get("/api/admin/settings", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const settings = await storage.getSystemSettings();
      const safeSettings = settings.map(s => ({
        key: s.key,
        hasValue: !!s.value,
        isEncrypted: s.isEncrypted,
        updatedAt: s.updatedAt,
      }));
      res.json(safeSettings);
    } catch (error) {
      console.error("Failed to get settings:", error);
      res.status(500).json({ error: "設定の取得に失敗しました" });
    }
  });

  app.put("/api/admin/settings/stripe", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const { publishableKey, secretKey, webhookSecret } = req.body;

      if (publishableKey !== undefined) {
        await storage.setSystemSetting("stripe_publishable_key", publishableKey || null, false);
      }
      if (secretKey !== undefined) {
        const { encryptToken } = await import("./encryption");
        const encrypted = secretKey ? encryptToken(secretKey) : null;
        await storage.setSystemSetting("stripe_secret_key", encrypted, true);
      }
      if (webhookSecret !== undefined) {
        const { encryptToken } = await import("./encryption");
        const encrypted = webhookSecret ? encryptToken(webhookSecret) : null;
        await storage.setSystemSetting("stripe_webhook_secret", encrypted, true);
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Failed to update stripe settings:", error);
      res.status(500).json({ error: "Stripe設定の更新に失敗しました" });
    }
  });

  app.get("/api/admin/settings/stripe", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const pk = await storage.getSystemSetting("stripe_publishable_key");
      const sk = await storage.getSystemSetting("stripe_secret_key");
      const wh = await storage.getSystemSetting("stripe_webhook_secret");
      res.json({
        hasPublishableKey: !!pk?.value,
        hasSecretKey: !!sk?.value,
        hasWebhookSecret: !!wh?.value,
        publishableKeyPreview: pk?.value ? pk.value.substring(0, 12) + "..." : null,
      });
    } catch (error) {
      console.error("Failed to get stripe settings:", error);
      res.status(500).json({ error: "Stripe設定の取得に失敗しました" });
    }
  });

  // Products & Inventory
  app.get("/api/products", requireAuth, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const { search, category, lowStock } = req.query;
      const products = await storage.getProducts({
        search: search as string,
        category: category as string,
        lowStock: lowStock === "true",
        organizationId: orgId,
      });
      res.json(products);
    } catch (error) {
      console.error("Failed to get products:", error);
      res.status(500).json({ error: "商品情報の取得に失敗しました" });
    }
  });

  app.get("/api/products/stats", requireAuth, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const stats = await storage.getInventoryStats(orgId);
      res.json(stats);
    } catch (error) {
      console.error("Failed to get inventory stats:", error);
      res.status(500).json({ error: "在庫統計の取得に失敗しました" });
    }
  });

  app.get("/api/products/:id", requireAuth, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const product = await storage.getProduct(req.params.id);
      if (!product) {
        return res.status(404).json({ error: "商品が見つかりません" });
      }
      if (orgId && product.organizationId !== orgId) {
        return res.status(404).json({ error: "商品が見つかりません" });
      }
      res.json(product);
    } catch (error) {
      console.error("Failed to get product:", error);
      res.status(500).json({ error: "商品情報の取得に失敗しました" });
    }
  });

  app.post("/api/products", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      if (!orgId) {
        return res.status(403).json({ error: "組織に所属していません" });
      }
      const planInfo = await getUserOrgPlan(req);
      if (planInfo) {
        const usage = await storage.recalculateUsageCounts(orgId);
        if (planInfo.limits.skuLimit !== -1 && usage.currentSkuCount >= planInfo.limits.skuLimit) {
          return res.status(403).json({ error: "SKU登録数の上限に達しました。プランをアップグレードしてください。", limitReached: true, limitType: "sku" });
        }
      }
      const validated = insertProductSchema.parse(req.body);
      (validated as any).organizationId = orgId;
      const product = await storage.createProduct(validated);
      await storage.incrementSkuCount(orgId);
      res.status(201).json(product);
    } catch (error) {
      console.error("Failed to create product:", error);
      res.status(400).json({ error: "商品の作成に失敗しました" });
    }
  });

  app.patch("/api/products/:id", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const existing = await storage.getProduct(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: "商品が見つかりません" });
      }
      if (orgId && existing.organizationId !== orgId) {
        return res.status(404).json({ error: "商品が見つかりません" });
      }
      const updated = await storage.updateProduct(req.params.id, req.body);
      if (!updated) {
        return res.status(404).json({ error: "商品が見つかりません" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Failed to update product:", error);
      res.status(400).json({ error: "商品の更新に失敗しました" });
    }
  });

  app.delete("/api/products/:id", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const existing = await storage.getProduct(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: "商品が見つかりません" });
      }
      if (orgId && existing.organizationId !== orgId) {
        return res.status(404).json({ error: "商品が見つかりません" });
      }
      const deleted = await storage.deleteProduct(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "商品が見つかりません" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Failed to delete product:", error);
      res.status(500).json({ error: "商品の削除に失敗しました" });
    }
  });

  app.put("/api/products/:productId/inventory", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const product = await storage.getProduct(req.params.productId);
      if (!product) {
        return res.status(404).json({ error: "商品が見つかりません" });
      }
      if (orgId && product.organizationId !== orgId) {
        return res.status(404).json({ error: "商品が見つかりません" });
      }
      const { storeId, quantity } = req.body;
      const inv = await storage.updateInventory(req.params.productId, storeId || null, quantity);
      res.json(inv);
    } catch (error) {
      console.error("Failed to update inventory:", error);
      res.status(400).json({ error: "在庫の更新に失敗しました" });
    }
  });

  // Organization plugin management (with org membership check)
  const requireOrgMembership = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = req.user as { id: string };
      const orgId = req.params.orgId;
      const memberships = await storage.getMembershipsByUser(user.id);
      const isMember = memberships.some(m => m.organizationId === orgId);
      const isAdmin = await storage.isSystemAdmin(user.id);
      if (!isMember && !isAdmin) {
        return res.status(403).json({ error: "この組織へのアクセス権限がありません" });
      }
      next();
    } catch (error) {
      res.status(500).json({ error: "権限の確認に失敗しました" });
    }
  };

  app.get("/api/organizations/:orgId/plugins", requireAuth, requireOrgMembership, async (req, res) => {
    try {
      const orgPlugins = await storage.getOrganizationPlugins(req.params.orgId);
      res.json(orgPlugins);
    } catch (error) {
      console.error("Failed to get organization plugins:", error);
      res.status(500).json({ error: "プラグイン情報の取得に失敗しました" });
    }
  });

  app.post("/api/organizations/:orgId/plugins/:pluginId/enable", requireAuth, requireOrgMembership, requireOrgAdmin, async (req, res) => {
    try {
      const plugin = await storage.getPlugin(req.params.pluginId);
      if (!plugin) {
        return res.status(404).json({ error: "プラグインが見つかりません" });
      }

      if (plugin.monthlyPrice > 0 && !plugin.isCore) {
        const existingSub = await storage.getSubscription(req.params.orgId, req.params.pluginId);
        if (!existingSub || existingSub.status !== "active") {
          return res.status(402).json({ 
            error: "このプラグインは有料です。決済が必要です。",
            requiresPayment: true,
            monthlyPrice: plugin.monthlyPrice,
          });
        }
      }

      const result = await storage.enablePlugin(req.params.orgId, req.params.pluginId);
      res.json(result);
    } catch (error) {
      console.error("Failed to enable plugin:", error);
      res.status(500).json({ error: "プラグインの有効化に失敗しました" });
    }
  });

  app.post("/api/organizations/:orgId/plugins/:pluginId/disable", requireAuth, requireOrgMembership, requireOrgAdmin, async (req, res) => {
    try {
      const result = await storage.disablePlugin(req.params.orgId, req.params.pluginId);
      res.json({ success: result });
    } catch (error) {
      console.error("Failed to disable plugin:", error);
      res.status(500).json({ error: "プラグインの無効化に失敗しました" });
    }
  });

  // Stripe checkout for plugin purchase
  app.post("/api/organizations/:orgId/plugins/:pluginId/checkout", requireAuth, requireOrgMembership, requireOrgAdmin, async (req, res) => {
    try {
      const { orgId, pluginId } = req.params;
      const plugin = await storage.getPlugin(pluginId);
      if (!plugin) {
        return res.status(404).json({ error: "プラグインが見つかりません" });
      }
      if (plugin.isCore || plugin.monthlyPrice === 0) {
        await storage.enablePlugin(orgId, pluginId);
        return res.json({ success: true, free: true });
      }

      const { createCheckoutSession } = await import("./services/stripe-service");
      const baseUrl = `${req.protocol}://${req.get("host")}`;
      const result = await createCheckoutSession(
        orgId,
        pluginId,
        plugin.name,
        plugin.monthlyPrice,
        `${baseUrl}/plugin-settings?success=true&plugin=${pluginId}`,
        `${baseUrl}/plugin-settings?cancelled=true&plugin=${pluginId}`,
      );

      if (!result) {
        return res.status(400).json({ error: "Stripe決済が設定されていません。管理者にお問い合わせください。" });
      }

      res.json({ checkoutUrl: result.url, sessionId: result.sessionId });
    } catch (error) {
      console.error("Failed to create checkout session:", error);
      res.status(500).json({ error: "決済セッションの作成に失敗しました" });
    }
  });

  // Get Stripe publishable key (public)
  app.get("/api/stripe/config", async (req, res) => {
    try {
      const { getStripePublishableKey } = await import("./services/stripe-service");
      const publishableKey = await getStripePublishableKey();
      res.json({ publishableKey, configured: !!publishableKey });
    } catch (error) {
      res.json({ publishableKey: null, configured: false });
    }
  });

  // Get current user's active plugin IDs
  app.get("/api/user/plugins", requireAuth, async (req, res) => {
    try {
      const user = req.user as { id: string };
      const memberships = await storage.getMembershipsByUser(user.id);
      if (memberships.length === 0) {
        return res.json({ plugins: [] });
      }
      const orgId = memberships[0].organizationId;
      const orgPlugins = await storage.getOrganizationPlugins(orgId);
      const activePluginIds = orgPlugins
        .filter(p => p.isEnabled)
        .map(p => p.id);
      res.json({ plugins: activePluginIds });
    } catch (error) {
      console.error("Failed to get user plugins:", error);
      res.status(500).json({ error: "プラグイン情報の取得に失敗しました" });
    }
  });

  // Automation Rules
  app.get("/api/automation-rules", requireAuth, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const rules = await storage.getAutomationRules(orgId);
      res.json(rules);
    } catch (error) {
      console.error("Failed to get automation rules:", error);
      res.status(500).json({ error: "ルール情報の取得に失敗しました" });
    }
  });

  app.get("/api/automation-rules/:id", requireAuth, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const rule = await storage.getAutomationRule(req.params.id);
      if (!rule) return res.status(404).json({ error: "ルールが見つかりません" });
      if (orgId && rule.organizationId !== orgId) {
        return res.status(404).json({ error: "ルールが見つかりません" });
      }
      res.json(rule);
    } catch (error) {
      res.status(500).json({ error: "ルール情報の取得に失敗しました" });
    }
  });

  app.post("/api/automation-rules", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      if (!orgId) {
        return res.status(403).json({ error: "組織に所属していません" });
      }
      const validated = insertAutomationRuleSchema.parse(req.body);
      (validated as any).organizationId = orgId;
      const rule = await storage.createAutomationRule(validated);
      res.status(201).json(rule);
    } catch (error) {
      console.error("Failed to create automation rule:", error);
      res.status(400).json({ error: "ルールの作成に失敗しました" });
    }
  });

  app.patch("/api/automation-rules/:id", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const updated = await storage.updateAutomationRule(req.params.id, req.body);
      if (!updated) return res.status(404).json({ error: "ルールが見つかりません" });
      res.json(updated);
    } catch (error) {
      res.status(400).json({ error: "ルールの更新に失敗しました" });
    }
  });

  app.delete("/api/automation-rules/:id", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const deleted = await storage.deleteAutomationRule(req.params.id);
      if (!deleted) return res.status(404).json({ error: "ルールが見つかりません" });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "ルールの削除に失敗しました" });
    }
  });

  app.post("/api/automation-rules/:id/toggle", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const { isActive } = req.body;
      const updated = await storage.toggleAutomationRule(req.params.id, isActive);
      if (!updated) return res.status(404).json({ error: "ルールが見つかりません" });
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "ルールの切替に失敗しました" });
    }
  });

  // Email Templates
  app.get("/api/email-templates", requireAuth, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const templates = await storage.getEmailTemplates(orgId);
      res.json(templates);
    } catch (error) {
      console.error("Failed to get email templates:", error);
      res.status(500).json({ error: "テンプレート情報の取得に失敗しました" });
    }
  });

  app.get("/api/email-templates/:id", requireAuth, async (req, res) => {
    try {
      const template = await storage.getEmailTemplate(req.params.id);
      if (!template) return res.status(404).json({ error: "テンプレートが見つかりません" });
      res.json(template);
    } catch (error) {
      res.status(500).json({ error: "テンプレート情報の取得に失敗しました" });
    }
  });

  app.post("/api/email-templates", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const validated = insertEmailTemplateSchema.parse(req.body);
      const template = await storage.createEmailTemplate(validated);
      res.status(201).json(template);
    } catch (error) {
      console.error("Failed to create email template:", error);
      res.status(400).json({ error: "テンプレートの作成に失敗しました" });
    }
  });

  app.patch("/api/email-templates/:id", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const updated = await storage.updateEmailTemplate(req.params.id, req.body);
      if (!updated) return res.status(404).json({ error: "テンプレートが見つかりません" });
      res.json(updated);
    } catch (error) {
      res.status(400).json({ error: "テンプレートの更新に失敗しました" });
    }
  });

  app.delete("/api/email-templates/:id", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const deleted = await storage.deleteEmailTemplate(req.params.id);
      if (!deleted) return res.status(404).json({ error: "テンプレートが見つかりません" });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "テンプレートの削除に失敗しました" });
    }
  });

  // Advanced Analytics
  app.get("/api/analytics/platform-comparison", requireAuth, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const { dateFrom, dateTo } = req.query;
      const result = await storage.getPlatformComparison(dateFrom as string, dateTo as string, orgId);
      res.json(result);
    } catch (error) {
      console.error("Failed to get platform comparison:", error);
      res.status(500).json({ error: "プラットフォーム比較データの取得に失敗しました" });
    }
  });

  app.get("/api/analytics/revenue-trend", requireAuth, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const { dateFrom, dateTo, period } = req.query;
      let effectivePeriod = period as string;
      if (orgId) {
        const orgPlan = await getUserOrgPlan(req);
        if (orgPlan && orgPlan.limits.historyGranularity === "monthly" && effectivePeriod === "daily") {
          effectivePeriod = "monthly";
        }
      }
      const result = await storage.getRevenueTrend(dateFrom as string, dateTo as string, effectivePeriod, orgId);
      res.json(result);
    } catch (error) {
      console.error("Failed to get revenue trend:", error);
      res.status(500).json({ error: "売上推移データの取得に失敗しました" });
    }
  });

  app.get("/api/analytics/summary", requireAuth, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const { dateFrom, dateTo } = req.query;
      const result = await storage.getAnalyticsSummary(dateFrom as string, dateTo as string, orgId);
      res.json(result);
    } catch (error) {
      console.error("Failed to get analytics summary:", error);
      res.status(500).json({ error: "集計データの取得に失敗しました" });
    }
  });

  app.get("/api/analytics/top-products", requireAuth, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const { dateFrom, dateTo, limit: queryLimit } = req.query;
      const result = await storage.getTopProducts(dateFrom as string, dateTo as string, parseInt(queryLimit as string) || 10, orgId);
      res.json(result);
    } catch (error) {
      console.error("Failed to get top products:", error);
      res.status(500).json({ error: "商品ランキングの取得に失敗しました" });
    }
  });

  app.get("/api/analytics/export-csv", requireAuth, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const { dateFrom, dateTo, type } = req.query;

      if (type === "platform") {
        const result = await storage.getPlatformComparison(dateFrom as string, dateTo as string, orgId);

        const csv = ["プラットフォーム,注文件数,売上合計,平均注文額"];
        result.forEach((r: any) => csv.push(`${r.platform},${r.totalOrders},${r.totalRevenue},${parseFloat(r.avgOrderValue).toFixed(0)}`));

        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader("Content-Disposition", "attachment; filename=platform_report.csv");
        res.send("\uFEFF" + csv.join("\n"));
      } else {
        const result = await storage.getRevenueTrend(dateFrom as string, dateTo as string, "daily", orgId);

        const csv = ["日付,注文件数,売上合計"];
        result.forEach((r: any) => csv.push(`${r.date},${r.totalOrders},${r.totalRevenue}`));

        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader("Content-Disposition", "attachment; filename=revenue_report.csv");
        res.send("\uFEFF" + csv.join("\n"));
      }
    } catch (error) {
      console.error("Failed to export analytics CSV:", error);
      res.status(500).json({ error: "CSVエクスポートに失敗しました" });
    }
  });

  // Public inquiry submission (no auth required)
  app.post("/api/inquiries", async (req, res) => {
    try {
      const data = insertInquirySchema.parse(req.body);
      const inquiry = await storage.createInquiry(data);
      res.status(201).json(inquiry);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "入力内容に不備があります", details: error.errors });
      }
      console.error("Failed to create inquiry:", error);
      res.status(500).json({ error: "問い合わせの送信に失敗しました" });
    }
  });

  // Admin inquiry management
  app.get("/api/admin/inquiries", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const status = req.query.status as string | undefined;
      const list = await storage.getInquiries(status ? { status } : undefined);
      res.json(list);
    } catch (error) {
      console.error("Failed to fetch inquiries:", error);
      res.status(500).json({ error: "問い合わせの取得に失敗しました" });
    }
  });

  app.patch("/api/admin/inquiries/:id/status", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const { status } = req.body;
      if (!status || !["unread", "read", "replied", "closed"].includes(status)) {
        return res.status(400).json({ error: "無効なステータスです" });
      }
      const inquiry = await storage.updateInquiryStatus(req.params.id, status);
      if (!inquiry) {
        return res.status(404).json({ error: "問い合わせが見つかりません" });
      }
      res.json(inquiry);
    } catch (error) {
      console.error("Failed to update inquiry status:", error);
      res.status(500).json({ error: "ステータスの更新に失敗しました" });
    }
  });

  // ============================================
  // Data OS Routes - SKU Mappings, Customer Identifiers, Change History, Order Profit
  // ============================================

  // SKU Mappings - Get by productId
  app.get("/api/sku-mappings", requireAuth, async (req, res) => {
    try {
      const { productId } = req.query;
      if (!productId || typeof productId !== "string") {
        return res.status(400).json({ error: "productIdは必須です" });
      }
      const mappings = await storage.getSkuMappings(productId);
      res.json(mappings);
    } catch (error) {
      console.error("Failed to get SKU mappings:", error);
      res.status(500).json({ error: "SKUマッピングの取得に失敗しました" });
    }
  });

  // SKU Mappings - Get all for user's organization
  app.get("/api/sku-mappings/org", requireAuth, async (req, res) => {
    try {
      const user = req.user as { id: string };
      const memberships = await storage.getMembershipsByUser(user.id);
      if (memberships.length === 0) {
        return res.json([]);
      }
      const orgId = memberships[0].organizationId;
      const mappings = await storage.getSkuMappingsByOrg(orgId);
      res.json(mappings);
    } catch (error) {
      console.error("Failed to get org SKU mappings:", error);
      res.status(500).json({ error: "組織のSKUマッピング取得に失敗しました" });
    }
  });

  // SKU Mappings - Create
  app.post("/api/sku-mappings", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const parsed = insertSkuMappingSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "入力データが不正です", details: parsed.error.errors });
      }
      const mapping = await storage.createSkuMapping(parsed.data);
      res.status(201).json(mapping);
    } catch (error) {
      console.error("Failed to create SKU mapping:", error);
      res.status(500).json({ error: "SKUマッピングの作成に失敗しました" });
    }
  });

  // SKU Mappings - Update
  app.patch("/api/sku-mappings/:id", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const updated = await storage.updateSkuMapping(req.params.id, req.body);
      if (!updated) {
        return res.status(404).json({ error: "SKUマッピングが見つかりません" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Failed to update SKU mapping:", error);
      res.status(500).json({ error: "SKUマッピングの更新に失敗しました" });
    }
  });

  // SKU Mappings - Delete
  app.delete("/api/sku-mappings/:id", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const deleted = await storage.deleteSkuMapping(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "SKUマッピングが見つかりません" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Failed to delete SKU mapping:", error);
      res.status(500).json({ error: "SKUマッピングの削除に失敗しました" });
    }
  });

  // Customer Identifiers - Get for a customer
  app.get("/api/customers/:customerId/identifiers", requireAuth, async (req, res) => {
    try {
      const identifiers = await storage.getCustomerIdentifiers(req.params.customerId);
      res.json(identifiers);
    } catch (error) {
      console.error("Failed to get customer identifiers:", error);
      res.status(500).json({ error: "顧客識別子の取得に失敗しました" });
    }
  });

  // Customer Identifiers - Create
  app.post("/api/customers/:customerId/identifiers", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const parsed = insertCustomerIdentifierSchema.safeParse({
        ...req.body,
        customerId: req.params.customerId,
      });
      if (!parsed.success) {
        return res.status(400).json({ error: "入力データが不正です", details: parsed.error.errors });
      }
      const identifier = await storage.createCustomerIdentifier(parsed.data);
      res.status(201).json(identifier);
    } catch (error) {
      console.error("Failed to create customer identifier:", error);
      res.status(500).json({ error: "顧客識別子の作成に失敗しました" });
    }
  });

  // Customer Identifiers - Delete
  app.delete("/api/customer-identifiers/:id", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const deleted = await storage.deleteCustomerIdentifier(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "顧客識別子が見つかりません" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Failed to delete customer identifier:", error);
      res.status(500).json({ error: "顧客識別子の削除に失敗しました" });
    }
  });

  // Change History - Get for an entity
  app.get("/api/change-history/:entityType/:entityId", requireAuth, async (req, res) => {
    try {
      const history = await storage.getChangeHistory(req.params.entityType, req.params.entityId);
      res.json(history);
    } catch (error) {
      console.error("Failed to get change history:", error);
      res.status(500).json({ error: "変更履歴の取得に失敗しました" });
    }
  });

  // Order Profit - Update profit fields
  app.patch("/api/orders/:id/profit", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const profitSchema = z.object({
        platformFee: z.string().nullable().optional(),
        shippingCost: z.string().nullable().optional(),
        costTotal: z.string().nullable().optional(),
        profit: z.string().nullable().optional(),
      });

      const parsed = profitSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "入力データが不正です", details: parsed.error.errors });
      }

      const cleanData: Record<string, string | null> = {};
      for (const [key, value] of Object.entries(parsed.data)) {
        cleanData[key] = value === "" ? null : (value ?? null);
      }

      const updated = await storage.updateOrderProfit(req.params.id, cleanData as any);
      if (!updated) {
        return res.status(404).json({ error: "注文が見つかりません" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Failed to update order profit:", error);
      res.status(500).json({ error: "利益情報の更新に失敗しました" });
    }
  });

  // ============================================
  // Phase 2 Analytics API Endpoints
  // ============================================

  // GET /api/analytics/daily-summaries
  app.get("/api/analytics/daily-summaries", requireAuth, async (req, res) => {
    try {
      const user = req.user as { id: string };
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      
      if (!orgId) {
        return res.status(400).json({ error: "組織が見つかりません" });
      }

      const { dateFrom, dateTo } = req.query;
      const summaries = await storage.getDailySummaries(
        orgId,
        dateFrom as string | undefined,
        dateTo as string | undefined
      );
      res.json(summaries);
    } catch (error) {
      console.error("Failed to get daily summaries:", error);
      res.status(500).json({ error: "日次集計の取得に失敗しました" });
    }
  });

  // POST /api/analytics/aggregate-daily
  app.post("/api/analytics/aggregate-daily", requireAuth, async (req, res) => {
    try {
      const user = req.user as { id: string };
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      
      if (!orgId) {
        return res.status(400).json({ error: "組織が見つかりません" });
      }

      const { date } = req.body;
      const targetDate = date ? new Date(date) : new Date(new Date().setDate(new Date().getDate() - 1));
      
      const aggregated = await storage.aggregateDailySummary(orgId, targetDate);
      res.json({ success: true, data: aggregated });
    } catch (error) {
      console.error("Failed to aggregate daily summary:", error);
      res.status(500).json({ error: "日次集計の作成に失敗しました" });
    }
  });

  // GET /api/analytics/product-performance
  app.get("/api/analytics/product-performance", requireAuth, async (req, res) => {
    try {
      const user = req.user as { id: string };
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      
      if (!orgId) {
        return res.status(400).json({ error: "組織が見つかりません" });
      }

      const { dateFrom, dateTo, limit } = req.query;
      const performance = await storage.getProductPerformance(
        orgId,
        dateFrom as string | undefined,
        dateTo as string | undefined,
        limit ? Number(limit) : undefined
      );
      res.json(performance);
    } catch (error) {
      console.error("Failed to get product performance:", error);
      res.status(500).json({ error: "商品パフォーマンスの取得に失敗しました" });
    }
  });

  // POST /api/analytics/aggregate-products
  app.post("/api/analytics/aggregate-products", requireAuth, async (req, res) => {
    try {
      const user = req.user as { id: string };
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      
      if (!orgId) {
        return res.status(400).json({ error: "組織が見つかりません" });
      }

      const { date } = req.body;
      const targetDate = date ? new Date(date) : new Date(new Date().setDate(new Date().getDate() - 1));
      
      const aggregated = await storage.aggregateProductPerformance(orgId, targetDate);
      res.json({ success: true, data: aggregated });
    } catch (error) {
      console.error("Failed to aggregate product performance:", error);
      res.status(500).json({ error: "商品パフォーマンス集計の作成に失敗しました" });
    }
  });

  // GET /api/analytics/customer-ltv
  app.get("/api/analytics/customer-ltv", requireAuth, async (req, res) => {
    try {
      const user = req.user as { id: string };
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      
      if (!orgId) {
        return res.status(400).json({ error: "組織が見つかりません" });
      }

      const { limit } = req.query;
      const ranking = await storage.getCustomerLtvRanking(orgId, limit ? Number(limit) : 20);
      res.json(ranking);
    } catch (error) {
      console.error("Failed to get customer LTV ranking:", error);
      res.status(500).json({ error: "顧客LTV順位の取得に失敗しました" });
    }
  });

  // POST /api/analytics/recalculate-ltv/:customerId
  app.post("/api/analytics/recalculate-ltv/:customerId", requireAuth, async (req, res) => {
    try {
      const { customerId } = req.params;
      
      await storage.recalculateCustomerLtv(customerId);
      
      const updated = await storage.getCustomer(customerId);
      if (!updated) {
        return res.status(404).json({ error: "顧客が見つかりません" });
      }
      
      res.json(updated);
    } catch (error) {
      console.error("Failed to recalculate customer LTV:", error);
      res.status(500).json({ error: "顧客LTVの再計算に失敗しました" });
    }
  });

  // GET /api/analytics/profit-analysis
  app.get("/api/analytics/profit-analysis", requireAuth, async (req, res) => {
    try {
      const user = req.user as { id: string };
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      
      if (!orgId) {
        return res.status(400).json({ error: "組織が見つかりません" });
      }

      const { dateFrom, dateTo } = req.query;
      const analysis = await storage.getProfitAnalysis(
        orgId,
        dateFrom as string | undefined,
        dateTo as string | undefined
      );
      res.json(analysis);
    } catch (error) {
      console.error("Failed to get profit analysis:", error);
      res.status(500).json({ error: "利益分析の取得に失敗しました" });
    }
  });

  // GET /api/analytics/product-profit-ranking
  app.get("/api/analytics/product-profit-ranking", requireAuth, async (req, res) => {
    try {
      const user = req.user as { id: string };
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      
      if (!orgId) {
        return res.status(400).json({ error: "組織が見つかりません" });
      }

      const { dateFrom, dateTo, limit } = req.query;
      const ranking = await storage.getProductProfitRanking(
        orgId,
        dateFrom as string | undefined,
        dateTo as string | undefined,
        limit ? Number(limit) : 10
      );
      res.json(ranking);
    } catch (error) {
      console.error("Failed to get product profit ranking:", error);
      res.status(500).json({ error: "商品利益順位の取得に失敗しました" });
    }
  });

  // Public API v1 Router
  app.use("/api/v1", createApiV1Router());

  // API Key Management (authenticated via session)
  app.get("/api/api-keys", requireAuth, async (req, res) => {
    try {
      const user = req.user as { id: string };
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const keys = await storage.getApiKeys(orgId);
      const safeKeys = keys.map((k) => ({
        ...k,
        keyHash: undefined,
      }));
      res.json(safeKeys);
    } catch (error) {
      res.status(500).json({ error: "APIキーの取得に失敗しました" });
    }
  });

  app.post("/api/api-keys", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const user = req.user as { id: string };
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const { name, permissions, rateLimitPerMinute, rateLimitPerDay, expiresAt } = req.body;
      if (!name) return res.status(400).json({ error: "名前は必須です" });

      const { key, prefix, hash } = generateApiKey();
      const apiKey = await storage.createApiKey({
        organizationId: orgId,
        name,
        keyPrefix: prefix,
        keyHash: hash,
        permissions: permissions || ["read:orders", "read:customers", "read:products", "read:analytics"],
        rateLimitPerMinute: rateLimitPerMinute || 60,
        rateLimitPerDay: rateLimitPerDay || 10000,
        isActive: true,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      });

      res.json({
        ...apiKey,
        keyHash: undefined,
        secretKey: key,
      });
    } catch (error) {
      res.status(500).json({ error: "APIキーの作成に失敗しました" });
    }
  });

  app.patch("/api/api-keys/:id", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const user = req.user as { id: string };
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const existing = await storage.getApiKeyById(req.params.id);
      if (!existing || existing.organizationId !== orgId) {
        return res.status(404).json({ error: "APIキーが見つかりません" });
      }

      const updated = await storage.updateApiKey(req.params.id, req.body);
      res.json({ ...updated, keyHash: undefined });
    } catch (error) {
      res.status(500).json({ error: "APIキーの更新に失敗しました" });
    }
  });

  app.delete("/api/api-keys/:id", requireAuth, requireOrgAdmin, async (req, res) => {
    try {
      const user = req.user as { id: string };
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const existing = await storage.getApiKeyById(req.params.id);
      if (!existing || existing.organizationId !== orgId) {
        return res.status(404).json({ error: "APIキーが見つかりません" });
      }

      await storage.deleteApiKey(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "APIキーの削除に失敗しました" });
    }
  });

  app.get("/api/api-keys/:id/usage", requireAuth, async (req, res) => {
    try {
      const user = req.user as { id: string };
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const existing = await storage.getApiKeyById(req.params.id);
      if (!existing || existing.organizationId !== orgId) {
        return res.status(404).json({ error: "APIキーが見つかりません" });
      }

      const days = Number(req.query.days) || 30;
      const stats = await storage.getApiKeyUsageStats(req.params.id, days);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: "使用統計の取得に失敗しました" });
    }
  });

  // ===== Alerts =====
  app.get("/api/alerts", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const filters: any = {};
      if (req.query.severity) filters.severity = req.query.severity as string;
      if (req.query.status) filters.status = req.query.status as string;
      if (req.query.type) filters.type = req.query.type as string;

      const alertList = await storage.getAlerts(orgId, filters);
      res.json(alertList);
    } catch (error) {
      res.status(500).json({ error: "アラートの取得に失敗しました" });
    }
  });

  app.get("/api/alerts/stats", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const stats = await storage.getAlertStats(orgId);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: "アラート統計の取得に失敗しました" });
    }
  });

  app.patch("/api/alerts/:id/status", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const { status } = req.body;
      if (!['active', 'acknowledged', 'resolved'].includes(status)) {
        return res.status(400).json({ error: "無効なステータスです" });
      }
      const updated = await storage.updateAlertStatus(req.params.id, status, user.id);
      if (!updated) return res.status(404).json({ error: "アラートが見つかりません" });
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "アラートステータスの更新に失敗しました" });
    }
  });

  app.post("/api/alerts/run-detection", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const { runDecisionEngine } = await import("./services/decision-engine");
      const result = await runDecisionEngine(orgId);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: "判断エンジン実行に失敗しました" });
    }
  });

  // ===== Webhook Subscriptions =====
  app.get("/api/webhooks", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const webhooks = await storage.getWebhookSubscriptions(orgId);
      res.json(webhooks);
    } catch (error) {
      res.status(500).json({ error: "Webhookの取得に失敗しました" });
    }
  });

  app.post("/api/webhooks", isAuthenticated, requireOrgAdmin, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const { name, targetUrl, events } = req.body;
      if (!name || !targetUrl || !events || !Array.isArray(events)) {
        return res.status(400).json({ error: "必須フィールドが不足しています" });
      }

      const crypto = await import("crypto");
      const secret = crypto.randomBytes(32).toString('hex');

      const webhook = await storage.createWebhookSubscription({
        organizationId: orgId,
        name,
        targetUrl,
        secret,
        events,
      });
      res.json(webhook);
    } catch (error) {
      res.status(500).json({ error: "Webhookの作成に失敗しました" });
    }
  });

  app.patch("/api/webhooks/:id", isAuthenticated, requireOrgAdmin, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const existing = await storage.getWebhookSubscription(req.params.id);
      if (!existing || existing.organizationId !== orgId) {
        return res.status(404).json({ error: "Webhookが見つかりません" });
      }

      const updated = await storage.updateWebhookSubscription(req.params.id, req.body);
      if (!updated) return res.status(404).json({ error: "Webhookが見つかりません" });
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Webhookの更新に失敗しました" });
    }
  });

  app.delete("/api/webhooks/:id", isAuthenticated, requireOrgAdmin, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const existing = await storage.getWebhookSubscription(req.params.id);
      if (!existing || existing.organizationId !== orgId) {
        return res.status(404).json({ error: "Webhookが見つかりません" });
      }

      const deleted = await storage.deleteWebhookSubscription(req.params.id);
      if (!deleted) return res.status(404).json({ error: "Webhookが見つかりません" });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Webhookの削除に失敗しました" });
    }
  });

  app.get("/api/webhooks/:id/deliveries", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const existing = await storage.getWebhookSubscription(req.params.id);
      if (!existing || existing.organizationId !== orgId) {
        return res.status(404).json({ error: "Webhookが見つかりません" });
      }

      const limit = Number(req.query.limit) || 50;
      const deliveries = await storage.getWebhookDeliveries(req.params.id, limit);
      res.json(deliveries);
    } catch (error) {
      res.status(500).json({ error: "配信履歴の取得に失敗しました" });
    }
  });

  // ===== Inventory History =====
  app.get("/api/inventory/snapshots", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const snapshots = await storage.getInventorySnapshots(
        orgId,
        req.query.productId as string | undefined,
        req.query.dateFrom as string | undefined,
        req.query.dateTo as string | undefined,
      );
      res.json(snapshots);
    } catch (error) {
      res.status(500).json({ error: "在庫スナップショットの取得に失敗しました" });
    }
  });

  app.post("/api/inventory/snapshots/generate", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const { generateInventorySnapshots } = await import("./services/inventory-history");
      const count = await generateInventorySnapshots(orgId);
      res.json({ generated: count });
    } catch (error) {
      res.status(500).json({ error: "スナップショット生成に失敗しました" });
    }
  });

  app.get("/api/inventory/trend/:productId", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const { getInventoryTrend } = await import("./services/inventory-history");
      const days = Number(req.query.days) || 30;
      const trend = await getInventoryTrend(orgId, req.params.productId, days);
      res.json(trend);
    } catch (error) {
      res.status(500).json({ error: "在庫推移の取得に失敗しました" });
    }
  });

  app.get("/api/inventory/stockouts", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const stockouts = await storage.getInventoryStockouts(orgId, req.query.productId as string | undefined);
      res.json(stockouts);
    } catch (error) {
      res.status(500).json({ error: "欠品情報の取得に失敗しました" });
    }
  });

  // ===== Dependency Analysis =====
  app.get("/api/dependency-analysis", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const latest = await storage.getLatestDependencyMetrics(orgId);
      res.json(latest || null);
    } catch (error) {
      res.status(500).json({ error: "依存度分析の取得に失敗しました" });
    }
  });

  app.get("/api/dependency-analysis/history", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const limit = Number(req.query.limit) || 30;
      const history = await storage.getDependencyMetrics(orgId, limit);
      res.json(history);
    } catch (error) {
      res.status(500).json({ error: "依存度分析履歴の取得に失敗しました" });
    }
  });

  app.post("/api/dependency-analysis/calculate", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const { calculateDependencyMetrics } = await import("./services/dependency-analysis");
      const periodDays = Number(req.query.periodDays) || 30;
      const result = await calculateDependencyMetrics(orgId, periodDays);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: "依存度分析の計算に失敗しました" });
    }
  });

  // ===== v2.2 判断エンジン API =====
  app.get("/api/insights", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const filters = {
        severity: req.query.severity as string | undefined,
        status: req.query.status as string | undefined,
        ruleType: req.query.ruleType as string | undefined,
        productId: req.query.productId as string | undefined,
      };
      const insights = await storage.getInsights(orgId, filters);
      res.json(insights);
    } catch (error) {
      res.status(500).json({ error: "INSIGHTの取得に失敗しました" });
    }
  });

  app.get("/api/insights/stats", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const stats = await storage.getInsightStats(orgId);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: "統計の取得に失敗しました" });
    }
  });

  app.patch("/api/insights/:id/status", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const existing = await storage.getInsight(req.params.id);
      if (!existing || existing.organizationId !== orgId) {
        return res.status(404).json({ error: "INSIGHTが見つかりません" });
      }

      const { status } = req.body;
      const updated = await storage.updateInsightStatus(req.params.id, status, user.id);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "ステータスの更新に失敗しました" });
    }
  });

  app.post("/api/insights/:id/suppress", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const existing = await storage.getInsight(req.params.id);
      if (!existing || existing.organizationId !== orgId) {
        return res.status(404).json({ error: "INSIGHTが見つかりません" });
      }

      const hours = Number(req.body.hours) || 24;
      const until = new Date();
      until.setHours(until.getHours() + hours);
      const updated = await storage.suppressInsight(req.params.id, until);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "抑制に失敗しました" });
    }
  });

  app.post("/api/insights/run-detection", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const { runInsightEngine } = await import("./services/decision-engine-v2");
      const result = await runInsightEngine(orgId);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: "検出の実行に失敗しました" });
    }
  });

  app.post("/api/insights/collect-data", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const { collectDailyInventoryData } = await import("./services/decision-engine-v2");
      const count = await collectDailyInventoryData(orgId);
      res.json({ collected: count });
    } catch (error) {
      res.status(500).json({ error: "データ収集に失敗しました" });
    }
  });

  // Engine Config
  app.get("/api/engine-config", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const { getEngineParams, getParamMeta } = await import("./services/engine-config");
      const params = await getEngineParams(orgId);
      const meta = getParamMeta();
      const configs = await storage.getEngineConfig(orgId);
      res.json({ params, meta, configs });
    } catch (error) {
      res.status(500).json({ error: "設定の取得に失敗しました" });
    }
  });

  app.put("/api/engine-config/:key", isAuthenticated, requireOrgAdmin, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const { paramKey } = req.params as any;
      const { value, description } = req.body;
      const result = await storage.setEngineConfig(orgId, req.params.key, String(value), description);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: "設定の更新に失敗しました" });
    }
  });

  // ===== Support Ticket System =====

  app.get("/api/support/credits", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });
      let credits = await storage.getTicketCredits(orgId);
      if (!credits) credits = await storage.initializeTicketCredits(orgId);
      res.json(credits);
    } catch (error) {
      res.status(500).json({ error: "クレジット情報の取得に失敗しました" });
    }
  });

  app.get("/api/support/tickets", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });
      const { status, category } = req.query;
      const tickets = await storage.getSupportTickets(orgId, {
        status: status as string | undefined,
        category: category as string | undefined,
      });
      res.json(tickets);
    } catch (error) {
      res.status(500).json({ error: "チケット一覧の取得に失敗しました" });
    }
  });

  app.get("/api/support/tickets/:id", isAuthenticated, async (req, res) => {
    try {
      const ticket = await storage.getSupportTicket(req.params.id);
      if (!ticket) return res.status(404).json({ error: "チケットが見つかりません" });
      res.json(ticket);
    } catch (error) {
      res.status(500).json({ error: "チケット詳細の取得に失敗しました" });
    }
  });

  app.post("/api/support/tickets", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const credit = await storage.useTicketCredit(orgId);
      if (!credit) {
        return res.status(402).json({ error: "チケットクレジットが不足しています。追加のクレジットを購入してください。" });
      }

      const ticket = await storage.createSupportTicket({
        ...req.body,
        organizationId: orgId,
        userId: user.id,
      });
      res.status(201).json(ticket);
    } catch (error) {
      console.error("Failed to create ticket:", error);
      res.status(500).json({ error: "チケットの作成に失敗しました" });
    }
  });

  app.post("/api/support/tickets/:id/replies", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const ticket = await storage.getSupportTicket(req.params.id);
      if (!ticket) return res.status(404).json({ error: "チケットが見つかりません" });

      const isAdmin = await storage.isSystemAdmin(user.id);
      const reply = await storage.createTicketReply({
        ticketId: req.params.id,
        userId: user.id,
        message: req.body.message,
        isStaffReply: isAdmin,
      });
      res.status(201).json(reply);
    } catch (error) {
      res.status(500).json({ error: "返信の送信に失敗しました" });
    }
  });

  app.patch("/api/support/tickets/:id/status", isAuthenticated, async (req, res) => {
    try {
      const { status } = req.body;
      const updated = await storage.updateSupportTicketStatus(req.params.id, status);
      if (!updated) return res.status(404).json({ error: "チケットが見つかりません" });
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "ステータスの更新に失敗しました" });
    }
  });

  // Admin: all tickets
  app.get("/api/admin/support/tickets", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const isAdmin = await storage.isSystemAdmin(user.id);
      if (!isAdmin) return res.status(403).json({ error: "管理者権限が必要です" });
      const { status, category, priority } = req.query;
      const tickets = await storage.getAllSupportTickets({
        status: status as string | undefined,
        category: category as string | undefined,
        priority: priority as string | undefined,
      });
      res.json(tickets);
    } catch (error) {
      res.status(500).json({ error: "チケット一覧の取得に失敗しました" });
    }
  });

  app.patch("/api/admin/support/tickets/:id/assign", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const isAdmin = await storage.isSystemAdmin(user.id);
      if (!isAdmin) return res.status(403).json({ error: "管理者権限が必要です" });
      const updated = await storage.assignSupportTicket(req.params.id, req.body.assignedTo);
      if (!updated) return res.status(404).json({ error: "チケットが見つかりません" });
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "担当者の割り当てに失敗しました" });
    }
  });

  // ==========================================
  // Support Menus (Admin CRUD)
  // ==========================================
  app.get("/api/admin/support-menus", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const menus = await storage.getSupportMenus(false);
      res.json(menus);
    } catch (error) {
      res.status(500).json({ error: "サポートメニューの取得に失敗しました" });
    }
  });

  app.post("/api/admin/support-menus", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const schema = z.object({
        name: z.string().min(1, "名前は必須です"),
        description: z.string().min(1, "説明は必須です"),
        creditAmount: z.coerce.number().int().min(1, "クレジット数は1以上"),
        price: z.coerce.number().int().min(1, "価格は1以上"),
        currency: z.string().default("jpy"),
        isActive: z.boolean().default(true),
        sortOrder: z.coerce.number().int().default(0),
      });
      const parsed = schema.parse(req.body);
      const menu = await storage.createSupportMenu(parsed);
      res.json(menu);
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ error: error.errors?.[0]?.message || "入力値が不正です" });
      }
      res.status(500).json({ error: "サポートメニューの作成に失敗しました" });
    }
  });

  app.put("/api/admin/support-menus/:id", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const schema = z.object({
        name: z.string().min(1).optional(),
        description: z.string().min(1).optional(),
        creditAmount: z.coerce.number().int().min(1).optional(),
        price: z.coerce.number().int().min(1).optional(),
        currency: z.string().optional(),
        isActive: z.boolean().optional(),
        sortOrder: z.coerce.number().int().optional(),
      });
      const parsed = schema.parse(req.body);
      const updated = await storage.updateSupportMenu(req.params.id, parsed);
      if (!updated) return res.status(404).json({ error: "メニューが見つかりません" });
      res.json(updated);
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ error: error.errors?.[0]?.message || "入力値が不正です" });
      }
      res.status(500).json({ error: "サポートメニューの更新に失敗しました" });
    }
  });

  app.delete("/api/admin/support-menus/:id", requireAuth, requireSystemAdmin, async (req, res) => {
    try {
      const deleted = await storage.deleteSupportMenu(req.params.id);
      if (!deleted) return res.status(404).json({ error: "メニューが見つかりません" });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "サポートメニューの削除に失敗しました" });
    }
  });

  // ==========================================
  // Support Menus (Public - active only)
  // ==========================================
  app.get("/api/support/menus", isAuthenticated, async (req, res) => {
    try {
      const menus = await storage.getSupportMenus(true);
      res.json(menus);
    } catch (error) {
      res.status(500).json({ error: "サポートメニューの取得に失敗しました" });
    }
  });

  // ==========================================
  // Support Purchase (Stripe Checkout)
  // ==========================================
  app.post("/api/support/purchase", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      if (!memberships || memberships.length === 0) return res.status(400).json({ error: "組織に所属していません" });
      const membership = memberships[0];

      const { menuId } = req.body;
      if (!menuId) return res.status(400).json({ error: "メニューIDが必要です" });

      const menu = await storage.getSupportMenu(menuId);
      if (!menu || !menu.isActive) return res.status(404).json({ error: "メニューが見つからないか、無効です" });

      const { createSupportCheckoutSession } = await import("./services/stripe-service");
      const result = await createSupportCheckoutSession(
        membership.organizationId,
        user.id,
        menu,
        `${req.protocol}://${req.get("host")}/support?purchase=success`,
        `${req.protocol}://${req.get("host")}/support?purchase=cancelled`,
      );

      if (!result) {
        return res.status(400).json({ error: "Stripe決済が設定されていません。管理者にお問い合わせください。" });
      }

      res.json(result);
    } catch (error) {
      console.error("Support purchase error:", error);
      res.status(500).json({ error: "購入処理に失敗しました" });
    }
  });

  // Purchase history
  app.get("/api/support/purchases", isAuthenticated, async (req, res) => {
    try {
      const user = req.user as any;
      const memberships = await storage.getMembershipsByUser(user.id);
      if (!memberships || memberships.length === 0) return res.json([]);
      const membership = memberships[0];
      const purchases = await storage.getSupportPurchases(membership.organizationId);
      res.json(purchases);
    } catch (error) {
      res.status(500).json({ error: "購入履歴の取得に失敗しました" });
    }
  });

  // ============================================
  // Plan & Usage Management
  // ============================================

  app.get("/api/plan", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      if (!orgId) {
        return res.status(403).json({ error: "組織に所属していません" });
      }
      const orgPlan = await getUserOrgPlan(req);
      if (!orgPlan) {
        return res.status(403).json({ error: "組織情報が見つかりません" });
      }
      let usage = await storage.getUsageCounters(orgId);
      if (!usage) {
        usage = await storage.initializeUsageCounters(orgId);
      }
      res.json({
        planType: orgPlan.planType,
        limits: orgPlan.limits,
        usage,
        displayInfo: planDisplayInfo[orgPlan.planType],
      });
    } catch (error) {
      console.error("Failed to get plan info:", error);
      res.status(500).json({ error: "プラン情報の取得に失敗しました" });
    }
  });

  app.get("/api/plan/usage", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      if (!orgId) {
        return res.status(403).json({ error: "組織に所属していません" });
      }
      let usage = await storage.getUsageCounters(orgId);
      if (!usage) {
        usage = await storage.initializeUsageCounters(orgId);
      }
      res.json(usage);
    } catch (error) {
      console.error("Failed to get usage counters:", error);
      res.status(500).json({ error: "利用状況の取得に失敗しました" });
    }
  });

  app.post("/api/plan/check-limit", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      if (!orgId) {
        return res.status(403).json({ error: "組織に所属していません" });
      }
      const { limitType } = req.body as { limitType: string };
      if (!limitType || !["sku", "mall", "csv", "history", "feature"].includes(limitType)) {
        return res.status(400).json({ error: "limitTypeが不正です (sku | mall | csv | history | feature)" });
      }
      const orgPlan = await getUserOrgPlan(req);
      if (!orgPlan) {
        return res.status(403).json({ error: "組織情報が見つかりません" });
      }
      let usage = await storage.getUsageCounters(orgId);
      if (!usage) {
        usage = await storage.initializeUsageCounters(orgId);
      }
      const { limits, planType } = orgPlan;
      let allowed = true;
      let current = 0;
      let limit = -1;
      switch (limitType) {
        case "sku":
          current = usage.currentSkuCount;
          limit = limits.skuLimit;
          allowed = limit === -1 || current < limit;
          break;
        case "mall":
          current = usage.currentMallCount;
          limit = limits.mallLimit;
          allowed = limit === -1 || current < limit;
          break;
        case "csv":
          current = usage.csvExportCount;
          limit = limits.csvExportMonthly;
          allowed = limit === -1 || current < limit;
          break;
        case "history":
          current = limits.historyDays;
          limit = limits.historyDays;
          allowed = true;
          break;
        case "feature":
          current = 0;
          limit = 0;
          allowed = limits.detailedProfitAnalysis;
          break;
      }
      res.json({ allowed, current, limit, planType });
    } catch (error) {
      console.error("Failed to check limit:", error);
      res.status(500).json({ error: "制限チェックに失敗しました" });
    }
  });

  app.post("/api/plan/record-upsell", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      if (!orgId) {
        return res.status(403).json({ error: "組織に所属していません" });
      }
      const { triggerType, triggerDetail } = req.body as { triggerType: string; triggerDetail?: string };
      if (!triggerType) {
        return res.status(400).json({ error: "triggerTypeが必要です" });
      }
      const event = await storage.createBillingEvent({
        organizationId: orgId,
        triggerType: triggerType as any,
        triggerDetail: triggerDetail || null,
        convertedFlag: false,
      });
      res.json(event);
    } catch (error) {
      console.error("Failed to record upsell:", error);
      res.status(500).json({ error: "アップセル記録に失敗しました" });
    }
  });

  app.patch("/api/plan/upgrade", requireOrgAdmin, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      if (!orgId) {
        return res.status(403).json({ error: "組織に所属していません" });
      }
      const { planType } = req.body as { planType: string };
      if (!planType || !["free", "standard", "pro"].includes(planType)) {
        return res.status(400).json({ error: "planTypeが不正です (free | standard | pro)" });
      }
      const updated = await storage.updateOrganizationPlan(orgId, planType as PlanType);
      if (!updated) {
        return res.status(404).json({ error: "組織が見つかりません" });
      }
      await storage.createBillingEvent({
        organizationId: orgId,
        triggerType: "plan_upgrade" as any,
        triggerDetail: planType,
        convertedFlag: true,
      });
      res.json(updated);
    } catch (error) {
      console.error("Failed to upgrade plan:", error);
      res.status(500).json({ error: "プラン変更に失敗しました" });
    }
  });

  app.post("/api/plan/csv-export-check", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      if (!orgId) {
        return res.status(403).json({ error: "組織に所属していません" });
      }
      const orgPlan = await getUserOrgPlan(req);
      if (!orgPlan) {
        return res.status(403).json({ error: "組織情報が見つかりません" });
      }
      let usage = await storage.getUsageCounters(orgId);
      if (!usage) {
        usage = await storage.initializeUsageCounters(orgId);
      }
      const limit = orgPlan.limits.csvExportMonthly;
      const current = usage.csvExportCount;
      const allowed = limit === -1 || current < limit;
      if (allowed) {
        await storage.incrementCsvExportCount(orgId);
      }
      res.json({ allowed, current: allowed ? current + 1 : current, limit });
    } catch (error) {
      console.error("Failed to check CSV export:", error);
      res.status(500).json({ error: "CSVエクスポートチェックに失敗しました" });
    }
  });

  return httpServer;
}
