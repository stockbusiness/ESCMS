import { storage } from "../storage";
import { decryptToken } from "../encryption";

interface HubsrevInquiryPayload {
  senderName: string;
  senderEmail: string;
  senderCompany?: string;
  subject: string;
  bodyText: string;
  bodyHtml?: string;
  sourceSystem?: string;
  sourceType?: "form" | "email" | "ticket_reply";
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

export async function forwardInquiryToHubsrev(inquiry: {
  name: string;
  email: string;
  company?: string;
  subject: string;
  message: string;
}): Promise<void> {
  forwardToHubsrev({
    senderName: inquiry.name,
    senderEmail: inquiry.email,
    senderCompany: inquiry.company,
    subject: inquiry.subject,
    bodyText: inquiry.message,
    sourceSystem: "ESCMS",
    sourceType: "form",
  });
}

export async function forwardTicketCreatedToHubsrev(ticket: {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
}, user: { firstName?: string | null; lastName?: string | null; email?: string | null }, orgName?: string): Promise<void> {
  const senderName = [user.lastName, user.firstName].filter(Boolean).join(" ") || "不明";
  const senderEmail = user.email || "unknown@escms.local";

  const priorityLabel: Record<string, string> = { low: "低", normal: "通常", high: "高", urgent: "緊急" };
  const categoryLabel: Record<string, string> = { general: "一般", ec_integration: "EC連携", analytics: "分析", billing: "請求", bug_report: "不具合報告", feature_request: "機能要望" };

  const bodyLines = [
    ticket.description,
    "",
    `カテゴリ: ${categoryLabel[ticket.category] || ticket.category}`,
    `優先度: ${priorityLabel[ticket.priority] || ticket.priority}`,
  ];
  if (orgName) bodyLines.push(`組織: ${orgName}`);
  bodyLines.push(`チケットID: ${ticket.id}`);

  forwardToHubsrev({
    senderName,
    senderEmail,
    senderCompany: orgName,
    subject: `[サポートチケット] ${ticket.title}`,
    bodyText: bodyLines.join("\n"),
    sourceSystem: "ESCMS",
    sourceType: "form",
  });
}

export async function forwardTicketReplyToHubsrev(reply: {
  message: string;
  isStaffReply: boolean;
}, ticket: { id: string; title: string }, user: { firstName?: string | null; lastName?: string | null; email?: string | null }): Promise<void> {
  if (reply.isStaffReply) {
    return;
  }

  const senderName = [user.lastName, user.firstName].filter(Boolean).join(" ") || "不明";
  const senderEmail = user.email || "unknown@escms.local";

  forwardToHubsrev({
    senderName,
    senderEmail,
    subject: `[返信] ${ticket.title}`,
    bodyText: `${reply.message}\n\n---\nチケットID: ${ticket.id}`,
    sourceSystem: "ESCMS",
    sourceType: "ticket_reply",
  });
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
      } satisfies HubsrevInquiryPayload),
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
