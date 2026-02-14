import { type InsertInventorySnapshot, type InsertInventoryStockout } from "@shared/schema";
import type { IOsInventoryRepository, IOsProductRepository, IOsAnalyticsQueryRepository } from "../repositories/types";

export interface InventoryHistoryRepositories {
  inventory: IOsInventoryRepository;
  product: IOsProductRepository;
  analyticsQuery: IOsAnalyticsQueryRepository;
}

export async function generateInventorySnapshots(organizationId: string, repos: InventoryHistoryRepositories): Promise<number> {
  const productList = await repos.product.getProducts({ organizationId });
  let snapshotCount = 0;
  const now = new Date();

  const orgStoreIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);

  if (orgStoreIds.length === 0) {
    return 0;
  }

  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - 30);

  for (const product of productList) {
    const totalSold = await repos.analyticsQuery.getSalesTotal(orgStoreIds, product.name, dateFrom);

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

      await repos.inventory.createInventorySnapshot(snapshot);
      snapshotCount++;

      const available = inv.quantity - (inv.reservedQuantity || 0);
      if (available <= 0) {
        const existingStockouts = await repos.inventory.getInventoryStockouts(organizationId, product.id);
        const activeStockout = existingStockouts.find((s: any) => !s.endedAt && s.storeId === (inv.storeId || null));
        if (!activeStockout) {
          const stockout: InsertInventoryStockout = {
            organizationId,
            productId: product.id,
            storeId: inv.storeId || null,
            startedAt: now,
          };
          await repos.inventory.createInventoryStockout(stockout);
        }
      } else {
        const existingStockouts = await repos.inventory.getInventoryStockouts(organizationId, product.id);
        const activeStockout = existingStockouts.find((s: any) => !s.endedAt && s.storeId === (inv.storeId || null));
        if (activeStockout) {
          await repos.inventory.resolveInventoryStockout(activeStockout.id);
        }
      }
    }
  }

  return snapshotCount;
}

export async function getInventoryTrend(organizationId: string, productId: string, days: number = 30, repos: InventoryHistoryRepositories) {
  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - days);
  const snapshots = await repos.inventory.getInventorySnapshots(
    organizationId,
    productId,
    dateFrom.toISOString(),
    new Date().toISOString()
  );
  return snapshots.map((s: any) => ({
    date: s.date,
    quantity: s.quantity,
    available: s.availableQuantity,
    turnoverRate: s.turnoverRate ? parseFloat(s.turnoverRate) : null,
    sellThroughRate: s.sellThroughRate ? parseFloat(s.sellThroughRate) : null,
  }));
}
