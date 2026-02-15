import type { PullbackCandidate } from "./pullback-decision";
import type { TrendDetectionResult } from "./trend-detection";
import type { OpportunityLossResult } from "./opportunity-loss";
import { PARAMS } from "./constants";

export interface PriorityRankingItem {
  rank: number;
  title: string;
  type: string;
  impactScore: number;
  urgencyScore: number;
  cashImpactScore: number;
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
  cashHealthScore?: number,
): PriorityRankingItem[] {
  const chs = cashHealthScore ?? 50;
  const cashImpactScore = 100 - chs;
  const items: Omit<PriorityRankingItem, 'rank'>[] = [];

  addOpportunityLossItems(items, opportunityLosses, cashImpactScore);
  addPullbackItems(items, pullbackCandidates, cashImpactScore);
  addTrendItems(items, trendDetections, cashImpactScore);

  const scored = items.map(item => ({
    ...item,
    priorityScore: Math.round(
      PARAMS.w_imp * item.impactScore +
      PARAMS.w_urg * item.urgencyScore +
      PARAMS.w_cash * item.cashImpactScore,
    ),
  }));

  scored.sort((a, b) => b.priorityScore - a.priorityScore);

  return scored.slice(0, 10).map((item, index) => ({
    ...item,
    rank: index + 1,
  }));
}

function impactFromYen(amount: number): number {
  return Math.max(0, Math.min(100, Math.round((amount / PARAMS.impact_baseline_yen) * 100)));
}

function urgencyFromMarginDelta(deltaM: number): number {
  if (deltaM >= 0) return 0;
  if (deltaM >= -0.05) return Math.round((-deltaM / 0.05) * 70);
  return Math.round(70 + Math.min(30, ((-deltaM - 0.05) / 0.05) * 30));
}

function addOpportunityLossItems(
  items: Omit<PriorityRankingItem, 'rank'>[],
  losses: OpportunityLossResult,
  cashImpactScore: number,
) {
  const totalLoss = parseFloat(losses.totalLoss);
  if (totalLoss <= 0) return;

  const inventoryLoss = parseFloat(losses.inventoryHoldingLoss);
  const skuLoss = parseFloat(losses.unprofitableSkuLoss);
  const adLoss = parseFloat(losses.adWasteLoss);
  const depLoss = parseFloat(losses.dependencyRiskLoss);

  if (inventoryLoss > 0) {
    items.push({
      title: "在庫滞留コスト削減",
      type: "opportunity_loss",
      impactScore: impactFromYen(inventoryLoss),
      urgencyScore: 40,
      cashImpactScore,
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
      impactScore: impactFromYen(skuLoss),
      urgencyScore: 60,
      cashImpactScore,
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
      impactScore: impactFromYen(adLoss),
      urgencyScore: 70,
      cashImpactScore,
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
      impactScore: impactFromYen(depLoss),
      urgencyScore: 30,
      cashImpactScore,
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
  cashImpactScore: number,
) {
  for (const candidate of candidates) {
    items.push({
      title: `${getActionTypeLabel(candidate.actionType)}: ${candidate.targetName}`,
      type: "pullback",
      impactScore: impactFromYen(candidate.estimatedImprovement),
      urgencyScore: 60,
      cashImpactScore,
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
  cashImpactScore: number,
) {
  for (const trend of trends) {
    if (trend.trendDirection === "improving" || trend.trendDirection === "stable") continue;

    const deltaM = trend.metricType === "profit_margin"
      ? (trend.currentValue - trend.previousValue) / 100
      : 0;
    const urgency = trend.metricType === "profit_margin"
      ? urgencyFromMarginDelta(deltaM)
      : (trend.trendDirection === "critical" ? 85 : 55);

    const impactScore = Math.min(100, Math.round(Math.abs(trend.changeRate) * 2));

    items.push({
      title: `${getMetricTypeLabel(trend.metricType)}悪化`,
      type: "trend",
      impactScore: Math.max(1, impactScore),
      urgencyScore: urgency,
      cashImpactScore,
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
