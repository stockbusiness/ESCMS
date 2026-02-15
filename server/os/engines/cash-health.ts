import type { IOsAnalyticsQueryRepository, IOsProductRepository } from "../repositories/types";
import { PARAMS } from "./constants";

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
    marginTrendScore?: number;
    revStabilityScore?: number;
    margin7d?: number;
    margin28d?: number;
    revenueCv?: number;
  };
}

function piecewiseInvScore(doi: number): number {
  if (doi <= 30) return 100;
  if (doi <= 60) return 100 - (doi - 30) * (50 / 30);
  if (doi <= 120) return 50 - (doi - 60) * (50 / 60);
  return 0;
}

function piecewiseAdScore(adBurden: number): number {
  if (adBurden <= 0.20) return 100;
  if (adBurden <= 0.60) return 100 - (adBurden - 0.20) * (100 / 0.40);
  return 0;
}

function piecewiseMarginTrendScore(deltaM: number): number {
  if (deltaM >= 0) return 100;
  if (deltaM >= -0.05) return 100 + (deltaM / 0.05) * 50;
  if (deltaM >= -0.10) return 50 + ((deltaM + 0.05) / 0.05) * 50;
  return 0;
}

function piecewiseRevStabilityScore(cv: number): number {
  if (cv <= 0.20) return 100;
  if (cv <= 0.60) return 100 - (cv - 0.20) * (100 / 0.40);
  return 0;
}

export async function calculateCashHealthScore(
  organizationId: string,
  repos: {
    analyticsQuery: IOsAnalyticsQueryRepository;
    product: IOsProductRepository;
  },
): Promise<CashHealthResult> {
  const now = new Date();
  const twentyEightDaysAgo = new Date();
  twentyEightDaysAgo.setDate(twentyEightDaysAgo.getDate() - 28);
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const storeIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);

  const [inventoryData, revenueData28, revenueData7, adCostData, dailyRevenue] = await Promise.all([
    calculateInventoryDOI(organizationId, repos, storeIds, twentyEightDaysAgo),
    repos.analyticsQuery.getRevenueAndProfitByStores(storeIds, twentyEightDaysAgo),
    repos.analyticsQuery.getRevenueAndProfitByStores(storeIds, sevenDaysAgo),
    repos.analyticsQuery.getTotalAdCost(organizationId, twentyEightDaysAgo),
    storeIds.length > 0
      ? repos.analyticsQuery.getDailyRevenue(storeIds, twentyEightDaysAgo, now)
      : Promise.resolve([]),
  ]);

  const invScore = Math.max(0, Math.min(100, Math.round(piecewiseInvScore(inventoryData.doi))));

  const grossProfit28 = revenueData28.monthlyProfit;
  const adBurden = grossProfit28 > PARAMS.epsilon ? adCostData / grossProfit28 : (adCostData > 0 ? 1.0 : 0);
  const adScore = Math.max(0, Math.min(100, Math.round(piecewiseAdScore(adBurden))));

  const margin28 = revenueData28.monthlyRevenue > PARAMS.epsilon
    ? revenueData28.monthlyProfit / revenueData28.monthlyRevenue
    : 0;
  const margin7 = revenueData7.monthlyRevenue > PARAMS.epsilon
    ? revenueData7.monthlyProfit / revenueData7.monthlyRevenue
    : 0;
  const deltaM = margin7 - margin28;
  const marginTrendScore = Math.max(0, Math.min(100, Math.round(piecewiseMarginTrendScore(deltaM))));

  const revenues = dailyRevenue.map(d => d.revenue);
  let cv = 0;
  if (revenues.length > 1) {
    const mean = revenues.reduce((a, b) => a + b, 0) / revenues.length;
    if (mean > PARAMS.epsilon) {
      const variance = revenues.reduce((sum, v) => sum + (v - mean) ** 2, 0) / revenues.length;
      cv = Math.sqrt(variance) / mean;
    }
  }
  const revStabilityScore = Math.max(0, Math.min(100, Math.round(piecewiseRevStabilityScore(cv))));

  const overallScore = Math.round(
    0.35 * invScore +
    0.25 * adScore +
    0.25 * marginTrendScore +
    0.15 * revStabilityScore,
  );

  const cashFlowEstimate = revenueData28.monthlyProfit - adCostData;

  return {
    organizationId,
    calculatedDate: now,
    overallScore,
    inventoryTiedUpDays: inventoryData.doi.toFixed(2),
    inventoryTiedUpScore: invScore,
    grossProfitCashEstimate: grossProfit28.toFixed(2),
    grossProfitScore: adScore,
    adPrepaymentImpact: adCostData.toFixed(2),
    adPrepaymentScore: marginTrendScore,
    details: {
      inventoryValue: inventoryData.inventoryValue,
      monthlyRevenue: revenueData28.monthlyRevenue,
      monthlyProfit: revenueData28.monthlyProfit,
      monthlyAdCost: adCostData,
      cashFlowEstimate: parseFloat(cashFlowEstimate.toFixed(2)),
      marginTrendScore,
      revStabilityScore,
      margin7d: parseFloat(margin7.toFixed(4)),
      margin28d: parseFloat(margin28.toFixed(4)),
      revenueCv: parseFloat(cv.toFixed(4)),
    },
  };
}

async function calculateInventoryDOI(
  organizationId: string,
  repos: { product: IOsProductRepository; analyticsQuery: IOsAnalyticsQueryRepository },
  storeIds: string[],
  dateFrom: Date,
): Promise<{ doi: number; inventoryValue: number }> {
  const products = await repos.product.getProducts({ organizationId });

  let totalInventoryValue = 0;
  let weightedDOI = 0;

  for (const product of products) {
    const unitCost = product.costPrice ? parseFloat(product.costPrice) : 0;
    const currentStock = (product.inventory || []).reduce(
      (sum: number, inv: any) => sum + (inv.quantity || 0),
      0,
    );

    if (currentStock <= 0 || unitCost <= 0) continue;

    const inventoryValue = unitCost * currentStock;

    let totalSold = 0;
    if (storeIds.length > 0) {
      totalSold = await repos.analyticsQuery.getSalesTotal(storeIds, product.name, dateFrom);
    }

    const avgDailyQty28d = totalSold / 28;
    const doi = avgDailyQty28d > PARAMS.epsilon ? currentStock / avgDailyQty28d : 9999;

    totalInventoryValue += inventoryValue;
    weightedDOI += inventoryValue * doi;
  }

  const avgDOI = totalInventoryValue > 0 ? weightedDOI / totalInventoryValue : 0;

  return {
    doi: parseFloat(avgDOI.toFixed(2)),
    inventoryValue: parseFloat(totalInventoryValue.toFixed(2)),
  };
}
