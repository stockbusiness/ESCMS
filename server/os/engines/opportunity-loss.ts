import { type InsertOsOpportunityLoss } from "@shared/schema";
import type { IOsAnalyticsQueryRepository, IOsProductRepository, IOsDependencyRepository } from "../repositories/types";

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

const ANNUAL_CAPITAL_COST_RATE = 0.05;
const DAILY_CAPITAL_COST_RATE = ANNUAL_CAPITAL_COST_RATE / 365;

export async function calculateOpportunityLosses(
  organizationId: string,
  repos: {
    analyticsQuery: IOsAnalyticsQueryRepository;
    product: IOsProductRepository;
    dependency: IOsDependencyRepository;
  },
): Promise<OpportunityLossResult> {
  const now = new Date();
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [inventoryResult, skuResult, adResult, depResult] = await Promise.all([
    calculateInventoryHoldingLoss(organizationId, repos),
    calculateUnprofitableSkuLoss(organizationId, repos, thirtyDaysAgo),
    calculateAdWasteLoss(organizationId, repos, thirtyDaysAgo),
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
) {
  const products = await repos.product.getProducts({ organizationId });
  const storeIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);
  const items: { productName: string; sku: string | null; holdingCost: number; daysHeld: number; stockValue: number }[] = [];
  let totalLoss = 0;

  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - 30);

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

    const holdingCost = stockValue * DAILY_CAPITAL_COST_RATE * daysHeld;

    if (holdingCost > 0) {
      items.push({
        productName: product.name,
        sku: product.sku || null,
        holdingCost: parseFloat(holdingCost.toFixed(2)),
        daysHeld,
        stockValue: parseFloat(stockValue.toFixed(2)),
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

  const adCostRows = await repos.analyticsQuery.getAdCostsByCampaign(organizationId, dateFrom);
  const adCostMap = new Map<string, number>();
  for (const row of adCostRows) {
    adCostMap.set(row.campaignName, row.totalCost);
  }

  const totalAdCost = await repos.analyticsQuery.getTotalAdCost(organizationId, dateFrom);

  for (const product of products) {
    const unitPrice = product.unitPrice ? parseFloat(product.unitPrice) : 0;
    const costPrice = product.costPrice ? parseFloat(product.costPrice) : 0;

    let totalSold = 0;
    if (storeIds.length > 0) {
      totalSold = await repos.analyticsQuery.getSalesTotal(storeIds, product.name, dateFrom);
    }

    const revenue = totalSold * unitPrice;
    const variableCost = totalSold * costPrice;

    const totalRevenue = products.reduce((sum, p) => {
      const price = p.unitPrice ? parseFloat(p.unitPrice) : 0;
      return sum + price;
    }, 0);
    const adCostShare = totalRevenue > 0 ? (revenue / totalRevenue) * totalAdCost : 0;

    const profit = revenue - variableCost - adCostShare;
    if (profit < 0) {
      const loss = Math.abs(profit);
      items.push({
        productName: product.name,
        sku: product.sku || null,
        revenue: parseFloat(revenue.toFixed(2)),
        cost: parseFloat(variableCost.toFixed(2)),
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

  let totalRevenue = 0;
  let totalProfit = 0;
  if (storeIds.length > 0) {
    const periodEnd = new Date();
    const platformData = await repos.analyticsQuery.getPlatformRevenue(storeIds, dateFrom, periodEnd);
    for (const row of platformData) {
      totalRevenue += parseFloat(row.revenue || '0');
      totalProfit += parseFloat(row.profit || '0');
    }
  }

  const totalAdSpend = adCostRows.reduce(
    (sum: number, r) => sum + r.totalCost,
    0,
  );

  for (const row of adCostRows) {
    const adCost = row.totalCost;
    const costShare = totalAdSpend > 0 ? adCost / totalAdSpend : 0;
    const contributionProfit = totalProfit * costShare;

    if (adCost > contributionProfit) {
      const waste = adCost - contributionProfit;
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

  const latest = await repos.dependency.getLatestDependencyMetrics(organizationId);
  if (!latest) return { totalLoss: 0, items };

  const hhi = parseFloat(latest.hhi || '0');
  if (hhi <= 2500) return { totalLoss: 0, items };

  const storeIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);
  if (storeIds.length === 0) return { totalLoss: 0, items };

  const periodEnd = new Date();
  const periodStart = new Date();
  periodStart.setDate(periodStart.getDate() - 30);
  const platformData = await repos.analyticsQuery.getPlatformRevenue(storeIds, periodStart, periodEnd);

  const totalRevenue = platformData.reduce((sum: number, r: any) => sum + parseFloat(r.revenue || '0'), 0);
  if (totalRevenue <= 0) return { totalLoss: 0, items };

  const riskFactor = hhi > 4000 ? 0.2 : 0.1;

  for (const row of platformData) {
    const revenue = parseFloat(row.revenue || '0');
    const dependencyRatio = (revenue / totalRevenue) * 100;

    if (dependencyRatio > 40) {
      const riskLoss = revenue * (dependencyRatio / 100) * riskFactor;
      items.push({
        platform: row.platform || '',
        dependencyRatio: parseFloat(dependencyRatio.toFixed(2)),
        estimatedRiskLoss: parseFloat(riskLoss.toFixed(2)),
      });
      totalLoss += riskLoss;
    }
  }

  return { totalLoss: parseFloat(totalLoss.toFixed(2)), items };
}
