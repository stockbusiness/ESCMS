import { Router } from "express";
import { storage } from "../storage";
import { requireAuth } from "../middleware";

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

export default router;
