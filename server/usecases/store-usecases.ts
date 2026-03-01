import { storage } from "../storage";
import { insertStoreSchema, type PlanType } from "@shared/schema";
import { encryptCredentials, decryptCredentials } from "./helpers/credential-helpers";
import { getStoreWithOwnershipCheck, NotFoundError, ValidationError, PlanLimitError } from "./helpers/ownership-guards";
import { testPlatformConnection } from "./helpers/connection-dispatch";
import { syncStoreOrders, syncStoreProducts, syncStoreCustomers, syncStoreInventory, syncStoreShipments, syncStoreAdCosts, mergeSystemAmazonCredentials } from "../services/sync-service";
import { WixApiError } from "../services/wix-api";
import { AmazonSpApiError } from "../services/amazon-sp-api";
import { ShopifyApiError } from "../services/shopify-api";

interface PlanInfo {
  planType: PlanType;
  limits: { mallLimit: number };
}

export async function createStoreUseCase(
  orgId: string | null | undefined,
  planInfo: PlanInfo | null,
  body: unknown,
) {
  if (!orgId) {
    throw new ValidationError("組織に所属していません");
  }

  if (planInfo) {
    const usage = await storage.recalculateUsageCounts(orgId);
    if (planInfo.limits.mallLimit !== -1 && usage.currentMallCount >= planInfo.limits.mallLimit) {
      throw new PlanLimitError("モール接続数の上限に達しました。プランをアップグレードしてください。", "mall");
    }
  }

  const parsed = insertStoreSchema.safeParse(body);
  if (!parsed.success) {
    throw new ValidationError("入力データが不正です");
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

  return store;
}

export async function updateCredentialsUseCase(
  storeId: string,
  orgId: string | null | undefined,
  credentials: Record<string, unknown> | undefined,
) {
  const store = await getStoreWithOwnershipCheck(storeId, orgId);

  if (!credentials) {
    throw new ValidationError("認証情報が必要です");
  }

  const encrypted = encryptCredentials(credentials);

  await storage.upsertConnection({
    storeId: store.id,
    accessToken: encrypted.accessToken || store.connection?.accessToken || null,
    refreshToken: encrypted.refreshToken || store.connection?.refreshToken || null,
    tokenExpiresAt: store.connection?.tokenExpiresAt || null,
    webhookSecret: store.connection?.webhookSecret || null,
    additionalData: encrypted,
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

  return { success: true };
}

export async function testConnectionUseCase(
  storeId: string,
  orgId: string | null | undefined,
) {
  const store = await getStoreWithOwnershipCheck(storeId, orgId);

  const rawCreds = store.connection?.additionalData as Record<string, string> | null;
  if (!rawCreds) {
    throw new ValidationError("認証情報が設定されていません");
  }

  let creds = decryptCredentials(rawCreds);

  if (store.platform === "amazon_jp" || store.platform === "amazon_us") {
    creds = await mergeSystemAmazonCredentials(creds);
  }

  try {
    await testPlatformConnection(store.platform, creds);

    await storage.createSyncLog({
      storeId: store.id,
      action: "connection_test",
      status: "success",
      message: "接続テストに成功しました",
      details: { platform: store.platform },
      duration: null,
    });

    return { success: true };
  } catch (error) {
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

    await storage.createSyncLog({
      storeId: store.id,
      action: "connection_test",
      status: "error",
      message: errorMessage,
      details: { platform: store.platform, error: error instanceof Error ? error.message : String(error) },
      duration: null,
    });

    throw new ValidationError(errorMessage);
  }
}

export async function debugRawOrdersUseCase(
  storeId: string,
  orgId: string | null | undefined,
) {
  const store = await getStoreWithOwnershipCheck(storeId, orgId);

  if (store.platform !== "wix") {
    throw new ValidationError("WIX店舗が見つかりません");
  }

  const rawCreds = store.connection?.additionalData as Record<string, string> | null;
  if (!rawCreds) {
    throw new ValidationError("認証情報が設定されていません");
  }

  const creds = decryptCredentials(rawCreds);

  const { createWixClient } = await import("../services/wix-api");
  const client = createWixClient({
    siteId: creds.siteId,
    accessToken: creds.accessToken,
  });

  const orders = await client.getOrders({ limit: 3 });
  return { orderCount: orders.length, rawOrders: orders };
}

export async function syncStoreUseCase(
  storeId: string,
  orgId: string | null | undefined,
) {
  const store = await getStoreWithOwnershipCheck(storeId, orgId);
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

  return {
    success: result.success,
    ordersCount: result.ordersCount,
    newOrdersCount: result.newOrdersCount,
    errors: result.errors,
  };
}

export async function syncProductsUseCase(
  storeId: string,
  orgId: string | null | undefined,
) {
  const store = await getStoreWithOwnershipCheck(storeId, orgId);
  const startTime = Date.now();
  const result = await syncStoreProducts(store);
  const duration = Date.now() - startTime;

  await storage.createSyncLog({
    storeId: store.id,
    action: "products_sync",
    status: result.success ? "success" : "partial",
    message: result.success
      ? `${result.newCount}件の新規商品を取得、${result.updatedCount}件を更新しました（全${result.totalCount}件）`
      : `同期に一部失敗しました: ${result.errors.length}件のエラー`,
    details: {
      totalCount: result.totalCount,
      newCount: result.newCount,
      updatedCount: result.updatedCount,
      errors: result.errors,
    },
    duration,
  });

  return result;
}

export async function syncCustomersUseCase(
  storeId: string,
  orgId: string | null | undefined,
) {
  const store = await getStoreWithOwnershipCheck(storeId, orgId);
  const startTime = Date.now();
  const result = await syncStoreCustomers(store);
  const duration = Date.now() - startTime;

  const noData = result.totalCount === 0 && result.errors.length === 0;
  await storage.createSyncLog({
    storeId: store.id,
    action: "customers_sync",
    status: result.success ? "success" : "partial",
    message: noData
      ? "このプラットフォームの顧客API連携は現在対応していません"
      : result.success
        ? `${result.newCount}件の新規顧客を取得、${result.updatedCount}件は既存データ（全${result.totalCount}件）`
        : `同期に一部失敗しました: ${result.errors.length}件のエラー`,
    details: { totalCount: result.totalCount, newCount: result.newCount, updatedCount: result.updatedCount, errors: result.errors },
    duration,
  });

  return { ...result, unsupported: noData };
}

export async function syncInventoryUseCase(
  storeId: string,
  orgId: string | null | undefined,
) {
  const store = await getStoreWithOwnershipCheck(storeId, orgId);
  const startTime = Date.now();
  const result = await syncStoreInventory(store);
  const duration = Date.now() - startTime;

  const noData = result.totalCount === 0 && result.errors.length === 0;
  await storage.createSyncLog({
    storeId: store.id,
    action: "inventory_sync",
    status: result.success ? "success" : "partial",
    message: noData
      ? "在庫データが見つかりませんでした（商品を先に同期してください）"
      : result.success
        ? `${result.updatedCount}件の在庫を更新しました（全${result.totalCount}件、${result.skippedCount}件スキップ）`
        : `同期に一部失敗しました: ${result.errors.length}件のエラー`,
    details: { totalCount: result.totalCount, updatedCount: result.updatedCount, skippedCount: result.skippedCount, errors: result.errors },
    duration,
  });

  return { ...result, unsupported: noData };
}

export async function syncShipmentsUseCase(
  storeId: string,
  orgId: string | null | undefined,
) {
  const store = await getStoreWithOwnershipCheck(storeId, orgId);
  const startTime = Date.now();
  const result = await syncStoreShipments(store);
  const duration = Date.now() - startTime;

  const noData = result.totalCount === 0 && result.errors.length === 0;
  await storage.createSyncLog({
    storeId: store.id,
    action: "shipments_sync",
    status: result.success ? "success" : "partial",
    message: noData
      ? "このプラットフォームの出荷API連携は現在対応していません"
      : result.success
        ? `${result.newCount}件の新規出荷データを取得しました（全${result.totalCount}件、${result.skippedCount}件スキップ）`
        : `同期に一部失敗しました: ${result.errors.length}件のエラー`,
    details: { totalCount: result.totalCount, newCount: result.newCount, skippedCount: result.skippedCount, errors: result.errors },
    duration,
  });

  return { ...result, unsupported: noData };
}

export async function syncAdCostsUseCase(
  storeId: string,
  orgId: string | null | undefined,
) {
  const store = await getStoreWithOwnershipCheck(storeId, orgId);
  const startTime = Date.now();
  const result = await syncStoreAdCosts(store);
  const duration = Date.now() - startTime;

  const noData = result.totalCount === 0 && result.errors.length === 0;
  await storage.createSyncLog({
    storeId: store.id,
    action: "ad_costs_sync",
    status: result.success ? "success" : "partial",
    message: noData
      ? "このプラットフォームの広告費API連携は現在対応していません（手動入力をご利用ください）"
      : result.success
        ? `${result.newCount}件の新規広告費データを取得しました（全${result.totalCount}件、${result.skippedCount}件スキップ）`
        : `同期に一部失敗しました: ${result.errors.length}件のエラー`,
    details: { totalCount: result.totalCount, newCount: result.newCount, skippedCount: result.skippedCount, errors: result.errors },
    duration,
  });

  return { ...result, unsupported: noData };
}

export async function deleteStoreUseCase(
  storeId: string,
  orgId: string | null | undefined,
) {
  await getStoreWithOwnershipCheck(storeId, orgId);
  const deleted = await storage.deleteStore(storeId);
  if (!deleted) {
    throw new NotFoundError("店舗が見つかりません");
  }
  return true;
}
