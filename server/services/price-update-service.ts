import { storage } from "../storage";
import { decryptToken } from "../encryption";
import { db } from "../db";
import { eq, and, desc } from "drizzle-orm";
import {
  priceUpdateLogs,
  type PriceUpdateLog,
  type StoreWithConnection,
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

function createPlatformClientForPriceUpdate(platform: string, credentials: Record<string, string>): any {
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

export interface PriceUpdateResult {
  success: boolean;
  totalStores: number;
  updatedCount: number;
  failedCount: number;
  unsupportedCount: number;
  details: Array<{
    storeId: string;
    storeName: string;
    platform: string;
    status: "success" | "failed" | "unsupported";
    error?: string;
  }>;
}

export async function updatePriceOnStores(
  organizationId: string,
  productId: string,
  productTitle: string,
  sku: string,
  newPrice: number,
  previousPrice: string | null,
  targetStoreIds: string[],
): Promise<PriceUpdateResult> {
  const result: PriceUpdateResult = {
    success: true,
    totalStores: 0,
    updatedCount: 0,
    failedCount: 0,
    unsupportedCount: 0,
    details: [],
  };

  if (!sku || sku.trim() === "") {
    return { ...result, success: false };
  }

  if (newPrice < 0) {
    return { ...result, success: false };
  }

  const allStores = await storage.getStores(organizationId);
  const targetStores = allStores.filter(s => targetStoreIds.includes(s.id) && s.isActive);
  result.totalStores = targetStores.length;

  for (const store of targetStores) {
    const credentials = store.connection?.additionalData as Record<string, string> | null;
    if (!credentials || Object.keys(credentials).length === 0) {
      const detail = {
        storeId: store.id,
        storeName: store.name,
        platform: store.platform,
        status: "failed" as const,
        error: "認証情報が設定されていません",
      };
      result.details.push(detail);
      result.failedCount++;
      await logPriceUpdate(organizationId, store.id, productId, productTitle, sku, previousPrice, String(newPrice), detail);
      continue;
    }

    const decryptedCreds = decryptCredentials(credentials);
    const client = createPlatformClientForPriceUpdate(store.platform, decryptedCreds);

    if (!client || typeof client.updatePrice !== "function") {
      const detail = {
        storeId: store.id,
        storeName: store.name,
        platform: store.platform,
        status: "unsupported" as const,
        error: "このプラットフォームは価格更新APIに対応していません",
      };
      result.details.push(detail);
      result.unsupportedCount++;
      await logPriceUpdate(organizationId, store.id, productId, productTitle, sku, previousPrice, String(newPrice), detail);
      continue;
    }

    try {
      const apiResult = await client.updatePrice({ sku, price: newPrice, currency: "JPY" });

      if (apiResult.success) {
        const detail = {
          storeId: store.id,
          storeName: store.name,
          platform: store.platform,
          status: "success" as const,
        };
        result.details.push(detail);
        result.updatedCount++;
        await logPriceUpdate(organizationId, store.id, productId, productTitle, sku, previousPrice, String(newPrice), detail);
      } else {
        const isUnsupported = apiResult.error?.includes("管理画面から");
        const detail = {
          storeId: store.id,
          storeName: store.name,
          platform: store.platform,
          status: isUnsupported ? "unsupported" as const : "failed" as const,
          error: apiResult.error || "価格更新に失敗しました",
        };
        result.details.push(detail);
        if (isUnsupported) {
          result.unsupportedCount++;
        } else {
          result.failedCount++;
        }
        await logPriceUpdate(organizationId, store.id, productId, productTitle, sku, previousPrice, String(newPrice), detail);
      }
    } catch (error: any) {
      const detail = {
        storeId: store.id,
        storeName: store.name,
        platform: store.platform,
        status: "failed" as const,
        error: error.message || "価格更新処理中にエラーが発生しました",
      };
      result.details.push(detail);
      result.failedCount++;
      await logPriceUpdate(organizationId, store.id, productId, productTitle, sku, previousPrice, String(newPrice), detail);
    }
  }

  if (result.failedCount > 0) {
    result.success = false;
  }

  return result;
}

async function logPriceUpdate(
  organizationId: string,
  storeId: string,
  productId: string,
  productTitle: string,
  sku: string,
  previousPrice: string | null,
  newPrice: string,
  detail: { status: string; error?: string },
) {
  try {
    await db.insert(priceUpdateLogs).values({
      organizationId,
      storeId,
      productId,
      productTitle,
      sku: sku || null,
      previousPrice,
      newPrice,
      status: detail.status as "success" | "failed" | "unsupported",
      errorMessage: detail.error || null,
    });
  } catch (err) {
    console.error("価格更新ログの記録に失敗:", err);
  }
}

export async function getPriceUpdateLogs(
  organizationId: string,
  options: { storeId?: string; productId?: string; limit?: number } = {},
): Promise<PriceUpdateLog[]> {
  const conditions = [eq(priceUpdateLogs.organizationId, organizationId)];
  if (options.storeId) conditions.push(eq(priceUpdateLogs.storeId, options.storeId));
  if (options.productId) conditions.push(eq(priceUpdateLogs.productId, options.productId));

  return await db.query.priceUpdateLogs.findMany({
    where: and(...conditions),
    orderBy: [desc(priceUpdateLogs.createdAt)],
    limit: options.limit || 50,
  });
}
