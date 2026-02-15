import type { IOsAnalyticsQueryRepository, IOsProductRepository } from "../repositories/types";

export interface CashHealthResult {
  organizationId: string;
  calculatedDate: Date;
  overallScore: number;
  inventoryTiedUpDays: string;
  inventoryTiedUpScore: number;
  grossProfitCashEstimate: string;
  grossProfitScore: number;
  adPrepaymentImpact: string;
  adPrepaymentScore: number;
  details: {
    inventoryValue?: number;
    monthlyRevenue?: number;
    monthlyProfit?: number;
    monthlyAdCost?: number;
    cashFlowEstimate?: number;
  };
}

export async function calculateCashHealthScore(
  organizationId: string,
  repos: {
    analyticsQuery: IOsAnalyticsQueryRepository;
    product: IOsProductRepository;
  },
): Promise<CashHealthResult> {
  const now = new Date();
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const storeIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);

  const [inventoryData, revenueData, adCostData] = await Promise.all([
    calculateInventoryTiedUp(organizationId, repos, storeIds, thirtyDaysAgo),
    calculateRevenueAndProfit(repos, storeIds, thirtyDaysAgo),
    getMonthlyAdCost(repos, organizationId, thirtyDaysAgo),
  ]);

  const inventoryScore = Math.max(0, Math.round(100 - (inventoryData.tiedUpDays * 2)));
  const finalInventoryScore = inventoryData.tiedUpDays > 50 ? 0 : inventoryScore;

  const marginPercent = revenueData.monthlyRevenue > 0
    ? (revenueData.monthlyProfit / revenueData.monthlyRevenue) * 100
    : 0;
  const grossProfitScore = Math.min(100, Math.round(marginPercent * 3));

  const adRatio = revenueData.monthlyRevenue > 0
    ? adCostData / revenueData.monthlyRevenue
    : 0;
  const adPrepaymentScore = Math.max(0, Math.round(100 - (adRatio * 200)));

  const overallScore = Math.round(
    finalInventoryScore * 0.4 +
    grossProfitScore * 0.35 +
    adPrepaymentScore * 0.25,
  );

  const cashFlowEstimate = revenueData.monthlyProfit - adCostData;

  return {
    organizationId,
    calculatedDate: now,
    overallScore,
    inventoryTiedUpDays: inventoryData.tiedUpDays.toFixed(2),
    inventoryTiedUpScore: finalInventoryScore,
    grossProfitCashEstimate: revenueData.monthlyProfit.toFixed(2),
    grossProfitScore,
    adPrepaymentImpact: adCostData.toFixed(2),
    adPrepaymentScore,
    details: {
      inventoryValue: inventoryData.inventoryValue,
      monthlyRevenue: revenueData.monthlyRevenue,
      monthlyProfit: revenueData.monthlyProfit,
      monthlyAdCost: adCostData,
      cashFlowEstimate: parseFloat(cashFlowEstimate.toFixed(2)),
    },
  };
}

async function calculateInventoryTiedUp(
  organizationId: string,
  repos: { product: IOsProductRepository; analyticsQuery: IOsAnalyticsQueryRepository },
  storeIds: string[],
  dateFrom: Date,
): Promise<{ tiedUpDays: number; inventoryValue: number }> {
  const products = await repos.product.getProducts({ organizationId });

  let totalInventoryValue = 0;
  let weightedDays = 0;

  for (const product of products) {
    const unitPrice = product.unitPrice ? parseFloat(product.unitPrice) : 0;
    const currentStock = (product.inventory || []).reduce(
      (sum: number, inv: any) => sum + (inv.quantity || 0),
      0,
    );

    if (currentStock <= 0 || unitPrice <= 0) continue;

    const stockValue = unitPrice * currentStock;

    let totalSold = 0;
    if (storeIds.length > 0) {
      totalSold = await repos.analyticsQuery.getSalesTotal(storeIds, product.name, dateFrom);
    }

    const avgInventory = currentStock > 0 ? (currentStock + (currentStock + totalSold)) / 2 : 0;
    const turnoverRate = avgInventory > 0 ? totalSold / avgInventory : 0;
    const daysHeld = turnoverRate > 0 ? Math.round(30 / turnoverRate) : 90;

    totalInventoryValue += stockValue;
    weightedDays += stockValue * daysHeld;
  }

  const tiedUpDays = totalInventoryValue > 0
    ? weightedDays / totalInventoryValue
    : 0;

  return {
    tiedUpDays: parseFloat(tiedUpDays.toFixed(2)),
    inventoryValue: parseFloat(totalInventoryValue.toFixed(2)),
  };
}

async function calculateRevenueAndProfit(
  repos: { analyticsQuery: IOsAnalyticsQueryRepository },
  storeIds: string[],
  dateFrom: Date,
): Promise<{ monthlyRevenue: number; monthlyProfit: number }> {
  if (storeIds.length === 0) {
    return { monthlyRevenue: 0, monthlyProfit: 0 };
  }
  return repos.analyticsQuery.getRevenueAndProfitByStores(storeIds, dateFrom);
}

async function getMonthlyAdCost(
  repos: { analyticsQuery: IOsAnalyticsQueryRepository },
  organizationId: string,
  dateFrom: Date,
): Promise<number> {
  return repos.analyticsQuery.getTotalAdCost(organizationId, dateFrom);
}
