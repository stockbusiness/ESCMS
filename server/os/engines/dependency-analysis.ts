import { type InsertDependencyMetric } from "@shared/schema";
import type { IOsDependencyRepository, IOsAnalyticsQueryRepository } from "../repositories/types";

export interface DependencyAnalysisRepositories {
  dependency: IOsDependencyRepository;
  analyticsQuery: IOsAnalyticsQueryRepository;
}

export async function calculateDependencyMetrics(organizationId: string, periodDays: number = 30, repos: DependencyAnalysisRepositories): Promise<any> {
  const periodEnd = new Date();
  const periodStart = new Date();
  periodStart.setDate(periodStart.getDate() - periodDays);

  const orgStoreIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);

  if (orgStoreIds.length === 0) {
    const emptyMetrics: InsertDependencyMetric = {
      organizationId,
      periodStart,
      periodEnd,
      mallDependencyRatio: '0',
      topMallPlatform: '',
      skuConcentrationRatio: '0',
      customerDependencyRatio: '0',
      profitConcentrationIndex: '0',
      hhi: '0',
    };
    return repos.dependency.createDependencyMetrics(emptyMetrics);
  }

  const rows = await repos.analyticsQuery.getPlatformRevenue(orgStoreIds, periodStart, periodEnd);

  const totalRevenue = rows.reduce((sum: number, r: any) => sum + parseFloat(r.revenue || '0'), 0);
  const totalProfit = rows.reduce((sum: number, r: any) => sum + parseFloat(r.profit || '0'), 0);

  let mallDependencyRatio = 0;
  let topMallPlatform = '';
  let profitConcentrationIndex = 0;
  let topProfitPlatform = '';
  let hhi = 0;

  if (totalRevenue > 0) {
    const topRevenueRow = rows[0];
    mallDependencyRatio = (parseFloat(topRevenueRow?.revenue || '0') / totalRevenue) * 100;
    topMallPlatform = topRevenueRow?.platform || '';

    for (const row of rows) {
      const share = (parseFloat(row.revenue || '0') / totalRevenue) * 100;
      hhi += share * share;
    }
  }

  if (totalProfit > 0) {
    let maxProfit = 0;
    for (const row of rows) {
      const p = parseFloat(row.profit || '0');
      if (p > maxProfit) {
        maxProfit = p;
        topProfitPlatform = row.platform;
      }
    }
    profitConcentrationIndex = (maxProfit / totalProfit) * 100;
  }

  const topSkus = await repos.analyticsQuery.getTopSkuRevenue(orgStoreIds, periodStart, periodEnd, 5);
  const totalSkuRevenue = await repos.analyticsQuery.getTotalSkuRevenue(orgStoreIds, periodStart, periodEnd);
  const top5SkuRevenue = topSkus.reduce((s, r) => s + r.revenue, 0);
  const skuConcentrationRatio = totalSkuRevenue > 0 ? (top5SkuRevenue / totalSkuRevenue) * 100 : 0;

  const topCustomers = await repos.analyticsQuery.getTopCustomerRevenue(orgStoreIds, periodStart, periodEnd, 10);
  const totalCustomerRevenue = await repos.analyticsQuery.getTotalCustomerRevenue(orgStoreIds, periodStart, periodEnd);
  const top10CustomerRevenue = topCustomers.reduce((s, r) => s + r.revenue, 0);
  const customerDependencyRatio = totalCustomerRevenue > 0 ? (top10CustomerRevenue / totalCustomerRevenue) * 100 : 0;

  const metrics: InsertDependencyMetric = {
    organizationId,
    periodStart,
    periodEnd,
    mallDependencyRatio: mallDependencyRatio.toFixed(4),
    topMallPlatform,
    skuConcentrationRatio: skuConcentrationRatio.toFixed(4),
    customerDependencyRatio: customerDependencyRatio.toFixed(4),
    profitConcentrationIndex: profitConcentrationIndex.toFixed(4),
    topProfitPlatform,
    hhi: hhi.toFixed(2),
    details: {
      platformBreakdown: rows.map((r: any) => ({
        platform: r.platform,
        revenue: parseFloat(r.revenue || '0'),
        profit: parseFloat(r.profit || '0'),
        orderCount: r.order_count,
        revenueShare: totalRevenue > 0 ? ((parseFloat(r.revenue || '0') / totalRevenue) * 100).toFixed(2) : '0',
      })),
      topSkus: topSkus.map(r => ({
        name: r.productName,
        revenue: r.revenue,
      })),
      topCustomers: topCustomers.map(r => ({
        name: r.customerName,
        revenue: r.revenue,
      })),
    },
  };

  const saved = await repos.dependency.createDependencyMetrics(metrics);

  return {
    ...saved,
    riskLevel: getHHIRiskLevel(hhi),
    mallDependencyRatio,
    skuConcentrationRatio,
    customerDependencyRatio,
    profitConcentrationIndex,
    hhi,
  };
}

function getHHIRiskLevel(hhi: number): string {
  if (hhi < 1500) return 'low';
  if (hhi < 2500) return 'moderate';
  return 'high';
}
