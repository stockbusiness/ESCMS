import { Router } from "express";
import { storage } from "../storage";
import { requireAuth, getUserOrgId } from "../middleware";
import { insertAutomationRuleSchema, insertEmailTemplateSchema } from "@shared/schema";

const router = Router();

// Automation Rules
router.get("/automation-rules", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const rules = await storage.getAutomationRules(orgId);
    res.json(rules);
  } catch (error) {
    console.error("Failed to get automation rules:", error);
    res.status(500).json({ error: "ルール情報の取得に失敗しました" });
  }
});

router.get("/automation-rules/:id", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const rule = await storage.getAutomationRule(req.params.id);
    if (!rule) return res.status(404).json({ error: "ルールが見つかりません" });
    if (orgId && rule.organizationId !== orgId) {
      return res.status(404).json({ error: "ルールが見つかりません" });
    }
    res.json(rule);
  } catch (error) {
    res.status(500).json({ error: "ルール情報の取得に失敗しました" });
  }
});

router.post("/automation-rules", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(403).json({ error: "組織に所属していません" });
    }
    const validated = insertAutomationRuleSchema.parse(req.body);
    (validated as any).organizationId = orgId;
    const rule = await storage.createAutomationRule(validated);
    res.status(201).json(rule);
  } catch (error) {
    console.error("Failed to create automation rule:", error);
    res.status(400).json({ error: "ルールの作成に失敗しました" });
  }
});

router.patch("/automation-rules/:id", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const rule = await storage.getAutomationRule(req.params.id);
    if (!rule) return res.status(404).json({ error: "ルールが見つかりません" });
    if (orgId && rule.organizationId !== orgId) return res.status(404).json({ error: "ルールが見つかりません" });
    const updated = await storage.updateAutomationRule(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: "ルールが見つかりません" });
    res.json(updated);
  } catch (error) {
    res.status(400).json({ error: "ルールの更新に失敗しました" });
  }
});

router.delete("/automation-rules/:id", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const rule = await storage.getAutomationRule(req.params.id);
    if (!rule) return res.status(404).json({ error: "ルールが見つかりません" });
    if (orgId && rule.organizationId !== orgId) return res.status(404).json({ error: "ルールが見つかりません" });
    const deleted = await storage.deleteAutomationRule(req.params.id);
    if (!deleted) return res.status(404).json({ error: "ルールが見つかりません" });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "ルールの削除に失敗しました" });
  }
});

router.patch("/automation-rules/:id/toggle", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const rule = await storage.getAutomationRule(req.params.id);
    if (!rule) return res.status(404).json({ error: "ルールが見つかりません" });
    if (orgId && rule.organizationId !== orgId) return res.status(404).json({ error: "ルールが見つかりません" });
    const { isActive } = req.body;
    const updated = await storage.toggleAutomationRule(req.params.id, isActive);
    if (!updated) return res.status(404).json({ error: "ルールが見つかりません" });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: "ルールの切替に失敗しました" });
  }
});

router.post("/automation-rules/:id/dry-run", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const rule = await storage.getAutomationRule(req.params.id);
    if (!rule) return res.status(404).json({ error: "ルールが見つかりません" });
    if (orgId && rule.organizationId !== orgId) {
      return res.status(404).json({ error: "ルールが見つかりません" });
    }

    const orders = await storage.getOrders({ organizationId: orgId, limit: 100 });
    const conditions = (rule.conditions as any[]) ?? [];
    const actions = (rule.actions as any[]) ?? [];

    const matchedOrders: { id: string; externalOrderId: string; platform: string; totalAmount: string; status: string }[] = [];

    for (const order of orders.orders) {
      let matched = conditions.length === 0;
      if (!matched) {
        matched = conditions.every((cond: any) => {
          const field = cond.field;
          let fieldValue: string | number | null = null;
          switch (field) {
            case "platform": fieldValue = order.platform; break;
            case "status": fieldValue = order.status; break;
            case "totalAmount": case "amount": fieldValue = Number(order.totalAmount); break;
            case "currency": fieldValue = order.currency; break;
            case "customerName": fieldValue = order.customerName; break;
            case "customerEmail": fieldValue = order.customerEmail; break;
            default: fieldValue = null;
          }
          if (fieldValue === null || fieldValue === undefined) return false;
          switch (cond.operator) {
            case "equals": return String(fieldValue).toLowerCase() === String(cond.value).toLowerCase();
            case "not_equals": return String(fieldValue).toLowerCase() !== String(cond.value).toLowerCase();
            case "contains": return String(fieldValue).toLowerCase().includes(String(cond.value).toLowerCase());
            case "greater_than": return Number(fieldValue) > Number(cond.value);
            case "less_than": return Number(fieldValue) < Number(cond.value);
            case "greater_equal": return Number(fieldValue) >= Number(cond.value);
            case "less_equal": return Number(fieldValue) <= Number(cond.value);
            default: return false;
          }
        });
      }
      if (matched) {
        matchedOrders.push({
          id: order.id,
          externalOrderId: order.externalOrderId,
          platform: order.platform,
          totalAmount: order.totalAmount,
          status: order.status,
        });
      }
    }

    const plannedActions = actions.map((action: any) => {
      switch (action.type) {
        case "change_status": return `ステータスを「${action.value}」に変更`;
        case "add_note": return `メモを追加: "${action.value}"`;
        case "add_tag": return `タグを追加: "${action.value}"`;
        case "send_email": return `メールを送信 (テンプレート: ${action.value})`;
        case "warehouse_ship": return `倉庫に出荷指示を送信`;
        case "notify_webhook": return `Webhookを発火`;
        default: return `アクション: ${action.type}`;
      }
    });

    res.json({
      matched: matchedOrders.length,
      total: orders.total,
      matchedOrders: matchedOrders.slice(0, 10),
      plannedActions,
      ruleName: rule.name,
    });
  } catch (error) {
    console.error("Dry-run failed:", error);
    res.status(500).json({ error: "ドライラン実行に失敗しました" });
  }
});

// Email Templates
router.get("/email-templates", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const templates = await storage.getEmailTemplates(orgId);
    res.json(templates);
  } catch (error) {
    console.error("Failed to get email templates:", error);
    res.status(500).json({ error: "テンプレート情報の取得に失敗しました" });
  }
});

router.get("/email-templates/:id", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const template = await storage.getEmailTemplate(req.params.id);
    if (!template || (orgId && template.organizationId !== orgId)) {
      return res.status(404).json({ error: "テンプレートが見つかりません" });
    }
    res.json(template);
  } catch (error) {
    res.status(500).json({ error: "テンプレート情報の取得に失敗しました" });
  }
});

router.post("/email-templates", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });
    const validated = insertEmailTemplateSchema.parse({ ...req.body, organizationId: orgId });
    const template = await storage.createEmailTemplate(validated);
    res.status(201).json(template);
  } catch (error) {
    console.error("Failed to create email template:", error);
    res.status(400).json({ error: "テンプレートの作成に失敗しました" });
  }
});

router.patch("/email-templates/:id", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const existing = await storage.getEmailTemplate(req.params.id);
    if (!existing || (orgId && existing.organizationId !== orgId)) {
      return res.status(404).json({ error: "テンプレートが見つかりません" });
    }
    const updated = await storage.updateEmailTemplate(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: "テンプレートが見つかりません" });
    res.json(updated);
  } catch (error) {
    res.status(400).json({ error: "テンプレートの更新に失敗しました" });
  }
});

router.delete("/email-templates/:id", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const existing = await storage.getEmailTemplate(req.params.id);
    if (!existing || (orgId && existing.organizationId !== orgId)) {
      return res.status(404).json({ error: "テンプレートが見つかりません" });
    }
    const deleted = await storage.deleteEmailTemplate(req.params.id);
    if (!deleted) return res.status(404).json({ error: "テンプレートが見つかりません" });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "テンプレートの削除に失敗しました" });
  }
});

export default router;
