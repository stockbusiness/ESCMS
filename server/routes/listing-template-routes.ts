import { Router, Request, Response } from "express";
import { requireAuth, getUserOrgId } from "../middleware";
import { storage } from "../storage";
import { insertListingTemplateSchema } from "@shared/schema";

const router = Router();

router.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織が見つかりません" });
    const templates = await storage.getListingTemplates(orgId);
    res.json(templates);
  } catch (error) {
    console.error("Failed to get listing templates:", error);
    res.status(500).json({ error: "テンプレート一覧の取得に失敗しました" });
  }
});

router.get("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const template = await storage.getListingTemplate(req.params.id);
    if (!template) return res.status(404).json({ error: "テンプレートが見つかりません" });
    const orgId = await getUserOrgId(req);
    if (template.organizationId !== orgId) return res.status(403).json({ error: "アクセス権がありません" });
    res.json(template);
  } catch (error) {
    console.error("Failed to get listing template:", error);
    res.status(500).json({ error: "テンプレートの取得に失敗しました" });
  }
});

router.post("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織が見つかりません" });
    const parsed = insertListingTemplateSchema.safeParse({ ...req.body, organizationId: orgId });
    if (!parsed.success) return res.status(400).json({ error: "入力が不正です", details: parsed.error.errors });
    const template = await storage.createListingTemplate(parsed.data);
    res.status(201).json(template);
  } catch (error) {
    console.error("Failed to create listing template:", error);
    res.status(500).json({ error: "テンプレートの作成に失敗しました" });
  }
});

router.put("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織が見つかりません" });
    const existing = await storage.getListingTemplate(req.params.id);
    if (!existing) return res.status(404).json({ error: "テンプレートが見つかりません" });
    if (existing.organizationId !== orgId) return res.status(403).json({ error: "アクセス権がありません" });
    const template = await storage.updateListingTemplate(req.params.id, req.body);
    res.json(template);
  } catch (error) {
    console.error("Failed to update listing template:", error);
    res.status(500).json({ error: "テンプレートの更新に失敗しました" });
  }
});

router.delete("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織が見つかりません" });
    const existing = await storage.getListingTemplate(req.params.id);
    if (!existing) return res.status(404).json({ error: "テンプレートが見つかりません" });
    if (existing.organizationId !== orgId) return res.status(403).json({ error: "アクセス権がありません" });
    await storage.deleteListingTemplate(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to delete listing template:", error);
    res.status(500).json({ error: "テンプレートの削除に失敗しました" });
  }
});

router.post("/:id/preview", requireAuth, async (req: Request, res: Response) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織が見つかりません" });
    const template = await storage.getListingTemplate(req.params.id);
    if (!template) return res.status(404).json({ error: "テンプレートが見つかりません" });
    if (template.organizationId !== orgId) return res.status(403).json({ error: "アクセス権がありません" });

    const sampleData: Record<string, string> = req.body.variables || {};
    let rendered = template.htmlTemplate;
    const vars = (template.variables as string[]) || [];
    for (const v of vars) {
      const placeholder = `{{${v}}}`;
      rendered = rendered.split(placeholder).join(sampleData[v] ?? `[${v}]`);
    }
    res.json({ html: rendered, variables: vars });
  } catch (error) {
    console.error("Failed to preview listing template:", error);
    res.status(500).json({ error: "テンプレートのプレビューに失敗しました" });
  }
});

export default router;
