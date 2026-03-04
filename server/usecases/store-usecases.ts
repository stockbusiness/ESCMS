import { storage } from "../storage";
import { insertStoreSchema, type PlanType } from "@shared/schema";
import { encryptCredentials, decryptCredentials } from "./helpers/credential-helpers";
import { getStoreWithOwnershipCheck, NotFoundError, ValidationError, PlanLimitError } from "./helpers/ownership-guards";
import { testPlatformConnection } from "./helpers/connection-dispatch";
import { syncStoreOrders, syncStoreProducts, syncStoreCustomers, syncStoreInventory, syncStoreShipments, syncStoreAdCosts, mergeSystemCredentialsForPlatform } from "../services/sync-service";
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

  creds = await mergeSystemCredentialsForPlatform(store.platform, creds);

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

const PLATFORM_REQUIRED_CREDS: Record<string, { key: string; label: string }[]> = {
  amazon_jp: [
    { key: "clientId", label: "Client ID" },
    { key: "clientSecret", label: "Client Secret" },
    { key: "refreshToken", label: "Refresh Token" },
    { key: "sellerId", label: "Seller ID" },
  ],
  amazon_us: [
    { key: "clientId", label: "Client ID" },
    { key: "clientSecret", label: "Client Secret" },
    { key: "refreshToken", label: "Refresh Token" },
    { key: "sellerId", label: "Seller ID" },
  ],
  shopify: [
    { key: "shopDomain", label: "Shop Domain" },
    { key: "clientId", label: "Client ID / Access Token" },
  ],
  wix: [
    { key: "siteId", label: "Site ID" },
    { key: "accessToken", label: "Access Token" },
  ],
  rakuten: [
    { key: "serviceSecret", label: "Service Secret" },
    { key: "licenseKey", label: "License Key" },
  ],
  yahoo_shopping: [
    { key: "accessToken", label: "Access Token" },
    { key: "sellerId", label: "Seller ID" },
  ],
  base: [
    { key: "accessToken", label: "Access Token" },
  ],
  color_me: [
    { key: "accessToken", label: "Access Token" },
  ],
  qoo10: [
    { key: "apiKey", label: "API Key" },
  ],
  ebay: [
    { key: "clientId", label: "Client ID (App ID)" },
    { key: "clientSecret", label: "Client Secret (Cert ID)" },
    { key: "refreshToken", label: "Refresh Token" },
  ],
  etsy: [
    { key: "apiKey", label: "API Keystring" },
    { key: "accessToken", label: "Access Token" },
    { key: "shopId", label: "Shop ID" },
  ],
  makeshop: [
    { key: "shopId", label: "Shop ID" },
    { key: "authToken", label: "認証トークン" },
  ],
  au_pay: [
    { key: "shopId", label: "Shop ID" },
    { key: "accessToken", label: "Access Token" },
  ],
  mercari_shops: [
    { key: "shopId", label: "Shop ID" },
    { key: "accessToken", label: "Access Token" },
  ],
  stores_jp: [
    { key: "accessToken", label: "Access Token" },
    { key: "storeId", label: "Store ID" },
  ],
  futureshop: [
    { key: "shopId", label: "Shop ID" },
    { key: "apiKey", label: "API Key" },
  ],
};

interface DiagnosticCheck {
  category: string;
  status: "ok" | "warning" | "error";
  message: string;
  detail?: string;
}

export async function diagnoseStoreUseCase(
  storeId: string,
  orgId: string | null | undefined,
) {
  const store = await getStoreWithOwnershipCheck(storeId, orgId);
  const checks: DiagnosticCheck[] = [];
  const suggestions: string[] = [];

  const rawCreds = store.connection?.additionalData as Record<string, string> | null;
  const requiredFields = PLATFORM_REQUIRED_CREDS[store.platform] || [];

  if (!rawCreds || Object.keys(rawCreds).length === 0) {
    checks.push({
      category: "credentials",
      status: "error",
      message: "認証情報が未設定です",
      detail: "接続ウィザードまたは店舗設定から認証情報を入力してください",
    });
    suggestions.push("接続ウィザードから認証情報を設定してください");
  } else {
    let creds: Record<string, string>;
    try {
      creds = decryptCredentials(rawCreds);
    } catch {
      checks.push({
        category: "credentials",
        status: "error",
        message: "認証情報の復号に失敗しました",
        detail: "認証情報が破損している可能性があります。再設定してください",
      });
      suggestions.push("認証情報を再度入力してください");
      const overallStatus = "error";
      return { overallStatus, checks, suggestions };
    }

    creds = await mergeSystemCredentialsForPlatform(store.platform, creds);

    const missingFields: string[] = [];
    for (const field of requiredFields) {
      if (!creds[field.key] || creds[field.key].trim() === "") {
        missingFields.push(field.label);
      }
    }

    if (missingFields.length === 0) {
      checks.push({
        category: "credentials",
        status: "ok",
        message: "認証情報がすべて設定済みです",
        detail: `${requiredFields.length}項目すべて確認済み`,
      });
    } else if (missingFields.length === requiredFields.length) {
      checks.push({
        category: "credentials",
        status: "error",
        message: "認証情報が未設定です",
        detail: `不足: ${missingFields.join(", ")}`,
      });
      suggestions.push(`以下の認証情報を設定してください: ${missingFields.join(", ")}`);
    } else {
      checks.push({
        category: "credentials",
        status: "warning",
        message: "一部の認証情報が不足しています",
        detail: `不足: ${missingFields.join(", ")}`,
      });
      suggestions.push(`以下の認証情報を追加してください: ${missingFields.join(", ")}`);
    }

    try {
      await testPlatformConnection(store.platform, creds);
      checks.push({
        category: "connection",
        status: "ok",
        message: "API接続が正常です",
        detail: "プラットフォームAPIへのアクセスを確認しました",
      });
    } catch (error) {
      let errorDetail = "APIに接続できません";
      if (error instanceof Error) {
        if (error.message.includes("401") || error.message.includes("Unauthorized") || error.message.includes("認証")) {
          errorDetail = "認証エラー: 認証情報が無効か期限切れです";
          suggestions.push("認証情報を再設定してください。OAuth連携の場合は再認可が必要です");
        } else if (error.message.includes("403") || error.message.includes("Forbidden") || error.message.includes("権限")) {
          errorDetail = "権限エラー: 必要なAPIスコープ/権限が不足しています";
          suggestions.push("プラットフォーム側でアプリの権限設定を確認してください");
        } else if (error.message.includes("fetch failed") || error.message.includes("ENOTFOUND")) {
          errorDetail = "ネットワークエラー: APIサーバーに接続できません";
          suggestions.push("ネットワーク接続を確認してください");
        } else if (error.message.includes("429") || error.message.includes("rate")) {
          errorDetail = "レート制限: APIリクエスト制限に達しています";
          suggestions.push("しばらく待ってから再度お試しください");
        } else {
          errorDetail = error.message;
        }
      }
      checks.push({
        category: "connection",
        status: "error",
        message: "API接続に失敗しました",
        detail: errorDetail,
      });
    }
  }

  const syncLogs = await storage.getSyncLogs({ organizationId: orgId || undefined });
  const storeLogs = syncLogs.filter((l) => l.storeId === storeId);
  const recentLogs = storeLogs
    .filter((l) => l.action !== "store_created" && l.action !== "credentials_updated" && l.action !== "connection_test")
    .slice(0, 20);

  if (recentLogs.length === 0) {
    checks.push({
      category: "sync",
      status: "warning",
      message: "同期履歴がありません",
      detail: "まだデータ同期が実行されていません",
    });
    suggestions.push("接続ページから注文同期を実行してみてください");
  } else {
    const successCount = recentLogs.filter((l) => l.status === "success").length;
    const errorCount = recentLogs.filter((l) => l.status === "error").length;
    const successRate = Math.round((successCount / recentLogs.length) * 100);

    const lastSync = store.connection?.lastSyncAt;
    const daysSinceLastSync = lastSync
      ? Math.floor((Date.now() - new Date(lastSync).getTime()) / (1000 * 60 * 60 * 24))
      : null;

    if (errorCount === 0) {
      checks.push({
        category: "sync",
        status: "ok",
        message: "同期状態は良好です",
        detail: `直近${recentLogs.length}件: 成功率${successRate}%${lastSync ? ` / 最終同期: ${daysSinceLastSync}日前` : ""}`,
      });
    } else if (successRate >= 50) {
      checks.push({
        category: "sync",
        status: "warning",
        message: "一部の同期でエラーが発生しています",
        detail: `直近${recentLogs.length}件: 成功${successCount}件, エラー${errorCount}件 (成功率${successRate}%)`,
      });
      suggestions.push("同期ログを確認して、エラーの原因を特定してください");
    } else {
      checks.push({
        category: "sync",
        status: "error",
        message: "同期エラーが頻発しています",
        detail: `直近${recentLogs.length}件: 成功${successCount}件, エラー${errorCount}件 (成功率${successRate}%)`,
      });
      suggestions.push("認証情報の再設定やプラットフォーム側の設定確認をお勧めします");
    }

    if (daysSinceLastSync !== null && daysSinceLastSync > 3) {
      checks.push({
        category: "sync",
        status: "warning",
        message: `最終同期から${daysSinceLastSync}日が経過しています`,
        detail: "定期的な同期を確認してください",
      });
      suggestions.push("同期スケジュールが正しく設定されているか確認してください");
    }
  }

  const hasError = checks.some((c) => c.status === "error");
  const hasWarning = checks.some((c) => c.status === "warning");
  const overallStatus: "healthy" | "warning" | "error" = hasError ? "error" : hasWarning ? "warning" : "healthy";

  return { overallStatus, checks, suggestions };
}
