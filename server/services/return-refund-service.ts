import { storage } from "../storage";
import { decryptToken } from "../encryption";
import { db } from "../db";
import { eq, and, desc } from "drizzle-orm";
import {
  returnRefundLogs,
  type ReturnRefundLog,
  type StoreWithConnection,
} from "@shared/schema";
import { sendOrderRefundedWebhook } from "./commitrev-service";
import { mergeSystemAmazonCredentials } from "./sync-service";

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

function createPlatformClient(platform: string, credentials: Record<string, string>): any {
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

export interface ReturnRefundResult {
  success: boolean;
  storeId: string;
  storeName: string;
  platform: string;
  action: "return" | "refund";
  returnId?: string;
  refundId?: string;
  status: "success" | "failed" | "unsupported";
  error?: string;
}

export async function processReturnOnStores(
  organizationId: string,
  storeIds: string[],
  orderId: string,
  params: {
    items?: Array<{ itemId: string; quantity: number; reason?: string }>;
    reason?: string;
  },
): Promise<ReturnRefundResult[]> {
  if (!orderId || orderId.trim() === "") {
    return [{ success: false, storeId: "", storeName: "", platform: "", action: "return", status: "failed", error: "注文IDが空です" }];
  }

  const allStores = await storage.getStores(organizationId);
  const targetStores = allStores.filter(s => storeIds.includes(s.id) && s.isActive);
  const results: ReturnRefundResult[] = [];

  for (const store of targetStores) {
    const result = await processActionOnStore(organizationId, store, orderId, "return", params);
    results.push(result);
  }

  return results;
}

export async function processRefundOnStores(
  organizationId: string,
  storeIds: string[],
  orderId: string,
  params: {
    amount?: number;
    currency?: string;
    reason?: string;
  },
): Promise<ReturnRefundResult[]> {
  if (!orderId || orderId.trim() === "") {
    return [{ success: false, storeId: "", storeName: "", platform: "", action: "refund", status: "failed", error: "注文IDが空です" }];
  }

  const allStores = await storage.getStores(organizationId);
  const targetStores = allStores.filter(s => storeIds.includes(s.id) && s.isActive);
  const results: ReturnRefundResult[] = [];

  for (const store of targetStores) {
    const result = await processActionOnStore(organizationId, store, orderId, "refund", params);
    results.push(result);

    if (result.success && result.refundId) {
      (async () => {
        try {
          const order = await storage.getOrder(orderId);
          if (!order) return;
          const items = await storage.getOrderItems(orderId);
          if (!items || items.length === 0) return;

          for (const item of items) {
            if (!item.sku) continue;
            const product = await storage.getProductBySkuAndOrg(item.sku, organizationId);
            if (!product || !product.commitrevProductCode) continue;

            await sendOrderRefundedWebhook(organizationId, {
              refundId: result.refundId!,
              productCode: product.commitrevProductCode,
              customerEmail: order.customerEmail || "",
              refundAmount: params.amount || Number(order.totalAmount),
              originalOrderId: order.externalOrderId || order.id,
              reason: params.reason,
            });
          }
        } catch (err) {
          console.error(`[CommitRev] order.refunded webhook error for order ${orderId}:`, err);
        }
      })();
    }
  }

  return results;
}

async function processActionOnStore(
  organizationId: string,
  store: StoreWithConnection,
  orderId: string,
  action: "return" | "refund",
  params: any,
): Promise<ReturnRefundResult> {
  const credentials = store.connection?.additionalData as Record<string, string> | null;
  if (!credentials || Object.keys(credentials).length === 0) {
    const result: ReturnRefundResult = {
      success: false, storeId: store.id, storeName: store.name, platform: store.platform,
      action, status: "failed", error: "認証情報が設定されていません",
    };
    await logAction(organizationId, store, orderId, action, result, params);
    return result;
  }

  let decryptedCreds = decryptCredentials(credentials);
  if (store.platform === "amazon_jp" || store.platform === "amazon_us") {
    decryptedCreds = await mergeSystemAmazonCredentials(decryptedCreds);
  }
  const client = createPlatformClient(store.platform, decryptedCreds);
  const methodName = action === "return" ? "processReturn" : "processRefund";

  if (!client || typeof client[methodName] !== "function") {
    const result: ReturnRefundResult = {
      success: false, storeId: store.id, storeName: store.name, platform: store.platform,
      action, status: "unsupported", error: `このプラットフォームは${action === "return" ? "返品" : "返金"}APIに対応していません`,
    };
    await logAction(organizationId, store, orderId, action, result, params);
    return result;
  }

  try {
    const apiParams = action === "return"
      ? { orderId, items: params.items, reason: params.reason }
      : { orderId, amount: params.amount, currency: params.currency || "JPY", reason: params.reason };

    const apiResult = await client[methodName](apiParams);

    if (apiResult.success) {
      const result: ReturnRefundResult = {
        success: true, storeId: store.id, storeName: store.name, platform: store.platform,
        action, status: "success",
        returnId: apiResult.returnId, refundId: apiResult.refundId,
      };
      await logAction(organizationId, store, orderId, action, result, params);
      return result;
    } else {
      const isUnsupported = apiResult.error?.includes("対応していません") || apiResult.error?.includes("管理画面から");
      const result: ReturnRefundResult = {
        success: false, storeId: store.id, storeName: store.name, platform: store.platform,
        action, status: isUnsupported ? "unsupported" : "failed",
        error: apiResult.error || `${action === "return" ? "返品" : "返金"}処理に失敗しました`,
      };
      await logAction(organizationId, store, orderId, action, result, params);
      return result;
    }
  } catch (error: any) {
    const result: ReturnRefundResult = {
      success: false, storeId: store.id, storeName: store.name, platform: store.platform,
      action, status: "failed",
      error: error.message || `${action === "return" ? "返品" : "返金"}処理中にエラーが発生しました`,
    };
    await logAction(organizationId, store, orderId, action, result, params);
    return result;
  }
}

async function logAction(
  organizationId: string,
  store: StoreWithConnection,
  orderId: string,
  action: "return" | "refund",
  result: ReturnRefundResult,
  params: any,
) {
  try {
    await db.insert(returnRefundLogs).values({
      organizationId,
      storeId: store.id,
      platform: store.platform,
      storeName: store.name,
      orderId,
      action,
      amount: params.amount || null,
      currency: params.currency || "JPY",
      reason: params.reason || null,
      returnId: result.returnId || null,
      refundId: result.refundId || null,
      status: result.status,
      errorMessage: result.error || null,
    });
  } catch (err) {
    console.error("返品・返金ログの記録に失敗:", err);
  }
}

export async function getReturnRefundLogs(
  organizationId: string,
  options: { storeId?: string; action?: "return" | "refund"; limit?: number } = {},
): Promise<ReturnRefundLog[]> {
  const conditions = [eq(returnRefundLogs.organizationId, organizationId)];
  if (options.storeId) conditions.push(eq(returnRefundLogs.storeId, options.storeId));
  if (options.action) conditions.push(eq(returnRefundLogs.action, options.action));

  return await db.query.returnRefundLogs.findMany({
    where: and(...conditions),
    orderBy: [desc(returnRefundLogs.createdAt)],
    limit: options.limit || 50,
  });
}
