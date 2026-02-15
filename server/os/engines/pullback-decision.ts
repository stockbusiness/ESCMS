import type { IOsAnalyticsQueryRepository, IOsProductRepository, IOsDependencyRepository } from "../repositories/types";

export interface PullbackCandidate {
  actionType: "sku_stop" | "customer_unprofitable" | "ad_stop" | "mall_dependency";
  targetName: string;
  targetId?: string;
  recommendation: "strong" | "moderate" | "watch";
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

async function detectSkuStopCandidates(
  organizationId: string,
  repos: { product: IOsProductRepository; analyticsQuery: IOsAnalyticsQueryRepository },
): Promise<PullbackCandidate[]> {
  const candidates: PullbackCandidate[] = [];
  const products = await repos.product.getProducts({ organizationId });
  const storeIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);

  if (products.length === 0 || storeIds.length === 0) return candidates;

  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - 30);

  const productData: { product: any; revenue: number; cost: number; totalSold: number; turnoverRate: number }[] = [];
  let grandTotalRevenue = 0;

  for (const product of products) {
    const unitPrice = product.unitPrice ? parseFloat(product.unitPrice) : 0;
    const costPrice = product.costPrice ? parseFloat(product.costPrice) : 0;
    const totalSold = await repos.analyticsQuery.getSalesTotal(storeIds, product.name, dateFrom);
    const revenue = totalSold * unitPrice;
    const cost = totalSold * costPrice;

    const currentStock = (product.inventory || []).reduce(
      (sum: number, inv: any) => sum + (inv.quantity || 0),
      0,
    );
    const avgInventory = currentStock > 0 ? (currentStock + (currentStock + totalSold)) / 2 : 0;
    const turnoverRate = avgInventory > 0 ? totalSold / avgInventory : 0;

    grandTotalRevenue += revenue;
    productData.push({ product, revenue, cost, totalSold, turnoverRate });
  }

  productData.sort((a, b) => b.revenue - a.revenue);

  let cumulativeShare = 0;
  for (const pd of productData) {
    const revenueShare = grandTotalRevenue > 0 ? (pd.revenue / grandTotalRevenue) * 100 : 0;
    cumulativeShare += revenueShare;

    if (cumulativeShare > 90) {
      const margin = pd.revenue > 0 ? ((pd.revenue - pd.cost) / pd.revenue) * 100 : 0;
      const loss = pd.cost - pd.revenue;

      if (margin < 0 || (margin < 5 && pd.turnoverRate < 0.5)) {
        const estimatedImprovement = loss > 0 ? loss : pd.cost * 0.1;
        let recommendation: "strong" | "moderate" | "watch" = "watch";
        let confidenceScore = 50;

        if (margin < -10) {
          recommendation = "strong";
          confidenceScore = 85;
        } else if (margin < 0) {
          recommendation = "moderate";
          confidenceScore = 70;
        }

        candidates.push({
          actionType: "sku_stop",
          targetName: pd.product.name,
          targetId: pd.product.id,
          recommendation,
          confidenceScore,
          estimatedImprovement: parseFloat(estimatedImprovement.toFixed(2)),
          reason: `C-rank SKU: 利益率${margin.toFixed(1)}%, 回転率${pd.turnoverRate.toFixed(2)}`,
          currentMetrics: {
            revenue: parseFloat(pd.revenue.toFixed(2)),
            cost: parseFloat(pd.cost.toFixed(2)),
            margin: parseFloat(margin.toFixed(2)),
            turnoverRate: parseFloat(pd.turnoverRate.toFixed(4)),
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

  const rows = await repos.analyticsQuery.getUnprofitableCustomers(storeIds, periodStart, periodEnd, 10);

  for (const row of rows) {
    const totalProfit = row.totalProfit;
    const totalRevenue = row.totalRevenue;
    const loss = Math.abs(totalProfit);

    let recommendation: "strong" | "moderate" | "watch" = "watch";
    let confidenceScore = 40;

    if (totalProfit < -10000 && row.orderCount >= 3) {
      recommendation = "strong";
      confidenceScore = 80;
    } else if (totalProfit < -5000) {
      recommendation = "moderate";
      confidenceScore = 65;
    }

    candidates.push({
      actionType: "customer_unprofitable",
      targetName: row.customerName || '不明',
      targetId: row.customerId || undefined,
      recommendation,
      confidenceScore,
      estimatedImprovement: parseFloat(loss.toFixed(2)),
      reason: `顧客利益: ¥${totalProfit.toFixed(0)} (${row.orderCount}件の注文)`,
      currentMetrics: {
        revenue: parseFloat(totalRevenue.toFixed(2)),
        profit: parseFloat(totalProfit.toFixed(2)),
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
  dateFrom.setDate(dateFrom.getDate() - 30);

  const adCostRows = await repos.analyticsQuery.getAdCostsByCampaign(organizationId, dateFrom);

  if (adCostRows.length === 0) return candidates;

  let totalProfit = 0;
  if (storeIds.length > 0) {
    const periodEnd = new Date();
    const platformData = await repos.analyticsQuery.getPlatformRevenue(storeIds, dateFrom, periodEnd);
    for (const row of platformData) {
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
      const roas = adCost > 0 ? contributionProfit / adCost : 0;

      let recommendation: "strong" | "moderate" | "watch" = "watch";
      let confidenceScore = 50;

      if (roas < 0.5) {
        recommendation = "strong";
        confidenceScore = 80;
      } else if (roas < 1.0) {
        recommendation = "moderate";
        confidenceScore = 65;
      }

      candidates.push({
        actionType: "ad_stop",
        targetName: row.campaignName || '',
        recommendation,
        confidenceScore,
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

  const latest = await repos.dependency.getLatestDependencyMetrics(organizationId);
  if (!latest) return candidates;

  const mallDep = parseFloat(latest.mallDependencyRatio || '0');
  if (mallDep <= 60) return candidates;

  const storeIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);
  if (storeIds.length === 0) return candidates;

  const periodEnd = new Date();
  const periodStart = new Date();
  periodStart.setDate(periodStart.getDate() - 30);
  const platformData = await repos.analyticsQuery.getPlatformRevenue(storeIds, periodStart, periodEnd);

  const totalRevenue = platformData.reduce((sum: number, r: any) => sum + parseFloat(r.revenue || '0'), 0);

  for (const row of platformData) {
    const revenue = parseFloat(row.revenue || '0');
    const depRatio = totalRevenue > 0 ? (revenue / totalRevenue) * 100 : 0;

    if (depRatio > 60) {
      const riskFactor = depRatio > 80 ? 0.2 : 0.1;
      const estimatedRisk = revenue * riskFactor;

      let recommendation: "strong" | "moderate" | "watch" = "watch";
      let confidenceScore = 60;

      if (depRatio > 80) {
        recommendation = "strong";
        confidenceScore = 85;
      } else if (depRatio > 70) {
        recommendation = "moderate";
        confidenceScore = 70;
      }

      candidates.push({
        actionType: "mall_dependency",
        targetName: row.platform || '',
        recommendation,
        confidenceScore,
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
