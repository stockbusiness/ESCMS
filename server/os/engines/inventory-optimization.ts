import type { OsRepositories } from "../repositories";

export interface AbcAnalysisResult {
  productId: string;
  productName: string;
  sku: string | null;
  totalRevenue: number;
  totalQuantity: number;
  revenueShare: number;
  cumulativeShare: number;
  rank: "A" | "B" | "C";
  currentStock: number;
  turnoverRate: number;
}

export interface ReorderPointResult {
  productId: string;
  productName: string;
  sku: string | null;
  avgDailySales: number;
  leadTimeDays: number;
  safetyStock: number;
  reorderPoint: number;
  currentStock: number;
  needsReorder: boolean;
  daysUntilStockout: number;
  recommendedOrderQty: number;
}

export interface InventoryOptimizationSummary {
  totalProducts: number;
  abcDistribution: { A: number; B: number; C: number };
  reorderNeeded: number;
  overstocked: number;
  understocked: number;
  totalInventoryValue: number;
  totalReorderValue: number;
}

export async function runAbcAnalysis(
  organizationId: string,
  repos: OsRepositories,
): Promise<AbcAnalysisResult[]> {
  const productList = await repos.product.getProducts({ organizationId });
  const orgStoreIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);

  if (productList.length === 0 || orgStoreIds.length === 0) {
    return [];
  }

  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - 30);

  const productData: {
    productId: string;
    productName: string;
    sku: string | null;
    totalRevenue: number;
    totalQuantity: number;
    currentStock: number;
    turnoverRate: number;
  }[] = [];

  for (const product of productList) {
    const totalSold = await repos.analyticsQuery.getSalesTotal(orgStoreIds, product.name, dateFrom);

    const currentStock = (product.inventory || []).reduce(
      (sum: number, inv: any) => sum + (inv.quantity || 0),
      0,
    );

    const unitPrice = product.unitPrice ? parseFloat(product.unitPrice) : 0;
    const totalRevenue = totalSold * unitPrice;

    const avgInventory = currentStock > 0 ? (currentStock + (currentStock + totalSold)) / 2 : 0;
    const turnoverRate = avgInventory > 0 ? totalSold / avgInventory : 0;

    productData.push({
      productId: product.id,
      productName: product.name,
      sku: product.sku || null,
      totalRevenue,
      totalQuantity: totalSold,
      currentStock,
      turnoverRate: parseFloat(turnoverRate.toFixed(4)),
    });
  }

  productData.sort((a, b) => b.totalRevenue - a.totalRevenue);

  const grandTotalRevenue = productData.reduce((sum, p) => sum + p.totalRevenue, 0);

  let cumulativeShare = 0;
  const results: AbcAnalysisResult[] = productData.map((p) => {
    const revenueShare = grandTotalRevenue > 0 ? (p.totalRevenue / grandTotalRevenue) * 100 : 0;
    cumulativeShare += revenueShare;

    let rank: "A" | "B" | "C";
    if (cumulativeShare <= 70) {
      rank = "A";
    } else if (cumulativeShare <= 90) {
      rank = "B";
    } else {
      rank = "C";
    }

    return {
      ...p,
      revenueShare: parseFloat(revenueShare.toFixed(2)),
      cumulativeShare: parseFloat(cumulativeShare.toFixed(2)),
      rank,
    };
  });

  return results;
}

export async function calculateReorderPoints(
  organizationId: string,
  repos: OsRepositories,
  leadTimeDays: number = 7,
): Promise<ReorderPointResult[]> {
  const productList = await repos.product.getProducts({ organizationId });
  const orgStoreIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);

  if (productList.length === 0 || orgStoreIds.length === 0) {
    return [];
  }

  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - 30);
  const days = 30;

  const results: ReorderPointResult[] = [];

  for (const product of productList) {
    const totalSold = await repos.analyticsQuery.getSalesTotal(orgStoreIds, product.name, dateFrom);

    const avgDailySales = totalSold / days;

    const dailyVariation = avgDailySales * 0.3;
    const safetyStock = Math.ceil(dailyVariation * Math.sqrt(leadTimeDays));

    const reorderPoint = Math.ceil(avgDailySales * leadTimeDays + safetyStock);

    const currentStock = (product.inventory || []).reduce(
      (sum: number, inv: any) => sum + (inv.quantity || 0),
      0,
    );

    const daysUntilStockout = avgDailySales > 0
      ? parseFloat((currentStock / avgDailySales).toFixed(1))
      : currentStock > 0 ? 999 : 0;

    const needsReorder = currentStock < reorderPoint;

    const recommendedOrderQty = Math.max(0, Math.ceil(reorderPoint * 2 - currentStock));

    const unitPrice = product.unitPrice ? parseFloat(product.unitPrice) : 0;

    results.push({
      productId: product.id,
      productName: product.name,
      sku: product.sku || null,
      avgDailySales: parseFloat(avgDailySales.toFixed(2)),
      leadTimeDays,
      safetyStock,
      reorderPoint,
      currentStock,
      needsReorder,
      daysUntilStockout,
      recommendedOrderQty,
    });
  }

  results.sort((a, b) => {
    if (a.needsReorder !== b.needsReorder) return a.needsReorder ? -1 : 1;
    return a.daysUntilStockout - b.daysUntilStockout;
  });

  return results;
}
