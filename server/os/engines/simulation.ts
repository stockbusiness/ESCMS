import type { IOsAnalyticsQueryRepository, IOsProductRepository, IOsDependencyRepository } from "../repositories/types";
import { PARAMS } from "./constants";

export interface SimulationRequest {
  actionType: "sku_stop" | "ad_stop" | "mall_dependency";
  targetId?: string;
  targetName: string;
}

export interface SimulationResult {
  actionType: string;
  targetName: string;
  before: {
    opportunityLoss: number;
    cashHealthScore: number;
    monthlyProfit: number;
  };
  after: {
    opportunityLoss: number;
    cashHealthScore: number;
    monthlyProfit: number;
  };
  delta: {
    opportunityLoss: number;
    cashHealthScore: number;
    monthlyProfit: number;
  };
  projectedDays: number;
  narrative: string;
}

export async function simulateAction(
  organizationId: string,
  request: SimulationRequest,
  repos: {
    analyticsQuery: IOsAnalyticsQueryRepository;
    product: IOsProductRepository;
    dependency: IOsDependencyRepository;
  },
  currentMetrics: {
    totalLoss: number;
    cashHealthScore: number;
    monthlyProfit: number;
  },
): Promise<SimulationResult> {
  const projectedDays = 30;

  switch (request.actionType) {
    case "sku_stop":
      return simulateSkuStop(organizationId, request, repos, currentMetrics, projectedDays);
    case "ad_stop":
      return simulateAdStop(organizationId, request, repos, currentMetrics, projectedDays);
    case "mall_dependency":
      return simulateMallDiversification(organizationId, request, repos, currentMetrics, projectedDays);
    default:
      return buildDefaultResult(request, currentMetrics, projectedDays);
  }
}

async function simulateSkuStop(
  organizationId: string,
  request: SimulationRequest,
  repos: {
    product: IOsProductRepository;
    analyticsQuery: IOsAnalyticsQueryRepository;
  },
  current: { totalLoss: number; cashHealthScore: number; monthlyProfit: number },
  projectedDays: number,
): Promise<SimulationResult> {
  let skuLossSaved = 0;
  let inventoryCostSaved = 0;
  let revenueRemoved = 0;
  let costRemoved = 0;

  if (request.targetId) {
    const products = await repos.product.getProducts({ organizationId });
    const product = products.find((p: any) => p.id === request.targetId || p.name === request.targetName);

    if (product) {
      const unitPrice = product.unitPrice ? parseFloat(product.unitPrice) : 0;
      const costPrice = product.costPrice ? parseFloat(product.costPrice) : 0;
      const stock = (product.inventory || []).reduce((s: number, i: any) => s + (i.quantity || 0), 0);

      const storeIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);
      const dateFrom = new Date();
      dateFrom.setDate(dateFrom.getDate() - 28);

      let totalSold = 0;
      if (storeIds.length > 0) {
        totalSold = await repos.analyticsQuery.getSalesTotal(storeIds, product.name, dateFrom);
      }

      revenueRemoved = totalSold * unitPrice;
      costRemoved = totalSold * costPrice;
      skuLossSaved = Math.max(0, costRemoved - revenueRemoved);

      const inventoryValue = costPrice * stock;
      const avgDaily = totalSold / 28;
      const doi = avgDaily > PARAMS.epsilon ? stock / avgDaily : 9999;
      const staleDays = Math.max(0, doi - PARAMS.D_stale);
      if (staleDays > 0) {
        inventoryCostSaved = inventoryValue * (PARAMS.r_carry / 365) * Math.min(30, staleDays);
      }
    }
  }

  const totalSaved = skuLossSaved + inventoryCostSaved;
  const afterLoss = Math.max(0, current.totalLoss - totalSaved);
  const profitGain = skuLossSaved;
  const afterProfit = current.monthlyProfit + profitGain;

  const cashImprovement = Math.min(15, Math.round((totalSaved / Math.max(1, current.totalLoss)) * 20));
  const afterCash = Math.min(100, current.cashHealthScore + cashImprovement);

  const narrative = totalSaved > 0
    ? `「${request.targetName}」を停止すると、不採算による損失¥${Math.round(skuLossSaved).toLocaleString()}と在庫保有コスト¥${Math.round(inventoryCostSaved).toLocaleString()}が解消され、${projectedDays}日後に月次利益が¥${Math.round(profitGain).toLocaleString()}改善する見込みです。キャッシュ健全度は${current.cashHealthScore}点→${afterCash}点に改善が期待されます。`
    : `「${request.targetName}」の停止による直接的な改善効果は限定的です。他のアクションとの組み合わせを検討してください。`;

  return {
    actionType: request.actionType,
    targetName: request.targetName,
    before: { opportunityLoss: current.totalLoss, cashHealthScore: current.cashHealthScore, monthlyProfit: current.monthlyProfit },
    after: { opportunityLoss: afterLoss, cashHealthScore: afterCash, monthlyProfit: afterProfit },
    delta: { opportunityLoss: -(current.totalLoss - afterLoss), cashHealthScore: afterCash - current.cashHealthScore, monthlyProfit: profitGain },
    projectedDays,
    narrative,
  };
}

async function simulateAdStop(
  organizationId: string,
  request: SimulationRequest,
  repos: { analyticsQuery: IOsAnalyticsQueryRepository },
  current: { totalLoss: number; cashHealthScore: number; monthlyProfit: number },
  projectedDays: number,
): Promise<SimulationResult> {
  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - 28);

  const adCostRows = await repos.analyticsQuery.getAdCostsByCampaign(organizationId, dateFrom);
  const target = adCostRows.find(r => r.campaignName === request.targetName);

  let adCostSaved = 0;
  if (target) {
    adCostSaved = target.totalCost;
  }

  const afterLoss = Math.max(0, current.totalLoss - adCostSaved);
  const afterProfit = current.monthlyProfit + adCostSaved;

  const cashImprovement = Math.min(20, Math.round((adCostSaved / Math.max(1, current.monthlyProfit || 1)) * 25));
  const afterCash = Math.min(100, current.cashHealthScore + cashImprovement);

  const narrative = adCostSaved > 0
    ? `広告「${request.targetName}」を停止すると、¥${Math.round(adCostSaved).toLocaleString()}の広告費が削減されます。${projectedDays}日後に月次利益が同額改善し、キャッシュ健全度は${current.cashHealthScore}点→${afterCash}点への改善が期待されます。ただし、この広告による間接的な売上効果がある場合は影響を個別に検証してください。`
    : `広告「${request.targetName}」の費用データが見つかりません。他のアクションを検討してください。`;

  return {
    actionType: request.actionType,
    targetName: request.targetName,
    before: { opportunityLoss: current.totalLoss, cashHealthScore: current.cashHealthScore, monthlyProfit: current.monthlyProfit },
    after: { opportunityLoss: afterLoss, cashHealthScore: afterCash, monthlyProfit: afterProfit },
    delta: { opportunityLoss: -(current.totalLoss - afterLoss), cashHealthScore: afterCash - current.cashHealthScore, monthlyProfit: adCostSaved },
    projectedDays,
    narrative,
  };
}

async function simulateMallDiversification(
  organizationId: string,
  request: SimulationRequest,
  repos: { analyticsQuery: IOsAnalyticsQueryRepository },
  current: { totalLoss: number; cashHealthScore: number; monthlyProfit: number },
  projectedDays: number,
): Promise<SimulationResult> {
  const storeIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);
  const periodEnd = new Date();
  const periodStart = new Date();
  periodStart.setDate(periodStart.getDate() - 30);

  const platformData = storeIds.length > 0
    ? await repos.analyticsQuery.getPlatformRevenue(storeIds, periodStart, periodEnd)
    : [];

  const totalRevenue = platformData.reduce((s: number, r: any) => s + parseFloat(r.revenue || '0'), 0);
  const targetPlatform = platformData.find((r: any) => (r.platform || '') === request.targetName);
  const targetRevenue = targetPlatform ? parseFloat(targetPlatform.revenue || '0') : 0;
  const depRatio = totalRevenue > 0 ? targetRevenue / totalRevenue : 0;

  const riskReduction = depRatio > 0.8
    ? targetRevenue * 0.10
    : depRatio > 0.6
      ? targetRevenue * 0.05
      : 0;

  const afterLoss = Math.max(0, current.totalLoss - riskReduction);
  const cashImprovement = Math.min(10, Math.round(riskReduction / Math.max(1, current.totalLoss) * 15));
  const afterCash = Math.min(100, current.cashHealthScore + cashImprovement);

  const narrative = riskReduction > 0
    ? `${request.targetName}への依存度${(depRatio * 100).toFixed(1)}%を分散させることで、依存リスク損失が¥${Math.round(riskReduction).toLocaleString()}軽減されます。新規モール開拓や既存モールの強化により、${projectedDays}日後のリスクスコア改善が見込まれます。`
    : `${request.targetName}の依存度は現在の水準ではリスクが限定的です。`;

  return {
    actionType: request.actionType,
    targetName: request.targetName,
    before: { opportunityLoss: current.totalLoss, cashHealthScore: current.cashHealthScore, monthlyProfit: current.monthlyProfit },
    after: { opportunityLoss: afterLoss, cashHealthScore: afterCash, monthlyProfit: current.monthlyProfit },
    delta: { opportunityLoss: -(current.totalLoss - afterLoss), cashHealthScore: afterCash - current.cashHealthScore, monthlyProfit: 0 },
    projectedDays,
    narrative,
  };
}

function buildDefaultResult(
  request: SimulationRequest,
  current: { totalLoss: number; cashHealthScore: number; monthlyProfit: number },
  projectedDays: number,
): SimulationResult {
  return {
    actionType: request.actionType,
    targetName: request.targetName,
    before: { opportunityLoss: current.totalLoss, cashHealthScore: current.cashHealthScore, monthlyProfit: current.monthlyProfit },
    after: { opportunityLoss: current.totalLoss, cashHealthScore: current.cashHealthScore, monthlyProfit: current.monthlyProfit },
    delta: { opportunityLoss: 0, cashHealthScore: 0, monthlyProfit: 0 },
    projectedDays,
    narrative: `「${request.targetName}」のシミュレーションデータが不足しています。`,
  };
}
