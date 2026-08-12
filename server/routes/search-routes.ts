import { Router } from "express";
import { storage } from "../storage";
import { requireAuth, getUserOrgId } from "../middleware";

const router = Router();

router.get("/search", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const query = (req.query.q as string ?? "").trim();

    if (!query || query.length < 2) {
      return res.json({ orders: [], products: [], customers: [] });
    }

    const [ordersResult, productsResult, customersResult] = await Promise.all([
      storage.getOrders({ search: query, organizationId: orgId, limit: 5 }),
      storage.getProducts({ search: query, organizationId: orgId }),
      storage.getCustomers({ search: query, organizationId: orgId, limit: 5 }),
    ]);

    res.json({
      orders: ordersResult.data.slice(0, 5).map((o) => ({
        id: o.id,
        externalOrderId: o.externalOrderId,
        customerName: o.customerName,
        platform: o.platform,
        status: o.status,
        totalAmount: o.totalAmount,
        currency: o.currency,
      })),
      products: productsResult.slice(0, 5).map((p) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        price: p.unitPrice,
        stockQuantity: p.totalStock,
      })),
      customers: customersResult.data.slice(0, 5).map((c) => ({
        id: c.id,
        canonicalName: c.canonicalName,
        email: c.email,
        totalOrders: c.totalOrders,
      })),
    });
  } catch (error) {
    console.error("Search failed:", error);
    res.status(500).json({ error: "検索に失敗しました" });
  }
});

export default router;
