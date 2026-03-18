import { Router } from "express";
import { z } from "zod";
import { storage } from "../storage";
import { requireAuth, requireOrgAdmin } from "../middleware";
import { sendCommitRevEvent } from "../lib/commitrev-helper";

const router = Router();

const VALID_STATUSES = ["unread", "read", "replied", "contacted", "in_progress", "closed", "contracted"] as const;

// ─────────────────────────────────────────────
// LP問い合わせ管理（認証あり）
// ─────────────────────────────────────────────

/**
 * GET /api/lp/inquiries
 * クエリ: type, status
 */
router.get("/lp/inquiries", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const type = req.query.type as string | undefined;
    const status = req.query.status as string | undefined;
    const list = await storage.getInquiries({ type, status });
    res.json(list.map(row => ({
      ...row,
      replyCount: row.replyCount ?? 0,
      repliedAt: row.repliedAt ?? null,
    })));
  } catch (error) {
    console.error("Failed to list lp/inquiries:", error);
    res.status(500).json({ error: "問い合わせ一覧の取得に失敗しました" });
  }
});

/**
 * PATCH /api/lp/inquiries/:id/status
 */
router.patch("/lp/inquiries/:id/status", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!status || !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: `無効なステータスです。有効値: ${VALID_STATUSES.join(", ")}` });
    }
    const inquiry = await storage.updateInquiryStatus(req.params.id, status);
    if (!inquiry) return res.status(404).json({ error: "問い合わせが見つかりません" });

    if (status === "contracted") {
      sendCommitRevEvent("contract_signed", `inquiry_contract_${inquiry.id}`, {
        inquiry_id: inquiry.id,
        company_name: inquiry.companyName || null,
        email: inquiry.email,
        contact_name: inquiry.contactName,
        contracted_at: new Date().toISOString(),
      }, { checkEnabledEvents: true }).catch(() => {});
    }

    res.json(inquiry);
  } catch (error) {
    console.error("Failed to update inquiry status:", error);
    res.status(500).json({ error: "ステータス更新に失敗しました" });
  }
});

/**
 * POST /api/lp/inquiries/:id/reply
 * 返信メールを送信し、replied_at / reply_count / status を更新する
 */
router.post("/lp/inquiries/:id/reply", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const inquiry = await storage.getInquiry(req.params.id);
    if (!inquiry) return res.status(404).json({ error: "問い合わせが見つかりません" });

    const schema = z.object({
      subject: z.string().min(1),
      body: z.string().min(1),
    });
    const { subject, body } = schema.parse(req.body);

    const bodyHtml = body.replace(/\n/g, "<br>");

    const { EmailService } = await import("../services/email-service");
    const result = await EmailService.sendSystemEmail(inquiry.email, subject, bodyHtml);

    if (!result.success && result.reason !== "no_smtp") {
      return res.status(502).json({ error: `メール送信に失敗しました: ${result.reason}` });
    }

    const updated = await storage.replyInquiry(inquiry.id, { repliedAt: new Date() });
    res.json({ success: true, inquiry: updated, smtpSkipped: result.reason === "no_smtp" });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "入力内容に不備があります", details: error.errors });
    }
    console.error("Failed to send reply:", error);
    res.status(500).json({ error: "返信の送信に失敗しました" });
  }
});

// ─────────────────────────────────────────────
// IMAP受信設定（管理者）
// ─────────────────────────────────────────────

const imapSchema = z.object({
  enabled: z.boolean().optional(),
  host: z.string().optional(),
  port: z.number().int().min(1).max(65535).optional(),
  secure: z.boolean().optional(),
  username: z.string().optional(),
  password: z.string().optional(),
  folder: z.string().optional(),
  pollIntervalMinutes: z.number().int().min(1).max(60).optional(),
});

router.get("/admin/imap-settings", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const setting = await storage.getImapSetting(orgId);
    if (!setting) {
      return res.json({
        enabled: false, host: "", port: 993, secure: true,
        username: "", folder: "INBOX", pollIntervalMinutes: 5,
      });
    }
    res.json({ ...setting, password: setting.password ? "••••••••" : "" });
  } catch (error) {
    console.error("Failed to get imap settings:", error);
    res.status(500).json({ error: "IMAP設定の取得に失敗しました" });
  }
});

router.put("/admin/imap-settings", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const data = imapSchema.parse(req.body);

    const existing = await storage.getImapSetting(orgId);
    const passwordToSave = data.password || (existing?.password ?? "");

    const saved = await storage.upsertImapSetting(orgId, {
      ...data,
      password: passwordToSave,
    });
    res.json({ ...saved, password: saved.password ? "••••••••" : "" });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "入力内容に不備があります", details: error.errors });
    }
    console.error("Failed to save imap settings:", error);
    res.status(500).json({ error: "IMAP設定の保存に失敗しました" });
  }
});

router.post("/admin/imap-settings/test", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const setting = await storage.getImapSetting(orgId);
    if (!setting || !setting.host || !setting.username || !setting.password) {
      return res.status(400).json({ error: "IMAP設定が未完了です" });
    }

    let ImapFlow: any;
    try {
      ImapFlow = (await import("imapflow")).ImapFlow;
    } catch {
      return res.status(500).json({ error: "IMAP接続ライブラリが利用できません" });
    }

    const client = new ImapFlow({
      host: setting.host,
      port: setting.port,
      secure: setting.secure,
      auth: { user: setting.username, pass: setting.password },
      logger: false,
    });

    try {
      await client.connect();
      await client.logout();
      res.json({ success: true, message: "IMAP接続テスト成功" });
    } catch (err: any) {
      res.status(400).json({ error: `接続失敗: ${err.message}` });
    }
  } catch (error: any) {
    console.error("IMAP test error:", error);
    res.status(500).json({ error: "IMAP接続テストに失敗しました" });
  }
});

// ─────────────────────────────────────────────
// 受信Webhookソース（管理者）
// ─────────────────────────────────────────────

const webhookSourceSchema = z.object({
  name: z.string().min(1),
  enabled: z.boolean().optional(),
  nameField: z.string().optional(),
  emailField: z.string().optional(),
  companyField: z.string().optional(),
  phoneField: z.string().optional(),
  messageField: z.string().optional(),
});

async function getOrgId(req: any): Promise<string | null> {
  const user = req.user as any;
  const memberships = await storage.getMembershipsByUser(user.id);
  return memberships[0]?.organizationId ?? null;
}

router.get("/admin/inbound-webhooks", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const orgId = await getOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });
    const list = await storage.getInboundWebhookSources(orgId);
    const baseUrl = `${req.protocol}://${req.get("host")}`;
    res.json(list.map(w => ({ ...w, webhookUrl: `${baseUrl}/api/public/webhook/${w.sourceKey}` })));
  } catch (error) {
    console.error("Failed to list inbound webhooks:", error);
    res.status(500).json({ error: "Webhookソース一覧の取得に失敗しました" });
  }
});

router.post("/admin/inbound-webhooks", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const orgId = await getOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });
    const data = webhookSourceSchema.parse(req.body);
    const created = await storage.createInboundWebhookSource(orgId, data);
    const baseUrl = `${req.protocol}://${req.get("host")}`;
    res.status(201).json({ ...created, webhookUrl: `${baseUrl}/api/public/webhook/${created.sourceKey}` });
  } catch (error: any) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: "入力内容に不備があります", details: error.errors });
    console.error("Failed to create inbound webhook:", error);
    res.status(500).json({ error: "Webhookソースの作成に失敗しました" });
  }
});

router.put("/admin/inbound-webhooks/:id", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const orgId = await getOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });
    const data = webhookSourceSchema.partial().parse(req.body);
    const updated = await storage.updateInboundWebhookSource(Number(req.params.id), data);
    if (!updated) return res.status(404).json({ error: "Webhookソースが見つかりません" });
    res.json(updated);
  } catch (error: any) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: "入力内容に不備があります", details: error.errors });
    console.error("Failed to update inbound webhook:", error);
    res.status(500).json({ error: "Webhookソースの更新に失敗しました" });
  }
});

router.delete("/admin/inbound-webhooks/:id", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    await storage.deleteInboundWebhookSource(Number(req.params.id));
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to delete inbound webhook:", error);
    res.status(500).json({ error: "Webhookソースの削除に失敗しました" });
  }
});

// ─────────────────────────────────────────────
// 公開Webhook受信エンドポイント（認証不要）
// POST /api/public/webhook/:sourceKey
// ─────────────────────────────────────────────

router.post("/public/webhook/:sourceKey", async (req, res) => {
  try {
    const source = await storage.getInboundWebhookSourceByKey(req.params.sourceKey);
    if (!source || !source.enabled) {
      return res.status(404).json({ error: "Webhookソースが見つかりません" });
    }

    const body = req.body || {};
    const get = (field?: string | null) => (field ? (body[field] ?? undefined) : undefined);

    const contactName = String(get(source.nameField) ?? body.name ?? body.contact_name ?? "不明");
    const email = String(get(source.emailField) ?? body.email ?? "");
    const companyName = String(get(source.companyField) ?? body.company ?? "");
    const phone = String(get(source.phoneField) ?? body.phone ?? "");
    const message = String(get(source.messageField) ?? body.message ?? JSON.stringify(body));

    if (!email) return res.status(400).json({ error: "emailフィールドが見つかりません" });

    await storage.createInquiry({
      type: "webhook_inbound",
      contactName,
      email,
      companyName,
      phone: phone || undefined,
      message,
      source: source.name,
    } as any);

    await storage.incrementWebhookReceived(source.id);
    res.json({ success: true });
  } catch (error) {
    console.error("Webhook receive error:", error);
    res.status(500).json({ error: "Webhook受信処理に失敗しました" });
  }
});

// ─────────────────────────────────────────────
// 公開API（認証不要）
// ─────────────────────────────────────────────

/**
 * GET /api/public/plans
 */
router.get("/public/plans", async (_req, res) => {
  res.json([
    {
      id: "free",
      name: "Freeプラン",
      price: 0,
      currency: "JPY",
      interval: null,
      features: ["EC連携・受注管理", "店舗接続数無制限", "在庫管理", "基本分析"],
    },
    {
      id: "standard",
      name: "Standardプラン",
      price: 9800,
      currency: "JPY",
      interval: "month",
      features: ["Freeの全機能", "利益分析", "顧客LTV分析", "異常検知エンジン", "自動化ルール"],
    },
    {
      id: "pro",
      name: "Proプラン",
      price: 29800,
      currency: "JPY",
      interval: "month",
      features: ["Standardの全機能", "AI分析（GPT-4o）", "EC判断OS", "在庫最適化提案", "自動レポート生成"],
    },
  ]);
});

/**
 * GET /api/public/commercial-transactions
 * 特定商取引法に基づく表記（/api/tokusho と同内容）
 */
router.get("/public/commercial-transactions", async (_req, res) => {
  try {
    const setting = await storage.getSystemSetting("tokusho_data");
    if (!setting?.value) return res.json({});
    try {
      return res.json(JSON.parse(setting.value));
    } catch {
      return res.json({});
    }
  } catch (error) {
    console.error("Failed to get commercial-transactions:", error);
    res.status(500).json({ error: "データの取得に失敗しました" });
  }
});

/**
 * GET /api/public/founder-slots
 * Founderスロット残数
 */
router.get("/public/founder-slots", async (_req, res) => {
  try {
    const totalSetting = await storage.getSystemSetting("founder_slots_total");
    const total = totalSetting?.value ? parseInt(totalSetting.value) : 30;
    const apps = await storage.getApplications({ status: "applied" });
    const contracted = await storage.getApplications({ status: "contracted" });
    const used = apps.length + contracted.length;
    const remaining = Math.max(0, total - used);
    res.json({ total, used, remaining, available: remaining > 0 });
  } catch (error) {
    console.error("Failed to get founder slots:", error);
    res.status(500).json({ error: "スロット情報の取得に失敗しました" });
  }
});

/**
 * POST /api/public/founder-apply
 * Founder申し込み（/api/apply と同等）
 */
router.post("/public/founder-apply", async (req, res) => {
  try {
    const schema = z.object({
      companyName: z.string().min(1),
      contactName: z.string().min(1),
      email: z.string().email(),
      phone: z.string().optional(),
      platforms: z.array(z.string()).optional(),
      monthlyOrderVolume: z.string().optional(),
      message: z.string().optional(),
    });
    const data = schema.parse(req.body);
    const application = await storage.createApplication({ ...data, inquiryType: "founder" } as any);
    res.status(201).json(application);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "入力内容に不備があります", details: error.errors });
    }
    console.error("Failed to create founder application:", error);
    res.status(500).json({ error: "申し込みの送信に失敗しました" });
  }
});

export default router;
