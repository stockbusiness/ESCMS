import { Router } from "express";
import { requireAuth, requireSystemAdmin } from "../middleware";
import {
  getCurrentTriggerInfo,
  checkGlobalTriggers,
  getActiveOrgCount,
} from "../services/global-trigger-engine";
import { storage } from "../storage";

const router = Router();

router.get("/global-triggers/current", requireAuth, async (_req, res) => {
  try {
    const info = await getCurrentTriggerInfo();
    res.json(info);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/global-triggers", requireAuth, async (_req, res) => {
  try {
    const triggers = await storage.getGlobalTriggers();
    const activeOrgCount = await getActiveOrgCount();
    res.json({ triggers, activeOrgCount });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/admin/global-triggers/check", requireAuth, requireSystemAdmin, async (_req, res) => {
  try {
    const result = await checkGlobalTriggers("admin");
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/admin/global-stats", requireAuth, requireSystemAdmin, async (_req, res) => {
  try {
    const activeOrgCount = await getActiveOrgCount();
    const triggers = await storage.getGlobalTriggers();
    res.json({ activeOrgCount, triggers });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
