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

  const url = `${config.endpointUrl.replace(/\/$/, "")}${endpoint}`;
  const bodyStr = JSON.stringify(body);
  const signature = generateHmacSignature(bodyStr, config.hmacSecretDecrypted);

  const startTime = Date.now();
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-signature": signature,
        "x-tenant-id": config.tenantId,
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
