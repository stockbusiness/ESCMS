import type { IOsAnalyticsQueryRepository, IOsProductRepository, IOsDependencyRepository } from "../repositories/types";
import { PARAMS } from "./constants";

export interface PullbackCandidate {
  actionType: "sku_stop" | "customer_unprofitable" | "ad_stop" | "mall_dependency";
  targetName: string;
  targetId?: string;
  confidenceScore: number;
  estimatedImprovement: number;
  reason: string;
  currentMetrics: Record<string, number>;
}

export async function generatePullbackDecisions(
  organizationId: string,
  repos: {
    analyticsQuery: IOsAnalyticsQueryRepository;
    product: IOsProductRepository;
    dependency: IOsDependencyRepository;
  },
): Promise<PullbackCandidate[]> {
  const candidates: PullbackCandidate[] = [];

  const [skuCandidates, customerCandidates, adCandidates, depCandidates] = await Promise.all([
    detectSkuStopCandidates(organizationId, repos),
    detectUnprofitableCustomers(organizationId, repos),
    detectAdStopCandidates(organizationId, repos),
    detectMallDependencyRisk(organizationId, repos),
  ]);

  candidates.push(...skuCandidates, ...customerCandidates, ...adCandidates, ...depCandidates);
  candidates.sort((a, b) => b.estimatedImprovement - a.estimatedImprovement);
  return candidates.slice(0, 5);
}

export function calcConfidenceScore(
  validDays: number,
  orderCount: number,
  missingDays: number,
  robustCv: number,
): number {
  let daysScore: number;
  if (validDays >= 28) daysScore = 100;
  else if (validDays >= 21) daysScore = 70 + (validDays - 21) * (30 / 7);
  else if (validDays >= 14) daysScore = 40 + (validDays - 14) * (30 / 7);
  else daysScore = 0;

  let nScore: number;
  if (orderCount >= 200) nScore = 100;
  else if (orderCount >= 50) nScore = 40 + (orderCount - 50) * (60 / 150);
  else if (orderCount >= 10) nScore = 10 + (orderCount - 10) * (30 / 40);
  else nScore = 0;

  const missRate = missingDays / 28;
  let missScore: number;
  if (missRate <= 0.05) missScore = 100;
  else if (missRate <= 0.30) missScore = 100 - (missRate - 0.05) * (100 / 0.25);
  else missScore = 0;

  let stabilityScore: number;
  if (robustCv <= 0.20) stabilityScore = 100;
  else if (robustCv <= 0.60) stabilityScore = 100 - (robustCv - 0.20) * (100 / 0.40);
  else stabilityScore = 0;

  return Math.round(
    PARAMS.w_days * daysScore +
    PARAMS.w_n * nScore +
    PARAMS.w_miss * missScore +
    PARAMS.w_stab * stabilityScore,
  );
}

function median(arr: number[]): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function mad(arr: number[]): number {
  const med = median(arr);
  const deviations = arr.map(v => Math.abs(v - med));
  return median(deviations);
}

async function getDataQualityParams(
  repos: { analyticsQuery: IOsAnalyticsQueryRepository },
  storeIds: string[],
  dateFrom: Date,
  dateTo: Date,
): Promise<{ validDays: number; orderCount: number; missingDays: number; robustCv: number }> {
  if (storeIds.length === 0) {
    return { validDays: 0, orderCount: 0, missingDays: 28, robustCv: 0 };
  }

  const [dailyRevenue, orderCount] = await Promise.all([
    repos.analyticsQuery.getDailyRevenue(storeIds, dateFrom, dateTo),
    repos.analyticsQuery.getOrderCountByPeriod(storeIds, dateFrom, dateTo),
  ]);

  const dailyValues = dailyRevenue.map(d => d.revenue);
  const validDays = dailyValues.length;
  const missingDays = Math.max(0, 28 - validDays);
  const robustCv = dailyValues.length > 1
    ? mad(dailyValues) / Math.max(PARAMS.epsilon, median(dailyValues))
    : 0;

  return { validDays, orderCount, missingDays, robustCv };
}

async function detectSkuStopCandidates(
  organizationId: string,
  repos: { product: IOsProductRepository; analyticsQuery: IOsAnalyticsQueryRepository },
): Promise<PullbackCandidate[]> {
  const candidates: PullbackCandidate[] = [];
  const products = await repos.product.getProducts({ organizationId });
  const storeIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);

  if (products.length === 0 || storeIds.length === 0) return candidates;

  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - 28);
  const dateTo = new Date();

  const dq = await getDataQualityParams(repos, storeIds, dateFrom, dateTo);

  const productData: { product: any; revenue: number; cost: number; totalSold: number }[] = [];
  let grandTotalRevenue = 0;

  for (const product of products) {
    const unitPrice = product.unitPrice ? parseFloat(product.unitPrice) : 0;
    const costPrice = product.costPrice ? parseFloat(product.costPrice) : 0;
    const totalSold = await repos.analyticsQuery.getSalesTotal(storeIds, product.name, dateFrom);
    const revenue = totalSold * unitPrice;
    const cost = totalSold * costPrice;
    grandTotalRevenue += revenue;
    productData.push({ product, revenue, cost, totalSold });
  }

  productData.sort((a, b) => b.revenue - a.revenue);

  let cumulativeShare = 0;
  for (const pd of productData) {
    const revenueShare = grandTotalRevenue > 0 ? (pd.revenue / grandTotalRevenue) * 100 : 0;
    cumulativeShare += revenueShare;

    if (cumulativeShare > 95) {
      const margin = pd.revenue > 0 ? ((pd.revenue - pd.cost) / pd.revenue) * 100 : 0;
      const loss = pd.cost - pd.revenue;

      if (margin < 0 || margin < 5) {
        const estimatedImprovement = loss > 0 ? loss : pd.cost * 0.1;
        const confidence = calcConfidenceScore(dq.validDays, dq.orderCount, dq.missingDays, dq.robustCv);

        candidates.push({
          actionType: "sku_stop",
          targetName: pd.product.name,
          targetId: pd.product.id,
          confidenceScore: confidence,
          estimatedImprovement: parseFloat(estimatedImprovement.toFixed(2)),
          reason: `C-rank SKU: 利益率${margin.toFixed(1)}%`,
          currentMetrics: {
            revenue: parseFloat(pd.revenue.toFixed(2)),
            cost: parseFloat(pd.cost.toFixed(2)),
            margin: parseFloat(margin.toFixed(2)),
          },
        });
      }
    }
  }

  return candidates;
}

async function detectUnprofitableCustomers(
  organizationId: string,
  repos: { analyticsQuery: IOsAnalyticsQueryRepository },
): Promise<PullbackCandidate[]> {
  const candidates: PullbackCandidate[] = [];
  const storeIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);
  if (storeIds.length === 0) return candidates;

  const periodEnd = new Date();
  const periodStart = new Date();
  periodStart.setDate(periodStart.getDate() - 90);

  const dateFrom28 = new Date();
  dateFrom28.setDate(dateFrom28.getDate() - 28);

  const [rows, dq] = await Promise.all([
    repos.analyticsQuery.getUnprofitableCustomers(storeIds, periodStart, periodEnd, 10),
    getDataQualityParams(repos, storeIds, dateFrom28, periodEnd),
  ]);

  for (const row of rows) {
    const loss = Math.abs(row.totalProfit);
    const confidence = calcConfidenceScore(dq.validDays, dq.orderCount, dq.missingDays, dq.robustCv);

    candidates.push({
      actionType: "customer_unprofitable",
      targetName: row.customerName || '不明',
      targetId: row.customerId || undefined,
      confidenceScore: confidence,
      estimatedImprovement: parseFloat(loss.toFixed(2)),
      reason: `顧客利益: ¥${row.totalProfit.toFixed(0)} (${row.orderCount}件の注文)`,
      currentMetrics: {
        revenue: parseFloat(row.totalRevenue.toFixed(2)),
        profit: parseFloat(row.totalProfit.toFixed(2)),
        orderCount: row.orderCount,
      },
    });
  }

  return candidates;
}

async function detectAdStopCandidates(
  organizationId: string,
  repos: { analyticsQuery: IOsAnalyticsQueryRepository },
): Promise<PullbackCandidate[]> {
  const candidates: PullbackCandidate[] = [];
  const storeIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);

  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - 28);
  const dateTo = new Date();

  const adCostRows = await repos.analyticsQuery.getAdCostsByCampaign(organizationId, dateFrom);
  if (adCostRows.length === 0) return candidates;

  const dq = await getDataQualityParams(repos, storeIds, dateFrom, dateTo);

  let totalProfit = 0;
  if (storeIds.length > 0) {
    const platformData = await repos.analyticsQuery.getPlatformRevenue(storeIds, dateFrom, dateTo);
    for (const row of platformData) {
      totalProfit += parseFloat(row.profit || '0');
    }
  }

  const totalAdSpend = adCostRows.reduce((sum: number, r) => sum + r.totalCost, 0);

  for (const row of adCostRows) {
    const adCost = row.totalCost;
    const costShare = totalAdSpend > 0 ? adCost / totalAdSpend : 0;
    const contributionProfit = totalProfit * costShare;

    if (adCost > contributionProfit) {
      const waste = adCost - contributionProfit;
      const roas = adCost > 0 ? contributionProfit / adCost : 0;
      const confidence = calcConfidenceScore(dq.validDays, dq.orderCount, dq.missingDays, dq.robustCv);

      candidates.push({
        actionType: "ad_stop",
        targetName: row.campaignName || '',
        confidenceScore: confidence,
        estimatedImprovement: parseFloat(waste.toFixed(2)),
        reason: `ROAS: ${(roas * 100).toFixed(1)}%, 広告費: ¥${adCost.toFixed(0)}, 貢献利益: ¥${contributionProfit.toFixed(0)}`,
        currentMetrics: {
          adCost: parseFloat(adCost.toFixed(2)),
          contributionProfit: parseFloat(contributionProfit.toFixed(2)),
          roas: parseFloat(roas.toFixed(4)),
          waste: parseFloat(waste.toFixed(2)),
        },
      });
    }
  }

  return candidates;
}

async function detectMallDependencyRisk(
  organizationId: string,
  repos: { dependency: IOsDependencyRepository; analyticsQuery: IOsAnalyticsQueryRepository },
): Promise<PullbackCandidate[]> {
  const candidates: PullbackCandidate[] = [];
  const storeIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);
  if (storeIds.length === 0) return candidates;

  const periodEnd = new Date();
  const periodStart = new Date();
  periodStart.setDate(periodStart.getDate() - 28);

  const [platformData, dq] = await Promise.all([
    repos.analyticsQuery.getPlatformRevenue(storeIds, periodStart, periodEnd),
    getDataQualityParams(repos, storeIds, periodStart, periodEnd),
  ]);

  const totalRevenue = platformData.reduce((sum: number, r: any) => sum + parseFloat(r.revenue || '0'), 0);
  if (totalRevenue <= 0) return candidates;

  const shares = platformData.map(r => parseFloat(r.revenue || '0') / totalRevenue);
  const topShare = Math.max(...shares, 0);

  if (topShare < PARAMS.top_share_hi) return candidates;

  for (let i = 0; i < platformData.length; i++) {
    const row = platformData[i];
    const revenue = parseFloat(row.revenue || '0');
    const depRatio = totalRevenue > 0 ? (revenue / totalRevenue) * 100 : 0;

    if (depRatio >= PARAMS.top_share_hi * 100) {
      const riskFactor = depRatio > 80 ? 0.2 : 0.1;
      const estimatedRisk = revenue * riskFactor;
      const confidence = calcConfidenceScore(dq.validDays, dq.orderCount, dq.missingDays, dq.robustCv);

      candidates.push({
        actionType: "mall_dependency",
        targetName: row.platform || '',
        confidenceScore: confidence,
        estimatedImprovement: parseFloat(estimatedRisk.toFixed(2)),
        reason: `売上依存度: ${depRatio.toFixed(1)}% (${row.platform})`,
        currentMetrics: {
          revenue: parseFloat(revenue.toFixed(2)),
          dependencyRatio: parseFloat(depRatio.toFixed(2)),
          totalRevenue: parseFloat(totalRevenue.toFixed(2)),
        },
      });
    }
  }

  return candidates;
}
