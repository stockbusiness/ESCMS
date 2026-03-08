import { Router } from "express";
import { storage } from "../storage";
import { requireAuth, requireSystemAdmin } from "../middleware";
import {
  checkAndUnlockFeatures,
  getFeatureProgress,
  unlockAllFeatures,
  initializeNewOrganizationFeatures,
} from "../services/feature-unlock-engine";
import { phase1FeatureKeys, phase2FeatureKeys, phase3FeatureKeys } from "@shared/schema";

const router = Router();

router.get("/feature-unlocks", requireAuth, async (req, res) => {
  try {
    const orgId = (req as any).organizationId;
    if (!orgId) return res.status(400).json({ error: "Organization not found" });

    const unlocks = await storage.getFeatureUnlocks(orgId);
    const phase3Unlocks = await storage.getPhase3Unlocks(orgId);
    const unlockedKeys = new Set(unlocks.map((u) => u.featureKey));
    const phase3UnlockedKeys = new Set(phase3Unlocks.map((u) => u.featureKey));

    const phase1Set = new Set<string>(phase1FeatureKeys as unknown as string[]);
    const result: Record<string, boolean> = {};
    for (const key of [...phase1FeatureKeys, ...phase2FeatureKeys]) {
      result[key] = phase1Set.has(key) ? true : unlockedKeys.has(key);
    }
    for (const key of phase3FeatureKeys) {
      result[key] = phase3UnlockedKeys.has(key);
    }

    res.json({ unlocks: result, details: unlocks, phase3Details: phase3Unlocks });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/feature-unlocks/progress", requireAuth, async (req, res) => {
  try {
    const orgId = (req as any).organizationId;
    if (!orgId) return res.status(400).json({ error: "Organization not found" });

    const progress = await getFeatureProgress(orgId);
    res.json(progress);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/feature-unlocks/check", requireAuth, async (req, res) => {
  try {
    const orgId = (req as any).organizationId;
    if (!orgId) return res.status(400).json({ error: "Organization not found" });

    const newlyUnlocked = await checkAndUnlockFeatures(orgId);
    res.json({ newlyUnlocked });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/admin/feature-unlocks/:orgId", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { orgId } = req.params;
    const progress = await getFeatureProgress(orgId);
    const unlocks = await storage.getFeatureUnlocks(orgId);
    const activities = await storage.getActivityTracking(orgId);
    res.json({ progress, unlocks, activities });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/admin/feature-unlocks/:orgId", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { orgId } = req.params;
    const { featureKey, action } = req.body;
    const adminUserId = (req as any).userId;

    if (!featureKey || !action) {
      return res.status(400).json({ error: "featureKey and action are required" });
    }

    if (action === "unlock") {
      const result = await storage.unlockFeature(orgId, featureKey, "admin", adminUserId);
      res.json(result);
    } else if (action === "lock") {
      await storage.lockFeature(orgId, featureKey);
      res.json({ success: true });
    } else {
      res.status(400).json({ error: "action must be 'unlock' or 'lock'" });
    }
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/admin/feature-unlocks/:orgId/unlock-all", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { orgId } = req.params;
    const adminUserId = (req as any).userId;
    await unlockAllFeatures(orgId, adminUserId);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/admin/feature-unlocks/:orgId/initialize", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { orgId } = req.params;
    await initializeNewOrganizationFeatures(orgId);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
