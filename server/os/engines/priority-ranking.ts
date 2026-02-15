import type { PullbackCandidate } from "./pullback-decision";
import type { TrendDetectionResult } from "./trend-detection";
import type { OpportunityLossResult } from "./opportunity-loss";

export interface PriorityRankingItem {
  rank: number;
  title: string;
  type: string;
  impactScore: number;
  urgencyScore: number;
  cashImpactFactor: number;
  priorityScore: number;
  estimatedImprovement: number;
  description: string;
  actionType?: string;
  targetId?: string;
}

export function calculatePriorityRankings(
  opportunityLosses: OpportunityLossResult,
  pullbackCandidates: PullbackCandidate[],
  trendDetections: TrendDetectionResult[],
): PriorityRankingItem[] {
  const items: Omit<PriorityRankingItem, 'rank'>[] = [];

  addOpportunityLossItems(items, opportunityLosses);
  addPullbackItems(items, pullbackCandidates);
  addTrendItems(items, trendDetections);

  const scored = items.map(item => ({
    ...item,
    priorityScore: Math.round(item.impactScore * item.urgencyScore * item.cashImpactFactor),
  }));

  scored.sort((a, b) => b.priorityScore - a.priorityScore);

  return scored.slice(0, 10).map((item, index) => ({
    ...item,
    rank: index + 1,
  }));
}

function normalizeImpactScore(amount: number, maxAmount: number): number {
  if (maxAmount <= 0) return 10;
  const score = Math.min(100, Math.round((amount / maxAmount) * 100));
  return Math.max(1, score);
}

function addOpportunityLossItems(
  items: Omit<PriorityRankingItem, 'rank'>[],
  losses: OpportunityLossResult,
) {
  const totalLoss = parseFloat(losses.totalLoss);
  if (totalLoss <= 0) return;

  const inventoryLoss = parseFloat(losses.inventoryHoldingLoss);
  const skuLoss = parseFloat(losses.unprofitableSkuLoss);
  const adLoss = parseFloat(losses.adWasteLoss);
  const depLoss = parseFloat(losses.dependencyRiskLoss);

  const maxLoss = Math.max(inventoryLoss, skuLoss, adLoss, depLoss, 1);

  if (inventoryLoss > 0) {
    items.push({
      title: "在庫滞留コスト削減",
      type: "opportunity_loss",
      impactScore: normalizeImpactScore(inventoryLoss, maxLoss),
      urgencyScore: 60,
      cashImpactFactor: 2.0,
      priorityScore: 0,
      estimatedImprovement: inventoryLoss,
      description: `在庫保有による資本コスト: ¥${inventoryLoss.toFixed(0)}`,
      actionType: "inventory_optimization",
    });
  }

  if (skuLoss > 0) {
    items.push({
      title: "不採算SKU改善",
      type: "opportunity_loss",
      impactScore: normalizeImpactScore(skuLoss, maxLoss),
      urgencyScore: 70,
      cashImpactFactor: 1.5,
      priorityScore: 0,
      estimatedImprovement: skuLoss,
      description: `不採算SKUによる損失: ¥${skuLoss.toFixed(0)}`,
      actionType: "sku_stop",
    });
  }

  if (adLoss > 0) {
    items.push({
      title: "広告費無駄削減",
      type: "opportunity_loss",
      impactScore: normalizeImpactScore(adLoss, maxLoss),
      urgencyScore: 80,
      cashImpactFactor: 2.0,
      priorityScore: 0,
      estimatedImprovement: adLoss,
      description: `広告費の無駄消化: ¥${adLoss.toFixed(0)}`,
      actionType: "ad_stop",
    });
  }

  if (depLoss > 0) {
    items.push({
      title: "モール依存リスク軽減",
      type: "opportunity_loss",
      impactScore: normalizeImpactScore(depLoss, maxLoss),
      urgencyScore: 50,
      cashImpactFactor: 1.0,
      priorityScore: 0,
      estimatedImprovement: depLoss,
      description: `依存リスクによる潜在損失: ¥${depLoss.toFixed(0)}`,
      actionType: "mall_dependency",
    });
  }
}

function addPullbackItems(
  items: Omit<PriorityRankingItem, 'rank'>[],
  candidates: PullbackCandidate[],
) {
  const maxImprovement = candidates.length > 0
    ? Math.max(...candidates.map(c => c.estimatedImprovement))
    : 1;

  for (const candidate of candidates) {
    let urgencyScore = 50;
    if (candidate.recommendation === "strong") urgencyScore = 90;
    else if (candidate.recommendation === "moderate") urgencyScore = 70;

    let cashImpactFactor = 1.0;
    if (candidate.actionType === "ad_stop") cashImpactFactor = 2.0;
    else if (candidate.actionType === "sku_stop") cashImpactFactor = 1.5;
    else if (candidate.actionType === "customer_unprofitable") cashImpactFactor = 1.5;

    items.push({
      title: `${getActionTypeLabel(candidate.actionType)}: ${candidate.targetName}`,
      type: "pullback",
      impactScore: normalizeImpactScore(candidate.estimatedImprovement, maxImprovement),
      urgencyScore,
      cashImpactFactor,
      priorityScore: 0,
      estimatedImprovement: candidate.estimatedImprovement,
      description: candidate.reason,
      actionType: candidate.actionType,
      targetId: candidate.targetId,
    });
  }
}

function addTrendItems(
  items: Omit<PriorityRankingItem, 'rank'>[],
  trends: TrendDetectionResult[],
) {
  for (const trend of trends) {
    if (trend.trendDirection === "improving" || trend.trendDirection === "stable") continue;

    let urgencyScore = 50;
    if (trend.trendDirection === "critical") urgencyScore = 95;
    else if (trend.trendDirection === "declining") urgencyScore = 70;

    let cashImpactFactor = 1.0;
    if (trend.metricType === "profit_margin") cashImpactFactor = 1.5;
    else if (trend.metricType === "inventory_turnover") cashImpactFactor = 2.0;

    const impactScore = Math.min(100, Math.round(Math.abs(trend.changeRate) * 2));

    items.push({
      title: `${getMetricTypeLabel(trend.metricType)}悪化`,
      type: "trend",
      impactScore: Math.max(1, impactScore),
      urgencyScore,
      cashImpactFactor,
      priorityScore: 0,
      estimatedImprovement: 0,
      description: trend.details.description,
    });
  }
}

function getActionTypeLabel(actionType: string): string {
  const labels: Record<string, string> = {
    sku_stop: "SKU停止候補",
    customer_unprofitable: "不採算顧客",
    ad_stop: "広告停止候補",
    mall_dependency: "モール依存警告",
  };
  return labels[actionType] || actionType;
}

function getMetricTypeLabel(metricType: string): string {
  const labels: Record<string, string> = {
    profit_margin: "粗利率",
    inventory_turnover: "在庫回転率",
    dependency_hhi: "依存度HHI",
  };
  return labels[metricType] || metricType;
}
