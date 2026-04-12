import { Router } from "express";
import { storage } from "../storage";
import { getUserOrgId, requireAuth } from "../middleware";
import { encryptToken, decryptToken } from "../encryption";
import { sendEvent, sendTrack, testConnection, getDecryptedConfig, testWebhookConnection, retryWebhookFromLog, sendPlanConversionEvent } from "../services/commitrev-service";

const router = Router();
router.use(requireAuth);

router.get("/commitrev/config", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });

    const config = await storage.getCommitrevConfig(orgId);
    if (!config) {
      return res.json({ configured: false });
    }

    res.json({
      configured: true,
      endpointUrl: config.endpointUrl,
      tenantId: config.tenantId,
      isActive: config.isActive,
      hasHmacSecret: !!config.hmacSecret,
      enabledEvents: config.enabledEvents || ["order.completed", "order.refunded"],
      upsellProductCode: config.upsellProductCode || "",
      updatedAt: config.updatedAt,
    });
  } catch (error) {
    console.error("Failed to get CommitRev config:", error);
    res.status(500).json({ error: "CommitRev設定の取得に失敗しました" });
  }
});

router.put("/commitrev/config", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });

    const { endpointUrl, tenantId, hmacSecret, isActive, enabledEvents, upsellProductCode } = req.body;

    if (!tenantId) {
      return res.status(400).json({ error: "テナントIDは必須です" });
    }
    if (!endpointUrl) {
      return res.status(400).json({ error: "エンドポイントURLは必須です" });
    }

    const existing = await storage.getCommitrevConfig(orgId);

    if (!existing && !hmacSecret) {
      return res.status(400).json({ error: "初回設定時はHMAC秘密鍵が必須です" });
    }

    const encryptedSecret = hmacSecret
      ? encryptToken(hmacSecret) as string
      : existing!.hmacSecret;

    const configData: any = {
      organizationId: orgId,
      endpointUrl: endpointUrl.trim(),
      tenantId: tenantId.toString().trim(),
      hmacSecret: encryptedSecret,
      isActive: isActive !== false,
      upsellProductCode: upsellProductCode?.trim() || null,
    };
    if (Array.isArray(enabledEvents)) {
      configData.enabledEvents = enabledEvents;
    }
    const config = await storage.upsertCommitrevConfig(configData);

    res.json({
      success: true,
      configured: true,
      endpointUrl: config.endpointUrl,
      tenantId: config.tenantId,
      isActive: config.isActive,
      hasHmacSecret: true,
      upsellProductCode: config.upsellProductCode || "",
      updatedAt: config.updatedAt,
    });
  } catch (error) {
    console.error("Failed to update CommitRev config:", error);
    res.status(500).json({ error: "CommitRev設定の更新に失敗しました" });
  }
});

router.delete("/commitrev/config", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });

    await storage.deleteCommitrevConfig(orgId);
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to delete CommitRev config:", error);
    res.status(500).json({ error: "CommitRev設定の削除に失敗しました" });
  }
});

router.post("/commitrev/test", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });

    const result = await testConnection(orgId);
    res.json(result);
  } catch (error) {
    console.error("Failed to test CommitRev connection:", error);
    res.status(500).json({ error: "CommitRev接続テストに失敗しました" });
  }
});

router.get("/commitrev/logs", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });

    const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);
    const logs = await storage.getCommitrevEventLogs(orgId, limit);
    res.json(logs);
  } catch (error) {
    console.error("Failed to get CommitRev logs:", error);
    res.status(500).json({ error: "CommitRevログの取得に失敗しました" });
  }
});

router.post("/commitrev/send-event", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });

    const { event_type, idempotency_key, event_time, product_code, payload } = req.body;
    if (!event_type || !idempotency_key) {
      return res.status(400).json({ error: "event_typeとidempotency_keyは必須です" });
    }

    const result = await sendEvent(orgId, {
      event_type,
      idempotency_key,
      event_time: event_time || new Date().toISOString(),
      product_code,
      payload,
    });

    res.json(result);
  } catch (error) {
    console.error("Failed to send CommitRev event:", error);
    res.status(500).json({ error: "CommitRevイベント送信に失敗しました" });
  }
});

router.post("/commitrev/test-webhook", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });

    const result = await testWebhookConnection(orgId);
    res.json(result);
  } catch (error) {
    console.error("Failed to test CommitRev webhook:", error);
    res.status(500).json({ error: "CommitRev Webhookテスト送信に失敗しました" });
  }
});

router.post("/commitrev/retry/:logId", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });

    const { logId } = req.params;
    const result = await retryWebhookFromLog(orgId, logId);
    res.json(result);
  } catch (error) {
    console.error("Failed to retry CommitRev webhook:", error);
    res.status(500).json({ error: "CommitRev Webhook再送に失敗しました" });
  }
});

router.post("/commitrev/track", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });

    const { token, landing_url } = req.body;
    if (!token) {
      return res.status(400).json({ error: "tokenは必須です" });
    }

    const config = await getDecryptedConfig(orgId);
    const result = await sendTrack(orgId, {
      token,
      tenant_id: config ? parseInt(config.tenantId) : undefined,
      landing_url,
    });

    res.json(result);
  } catch (error) {
    console.error("Failed to send CommitRev track:", error);
    res.status(500).json({ error: "CommitRevトラッキング送信に失敗しました" });
  }
});

// ─── キャンペーン管理 ───────────────────────────────────────────────

router.get("/commitrev/campaigns", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });
    const campaigns = await storage.getCommitrevCampaignsByOrg(orgId);
    res.json(campaigns);
  } catch (error) {
    console.error("Failed to get campaigns:", error);
    res.status(500).json({ error: "キャンペーンの取得に失敗しました" });
  }
});

router.post("/commitrev/campaigns", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });

    const config = await storage.getCommitrevConfig(orgId);
    if (!config) return res.status(400).json({ error: "CommitRev設定が見つかりません。先に基本設定を行ってください" });

    const { name, productCode, enabledEvents, isActive } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: "キャンペーン名は必須です" });
    if (!productCode?.trim()) return res.status(400).json({ error: "プロダクトコードは必須です" });
    if (!Array.isArray(enabledEvents)) return res.status(400).json({ error: "イベントリストが不正です" });

    const campaign = await storage.createCommitrevCampaign({
      configId: config.id,
      name: name.trim(),
      productCode: productCode.trim(),
      enabledEvents,
      isActive: isActive !== false,
    });
    res.status(201).json(campaign);
  } catch (error) {
    console.error("Failed to create campaign:", error);
    res.status(500).json({ error: "キャンペーンの作成に失敗しました" });
  }
});

router.put("/commitrev/campaigns/:id", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });

    const config = await storage.getCommitrevConfig(orgId);
    if (!config) return res.status(400).json({ error: "CommitRev設定が見つかりません" });

    const { name, productCode, enabledEvents, isActive } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: "キャンペーン名は必須です" });
    if (!productCode?.trim()) return res.status(400).json({ error: "プロダクトコードは必須です" });
    if (!Array.isArray(enabledEvents)) return res.status(400).json({ error: "イベントリストが不正です" });

    const campaign = await storage.updateCommitrevCampaign(req.params.id, {
      configId: config.id,
      name: name.trim(),
      productCode: productCode.trim(),
      enabledEvents,
      isActive: isActive !== false,
    });
    if (!campaign) return res.status(404).json({ error: "キャンペーンが見つかりません" });
    res.json(campaign);
  } catch (error) {
    console.error("Failed to update campaign:", error);
    res.status(500).json({ error: "キャンペーンの更新に失敗しました" });
  }
});

router.delete("/commitrev/campaigns/:id", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });
    await storage.deleteCommitrevCampaign(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to delete campaign:", error);
    res.status(500).json({ error: "キャンペーンの削除に失敗しました" });
  }
});

export default router;
