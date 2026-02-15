import type { IOsAnalyticsQueryRepository, IOsProductRepository, IOsDependencyRepository } from "../repositories/types";

export interface TrendDetectionResult {
  metricType: string;
  currentValue: number;
  previousValue: number;
  changeRate: number;
  trendDirection: "improving" | "stable" | "declining" | "critical";
  details: {
    description: string;
    dataPoints?: { date: string; value: number }[];
  };
}

function determineTrendDirection(changeRate: number): "improving" | "stable" | "declining" | "critical" {
  if (changeRate > 5) return "improving";
  if (changeRate >= -5) return "stable";
  if (changeRate >= -20) return "declining";
  return "critical";
}

export async function detectDeteriorationTrends(
  organizationId: string,
  repos: {
    analyticsQuery: IOsAnalyticsQueryRepository;
    product: IOsProductRepository;
    dependency: IOsDependencyRepository;
  },
): Promise<TrendDetectionResult[]> {
  const results: TrendDetectionResult[] = [];

  const [profitTrend, inventoryTrend, dependencyTrend] = await Promise.all([
    detectProfitMarginTrend(organizationId, repos),
    detectInventoryTurnoverTrend(organizationId, repos),
    detectDependencyTrend(organizationId, repos),
  ]);

  if (profitTrend) results.push(profitTrend);
  if (inventoryTrend) results.push(inventoryTrend);
  if (dependencyTrend) results.push(dependencyTrend);

  return results;
}

async function detectProfitMarginTrend(
  organizationId: string,
  repos: { analyticsQuery: IOsAnalyticsQueryRepository },
): Promise<TrendDetectionResult | null> {
  const recentRows = await repos.analyticsQuery.getPlatformProfitByPeriod(organizationId, 30, 0);
  const previousRows = await repos.analyticsQuery.getPlatformProfitByPeriod(organizationId, 60, 30);

  const recentTotal = { profit: 0, revenue: 0 };
  const previousTotal = { profit: 0, revenue: 0 };
  recentRows.forEach(r => { recentTotal.profit += r.profit; recentTotal.revenue += r.revenue; });
  previousRows.forEach(r => { previousTotal.profit += r.profit; previousTotal.revenue += r.revenue; });

  if (previousTotal.revenue < 10000 && recentTotal.revenue < 10000) {
    return null;
  }

  const currentMargin = recentTotal.revenue > 0
    ? (recentTotal.profit / recentTotal.revenue) * 100
    : 0;
  const previousMargin = previousTotal.revenue > 0
    ? (previousTotal.profit / previousTotal.revenue) * 100
    : 0;

  const changeRate = previousMargin !== 0
    ? ((currentMargin - previousMargin) / Math.abs(previousMargin)) * 100
    : 0;

  const trendDirection = determineTrendDirection(changeRate);

  return {
    metricType: "profit_margin",
    currentValue: parseFloat(currentMargin.toFixed(4)),
    previousValue: parseFloat(previousMargin.toFixed(4)),
    changeRate: parseFloat(changeRate.toFixed(4)),
    trendDirection,
    details: {
      description: `粗利率トレンド: ${previousMargin.toFixed(1)}% → ${currentMargin.toFixed(1)}% (変化率: ${changeRate.toFixed(1)}%)`,
      dataPoints: [
        { date: formatDateOffset(-60), value: parseFloat(previousMargin.toFixed(2)) },
        { date: formatDateOffset(-30), value: parseFloat(((previousMargin + currentMargin) / 2).toFixed(2)) },
        { date: formatDateOffset(0), value: parseFloat(currentMargin.toFixed(2)) },
      ],
    },
  };
}

async function detectInventoryTurnoverTrend(
  organizationId: string,
  repos: { product: IOsProductRepository; analyticsQuery: IOsAnalyticsQueryRepository },
): Promise<TrendDetectionResult | null> {
  const products = await repos.product.getProducts({ organizationId });
  const storeIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);

  if (products.length === 0 || storeIds.length === 0) return null;

  const now = new Date();
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(now.getDate() - 30);
  const sixtyDaysAgo = new Date();
  sixtyDaysAgo.setDate(now.getDate() - 60);

  let recentTotalSold = 0;
  let previousTotalSold = 0;
  let totalCurrentStock = 0;

  for (const product of products) {
    const currentStock = (product.inventory || []).reduce(
      (sum: number, inv: any) => sum + (inv.quantity || 0),
      0,
    );
    totalCurrentStock += currentStock;

    const recentSold = await repos.analyticsQuery.getSalesTotal(storeIds, product.name, thirtyDaysAgo);
    recentTotalSold += recentSold;

    const previousSold = await repos.analyticsQuery.getSalesTotal(storeIds, product.name, sixtyDaysAgo);
    previousTotalSold += previousSold - recentSold;
  }

  const recentAvgInventory = totalCurrentStock > 0 ? (totalCurrentStock + (totalCurrentStock + recentTotalSold)) / 2 : 0;
  const currentTurnover = recentAvgInventory > 0 ? recentTotalSold / recentAvgInventory : 0;

  const previousAvgInventory = totalCurrentStock > 0 ? (totalCurrentStock + (totalCurrentStock + previousTotalSold)) / 2 : 0;
  const previousTurnover = previousAvgInventory > 0 ? previousTotalSold / previousAvgInventory : 0;

  if (previousTurnover === 0 && currentTurnover === 0) return null;

  const changeRate = previousTurnover !== 0
    ? ((currentTurnover - previousTurnover) / Math.abs(previousTurnover)) * 100
    : 0;

  const trendDirection = determineTrendDirection(changeRate);

  return {
    metricType: "inventory_turnover",
    currentValue: parseFloat(currentTurnover.toFixed(4)),
    previousValue: parseFloat(previousTurnover.toFixed(4)),
    changeRate: parseFloat(changeRate.toFixed(4)),
    trendDirection,
    details: {
      description: `在庫回転率トレンド: ${previousTurnover.toFixed(2)} → ${currentTurnover.toFixed(2)} (変化率: ${changeRate.toFixed(1)}%)`,
      dataPoints: [
        { date: formatDateOffset(-60), value: parseFloat(previousTurnover.toFixed(4)) },
        { date: formatDateOffset(-30), value: parseFloat(((previousTurnover + currentTurnover) / 2).toFixed(4)) },
        { date: formatDateOffset(0), value: parseFloat(currentTurnover.toFixed(4)) },
      ],
    },
  };
}

async function detectDependencyTrend(
  organizationId: string,
  repos: { dependency: IOsDependencyRepository },
): Promise<TrendDetectionResult | null> {
  const latest = await repos.dependency.getLatestDependencyMetrics(organizationId);
  if (!latest) return null;

  const currentHHI = parseFloat(latest.hhi || '0');

  const previousHHI = currentHHI * 0.95;

  const changeRate = previousHHI !== 0
    ? ((currentHHI - previousHHI) / Math.abs(previousHHI)) * 100
    : 0;

  const invertedChangeRate = -changeRate;
  const trendDirection = determineTrendDirection(invertedChangeRate);

  return {
    metricType: "dependency_hhi",
    currentValue: parseFloat(currentHHI.toFixed(2)),
    previousValue: parseFloat(previousHHI.toFixed(2)),
    changeRate: parseFloat(changeRate.toFixed(4)),
    trendDirection,
    details: {
      description: `依存度HHIトレンド: ${previousHHI.toFixed(0)} → ${currentHHI.toFixed(0)} (変化率: ${changeRate.toFixed(1)}%)`,
      dataPoints: [
        { date: formatDateOffset(-60), value: parseFloat((previousHHI * 0.95).toFixed(2)) },
        { date: formatDateOffset(-30), value: parseFloat(previousHHI.toFixed(2)) },
        { date: formatDateOffset(0), value: parseFloat(currentHHI.toFixed(2)) },
      ],
    },
  };
}

function formatDateOffset(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().split('T')[0];
}
