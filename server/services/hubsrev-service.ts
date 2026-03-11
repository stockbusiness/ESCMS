import { storage } from "../storage";
import { decryptToken } from "../encryption";

interface HubsrevInquiryPayload {
  senderName: string;
  senderEmail: string;
  senderCompany?: string;
  subject: string;
  bodyText: string;
  sourceSystem: string;
  sourceType: string;
}

async function getHubsrevConfig(options?: { ignoreEnabled?: boolean }): Promise<{ endpointUrl: string; apiKey: string; enabled: boolean } | null> {
  const [enabledSetting, endpointSetting, apiKeySetting] = await Promise.all([
    storage.getSystemSetting("hubsrev_enabled"),
    storage.getSystemSetting("hubsrev_endpoint_url"),
    storage.getSystemSetting("hubsrev_api_key"),
  ]);

  const enabled = enabledSetting?.value === "true";
  const endpointUrl = endpointSetting?.value;
  const encryptedKey = apiKeySetting?.value;

  if (!options?.ignoreEnabled && !enabled) {
    return null;
  }
  if (!endpointUrl || !encryptedKey) {
    return null;
  }

  const apiKey = decryptToken(encryptedKey);
  if (!apiKey) {
    return null;
  }

  return { endpointUrl, apiKey, enabled };
}

export async function forwardToHubsrev(payload: HubsrevInquiryPayload): Promise<void> {
  try {
    const config = await getHubsrevConfig();
    if (!config) {
      return;
    }

    const url = config.endpointUrl.replace(/\/+$/, "") + "/api/webhook/inbox";

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => "");
      console.error(`[hubsrev] Webhook forwarding failed: ${response.status} ${response.statusText}`, errorBody);
    } else {
      const result = await response.json().catch(() => ({}));
      console.log(`[hubsrev] Inquiry forwarded successfully: inboxNo=${result.inboxNo || "unknown"}`);
    }
  } catch (error: any) {
    console.error("[hubsrev] Failed to forward inquiry to Hubsrev:", error.message);
  }
}

export async function testHubsrevConnection(): Promise<{ success: boolean; message: string }> {
  const config = await getHubsrevConfig({ ignoreEnabled: true });
  if (!config) {
    return { success: false, message: "エンドポイントURLまたはAPI Keyが設定されていません" };
  }

  const url = config.endpointUrl.replace(/\/+$/, "") + "/api/webhook/inbox";

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        senderName: "ESCMS接続テスト",
        senderEmail: "test@escms.local",
        subject: "[テスト] ESCMS接続テスト",
        bodyText: "これはESCMSからのHubsrev接続テストメッセージです。このメッセージが受信ボックスに届いていれば、連携は正常に動作しています。",
        sourceSystem: "ESCMS",
        sourceType: "form",
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (response.ok) {
      const result = await response.json().catch(() => ({}));
      return { success: true, message: `接続成功（受信番号: ${result.inboxNo || "-"}）` };
    } else {
      const errorBody = await response.text().catch(() => "");
      return { success: false, message: `接続失敗: ${response.status} ${response.statusText} ${errorBody}`.trim() };
    }
  } catch (error: any) {
    return { success: false, message: `接続エラー: ${error.message}` };
  }
}
