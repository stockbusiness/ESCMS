import { storage } from "../../storage";
import { type InsertInventorySnapshot, type InsertInventoryStockout } from "@shared/schema";
import { db } from "../../db";
import { sql } from "drizzle-orm";
import { inventory, products, orders, orderItems } from "@shared/schema";

export async function generateInventorySnapshots(organizationId: string): Promise<number> {
  const productList = await storage.getProducts({ organizationId });
  let snapshotCount = 0;
  const now = new Date();

  const storeIdsResult = await db.execute(sql`SELECT id FROM stores WHERE "organizationId" = ${organizationId}`);
  const orgStoreIds = (storeIdsResult.rows as any[]).map(r => r.id);

  if (orgStoreIds.length === 0) {
    return 0;
  }

  for (const product of productList) {
    const salesData = await db.execute(sql`
      SELECT COALESCE(SUM(oi.quantity), 0)::integer as total_sold
      FROM order_items oi
      JOIN orders o ON oi."orderId" = o.id
      WHERE oi."productName" ILIKE ${`%${product.name}%`}
      AND o."orderDate" >= NOW() - interval '30 days'
      AND o."storeId" = ANY(${orgStoreIds})
    `);
    const totalSold = (salesData.rows[0] as any)?.total_sold || 0;

    for (const inv of product.inventory) {
      const avgInventory = (inv.quantity + (inv.quantity + totalSold)) / 2;
      const turnoverRate = avgInventory > 0 ? totalSold / avgInventory : 0;
      const initialStock = inv.quantity + totalSold;
      const sellThroughRate = initialStock > 0 ? (totalSold / initialStock) * 100 : 0;

      const snapshot: InsertInventorySnapshot = {
        organizationId,
        productId: product.id,
        storeId: inv.storeId || null,
        date: now,
        quantity: inv.quantity,
        reservedQuantity: inv.reservedQuantity || 0,
        availableQuantity: inv.quantity - (inv.reservedQuantity || 0),
        turnoverRate: turnoverRate.toFixed(4),
        sellThroughRate: sellThroughRate.toFixed(4),
      };

      await storage.createInventorySnapshot(snapshot);
      snapshotCount++;

      const available = inv.quantity - (inv.reservedQuantity || 0);
      if (available <= 0) {
        const existingStockouts = await storage.getInventoryStockouts(organizationId, product.id);
        const activeStockout = existingStockouts.find(s => !s.endedAt && s.storeId === (inv.storeId || null));
        if (!activeStockout) {
          const stockout: InsertInventoryStockout = {
            organizationId,
            productId: product.id,
            storeId: inv.storeId || null,
            startedAt: now,
          };
          await storage.createInventoryStockout(stockout);
        }
      } else {
        const existingStockouts = await storage.getInventoryStockouts(organizationId, product.id);
        const activeStockout = existingStockouts.find(s => !s.endedAt && s.storeId === (inv.storeId || null));
        if (activeStockout) {
          await storage.resolveInventoryStockout(activeStockout.id);
        }
      }
    }
  }

  return snapshotCount;
}

export async function getInventoryTrend(organizationId: string, productId: string, days: number = 30) {
  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - days);
  const snapshots = await storage.getInventorySnapshots(
    organizationId,
    productId,
    dateFrom.toISOString(),
    new Date().toISOString()
  );
  return snapshots.map(s => ({
    date: s.date,
    quantity: s.quantity,
    available: s.availableQuantity,
    turnoverRate: s.turnoverRate ? parseFloat(s.turnoverRate) : null,
    sellThroughRate: s.sellThroughRate ? parseFloat(s.sellThroughRate) : null,
  }));
}
