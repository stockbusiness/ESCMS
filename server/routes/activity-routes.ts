import { Router } from "express";
import { storage } from "../storage";
import { requireAuth } from "../middleware";
import { checkAndUnlockFeatures } from "../services/feature-unlock-engine";

const router = Router();

router.post("/activity/track", requireAuth, async (req, res) => {
  try {
    const orgId = (req as any).organizationId;
    if (!orgId) return res.status(400).json({ error: "Organization not found" });

    const { activityType, count } = req.body;
    if (!activityType) {
      return res.status(400).json({ error: "activityType is required" });
    }

    const validTypes = [
      "dashboard_visit",
      "analytics_visit",
      "order_sync",
      "shipment_created",
      "member_invited",
    ];

    if (!validTypes.includes(activityType)) {
      return res.status(400).json({ error: `Invalid activityType. Must be one of: ${validTypes.join(", ")}` });
    }

    await storage.trackActivity(orgId, activityType, count || 1);
    const newlyUnlocked = await checkAndUnlockFeatures(orgId);

    res.json({ success: true, newlyUnlocked });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/activity/tracking", requireAuth, async (req, res) => {
  try {
    const orgId = (req as any).organizationId;
    if (!orgId) return res.status(400).json({ error: "Organization not found" });

    const activities = await storage.getActivityTracking(orgId);
    res.json(activities);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
