import { storage } from "../storage";
import { decryptToken } from "../encryption";
import { db } from "../db";
import { eq, and, desc } from "drizzle-orm";
import {
  messageLogs,
  type MessageLog,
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

function createPlatformClientForMessage(platform: string, credentials: Record<string, string>): any {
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

export interface SendMessageResult {
  success: boolean;
  totalStores: number;
  sentCount: number;
  failedCount: number;
  unsupportedCount: number;
  details: Array<{
    storeId: string;
    storeName: string;
    platform: string;
    status: "success" | "failed" | "unsupported";
    messageId?: string;
    error?: string;
  }>;
}

export async function sendMessageToStores(
  organizationId: string,
  orderId: string,
  subject: string,
  body: string,
  buyerEmail: string | undefined,
  targetStoreIds: string[],
): Promise<SendMessageResult> {
  const result: SendMessageResult = {
    success: true,
    totalStores: 0,
    sentCount: 0,
    failedCount: 0,
    unsupportedCount: 0,
    details: [],
  };

  if (!subject || subject.trim() === "") {
    return { ...result, success: false };
  }
  if (!body || body.trim() === "") {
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
      await logMessage(organizationId, store, orderId, subject, body, buyerEmail, "outbound", detail);
      continue;
    }

    const decryptedCreds = decryptCredentials(credentials);
    const client = createPlatformClientForMessage(store.platform, decryptedCreds);

    if (!client || typeof client.sendMessage !== "function") {
      const detail = {
        storeId: store.id,
        storeName: store.name,
        platform: store.platform,
        status: "unsupported" as const,
        error: "このプラットフォームはメッセージ送信APIに対応していません",
      };
      result.details.push(detail);
      result.unsupportedCount++;
      await logMessage(organizationId, store, orderId, subject, body, buyerEmail, "outbound", detail);
      continue;
    }

    try {
      const apiResult = await client.sendMessage({ orderId, buyerEmail, subject, body });

      if (apiResult.success) {
        const detail = {
          storeId: store.id,
          storeName: store.name,
          platform: store.platform,
          status: "success" as const,
          messageId: apiResult.messageId,
        };
        result.details.push(detail);
        result.sentCount++;
        await logMessage(organizationId, store, orderId, subject, body, buyerEmail, "outbound", detail);
      } else {
        const isUnsupported = apiResult.error?.includes("管理画面から");
        const detail = {
          storeId: store.id,
          storeName: store.name,
          platform: store.platform,
          status: isUnsupported ? "unsupported" as const : "failed" as const,
          error: apiResult.error || "メッセージの送信に失敗しました",
        };
        result.details.push(detail);
        if (isUnsupported) {
          result.unsupportedCount++;
        } else {
          result.failedCount++;
        }
        await logMessage(organizationId, store, orderId, subject, body, buyerEmail, "outbound", detail);
      }
    } catch (error: any) {
      const detail = {
        storeId: store.id,
        storeName: store.name,
        platform: store.platform,
        status: "failed" as const,
        error: error.message || "メッセージ送信処理中にエラーが発生しました",
      };
      result.details.push(detail);
      result.failedCount++;
      await logMessage(organizationId, store, orderId, subject, body, buyerEmail, "outbound", detail);
    }
  }

  if (result.failedCount > 0) {
    result.success = false;
  }

  return result;
}

async function logMessage(
  organizationId: string,
  store: StoreWithConnection,
  orderId: string,
  subject: string,
  body: string,
  buyerEmail: string | undefined,
  direction: "outbound" | "inbound",
  detail: { status: string; messageId?: string; error?: string },
) {
  try {
    await db.insert(messageLogs).values({
      organizationId,
      storeId: store.id,
      orderId: orderId || null,
      platform: store.platform,
      storeName: store.name,
      direction,
      subject,
      body,
      buyerEmail: buyerEmail || null,
      status: detail.status as "success" | "failed" | "unsupported",
      externalMessageId: detail.messageId || null,
      errorMessage: detail.error || null,
    });
  } catch (err) {
    console.error("メッセージログの記録に失敗:", err);
  }
}

export async function getMessageLogs(
  organizationId: string,
  options: { storeId?: string; orderId?: string; limit?: number } = {},
): Promise<MessageLog[]> {
  const conditions = [eq(messageLogs.organizationId, organizationId)];
  if (options.storeId) conditions.push(eq(messageLogs.storeId, options.storeId));
  if (options.orderId) conditions.push(eq(messageLogs.orderId, options.orderId));

  return await db.query.messageLogs.findMany({
    where: and(...conditions),
    orderBy: [desc(messageLogs.createdAt)],
    limit: options.limit || 50,
  });
}
