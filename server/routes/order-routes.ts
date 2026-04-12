import { Router } from "express";
import { z } from "zod";
import { storage } from "../storage";
import { getUserOrgId, requireAuth } from "../middleware";
import {
  bulkUpdateOrderStatusUseCase,
  createShipmentUseCase,
  bulkCreateShipmentsUseCase,
} from "../usecases/order-usecases";
import { handleUseCaseError } from "../usecases/helpers/error-handler";

const router = Router();
router.use(requireAuth);

router.get("/orders", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const { platform, search, dateFrom, dateTo, minAmount, maxAmount, status, page, limit } = req.query;
    const result = await storage.getOrders({
      platform: platform as string,
      search: search as string,
      dateFrom: dateFrom as string,
      dateTo: dateTo as string,
      minAmount: minAmount ? Number(minAmount) : undefined,
      maxAmount: maxAmount ? Number(maxAmount) : undefined,
      status: status as string,
      page: page ? Number(page) : undefined,
      limit: limit ? Math.min(Number(limit), 200) : undefined,
      organizationId: orgId,
    });
    res.json(result);
  } catch (error) {
    console.error("Failed to get orders:", error);
    res.status(500).json({ error: "受注一覧の取得に失敗しました" });
  }
});

router.get("/orders/:id", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const order = await storage.getOrder(req.params.id);
    if (!order) {
      return res.status(404).json({ error: "注文が見つかりません" });
    }
    if (orgId) {
      const store = await storage.getStore(order.storeId);
      if (!store || store.organizationId !== orgId) {
        return res.status(404).json({ error: "注文が見つかりません" });
      }
    }
    res.json(order);
  } catch (error) {
    console.error("Failed to get order:", error);
    res.status(500).json({ error: "注文情報の取得に失敗しました" });
  }
});

router.post("/orders/bulk-status", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const userId = (req.user as any)?.id || null;
    const result = await bulkUpdateOrderStatusUseCase(orgId, req.body, userId);
    res.json(result);
  } catch (error) {
    handleUseCaseError(res, error, "ステータスの一括更新に失敗しました");
  }
});

router.get("/shipments", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const shipments = await storage.getShipments(orgId);
    res.json(shipments);
  } catch (error) {
    console.error("Failed to get shipments:", error);
    res.status(500).json({ error: "出荷一覧の取得に失敗しました" });
  }
});

router.post("/orders/:id/shipment", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const userId = (req.user as any)?.id || null;
    const result = await createShipmentUseCase(req.params.id, orgId, req.body, userId);
    if (orgId) {
      storage.trackActivity(orgId, "shipment_created").catch(() => {});
      import("../services/feature-unlock-engine").then(m => m.checkAndUnlockByActivity(orgId, "shipment_created")).catch(() => {});
    }
    res.status(201).json(result);
  } catch (error) {
    handleUseCaseError(res, error, "出荷登録に失敗しました");
  }
});

router.post("/orders/bulk-shipment", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const userId = (req.user as any)?.id || null;
    const result = await bulkCreateShipmentsUseCase(orgId, req.body, userId);
    if (orgId && result?.successCount > 0) {
      storage.trackActivity(orgId, "shipment_created", result.successCount).catch(() => {});
      import("../services/feature-unlock-engine").then(m => m.checkAndUnlockByActivity(orgId, "shipment_created")).catch(() => {});
    }
    res.json(result);
  } catch (error) {
    handleUseCaseError(res, error, "一括出荷登録に失敗しました");
  }
});

const updateShipmentSchema = z.object({
  carrier: z.string().min(1).optional(),
  trackingNumber: z.string().min(1).optional(),
  shippedAt: z.string().datetime().optional(),
});

router.patch("/shipments/:id", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const parsed = updateShipmentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "入力内容を確認してください", details: parsed.error.flatten() });
    }
    const { carrier, trackingNumber, shippedAt } = parsed.data;
    const updateData: { carrier?: string; trackingNumber?: string; shippedAt?: Date } = {};
    if (carrier !== undefined) updateData.carrier = carrier;
    if (trackingNumber !== undefined) updateData.trackingNumber = trackingNumber;
    if (shippedAt !== undefined) updateData.shippedAt = new Date(shippedAt);

    const existing = await storage.getShipments(orgId);
    const shipment = existing.find(s => s.id === req.params.id);
    if (!shipment) {
      return res.status(404).json({ error: "出荷情報が見つかりません" });
    }

    const updated = await storage.updateShipment(req.params.id, updateData);
    res.json(updated);
  } catch (error) {
    console.error("Failed to update shipment:", error);
    res.status(500).json({ error: "出荷情報の更新に失敗しました" });
  }
});

router.get("/sync-logs", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const { status } = req.query;
    const logs = await storage.getSyncLogs({
      status: status as string,
      organizationId: orgId,
    });
    res.json(logs);
  } catch (error) {
    console.error("Failed to get sync logs:", error);
    res.status(500).json({ error: "同期ログの取得に失敗しました" });
  }
});

export default router;
