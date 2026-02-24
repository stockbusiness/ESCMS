import { Router, Request, Response } from "express";
import { requireAuth, getUserOrgId } from "../middleware";
import {
  getSyncSettings,
  upsertSyncSetting,
  getPushLogs,
  pushInventoryToStores,
} from "../services/inventory-push-service";

const router = Router();

router.get("/settings", requireAuth, async (req: Request, res: Response) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織が見つかりません" });
    const settings = await getSyncSettings(orgId);
    res.json(settings);
  } catch (error) {
    console.error("Failed to get sync settings:", error);
    res.status(500).json({ error: "設定の取得に失敗しました" });
  }
});

router.put("/settings", requireAuth, async (req: Request, res: Response) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織が見つかりません" });

    const { storeId, pushEnabled } = req.body;
    if (!storeId || typeof pushEnabled !== "boolean") {
      return res.status(400).json({ error: "storeIdとpushEnabledが必要です" });
    }

    const setting = await upsertSyncSetting(orgId, storeId, pushEnabled);
    res.json(setting);
  } catch (error) {
    console.error("Failed to update sync settings:", error);
    res.status(500).json({ error: "設定の更新に失敗しました" });
  }
});

router.get("/logs", requireAuth, async (req: Request, res: Response) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織が見つかりません" });

    const storeId = req.query.storeId as string | undefined;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;

    const logs = await getPushLogs(orgId, { storeId, limit });
    res.json(logs);
  } catch (error) {
    console.error("Failed to get push logs:", error);
    res.status(500).json({ error: "ログの取得に失敗しました" });
  }
});

router.post("/push", requireAuth, async (req: Request, res: Response) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織が見つかりません" });

    const { productId, sku, quantity } = req.body;
    if (!productId || !sku || typeof quantity !== "number") {
      return res.status(400).json({ error: "productId, sku, quantityが必要です" });
    }

    const result = await pushInventoryToStores(orgId, productId, sku, quantity);
    res.json(result);
  } catch (error) {
    console.error("Failed to push inventory:", error);
    res.status(500).json({ error: "在庫同期に失敗しました" });
  }
});

export default router;
