import { storage } from "../storage";
import { decryptToken } from "../encryption";
import { db } from "../db";
import { eq, and, desc } from "drizzle-orm";
import {
  inventorySyncSettings,
  inventoryPushLogs,
  type InventorySyncSetting,
  type InventoryPushLog,
  type StoreWithConnection,
  type PlatformType,
} from "@shared/schema";

import { createAmazonClient } from "./amazon-sp-api";
import { createShopifyClient } from "./shopify-api";
import { createRakutenClient } from "./rakuten-api";
import { createYahooShoppingClient } from "./yahoo-shopping-api";
import { createBaseClient } from "./base-api";
import { createColorMeClient } from "./colorme-api";
import { createQoo10Client } from "./qoo10-api";
import { createEbayClient } from "./ebay-api";
import { createEtsyClient } from "./etsy-api";
import { createMakeShopClient } from "./makeshop-api";
import { createAuPayClient } from "./aupay-api";
import { createMercariClient } from "./mercari-api";
import { createStoresClient } from "./stores-api";

function decryptCredentials(credentials: Record<string, string>): Record<string, string> {
  const sensitiveFields = ["clientSecret", "refreshToken", "awsSecretAccessKey", "accessToken", "authToken", "apiKey", "serviceSecret", "licenseKey"];
  const decrypted: Record<string, string> = {};
  for (const [key, value] of Object.entries(credentials)) {
    if (sensitiveFields.includes(key) && value) {
      decrypted[key] = decryptToken(value) || value;
    } else {
      decrypted[key] = value;
    }
  }
  return decrypted;
}

function createPlatformClientForPush(platform: string, credentials: Record<string, string>): any {
  if (platform === "amazon_jp" || platform === "amazon_us") {
    return createAmazonClient(platform as "amazon_jp" | "amazon_us", {
      clientId: credentials.clientId, clientSecret: credentials.clientSecret,
      refreshToken: credentials.refreshToken, awsAccessKeyId: credentials.awsAccessKeyId,
      awsSecretAccessKey: credentials.awsSecretAccessKey, sellerId: credentials.sellerId,
    });
  } else if (platform === "shopify") {
    return createShopifyClient({ shopDomain: credentials.shopDomain, clientId: credentials.clientId, clientSecret: credentials.clientSecret });
  } else if (platform === "rakuten") {
    return createRakutenClient({ serviceSecret: credentials.serviceSecret, licenseKey: credentials.licenseKey });
  } else if (platform === "yahoo_shopping") {
    return createYahooShoppingClient({ accessToken: credentials.accessToken, sellerId: credentials.sellerId });
  } else if (platform === "base") {
    return createBaseClient({ clientId: credentials.clientId, clientSecret: credentials.clientSecret, accessToken: credentials.accessToken, refreshToken: credentials.refreshToken || "" });
  } else if (platform === "color_me") {
    return createColorMeClient({ accessToken: credentials.accessToken, clientId: credentials.clientId || "", clientSecret: credentials.clientSecret || "" });
  } else if (platform === "qoo10") {
    return createQoo10Client({ apiKey: credentials.apiKey, userInfo: credentials.userInfo || "" });
  } else if (platform === "ebay") {
    return createEbayClient({ clientId: credentials.clientId, clientSecret: credentials.clientSecret, refreshToken: credentials.refreshToken });
  } else if (platform === "etsy") {
    return createEtsyClient({ apiKey: credentials.apiKey, accessToken: credentials.accessToken, shopId: credentials.shopId });
  } else if (platform === "makeshop") {
    return createMakeShopClient({ shopId: credentials.shopId, authToken: credentials.authToken });
  } else if (platform === "au_pay") {
    return createAuPayClient({ shopId: credentials.shopId, accessToken: credentials.accessToken, apiKey: credentials.apiKey || "" });
  } else if (platform === "mercari_shops") {
    return createMercariClient({ shopId: credentials.shopId, accessToken: credentials.accessToken });
  } else if (platform === "stores_jp") {
    return createStoresClient({ accessToken: credentials.accessToken, storeId: credentials.storeId });
  } else if (platform === "futureshop") {
    const { createFutureshopClient } = require("./futureshop-api");
    return createFutureshopClient({ shopId: credentials.shopId, apiKey: credentials.apiKey });
  } else if (platform === "wix") {
    const { createWixClient } = require("./wix-api");
    return createWixClient({ siteId: credentials.siteId, accessToken: credentials.accessToken });
  }
  return null;
}

export interface InventoryPushResult {
  success: boolean;
  totalStores: number;
  pushedCount: number;
  failedCount: number;
  skippedCount: number;
  details: Array<{
    storeId: string;
    storeName: string;
    platform: string;
    status: "success" | "failed" | "skipped";
    error?: string;
  }>;
}

export async function pushInventoryToStores(
  organizationId: string,
  productId: string,
  sku: string,
  newQuantity: number,
  previousQuantity?: number,
): Promise<InventoryPushResult> {
  const result: InventoryPushResult = {
    success: true,
    totalStores: 0,
    pushedCount: 0,
    failedCount: 0,
    skippedCount: 0,
    details: [],
  };

  const settings = await db.query.inventorySyncSettings.findMany({
    where: and(
      eq(inventorySyncSettings.organizationId, organizationId),
      eq(inventorySyncSettings.pushEnabled, true),
    ),
  });

  if (settings.length === 0) {
    return result;
  }

  const stores = await storage.getStores(organizationId);
  const enabledStoreIds = new Set(settings.map(s => s.storeId));

  for (const store of stores) {
    if (!enabledStoreIds.has(store.id)) continue;
    if (!store.isActive) continue;

    result.totalStores++;
    const connection = store.connection;
    const credentials = connection?.additionalData as Record<string, string> | null;

    if (!credentials || Object.keys(credentials).length === 0) {
      result.skippedCount++;
      result.details.push({
        storeId: store.id,
        storeName: store.name,
        platform: store.platform,
        status: "skipped",
        error: "認証情報なし",
      });
      continue;
    }

    try {
      const decryptedCreds = decryptCredentials(credentials);
      const client = createPlatformClientForPush(store.platform, decryptedCreds);

      if (!client || !client.updateInventory) {
        result.skippedCount++;
        result.details.push({
          storeId: store.id,
          storeName: store.name,
          platform: store.platform,
          status: "skipped",
          error: "在庫更新未対応プラットフォーム",
        });
        await db.insert(inventoryPushLogs).values({
          organizationId,
          storeId: store.id,
          productId,
          sku,
          previousQuantity: previousQuantity ?? null,
          newQuantity,
          status: "skipped",
          errorMessage: "在庫更新未対応プラットフォーム",
        });
        continue;
      }

      const pushResult = await client.updateInventory({ sku, quantity: newQuantity });

      if (pushResult.success) {
        result.pushedCount++;
        result.details.push({
          storeId: store.id,
          storeName: store.name,
          platform: store.platform,
          status: "success",
        });
        await db.insert(inventoryPushLogs).values({
          organizationId,
          storeId: store.id,
          productId,
          sku,
          previousQuantity: previousQuantity ?? null,
          newQuantity,
          status: "success",
        });
      } else {
        result.failedCount++;
        result.success = false;
        result.details.push({
          storeId: store.id,
          storeName: store.name,
          platform: store.platform,
          status: "failed",
          error: pushResult.error,
        });
        await db.insert(inventoryPushLogs).values({
          organizationId,
          storeId: store.id,
          productId,
          sku,
          previousQuantity: previousQuantity ?? null,
          newQuantity,
          status: "failed",
          errorMessage: pushResult.error || "不明なエラー",
        });
      }
    } catch (error) {
      result.failedCount++;
      result.success = false;
      const errorMsg = error instanceof Error ? error.message : String(error);
      result.details.push({
        storeId: store.id,
        storeName: store.name,
        platform: store.platform,
        status: "failed",
        error: errorMsg,
      });
      await db.insert(inventoryPushLogs).values({
        organizationId,
        storeId: store.id,
        productId,
        sku,
        previousQuantity: previousQuantity ?? null,
        newQuantity,
        status: "failed",
        errorMessage: errorMsg,
      });
    }
  }

  return result;
}

export async function getSyncSettings(organizationId: string): Promise<InventorySyncSetting[]> {
  return db.query.inventorySyncSettings.findMany({
    where: eq(inventorySyncSettings.organizationId, organizationId),
  });
}

export async function upsertSyncSetting(
  organizationId: string,
  storeId: string,
  pushEnabled: boolean,
): Promise<InventorySyncSetting> {
  const existing = await db.query.inventorySyncSettings.findFirst({
    where: and(
      eq(inventorySyncSettings.organizationId, organizationId),
      eq(inventorySyncSettings.storeId, storeId),
    ),
  });

  if (existing) {
    const [updated] = await db
      .update(inventorySyncSettings)
      .set({ pushEnabled, updatedAt: new Date() })
      .where(eq(inventorySyncSettings.id, existing.id))
      .returning();
    return updated;
  }

  const [created] = await db
    .insert(inventorySyncSettings)
    .values({ organizationId, storeId, pushEnabled })
    .returning();
  return created;
}

export async function getPushLogs(
  organizationId: string,
  options?: { storeId?: string; limit?: number },
): Promise<InventoryPushLog[]> {
  const conditions = [eq(inventoryPushLogs.organizationId, organizationId)];
  if (options?.storeId) {
    conditions.push(eq(inventoryPushLogs.storeId, options.storeId));
  }

  return db.query.inventoryPushLogs.findMany({
    where: and(...conditions),
    orderBy: [desc(inventoryPushLogs.createdAt)],
    limit: options?.limit || 50,
  });
}
