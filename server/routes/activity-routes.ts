import { Router } from "express";
import { storage } from "../storage";
import { requireAuth } from "../middleware";
import { checkAndUnlockByActivity } from "../services/feature-unlock-engine";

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
      "store_connected",
      "product_synced",
    ];

    if (!validTypes.includes(activityType)) {
      return res.status(400).json({ error: `Invalid activityType. Must be one of: ${validTypes.join(", ")}` });
    }

    await storage.trackActivity(orgId, activityType, count || 1);
    const newUnlocks = await checkAndUnlockByActivity(orgId, activityType);

    let notifications: Array<{ title: string; message: string; featureKey: string }> = [];
    if (newUnlocks.length > 0) {
      const allNotifications = await storage.getAppNotifications(orgId);
      notifications = newUnlocks.map((fk) => {
        const notif = allNotifications.find(
          (n) => n.type === "feature_unlock" && (n.metadata as any)?.featureKey === fk
        );
        return {
          title: notif?.title ?? "",
          message: notif?.message ?? "",
          featureKey: fk,
        };
      });
    }

    const allUnlocks = await storage.getFeatureUnlocks(orgId);
    const currentUnlocks = allUnlocks.map((u) => u.featureKey);

    res.json({ newUnlocks, notifications, currentUnlocks });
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
