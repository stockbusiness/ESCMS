import { Router, Request, Response } from "express";
import { requireAuth, getUserOrgId } from "../middleware";
import { storage } from "../storage";
import {
  updatePriceOnStores,
  getPriceUpdateLogs,
} from "../services/price-update-service";

const router = Router();

router.post("/update", requireAuth, async (req: Request, res: Response) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織が見つかりません" });

    const { productId, newPrice, storeIds } = req.body;
    if (!productId || newPrice === undefined || newPrice === null || !Array.isArray(storeIds) || storeIds.length === 0) {
      return res.status(400).json({ error: "productId、newPrice、storeIds（配列）が必要です" });
    }

    const parsedPrice = parseFloat(newPrice);
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      return res.status(400).json({ error: "newPriceは0以上の数値である必要があります" });
    }

    const product = await storage.getProduct(productId);
    if (!product) {
      return res.status(404).json({ error: "商品が見つかりません" });
    }
    if (product.organizationId !== orgId) {
      return res.status(404).json({ error: "商品が見つかりません" });
    }

    if (!product.sku) {
      return res.status(400).json({ error: "SKUが設定されていない商品の価格は一括更新できません" });
    }

    const result = await updatePriceOnStores(
      orgId,
      productId,
      product.name,
      product.sku,
      parsedPrice,
      product.unitPrice || null,
      storeIds,
    );

    res.json(result);
  } catch (error) {
    console.error("Failed to update price:", error);
    res.status(500).json({ error: "価格更新に失敗しました" });
  }
});

router.get("/logs", requireAuth, async (req: Request, res: Response) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織が見つかりません" });

    const storeId = req.query.storeId as string | undefined;
    const productId = req.query.productId as string | undefined;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;

    const logs = await getPriceUpdateLogs(orgId, { storeId, productId, limit: Math.min(limit, 200) });
    res.json(logs);
  } catch (error) {
    console.error("Failed to get price update logs:", error);
    res.status(500).json({ error: "価格更新ログの取得に失敗しました" });
  }
});

export default router;
