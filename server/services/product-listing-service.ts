import { storage } from "../storage";
import { decryptToken } from "../encryption";
import { db } from "../db";
import { eq, and, desc } from "drizzle-orm";
import {
  productListingLogs,
  type ProductListingLog,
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

function createPlatformClientForListing(platform: string, credentials: Record<string, string>): any {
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

export interface ProductListingParams {
  title: string;
  description?: string;
  price: number;
  sku?: string;
  quantity?: number;
  images?: string[];
  weight?: number;
  currency?: string;
}

export interface ProductListingResult {
  success: boolean;
  totalStores: number;
  listedCount: number;
  failedCount: number;
  unsupportedCount: number;
  details: Array<{
    storeId: string;
    storeName: string;
    platform: string;
    status: "success" | "failed" | "unsupported";
    externalProductId?: string;
    error?: string;
  }>;
}

export async function listProductToStores(
  organizationId: string,
  productId: string,
  productData: ProductListingParams,
  targetStoreIds: string[],
): Promise<ProductListingResult> {
  const result: ProductListingResult = {
    success: true,
    totalStores: 0,
    listedCount: 0,
    failedCount: 0,
    unsupportedCount: 0,
    details: [],
  };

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
      await logListingResult(organizationId, store.id, productId, productData, detail);
      continue;
    }

    const decryptedCreds = decryptCredentials(credentials);
    const client = createPlatformClientForListing(store.platform, decryptedCreds);

    if (!client || typeof client.createProduct !== "function") {
      const detail = {
        storeId: store.id,
        storeName: store.name,
        platform: store.platform,
        status: "unsupported" as const,
        error: "このプラットフォームは商品出品APIに対応していません",
      };
      result.details.push(detail);
      result.unsupportedCount++;
      await logListingResult(organizationId, store.id, productId, productData, detail);
      continue;
    }

    try {
      const apiResult = await client.createProduct({
        title: productData.title,
        description: productData.description,
        price: productData.price,
        sku: productData.sku,
        quantity: productData.quantity,
        images: productData.images,
        weight: productData.weight,
        currency: productData.currency || "JPY",
      });

      if (apiResult.success) {
        const detail = {
          storeId: store.id,
          storeName: store.name,
          platform: store.platform,
          status: "success" as const,
          externalProductId: apiResult.externalProductId,
        };
        result.details.push(detail);
        result.listedCount++;
        await logListingResult(organizationId, store.id, productId, productData, detail);
      } else {
        const detail = {
          storeId: store.id,
          storeName: store.name,
          platform: store.platform,
          status: apiResult.error?.includes("管理画面から") ? "unsupported" as const : "failed" as const,
          error: apiResult.error || "出品に失敗しました",
        };
        result.details.push(detail);
        if (detail.status === "unsupported") {
          result.unsupportedCount++;
        } else {
          result.failedCount++;
        }
        await logListingResult(organizationId, store.id, productId, productData, detail);
      }
    } catch (error: any) {
      const detail = {
        storeId: store.id,
        storeName: store.name,
        platform: store.platform,
        status: "failed" as const,
        error: error.message || "出品処理中にエラーが発生しました",
      };
      result.details.push(detail);
      result.failedCount++;
      await logListingResult(organizationId, store.id, productId, productData, detail);
    }
  }

  if (result.failedCount > 0) {
    result.success = false;
  }

  return result;
}

async function logListingResult(
  organizationId: string,
  storeId: string,
  productId: string,
  productData: ProductListingParams,
  detail: { status: string; externalProductId?: string; error?: string },
) {
  try {
    await db.insert(productListingLogs).values({
      organizationId,
      storeId,
      productId,
      productTitle: productData.title,
      sku: productData.sku || null,
      price: productData.price ? String(productData.price) : null,
      externalProductId: detail.externalProductId || null,
      status: detail.status as "success" | "failed" | "unsupported",
      errorMessage: detail.error || null,
    });
  } catch (err) {
    console.error("出品ログの記録に失敗:", err);
  }
}

export async function getListingLogs(
  organizationId: string,
  options: { storeId?: string; productId?: string; limit?: number } = {},
): Promise<ProductListingLog[]> {
  const conditions = [eq(productListingLogs.organizationId, organizationId)];
  if (options.storeId) conditions.push(eq(productListingLogs.storeId, options.storeId));
  if (options.productId) conditions.push(eq(productListingLogs.productId, options.productId));

  return await db.query.productListingLogs.findMany({
    where: and(...conditions),
    orderBy: [desc(productListingLogs.createdAt)],
    limit: options.limit || 50,
  });
}
