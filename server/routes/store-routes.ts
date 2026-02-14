import { Router } from "express";
import { storage } from "../storage";
import { getUserOrgId, getUserOrgPlan, requireOrgAdmin } from "../middleware";
import { insertStoreSchema } from "@shared/schema";
import { encryptToken, decryptToken } from "../encryption";
import { createAmazonClient, AmazonSpApiError } from "../services/amazon-sp-api";
import { createShopifyClient, ShopifyApiError } from "../services/shopify-api";
import { WixApiError } from "../services/wix-api";
import { syncStoreOrders } from "../services/sync-service";

const router = Router();

router.get("/dashboard/stats", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const stats = await storage.getDashboardStats(orgId);
      res.json(stats);
    } catch (error) {
      console.error("Failed to get dashboard stats:", error);
      res.status(500).json({ error: "ダッシュボード情報の取得に失敗しました" });
    }
  });

router.get("/dashboard/chart", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const chartData = await storage.getDashboardChartData(orgId);
      res.json(chartData);
    } catch (error) {
      console.error("Failed to get dashboard chart data:", error);
      res.status(500).json({ error: "チャートデータの取得に失敗しました" });
    }
  });

router.get("/stores", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const stores = await storage.getStores(orgId);
      res.json(stores);
    } catch (error) {
      console.error("Failed to get stores:", error);
      res.status(500).json({ error: "店舗一覧の取得に失敗しました" });
    }
  });

router.get("/stores/:id", async (req, res) => {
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

router.post("/stores", requireOrgAdmin, async (req, res) => {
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
      
      await storage.upsertConnection({
        storeId: store.id,
        accessToken: null,
        refreshToken: null,
        tokenExpiresAt: null,
        webhookSecret: null,
        additionalData: null,
        lastSyncAt: null,
      });
      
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

router.delete("/stores/:id", requireOrgAdmin, async (req, res) => {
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

router.put("/stores/:id/credentials", requireOrgAdmin, async (req, res) => {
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

router.post("/stores/:id/debug-raw-orders", requireOrgAdmin, async (req, res) => {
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

      const { createWixClient } = await import("../services/wix-api");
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

router.post("/stores/:id/test-connection", requireOrgAdmin, async (req, res) => {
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

        await client.getOrders({ maxResultsPerPage: 1 });
      } else if (store.platform === "shopify") {
        const client = createShopifyClient({
          shopDomain: decryptedCreds.shopDomain,
          clientId: decryptedCreds.clientId,
          clientSecret: decryptedCreds.clientSecret,
        });

        await client.testConnection();
      } else if (store.platform === "wix") {
        const { createWixClient } = await import("../services/wix-api");
        const client = createWixClient({
          siteId: decryptedCreds.siteId,
          accessToken: decryptedCreds.accessToken,
        });

        await client.getOrders({ limit: 1 });
      } else if (store.platform === "rakuten") {
        const { createRakutenClient } = await import("../services/rakuten-api");
        const client = createRakutenClient({ serviceSecret: decryptedCreds.serviceSecret, licenseKey: decryptedCreds.licenseKey });
        await client.testConnection();
      } else if (store.platform === "yahoo_shopping") {
        const { createYahooShoppingClient } = await import("../services/yahoo-shopping-api");
        const client = createYahooShoppingClient({ accessToken: decryptedCreds.accessToken, sellerId: decryptedCreds.sellerId });
        await client.testConnection();
      } else if (store.platform === "base") {
        const { createBaseClient } = await import("../services/base-api");
        const client = createBaseClient({ clientId: decryptedCreds.clientId, clientSecret: decryptedCreds.clientSecret, accessToken: decryptedCreds.accessToken, refreshToken: decryptedCreds.refreshToken || "" });
        await client.testConnection();
      } else if (store.platform === "color_me") {
        const { createColorMeClient } = await import("../services/colorme-api");
        const client = createColorMeClient({ accessToken: decryptedCreds.accessToken, clientId: decryptedCreds.clientId || "", clientSecret: decryptedCreds.clientSecret || "" });
        await client.testConnection();
      } else if (store.platform === "qoo10") {
        const { createQoo10Client } = await import("../services/qoo10-api");
        const client = createQoo10Client({ apiKey: decryptedCreds.apiKey, userInfo: decryptedCreds.userInfo || "" });
        await client.testConnection();
      } else if (store.platform === "ebay") {
        const { createEbayClient } = await import("../services/ebay-api");
        const client = createEbayClient({ clientId: decryptedCreds.clientId, clientSecret: decryptedCreds.clientSecret, refreshToken: decryptedCreds.refreshToken });
        await client.testConnection();
      } else if (store.platform === "etsy") {
        const { createEtsyClient } = await import("../services/etsy-api");
        const client = createEtsyClient({ apiKey: decryptedCreds.apiKey, accessToken: decryptedCreds.accessToken, shopId: decryptedCreds.shopId });
        await client.testConnection();
      } else if (store.platform === "makeshop") {
        const { createMakeShopClient } = await import("../services/makeshop-api");
        const client = createMakeShopClient({ shopId: decryptedCreds.shopId, authToken: decryptedCreds.authToken });
        await client.testConnection();
      } else if (store.platform === "au_pay") {
        const { createAuPayClient } = await import("../services/aupay-api");
        const client = createAuPayClient({ shopId: decryptedCreds.shopId, accessToken: decryptedCreds.accessToken, apiKey: decryptedCreds.apiKey || "" });
        await client.testConnection();
      } else if (store.platform === "mercari_shops") {
        const { createMercariClient } = await import("../services/mercari-api");
        const client = createMercariClient({ shopId: decryptedCreds.shopId, accessToken: decryptedCreds.accessToken });
        await client.testConnection();
      } else if (store.platform === "stores_jp") {
        const { createStoresClient } = await import("../services/stores-api");
        const client = createStoresClient({ accessToken: decryptedCreds.accessToken, storeId: decryptedCreds.storeId });
        await client.testConnection();
      } else if (store.platform === "futureshop") {
        const { createFutureshopClient } = await import("../services/futureshop-api");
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

router.post("/stores/:id/sync", async (req, res) => {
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
      
      const result = await syncStoreOrders(store);
      
      const duration = Date.now() - startTime;

      await storage.updateConnectionLastSyncAt(store.id);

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

export default router;
