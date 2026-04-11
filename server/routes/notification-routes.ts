import { Router } from "express";
import { storage } from "../storage";
import { requireAuth, getUserOrgId } from "../middleware";

const router = Router();

router.get("/notifications", requireAuth, async (req, res) => {
  try {
    const orgId = (req as any).organizationId;
    const userId = (req as any).userId;
    if (!orgId) return res.status(400).json({ error: "Organization not found" });

    const notifications = await storage.getAppNotifications(orgId, userId);
    res.json(notifications);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/notifications/unread-count", requireAuth, async (req, res) => {
  try {
    const orgId = (req as any).organizationId;
    const userId = (req as any).userId;
    if (!orgId) return res.status(400).json({ error: "Organization not found" });

    const count = await storage.getUnreadNotificationCount(orgId, userId);
    res.json({ count });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/notifications/:id/read", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid notification ID" });

    const orgId = (req as any).organizationId;
    const userId = (req as any).userId;
    if (!orgId) return res.status(400).json({ error: "Organization not found" });

    const notifications = await storage.getAppNotifications(orgId, userId);
    const notification = notifications.find((n) => n.id === id);
    if (!notification) return res.status(404).json({ error: "Notification not found" });

    await storage.markNotificationRead(id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/notifications/read-all", requireAuth, async (req, res) => {
  try {
    const orgId = (req as any).organizationId;
    const userId = (req as any).userId;
    if (!orgId) return res.status(400).json({ error: "Organization not found" });

    await storage.markAllNotificationsRead(orgId, userId);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

const DEFAULT_PREFS = {
  feature_unlock: { email: true, inApp: true },
  low_stock: { email: true, inApp: true },
  sync_error: { email: false, inApp: true },
  order_created: { email: false, inApp: true },
  weekly_summary: { email: true, inApp: false },
};

router.get("/notification-preferences", requireAuth, async (req, res) => {
  try {
    const userId = (req as any).userId;
    if (!userId) return res.status(400).json({ error: "User not found" });
    const setting = await storage.getSystemSetting(`notification_prefs_${userId}`);
    if (!setting?.value) {
      return res.json(DEFAULT_PREFS);
    }
    try {
      return res.json(JSON.parse(setting.value));
    } catch {
      return res.json(DEFAULT_PREFS);
    }
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/notification-preferences", requireAuth, async (req, res) => {
  try {
    const userId = (req as any).userId;
    if (!userId) return res.status(400).json({ error: "User not found" });
    const prefs = req.body;
    await storage.setSystemSetting(`notification_prefs_${userId}`, JSON.stringify(prefs));
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
