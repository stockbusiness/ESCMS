import { Router, Request, Response } from "express";
import { requireAuth, getUserOrgId } from "../middleware";
import { storage } from "../storage";
import {
  listProductToStores,
  getListingLogs,
} from "../services/product-listing-service";

const router = Router();

router.post("/list", requireAuth, async (req: Request, res: Response) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織が見つかりません" });

    const { productId, storeIds } = req.body;
    if (!productId || !Array.isArray(storeIds) || storeIds.length === 0) {
      return res.status(400).json({ error: "productIdとstoreIds（配列）が必要です" });
    }

    const product = await storage.getProduct(productId);
    if (!product) {
      return res.status(404).json({ error: "商品が見つかりません" });
    }
    if (product.organizationId !== orgId) {
      return res.status(404).json({ error: "商品が見つかりません" });
    }

    const inventory = await storage.getInventory(productId);
    const totalQuantity = inventory.reduce((sum, inv) => sum + (inv.quantity || 0), 0);

    const result = await listProductToStores(orgId, productId, {
      title: product.name,
      description: product.description || undefined,
      price: product.unitPrice ? parseFloat(product.unitPrice) : 0,
      sku: product.sku || undefined,
      quantity: totalQuantity,
      currency: "JPY",
    }, storeIds);

    res.json(result);
  } catch (error) {
    console.error("Failed to list product:", error);
    res.status(500).json({ error: "商品出品に失敗しました" });
  }
});

router.get("/logs", requireAuth, async (req: Request, res: Response) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織が見つかりません" });

    const storeId = req.query.storeId as string | undefined;
    const productId = req.query.productId as string | undefined;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;

    const logs = await getListingLogs(orgId, { storeId, productId, limit: Math.min(limit, 200) });
    res.json(logs);
  } catch (error) {
    console.error("Failed to get listing logs:", error);
    res.status(500).json({ error: "出品ログの取得に失敗しました" });
  }
});

export default router;
