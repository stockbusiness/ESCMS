import type { IOsAnalyticsQueryRepository, IOsProductRepository, IOsDependencyRepository } from "../repositories/types";
import { PARAMS } from "./constants";

export interface OpportunityLossResult {
  organizationId: string;
  calculatedDate: Date;
  inventoryHoldingLoss: string;
  unprofitableSkuLoss: string;
  adWasteLoss: string;
  dependencyRiskLoss: string;
  totalLoss: string;
  details: {
    inventoryItems?: { productName: string; sku: string | null; holdingCost: number; daysHeld: number; stockValue: number }[];
    unprofitableSkus?: { productName: string; sku: string | null; revenue: number; cost: number; adCost: number; loss: number }[];
    adWasteItems?: { campaignName: string; platform: string; adCost: number; contributionProfit: number; waste: number }[];
    dependencyRisk?: { platform: string; dependencyRatio: number; estimatedRiskLoss: number }[];
  };
}

const r_daily = PARAMS.r_carry / 365;

export async function calculateOpportunityLosses(
  organizationId: string,
  repos: {
    analyticsQuery: IOsAnalyticsQueryRepository;
    product: IOsProductRepository;
    dependency: IOsDependencyRepository;
  },
): Promise<OpportunityLossResult> {
  const now = new Date();
  const twentyEightDaysAgo = new Date();
  twentyEightDaysAgo.setDate(twentyEightDaysAgo.getDate() - 28);

  const [inventoryResult, skuResult, adResult, depResult] = await Promise.all([
    calculateInventoryHoldingLoss(organizationId, repos, twentyEightDaysAgo),
    calculateUnprofitableSkuLoss(organizationId, repos, twentyEightDaysAgo),
    calculateAdWasteLoss(organizationId, repos, twentyEightDaysAgo),
    calculateDependencyRiskLoss(organizationId, repos),
  ]);

  const totalLoss =
    inventoryResult.totalLoss +
    skuResult.totalLoss +
    adResult.totalLoss +
    depResult.totalLoss;

  return {
    organizationId,
    calculatedDate: now,
    inventoryHoldingLoss: inventoryResult.totalLoss.toFixed(2),
    unprofitableSkuLoss: skuResult.totalLoss.toFixed(2),
    adWasteLoss: adResult.totalLoss.toFixed(2),
    dependencyRiskLoss: depResult.totalLoss.toFixed(2),
    totalLoss: totalLoss.toFixed(2),
    details: {
      inventoryItems: inventoryResult.items,
      unprofitableSkus: skuResult.items,
      adWasteItems: adResult.items,
      dependencyRisk: depResult.items,
    },
  };
}

async function calculateInventoryHoldingLoss(
  organizationId: string,
  repos: { product: IOsProductRepository; analyticsQuery: IOsAnalyticsQueryRepository },
  dateFrom: Date,
) {
  const products = await repos.product.getProducts({ organizationId });
  const storeIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);
  const items: { productName: string; sku: string | null; holdingCost: number; daysHeld: number; stockValue: number }[] = [];
  let totalLoss = 0;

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
    const staleDays = Math.max(0, doi - PARAMS.D_stale);

    if (staleDays <= 0) continue;

    const holdingCost = inventoryValue * r_daily * Math.min(30, staleDays);

    if (holdingCost > 0) {
      items.push({
        productName: product.name,
        sku: product.sku || null,
        holdingCost: parseFloat(holdingCost.toFixed(2)),
        daysHeld: Math.round(doi),
        stockValue: parseFloat(inventoryValue.toFixed(2)),
      });
      totalLoss += holdingCost;
    }
  }

  return { totalLoss: parseFloat(totalLoss.toFixed(2)), items };
}

async function calculateUnprofitableSkuLoss(
  organizationId: string,
  repos: { product: IOsProductRepository; analyticsQuery: IOsAnalyticsQueryRepository },
  dateFrom: Date,
) {
  const products = await repos.product.getProducts({ organizationId });
  const storeIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);
  const items: { productName: string; sku: string | null; revenue: number; cost: number; adCost: number; loss: number }[] = [];
  let totalLoss = 0;

  const totalAdCost = await repos.analyticsQuery.getTotalAdCost(organizationId, dateFrom);

  let grandTotalRevenue = 0;
  const productSalesData: { product: any; totalSold: number; revenue: number; variableCost: number }[] = [];

  for (const product of products) {
    const unitPrice = product.unitPrice ? parseFloat(product.unitPrice) : 0;
    const costPrice = product.costPrice ? parseFloat(product.costPrice) : 0;

    let totalSold = 0;
    if (storeIds.length > 0) {
      totalSold = await repos.analyticsQuery.getSalesTotal(storeIds, product.name, dateFrom);
    }

    const revenue = totalSold * unitPrice;
    const variableCost = totalSold * costPrice;
    grandTotalRevenue += revenue;
    productSalesData.push({ product, totalSold, revenue, variableCost });
  }

  for (const pd of productSalesData) {
    const adCostShare = grandTotalRevenue > 0 ? (pd.revenue / grandTotalRevenue) * totalAdCost : 0;
    const contribProfit = pd.revenue - pd.variableCost - adCostShare;

    if (contribProfit < 0) {
      const loss = Math.abs(contribProfit);
      items.push({
        productName: pd.product.name,
        sku: pd.product.sku || null,
        revenue: parseFloat(pd.revenue.toFixed(2)),
        cost: parseFloat(pd.variableCost.toFixed(2)),
        adCost: parseFloat(adCostShare.toFixed(2)),
        loss: parseFloat(loss.toFixed(2)),
      });
      totalLoss += loss;
    }
  }

  return { totalLoss: parseFloat(totalLoss.toFixed(2)), items };
}

async function calculateAdWasteLoss(
  organizationId: string,
  repos: { analyticsQuery: IOsAnalyticsQueryRepository },
  dateFrom: Date,
) {
  const storeIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);
  const items: { campaignName: string; platform: string; adCost: number; contributionProfit: number; waste: number }[] = [];
  let totalLoss = 0;

  const adCostRows = await repos.analyticsQuery.getAdCostsByCampaign(organizationId, dateFrom);

  let totalProfit = 0;
  if (storeIds.length > 0) {
    const periodEnd = new Date();
    const platformData = await repos.analyticsQuery.getPlatformRevenue(storeIds, dateFrom, periodEnd);
    for (const row of platformData) {
      totalProfit += parseFloat(row.profit || '0');
    }
  }

  const totalAdSpend = adCostRows.reduce((sum: number, r) => sum + r.totalCost, 0);

  for (const row of adCostRows) {
    const adCost = row.totalCost;
    const costShare = totalAdSpend > 0 ? adCost / totalAdSpend : 0;
    const contributionProfit = Math.max(0, totalProfit * costShare);
    const waste = Math.max(0, adCost - contributionProfit);

    if (waste > 0) {
      items.push({
        campaignName: row.campaignName,
        platform: row.platform,
        adCost: parseFloat(adCost.toFixed(2)),
        contributionProfit: parseFloat(contributionProfit.toFixed(2)),
        waste: parseFloat(waste.toFixed(2)),
      });
      totalLoss += waste;
    }
  }

  return { totalLoss: parseFloat(totalLoss.toFixed(2)), items };
}

async function calculateDependencyRiskLoss(
  organizationId: string,
  repos: { dependency: IOsDependencyRepository; analyticsQuery: IOsAnalyticsQueryRepository },
) {
  const items: { platform: string; dependencyRatio: number; estimatedRiskLoss: number }[] = [];
  let totalLoss = 0;

  const storeIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);
  if (storeIds.length === 0) return { totalLoss: 0, items };

  const periodEnd = new Date();
  const periodStart = new Date();
  periodStart.setDate(periodStart.getDate() - 30);
  const platformData = await repos.analyticsQuery.getPlatformRevenue(storeIds, periodStart, periodEnd);

  const totalRevenue = platformData.reduce((sum: number, r: any) => sum + parseFloat(r.revenue || '0'), 0);
  if (totalRevenue <= 0) return { totalLoss: 0, items };

  const shares = platformData.map(r => {
    const rev = parseFloat(r.revenue || '0');
    return rev / totalRevenue;
  });
  const hhi = shares.reduce((sum, s) => sum + s * s, 0);

  const riskFactor = Math.max(0, Math.min(1, (hhi - PARAMS.dep_risk_hhi_low) / (PARAMS.dep_risk_hhi_high - PARAMS.dep_risk_hhi_low)));

  if (riskFactor <= 0) return { totalLoss: 0, items };

  const dependencyRiskLoss30d = totalRevenue * PARAMS.dep_risk_coefficient * riskFactor;

  for (const row of platformData) {
    const revenue = parseFloat(row.revenue || '0');
    const share = revenue / totalRevenue;
    if (share > 0.3) {
      const platformRisk = revenue * PARAMS.dep_risk_coefficient * riskFactor;
      items.push({
        platform: row.platform || '',
        dependencyRatio: parseFloat((share * 100).toFixed(2)),
        estimatedRiskLoss: parseFloat(platformRisk.toFixed(2)),
      });
    }
  }

  totalLoss = parseFloat(dependencyRiskLoss30d.toFixed(2));
  return { totalLoss, items };
}
