import { Router } from "express";
import { storage } from "../storage";
import { getUserOrgId, requireAuth } from "../middleware";
import { insertPriceRuleSchema } from "@shared/schema";
import { executePriceRule, simulatePriceRule } from "../services/price-rule-service";

const router = Router();
router.use(requireAuth);

router.get("/price-rules", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "Unauthorized" });
    const rules = await storage.getPriceRules(orgId);
    res.json(rules);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/price-rules/:id", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "Unauthorized" });
    const rule = await storage.getPriceRule(req.params.id);
    if (!rule || rule.organizationId !== orgId) return res.status(404).json({ error: "Price rule not found" });
    res.json(rule);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/price-rules", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "Unauthorized" });
    const parsed = insertPriceRuleSchema.parse({ ...req.body, organizationId: orgId });
    const rule = await storage.createPriceRule(parsed);
    res.status(201).json(rule);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put("/price-rules/:id", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "Unauthorized" });
    const existing = await storage.getPriceRule(req.params.id);
    if (!existing || existing.organizationId !== orgId) return res.status(404).json({ error: "Price rule not found" });
    const updated = await storage.updatePriceRule(req.params.id, req.body);
    res.json(updated);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete("/price-rules/:id", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "Unauthorized" });
    const existing = await storage.getPriceRule(req.params.id);
    if (!existing || existing.organizationId !== orgId) return res.status(404).json({ error: "Price rule not found" });
    const deleted = await storage.deletePriceRule(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Price rule not found" });
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/price-rules/:id/execute", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "Unauthorized" });
    const existing = await storage.getPriceRule(req.params.id);
    if (!existing || existing.organizationId !== orgId) return res.status(404).json({ error: "Price rule not found" });
    const results = await executePriceRule(req.params.id);
    res.json({ results, count: results.length });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.post("/price-rules/simulate", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "Unauthorized" });
    const { ruleType, ruleValue, minPrice, maxPrice } = req.body;
    const results = await simulatePriceRule({
      ruleType,
      ruleValue: Number(ruleValue),
      minPrice: minPrice != null ? Number(minPrice) : null,
      maxPrice: maxPrice != null ? Number(maxPrice) : null,
      organizationId: orgId,
    });
    res.json({ results, count: results.length });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get("/price-rules/:id/logs", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "Unauthorized" });
    const existing = await storage.getPriceRule(req.params.id);
    if (!existing || existing.organizationId !== orgId) return res.status(404).json({ error: "Price rule not found" });
    const limit = req.query.limit ? Number(req.query.limit) : 50;
    const logs = await storage.getPriceRuleLogs(req.params.id, limit);
    res.json(logs);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.patch("/price-rules/:id/toggle", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "Unauthorized" });
    const existing = await storage.getPriceRule(req.params.id);
    if (!existing || existing.organizationId !== orgId) return res.status(404).json({ error: "Price rule not found" });
    const updated = await storage.updatePriceRule(req.params.id, { isActive: !existing.isActive } as any);
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
