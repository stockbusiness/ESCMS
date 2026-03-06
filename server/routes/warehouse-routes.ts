import { Router } from "express";
import { storage } from "../storage";
import { getUserOrgId } from "../middleware";
import { insertWarehouseSchema, insertWarehouseShipmentSchema } from "@shared/schema";
import { submitWarehouseShipment, retryWarehouseShipment } from "../services/warehouse-service";

const router = Router();

router.get("/warehouses", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });
    const warehouses = await storage.getWarehouses(orgId);
    res.json(warehouses);
  } catch (error: any) {
    console.error("Failed to get warehouses:", error);
    res.status(500).json({ error: "倉庫一覧の取得に失敗しました" });
  }
});

router.post("/warehouses", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    const parsed = insertWarehouseSchema.safeParse({ ...req.body, organizationId: orgId });
    if (!parsed.success) {
      return res.status(400).json({ error: "入力データが不正です", details: parsed.error.format() });
    }

    const warehouse = await storage.createWarehouse(parsed.data);
    res.status(201).json(warehouse);
  } catch (error: any) {
    console.error("Failed to create warehouse:", error);
    res.status(500).json({ error: "倉庫の作成に失敗しました" });
  }
});

router.put("/warehouses/:id", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    const existing = await storage.getWarehouse(req.params.id);
    if (!existing || existing.organizationId !== orgId) {
      return res.status(404).json({ error: "倉庫が見つかりません" });
    }

    const updated = await storage.updateWarehouse(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: "倉庫が見つかりません" });
    res.json(updated);
  } catch (error: any) {
    console.error("Failed to update warehouse:", error);
    res.status(500).json({ error: "倉庫の更新に失敗しました" });
  }
});

router.delete("/warehouses/:id", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    const existing = await storage.getWarehouse(req.params.id);
    if (!existing || existing.organizationId !== orgId) {
      return res.status(404).json({ error: "倉庫が見つかりません" });
    }

    const deleted = await storage.deleteWarehouse(req.params.id);
    if (!deleted) return res.status(404).json({ error: "倉庫が見つかりません" });
    res.json({ success: true });
  } catch (error: any) {
    console.error("Failed to delete warehouse:", error);
    res.status(500).json({ error: "倉庫の削除に失敗しました" });
  }
});

router.post("/warehouses/:warehouseId/ship/:orderId", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    const warehouse = await storage.getWarehouse(req.params.warehouseId);
    if (!warehouse || warehouse.organizationId !== orgId) {
      return res.status(404).json({ error: "倉庫が見つかりません" });
    }

    const shipment = await submitWarehouseShipment(req.params.warehouseId, req.params.orderId);
    res.status(201).json(shipment);
  } catch (error: any) {
    console.error("Failed to submit warehouse shipment:", error);
    res.status(400).json({ error: error.message || "出荷指示の送信に失敗しました" });
  }
});

router.get("/warehouse-shipments", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    const { warehouseId, status } = req.query;
    const shipments = await storage.getWarehouseShipments({
      organizationId: orgId,
      warehouseId: warehouseId as string | undefined,
      status: status as string | undefined,
    });
    res.json(shipments);
  } catch (error: any) {
    console.error("Failed to get warehouse shipments:", error);
    res.status(500).json({ error: "倉庫出荷一覧の取得に失敗しました" });
  }
});

router.post("/warehouse-shipments/:id/retry", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    const existing = await storage.getWarehouseShipment(req.params.id);
    if (!existing) return res.status(404).json({ error: "出荷指示が見つかりません" });
    const warehouse = await storage.getWarehouse(existing.warehouseId);
    if (!warehouse || warehouse.organizationId !== orgId) {
      return res.status(404).json({ error: "出荷指示が見つかりません" });
    }

    const shipment = await retryWarehouseShipment(req.params.id);
    res.json(shipment);
  } catch (error: any) {
    console.error("Failed to retry warehouse shipment:", error);
    res.status(400).json({ error: error.message || "出荷指示のリトライに失敗しました" });
  }
});

export default router;
