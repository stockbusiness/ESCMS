import type { IOsAnalyticsQueryRepository, IOsProductRepository, IOsDependencyRepository } from "../repositories/types";
import { PARAMS } from "./constants";

export interface SimulationRequest {
  skuReductionRate: number;
  adReductionRate: number;
  priceIncreaseRate: number;
}

export interface SimulationResult {
  deltaCF: number;
  deltaGrossProfit: number;
  deltaScore: number;
  recommendation: "strong" | "moderate" | "watch";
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
    monthlyRevenue: number;
    monthlyAdCost: number;
    inventoryValue: number;
  },
): Promise<SimulationResult> {
  const projectedDays = 90;
  const { skuReductionRate, adReductionRate, priceIncreaseRate } = request;

  // Clamp rates to 0-0.50
  const skuRate = Math.max(0, Math.min(0.50, skuReductionRate));
  const adRate = Math.max(0, Math.min(0.50, adReductionRate));
  const priceRate = Math.max(0, Math.min(0.50, priceIncreaseRate));

  const { monthlyRevenue, monthlyProfit, monthlyAdCost, inventoryValue, cashHealthScore } = currentMetrics;

  // SKU reduction effects (90-day projection, ~3 months)
  const skuInventorySaved = inventoryValue * skuRate * (PARAMS.r_carry / 365) * projectedDays;
  const skuRevenueLost = monthlyRevenue * skuRate * 0.3; // assume bottom 30% of reduced SKUs contribute proportionally less revenue
  const skuCostSaved = monthlyRevenue * skuRate * 0.5; // assume ~50% cost ratio on reduced SKUs (low performers)
  const skuGrossProfitDelta = skuCostSaved - skuRevenueLost;

  // Ad reduction effects
  const adCostSaved = monthlyAdCost * adRate * 3; // 90 days = ~3 months
  const adRevenueLost = monthlyAdCost * adRate * 1.5; // assume ROAS ~1.5x on reduced ads (lower performers)
  const adGrossProfitDelta = adCostSaved - adRevenueLost * 0.5; // only cost portion of lost revenue

  // Price increase effects
  const priceRevenueGain = monthlyRevenue * priceRate * 3; // 90 days
  const priceVolumeLoss = priceRevenueGain * 0.15; // assume 15% volume elasticity loss
  const priceGrossProfitDelta = priceRevenueGain - priceVolumeLoss;

  // Calculate deltas
  const deltaCF = Math.round(skuInventorySaved + adCostSaved - skuRevenueLost * 0.3 + priceRevenueGain * 0.7);
  const deltaGrossProfit = Math.round((skuGrossProfitDelta + adGrossProfitDelta + priceGrossProfitDelta) * 3);

  // Score impact
  const cfImpact = deltaCF / Math.max(1, monthlyRevenue * 3) * 30;
  const profitImpact = deltaGrossProfit / Math.max(1, monthlyProfit * 3) * 20;
  const invImpact = skuRate * 15; // inventory reduction directly improves DOI score
  const deltaScore = Math.round(Math.min(30, Math.max(-20, cfImpact + profitImpact + invImpact)));

  // Recommendation
  let recommendation: "strong" | "moderate" | "watch";
  if (deltaGrossProfit > 0 && deltaCF > 0 && deltaScore >= 5) {
    recommendation = "strong";
  } else if (deltaGrossProfit >= 0 || deltaCF > 0) {
    recommendation = "moderate";
  } else {
    recommendation = "watch";
  }

  // Narrative
  const parts: string[] = [];
  if (skuRate > 0) {
    parts.push(`SKU ${(skuRate * 100).toFixed(0)}%削減により在庫保有コスト¥${Math.round(skuInventorySaved).toLocaleString()}を削減`);
  }
  if (adRate > 0) {
    parts.push(`広告費${(adRate * 100).toFixed(0)}%削減で¥${Math.round(adCostSaved).toLocaleString()}を節約`);
  }
  if (priceRate > 0) {
    parts.push(`${(priceRate * 100).toFixed(0)}%値上げにより売上¥${Math.round(priceRevenueGain - priceVolumeLoss).toLocaleString()}増加見込み`);
  }

  const recLabel = recommendation === "strong" ? "Strong（推奨）" : recommendation === "moderate" ? "Moderate（検討）" : "Watch（要注意）";
  const narrative = parts.length > 0
    ? `${parts.join("、")}。${projectedDays}日後の推計：ΔCF ¥${deltaCF.toLocaleString()}、Δ粗利 ¥${deltaGrossProfit.toLocaleString()}、ΔScore ${deltaScore > 0 ? "+" : ""}${deltaScore}点。推奨度：${recLabel}。`
    : `入力値がすべて0%のため変化はありません。削減率または値上げ率を設定してください。`;

  return {
    deltaCF,
    deltaGrossProfit,
    deltaScore,
    recommendation,
    projectedDays,
    narrative,
  };
}
