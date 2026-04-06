import crypto from "crypto";
import { storage } from "../storage";
import { encryptToken, decryptToken } from "../encryption";

export interface CommitRevEventPayload {
  event_type: string;
  idempotency_key: string;
  event_time: string;
  product_code?: string;
  tenant_id?: number;
  payload?: Record<string, any>;
}

export interface CommitRevTrackPayload {
  token: string;
  tenant_id?: number;
  landing_url?: string;
}

export const COMMITREV_ENDPOINT_URL = "https://commitrev.com";
export const COMMITREV_WEBHOOK_PATH = "/v1/webhooks/escms";
export const COMMITREV_FULL_ENDPOINT = `${COMMITREV_ENDPOINT_URL}${COMMITREV_WEBHOOK_PATH}`;

function generateHmacSignature(body: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(body).digest("hex");
}

export async function getDecryptedConfig(organizationId: string) {
  const config = await storage.getCommitrevConfig(organizationId);
  if (!config) return null;

  try {
    const hmacSecret = decryptToken(config.hmacSecret);
    if (!hmacSecret) return null;
    return {
      ...config,
      hmacSecretDecrypted: hmacSecret as string,
    };
  } catch {
    return null;
  }
}

async function sendToCommitRev(
  organizationId: string,
  endpoint: string,
  body: Record<string, any>,
  eventType: string,
): Promise<{ success: boolean; status?: number; responseBody?: string; error?: string }> {
  const config = await getDecryptedConfig(organizationId);
  if (!config) {
    return { success: false, error: "CommitRev連携が設定されていません" };
  }
  if (!config.isActive) {
    return { success: false, error: "CommitRev連携が無効になっています" };
  }

  const url = `${COMMITREV_ENDPOINT_URL}${endpoint}`;
  const bodyStr = JSON.stringify(body);
  const signature = generateHmacSignature(bodyStr, config.hmacSecretDecrypted);

  const startTime = Date.now();
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Signature": signature,
        "X-Tenant-Id": config.tenantId,
      },
      body: bodyStr,
      signal: AbortSignal.timeout(10000),
    });

    const duration = Date.now() - startTime;
    const responseBody = await response.text();

    await storage.createCommitrevEventLog({
      organizationId,
      eventType,
      endpoint: url,
      requestBody: body,
      responseStatus: response.status,
      responseBody,
      status: response.ok ? "success" : "failed",
      errorMessage: response.ok ? null : `HTTP ${response.status}`,
      duration,
    });

    return {
      success: response.ok,
      status: response.status,
      responseBody,
    };
  } catch (error: any) {
    const duration = Date.now() - startTime;
    const errorMessage = error?.message || "送信エラー";

    await storage.createCommitrevEventLog({
      organizationId,
      eventType,
      endpoint: url,
      requestBody: body,
      responseStatus: null,
      responseBody: null,
      status: "failed",
      errorMessage,
      duration,
    });

    return { success: false, error: errorMessage };
  }
}

export async function sendEvent(
  organizationId: string,
  payload: CommitRevEventPayload,
): Promise<{ success: boolean; error?: string }> {
  return sendToCommitRev(organizationId, "/v1/events", payload, payload.event_type);
}

export async function sendTrack(
  organizationId: string,
  payload: CommitRevTrackPayload,
): Promise<{ success: boolean; error?: string }> {
  return sendToCommitRev(organizationId, "/v1/track", payload, "click_recorded");
}

export async function testConnection(
  organizationId: string,
): Promise<{ success: boolean; error?: string }> {
  const config = await getDecryptedConfig(organizationId);
  if (!config) {
    return { success: false, error: "CommitRev連携が設定されていません" };
  }

  const testPayload: CommitRevEventPayload = {
    event_type: "lead_created",
    idempotency_key: `test_${Date.now()}`,
    event_time: new Date().toISOString(),
    product_code: "test",
  };

  return sendToCommitRev(organizationId, "/v1/events", testPayload, "test_connection");
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function sendWebhookToCommitRev(
  organizationId: string,
  eventType: string,
  payload: Record<string, any>,
  skipEnabledCheck: boolean = false,
): Promise<{ success: boolean; status?: number; responseBody?: string; error?: string; retryCount: number }> {
  const config = await getDecryptedConfig(organizationId);
  if (!config) {
    return { success: false, error: "CommitRev連携が設定されていません", retryCount: 0 };
  }
  if (!config.isActive) {
    return { success: false, error: "CommitRev連携が無効になっています", retryCount: 0 };
  }

  if (!skipEnabledCheck) {
    const enabledEvents = config.enabledEvents || ["order.completed", "order.refunded"];
    if (!enabledEvents.includes(eventType)) {
      return { success: false, error: `イベント ${eventType} は無効です`, retryCount: 0 };
    }
  }

  const url = config.endpointUrl || COMMITREV_FULL_ENDPOINT;
  const bodyStr = JSON.stringify(payload);
  const signature = generateHmacSignature(bodyStr, config.hmacSecretDecrypted);

  const maxRetries = 3;
  const backoffDelays = [1000, 4000, 16000];
  let lastError: string = "";
  let lastStatus: number | null = null;
  let lastResponseBody: string | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (attempt > 0) {
      await delay(backoffDelays[attempt - 1]);
    }

    const startTime = Date.now();
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Signature": signature,
          "X-Tenant-Id": config.tenantId,
          "X-Event-Type": eventType,
        },
        body: bodyStr,
        signal: AbortSignal.timeout(10000),
      });

      const duration = Date.now() - startTime;
      const responseBody = await response.text();

      if (response.ok) {
        await storage.createCommitrevEventLog({
          organizationId,
          eventType,
          endpoint: url,
          requestBody: payload,
          responseStatus: response.status,
          responseBody,
          status: "success",
          errorMessage: null,
          retryCount: attempt,
          duration,
        });

        return { success: true, status: response.status, responseBody, retryCount: attempt };
      }

      lastError = `HTTP ${response.status}`;
      lastStatus = response.status;
      lastResponseBody = responseBody;

      if (response.status >= 400 && response.status < 500) {
        await storage.createCommitrevEventLog({
          organizationId,
          eventType,
          endpoint: url,
          requestBody: payload,
          responseStatus: response.status,
          responseBody,
          status: "failed",
          errorMessage: lastError,
          retryCount: attempt,
          duration,
        });
        return { success: false, status: response.status, responseBody, error: lastError, retryCount: attempt };
      }
    } catch (error: any) {
      lastError = error?.message || "送信エラー";
      lastStatus = null;
      lastResponseBody = null;
    }
  }

  await storage.createCommitrevEventLog({
    organizationId,
    eventType,
    endpoint: url,
    requestBody: payload,
    responseStatus: lastStatus,
    responseBody: lastResponseBody,
    status: "failed",
    errorMessage: `${lastError} (${maxRetries}回リトライ後)`,
    retryCount: maxRetries,
    duration: null,
  });

  return { success: false, status: lastStatus ?? undefined, error: lastError, retryCount: maxRetries };
}

export interface OrderWebhookData {
  orderId: string;
  productCode: string;
  customerEmail: string;
  customerName?: string;
  totalAmount: number;
  currency?: string;
  promoCode?: string | null;
}

export interface RefundWebhookData {
  refundId: string;
  productCode: string;
  customerEmail: string;
  refundAmount: number;
  originalOrderId: string;
  reason?: string;
}

export async function sendOrderCompletedWebhook(
  organizationId: string,
  data: OrderWebhookData,
): Promise<{ success: boolean; error?: string }> {
  if (!data.productCode) {
    return { success: false, error: "product_codeが未設定です" };
  }

  const payload = {
    event_type: "order.completed",
    order: {
      order_id: data.orderId,
      product_code: data.productCode,
      customer: {
        email: data.customerEmail,
        name: data.customerName || undefined,
      },
      total_amount: Math.round(data.totalAmount),
      currency: data.currency || "JPY",
      promo_code: data.promoCode || undefined,
    },
  };

  const result = await sendWebhookToCommitRev(organizationId, "order.completed", payload);
  return { success: result.success, error: result.error };
}

export async function sendOrderRefundedWebhook(
  organizationId: string,
  data: RefundWebhookData,
): Promise<{ success: boolean; error?: string }> {
  if (!data.productCode) {
    return { success: false, error: "product_codeが未設定です" };
  }

  const payload = {
    event_type: "order.refunded",
    refund: {
      refund_id: data.refundId,
      product_code: data.productCode,
      customer: {
        email: data.customerEmail,
      },
      refund_amount: Math.round(data.refundAmount),
      original_order_id: data.originalOrderId,
      reason: data.reason || undefined,
    },
  };

  const result = await sendWebhookToCommitRev(organizationId, "order.refunded", payload);
  return { success: result.success, error: result.error };
}

export async function testWebhookConnection(
  organizationId: string,
): Promise<{ success: boolean; error?: string }> {
  const testPayload = {
    event_type: "order.completed",
    order: {
      order_id: `TEST-${Date.now()}`,
      product_code: "TEST_PRODUCT",
      customer: {
        email: "test@example.com",
        name: "テストユーザー",
      },
      total_amount: 5000,
      currency: "JPY",
    },
  };

  const result = await sendWebhookToCommitRev(organizationId, "order.completed", testPayload, true);
  return { success: result.success, error: result.error };
}

export async function sendPlanConversionEvent(
  organizationId: string,
  data: {
    planType: string;
    previousPlanType?: string;
    orderId?: string;
  },
): Promise<{ success: boolean; error?: string }> {
  const config = await getDecryptedConfig(organizationId);
  if (!config) return { success: false, error: "CommitRev連携が設定されていません" };
  if (!config.isActive) return { success: false, error: "CommitRev連携が無効になっています" };

  const enabledEvents = (config.enabledEvents || []) as string[];
  if (!enabledEvents.includes("plan_conversion")) {
    return { success: false, error: "plan_conversionイベントが無効です" };
  }

  const upsellProductCodeRaw = config.upsellProductCode;
  if (!upsellProductCodeRaw) {
    return { success: false, error: "アップセル用プロダクトコードが設定されていません" };
  }

  let resolvedProductCode: string;
  try {
    const parsed = JSON.parse(upsellProductCodeRaw);
    if (Array.isArray(parsed)) {
      const match = parsed.find((entry: { planType: string; productCode: string }) => entry.planType === data.planType);
      if (!match) {
        return { success: false, error: `プランタイプ「${data.planType}」のプロダクトコードが設定されていません` };
      }
      resolvedProductCode = match.productCode;
    } else {
      resolvedProductCode = upsellProductCodeRaw;
    }
  } catch {
    resolvedProductCode = upsellProductCodeRaw;
  }

  const payload: CommitRevEventPayload = {
    event_type: "plan_conversion",
    idempotency_key: data.orderId || `plan_${organizationId}_${Date.now()}`,
    event_time: new Date().toISOString(),
    product_code: resolvedProductCode,
    payload: {
      plan_type: data.planType,
      previous_plan_type: data.previousPlanType,
    },
  };

  return sendEvent(organizationId, payload);
}

export async function retryWebhookFromLog(
  organizationId: string,
  logId: string,
): Promise<{ success: boolean; error?: string }> {
  const logs = await storage.getCommitrevEventLogs(organizationId, 200);
  const log = logs.find(l => l.id === logId);
  if (!log) {
    return { success: false, error: "ログが見つかりません" };
  }
  if (log.status === "success") {
    return { success: false, error: "成功済みのログは再送できません" };
  }

  const payload = log.requestBody as Record<string, any>;
  if (!payload) {
    return { success: false, error: "リクエストボディが保存されていません" };
  }

  const result = await sendWebhookToCommitRev(organizationId, log.eventType, payload);
  return { success: result.success, error: result.error };
}
