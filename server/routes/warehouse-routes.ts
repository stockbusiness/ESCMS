import { Router } from "express";
import { storage } from "../storage";
import { getUserOrgId, requireAuth } from "../middleware";
import { insertWarehouseSchema, insertWarehouseShipmentSchema } from "@shared/schema";
import { submitWarehouseShipment, retryWarehouseShipment } from "../services/warehouse-service";
import { encryptToken, decryptToken } from "../encryption";

const router = Router();
router.use(requireAuth);

router.get("/warehouses", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });
    const warehouses = await storage.getWarehouses(orgId);
    const safeWarehouses = warehouses.map(w => ({
      ...w,
      credentials: maskCredentialStatus(w.credentials),
    }));
    res.json(safeWarehouses);
  } catch (error: any) {
    console.error("Failed to get warehouses:", error);
    res.status(500).json({ error: "倉庫一覧の取得に失敗しました" });
  }
});

function encryptCredentials(creds: Record<string, string>): Record<string, string> {
  const encrypted: Record<string, string> = {};
  for (const [key, value] of Object.entries(creds)) {
    if (value) {
      encrypted[key] = encryptToken(value) ?? value;
    }
  }
  return encrypted;
}

function maskCredentialStatus(creds: unknown): Record<string, boolean> {
  if (!creds || typeof creds !== "object") return {};
  const status: Record<string, boolean> = {};
  for (const [key, value] of Object.entries(creds as Record<string, unknown>)) {
    status[key] = !!value;
  }
  return status;
}

router.post("/warehouses", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    const { apiKey, apiSecret, ...rest } = req.body;
    let credentials: Record<string, string> | undefined;
    if (apiKey || apiSecret) {
      credentials = encryptCredentials({
        ...(apiKey ? { apiKey } : {}),
        ...(apiSecret ? { apiSecret } : {}),
      });
    }

    const parsed = insertWarehouseSchema.safeParse({ ...rest, organizationId: orgId, credentials: credentials || undefined });
    if (!parsed.success) {
      return res.status(400).json({ error: "入力データが不正です", details: parsed.error.format() });
    }

    const warehouse = await storage.createWarehouse(parsed.data);
    const safeWarehouse = { ...warehouse, credentials: maskCredentialStatus(warehouse.credentials) };
    res.status(201).json(safeWarehouse);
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

    const { apiKey, apiSecret, ...rest } = req.body;
    let updateData: Record<string, any> = { ...rest };

    if (apiKey !== undefined || apiSecret !== undefined) {
      const existingCreds = (existing.credentials as Record<string, string>) || {};
      const newCreds: Record<string, string> = {};
      if (apiKey) {
        newCreds.apiKey = encryptToken(apiKey) ?? apiKey;
      } else if (existingCreds.apiKey) {
        newCreds.apiKey = existingCreds.apiKey;
      }
      if (apiSecret) {
        newCreds.apiSecret = encryptToken(apiSecret) ?? apiSecret;
      } else if (existingCreds.apiSecret) {
        newCreds.apiSecret = existingCreds.apiSecret;
      }
      updateData.credentials = Object.keys(newCreds).length > 0 ? newCreds : null;
    }

    const updated = await storage.updateWarehouse(req.params.id, updateData);
    if (!updated) return res.status(404).json({ error: "倉庫が見つかりません" });
    const safeWarehouse = { ...updated, credentials: maskCredentialStatus(updated.credentials) };
    res.json(safeWarehouse);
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
