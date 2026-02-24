import { storage } from "../storage";
import { decryptToken } from "../encryption";
import { db } from "../db";
import { eq, and, desc } from "drizzle-orm";
import {
  reviewReplyLogs,
  type ReviewReplyLog,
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

function createPlatformClientForReview(platform: string, credentials: Record<string, string>): any {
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

export interface ReviewItem {
  reviewId: string;
  productId?: string;
  productName?: string;
  reviewer: string;
  rating: number;
  title?: string;
  body: string;
  reviewDate: Date;
  reply?: string;
  replyDate?: Date;
}

export interface FetchReviewsResult {
  success: boolean;
  storeId: string;
  storeName: string;
  platform: string;
  reviews: ReviewItem[];
  error?: string;
  status: "success" | "failed" | "unsupported";
}

export async function fetchReviewsFromStores(
  organizationId: string,
  targetStoreIds: string[],
  options: { productId?: string; limit?: number } = {},
): Promise<FetchReviewsResult[]> {
  const allStores = await storage.getStores(organizationId);
  const targetStores = allStores.filter(s => targetStoreIds.includes(s.id) && s.isActive);
  const results: FetchReviewsResult[] = [];

  for (const store of targetStores) {
    const credentials = store.connection?.additionalData as Record<string, string> | null;
    if (!credentials || Object.keys(credentials).length === 0) {
      results.push({
        success: false,
        storeId: store.id,
        storeName: store.name,
        platform: store.platform,
        reviews: [],
        error: "認証情報が設定されていません",
        status: "failed",
      });
      continue;
    }

    const decryptedCreds = decryptCredentials(credentials);
    const client = createPlatformClientForReview(store.platform, decryptedCreds);

    if (!client || typeof client.getReviews !== "function") {
      results.push({
        success: false,
        storeId: store.id,
        storeName: store.name,
        platform: store.platform,
        reviews: [],
        error: "このプラットフォームはレビュー取得APIに対応していません",
        status: "unsupported",
      });
      continue;
    }

    try {
      const apiResult = await client.getReviews({ productId: options.productId, limit: options.limit || 20 });

      if (apiResult.success && apiResult.reviews) {
        results.push({
          success: true,
          storeId: store.id,
          storeName: store.name,
          platform: store.platform,
          reviews: apiResult.reviews,
          status: "success",
        });
      } else {
        const isUnsupported = apiResult.error?.includes("対応していません") || apiResult.error?.includes("管理画面から");
        results.push({
          success: false,
          storeId: store.id,
          storeName: store.name,
          platform: store.platform,
          reviews: [],
          error: apiResult.error || "レビューの取得に失敗しました",
          status: isUnsupported ? "unsupported" : "failed",
        });
      }
    } catch (error: any) {
      results.push({
        success: false,
        storeId: store.id,
        storeName: store.name,
        platform: store.platform,
        reviews: [],
        error: error.message || "レビュー取得処理中にエラーが発生しました",
        status: "failed",
      });
    }
  }

  return results;
}

export interface ReplyResult {
  success: boolean;
  storeId: string;
  storeName: string;
  platform: string;
  status: "success" | "failed" | "unsupported";
  error?: string;
}

export async function replyToReviewOnStore(
  organizationId: string,
  storeId: string,
  reviewId: string,
  replyBody: string,
  reviewerName?: string,
  rating?: number,
  reviewBody?: string,
): Promise<ReplyResult> {
  if (!replyBody || replyBody.trim() === "") {
    return { success: false, storeId, storeName: "", platform: "", status: "failed", error: "返信内容が空です" };
  }

  const allStores = await storage.getStores(organizationId);
  const store = allStores.find(s => s.id === storeId && s.isActive);

  if (!store) {
    return { success: false, storeId, storeName: "", platform: "", status: "failed", error: "店舗が見つかりません" };
  }

  const credentials = store.connection?.additionalData as Record<string, string> | null;
  if (!credentials || Object.keys(credentials).length === 0) {
    const result: ReplyResult = { success: false, storeId, storeName: store.name, platform: store.platform, status: "failed", error: "認証情報が設定されていません" };
    await logReviewAction(organizationId, store, reviewId, replyBody, "reply", result, reviewerName, rating, reviewBody);
    return result;
  }

  const decryptedCreds = decryptCredentials(credentials);
  const client = createPlatformClientForReview(store.platform, decryptedCreds);

  if (!client || typeof client.replyToReview !== "function") {
    const result: ReplyResult = { success: false, storeId, storeName: store.name, platform: store.platform, status: "unsupported", error: "このプラットフォームはレビュー返信APIに対応していません" };
    await logReviewAction(organizationId, store, reviewId, replyBody, "reply", result, reviewerName, rating, reviewBody);
    return result;
  }

  try {
    const apiResult = await client.replyToReview({ reviewId, body: replyBody });

    if (apiResult.success) {
      const result: ReplyResult = { success: true, storeId, storeName: store.name, platform: store.platform, status: "success" };
      await logReviewAction(organizationId, store, reviewId, replyBody, "reply", result, reviewerName, rating, reviewBody);
      return result;
    } else {
      const isUnsupported = apiResult.error?.includes("管理画面から");
      const result: ReplyResult = {
        success: false,
        storeId,
        storeName: store.name,
        platform: store.platform,
        status: isUnsupported ? "unsupported" : "failed",
        error: apiResult.error || "レビュー返信に失敗しました",
      };
      await logReviewAction(organizationId, store, reviewId, replyBody, "reply", result, reviewerName, rating, reviewBody);
      return result;
    }
  } catch (error: any) {
    const result: ReplyResult = {
      success: false,
      storeId,
      storeName: store.name,
      platform: store.platform,
      status: "failed",
      error: error.message || "レビュー返信処理中にエラーが発生しました",
    };
    await logReviewAction(organizationId, store, reviewId, replyBody, "reply", result, reviewerName, rating, reviewBody);
    return result;
  }
}

async function logReviewAction(
  organizationId: string,
  store: StoreWithConnection,
  reviewId: string,
  replyBody: string,
  action: "fetch" | "reply",
  result: ReplyResult,
  reviewerName?: string,
  rating?: number,
  reviewBody?: string,
) {
  try {
    await db.insert(reviewReplyLogs).values({
      organizationId,
      storeId: store.id,
      platform: store.platform,
      storeName: store.name,
      reviewId,
      reviewer: reviewerName || null,
      rating: rating || null,
      reviewBody: reviewBody || null,
      replyBody,
      action,
      status: result.status,
      errorMessage: result.error || null,
    });
  } catch (err) {
    console.error("レビューログの記録に失敗:", err);
  }
}

export async function getReviewReplyLogs(
  organizationId: string,
  options: { storeId?: string; limit?: number } = {},
): Promise<ReviewReplyLog[]> {
  const conditions = [eq(reviewReplyLogs.organizationId, organizationId)];
  if (options.storeId) conditions.push(eq(reviewReplyLogs.storeId, options.storeId));

  return await db.query.reviewReplyLogs.findMany({
    where: and(...conditions),
    orderBy: [desc(reviewReplyLogs.createdAt)],
    limit: options.limit || 50,
  });
}
