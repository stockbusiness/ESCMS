import { Router } from "express";
import { storage } from "../storage";
import { requireAuth, requireOrgAdmin, getUserOrgId } from "../middleware";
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

router.post("/automation-rules", requireAuth, requireOrgAdmin, async (req, res) => {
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

router.patch("/automation-rules/:id", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const updated = await storage.updateAutomationRule(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: "ルールが見つかりません" });
    res.json(updated);
  } catch (error) {
    res.status(400).json({ error: "ルールの更新に失敗しました" });
  }
});

router.delete("/automation-rules/:id", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const deleted = await storage.deleteAutomationRule(req.params.id);
    if (!deleted) return res.status(404).json({ error: "ルールが見つかりません" });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "ルールの削除に失敗しました" });
  }
});

router.patch("/automation-rules/:id/toggle", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const { isActive } = req.body;
    const updated = await storage.toggleAutomationRule(req.params.id, isActive);
    if (!updated) return res.status(404).json({ error: "ルールが見つかりません" });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: "ルールの切替に失敗しました" });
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
    const template = await storage.getEmailTemplate(req.params.id);
    if (!template) return res.status(404).json({ error: "テンプレートが見つかりません" });
    res.json(template);
  } catch (error) {
    res.status(500).json({ error: "テンプレート情報の取得に失敗しました" });
  }
});

router.post("/email-templates", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const validated = insertEmailTemplateSchema.parse(req.body);
    const template = await storage.createEmailTemplate(validated);
    res.status(201).json(template);
  } catch (error) {
    console.error("Failed to create email template:", error);
    res.status(400).json({ error: "テンプレートの作成に失敗しました" });
  }
});

router.patch("/email-templates/:id", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const updated = await storage.updateEmailTemplate(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: "テンプレートが見つかりません" });
    res.json(updated);
  } catch (error) {
    res.status(400).json({ error: "テンプレートの更新に失敗しました" });
  }
});

router.delete("/email-templates/:id", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const deleted = await storage.deleteEmailTemplate(req.params.id);
    if (!deleted) return res.status(404).json({ error: "テンプレートが見つかりません" });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "テンプレートの削除に失敗しました" });
  }
});

export default router;
