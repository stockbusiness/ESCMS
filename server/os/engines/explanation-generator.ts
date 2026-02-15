import type { OpportunityLossResult } from "./opportunity-loss";
import type { CashHealthResult } from "./cash-health";
import type { PullbackCandidate } from "./pullback-decision";
import type { TrendDetectionResult } from "./trend-detection";
import type { PriorityRankingItem } from "./priority-ranking";
import { PARAMS } from "./constants";

export interface ExplanationBlock {
  title: string;
  summary: string;
  factors: { label: string; value: string; impact: "positive" | "negative" | "neutral" }[];
  recommendation?: string;
}

export interface DecisionExplanations {
  opportunityLoss: ExplanationBlock;
  cashHealth: ExplanationBlock;
  pullbackDecisions: ExplanationBlock[];
  trendSummary: ExplanationBlock;
  prioritySummary: ExplanationBlock;
  confidenceBreakdown?: {
    daysScore: number;
    orderCountScore: number;
    missingDataScore: number;
    stabilityScore: number;
    overall: number;
  };
}

function fmtYen(v: number | string): string {
  const n = typeof v === "string" ? parseFloat(v) : v;
  if (n >= 10000) return `¥${(n / 10000).toFixed(1)}万`;
  return `¥${Math.round(n).toLocaleString()}`;
}

function fmtPct(v: number): string {
  return `${v.toFixed(1)}%`;
}

function fmtDays(v: number | string): string {
  const n = typeof v === "string" ? parseFloat(v) : v;
  return `${Math.round(n)}日`;
}

function scoreLabel(score: number): string {
  if (score >= 80) return "良好";
  if (score >= 60) return "注意";
  if (score >= 40) return "要改善";
  return "危険";
}

export function generateOpportunityLossExplanation(result: OpportunityLossResult): ExplanationBlock {
  const total = parseFloat(result.totalLoss);
  const inv = parseFloat(result.inventoryHoldingLoss);
  const sku = parseFloat(result.unprofitableSkuLoss);
  const ad = parseFloat(result.adWasteLoss);
  const dep = parseFloat(result.dependencyRiskLoss);

  const factors: ExplanationBlock["factors"] = [];
  const parts: string[] = [];

  if (inv > 0) {
    const items = result.details.inventoryItems || [];
    const topItem = items.sort((a, b) => b.holdingCost - a.holdingCost)[0];
    factors.push({
      label: "在庫滞留コスト",
      value: fmtYen(inv),
      impact: "negative",
    });
    if (topItem) {
      parts.push(`在庫では「${topItem.productName}」が${fmtDays(topItem.daysHeld)}滞留し、年利${PARAMS.r_carry * 100}%の資本コストで${fmtYen(topItem.holdingCost)}の損失が発生しています`);
    }
  }

  if (sku > 0) {
    const items = result.details.unprofitableSkus || [];
    factors.push({
      label: "不採算SKU損失",
      value: fmtYen(sku),
      impact: "negative",
    });
    if (items.length > 0) {
      parts.push(`${items.length}件のSKUが広告費込みで赤字です。売上に対して変動費+広告費按分が上回っています`);
    }
  }

  if (ad > 0) {
    const items = result.details.adWasteItems || [];
    factors.push({
      label: "広告費無駄消化",
      value: fmtYen(ad),
      impact: "negative",
    });
    if (items.length > 0) {
      const topAd = items.sort((a, b) => b.waste - a.waste)[0];
      parts.push(`広告「${topAd.campaignName}」は広告費${fmtYen(topAd.adCost)}に対し貢献利益${fmtYen(topAd.contributionProfit)}で、${fmtYen(topAd.waste)}が無駄になっています`);
    }
  }

  if (dep > 0) {
    const items = result.details.dependencyRisk || [];
    factors.push({
      label: "モール依存リスク",
      value: fmtYen(dep),
      impact: "negative",
    });
    if (items.length > 0) {
      const topDep = items[0];
      parts.push(`${topDep.platform}への売上依存度が${fmtPct(topDep.dependencyRatio)}と高く、集中リスクによる潜在損失を計上しています`);
    }
  }

  if (total === 0) {
    factors.push({ label: "機会損失", value: "¥0", impact: "positive" });
  }

  const largest = [
    { name: "在庫滞留", v: inv },
    { name: "不採算SKU", v: sku },
    { name: "広告無駄", v: ad },
    { name: "依存リスク", v: dep },
  ].sort((a, b) => b.v - a.v)[0];

  const summary = total > 0
    ? `28日間で合計${fmtYen(total)}の機会損失が検出されました。最大の要因は「${largest.name}」(${fmtYen(largest.v)})です。`
    : "現在、重大な機会損失は検出されていません。";

  return {
    title: "機会損失の分析理由",
    summary,
    factors,
    recommendation: parts.length > 0 ? parts.join("。") + "。" : undefined,
  };
}

export function generateCashHealthExplanation(result: CashHealthResult): ExplanationBlock {
  const score = result.overallScore;
  const doi = parseFloat(result.inventoryTiedUpDays);
  const invScore = result.inventoryTiedUpScore;
  const adScore = result.grossProfitScore;
  const marginScore = result.adPrepaymentScore;
  const details = result.details;
  const revStabScore = details.revStabilityScore ?? 0;

  const factors: ExplanationBlock["factors"] = [];

  factors.push({
    label: `在庫DOI (重み35%)`,
    value: `${fmtDays(doi)} → ${invScore}点`,
    impact: invScore >= 60 ? "positive" : invScore >= 30 ? "neutral" : "negative",
  });

  const adBurden = details.monthlyProfit && details.monthlyProfit > 0
    ? ((details.monthlyAdCost || 0) / details.monthlyProfit * 100)
    : 0;
  factors.push({
    label: `広告負担率 (重み25%)`,
    value: `${fmtPct(adBurden)} → ${adScore}点`,
    impact: adScore >= 60 ? "positive" : adScore >= 30 ? "neutral" : "negative",
  });

  const m7 = (details.margin7d ?? 0) * 100;
  const m28 = (details.margin28d ?? 0) * 100;
  const deltaM = m7 - m28;
  factors.push({
    label: `マージントレンド (重み25%)`,
    value: `7日${fmtPct(m7)} vs 28日${fmtPct(m28)} (差${deltaM >= 0 ? "+" : ""}${fmtPct(deltaM)}) → ${marginScore}点`,
    impact: marginScore >= 60 ? "positive" : marginScore >= 30 ? "neutral" : "negative",
  });

  const cv = (details.revenueCv ?? 0) * 100;
  factors.push({
    label: `売上安定性 (重み15%)`,
    value: `CV${fmtPct(cv)} → ${revStabScore}点`,
    impact: revStabScore >= 60 ? "positive" : revStabScore >= 30 ? "neutral" : "negative",
  });

  const worstFactor = factors.reduce((worst, f) =>
    f.impact === "negative" ? f : worst, factors[0]);

  const parts: string[] = [];
  if (doi > PARAMS.D_stale) {
    parts.push(`在庫回転日数が${fmtDays(doi)}で基準${PARAMS.D_stale}日を超えています。在庫削減を検討してください`);
  }
  if (adBurden > 40) {
    parts.push(`広告費が粗利の${fmtPct(adBurden)}を占め、キャッシュを圧迫しています`);
  }
  if (deltaM < -5) {
    parts.push(`直近7日の利益率が28日平均より${fmtPct(Math.abs(deltaM))}低下しており、収益性が悪化傾向にあります`);
  }

  return {
    title: "キャッシュ健全度の判断理由",
    summary: `総合スコア${score}点（${scoreLabel(score)}）。4つの指標を重み付けして算出しています。0.35×在庫DOI + 0.25×広告負担 + 0.25×マージントレンド + 0.15×売上安定性。`,
    factors,
    recommendation: parts.length > 0 ? parts.join("。") + "。" : "現在のキャッシュ健全度は良好です。",
  };
}

export function generatePullbackExplanation(
  candidate: any,
  priorityScore?: number,
): ExplanationBlock {
  const actionType = candidate.actionType;
  const confidence = candidate.confidenceScore ?? 0;
  const improvement = parseFloat(candidate.estimatedImprovement || '0');
  const recommendation = candidate.recommendation || "watch";
  const metrics = (candidate.beforeMetrics || candidate.currentMetrics || {}) as Record<string, number>;

  const factors: ExplanationBlock["factors"] = [];

  factors.push({
    label: "確信度スコア",
    value: `${confidence}点 / 100`,
    impact: confidence >= 75 ? "positive" : confidence >= 50 ? "neutral" : "negative",
  });

  factors.push({
    label: "改善見込額",
    value: fmtYen(improvement),
    impact: improvement > 0 ? "positive" : "neutral",
  });

  if (priorityScore !== undefined) {
    factors.push({
      label: "優先スコア",
      value: `${priorityScore}点`,
      impact: priorityScore >= 70 ? "positive" : priorityScore >= 50 ? "neutral" : "negative",
    });
  }

  let reasonDetail = "";
  switch (actionType) {
    case "sku_stop":
      reasonDetail = `利益率が${fmtPct(metrics.margin || 0)}と低く、売上${fmtYen(metrics.revenue || 0)}に対して原価${fmtYen(metrics.cost || 0)}で採算が取れていません`;
      break;
    case "customer_unprofitable":
      reasonDetail = `この顧客は${Math.round(metrics.orderCount || 0)}件の注文で累計利益${fmtYen(metrics.profit || 0)}と赤字です`;
      break;
    case "ad_stop":
      reasonDetail = `ROAS ${fmtPct((metrics.roas || 0) * 100)}。広告費${fmtYen(metrics.adCost || 0)}に対し貢献利益${fmtYen(metrics.contributionProfit || 0)}で投資対効果が不十分です`;
      break;
    case "mall_dependency":
      reasonDetail = `売上依存度${fmtPct(metrics.dependencyRatio || 0)}。この水準では、プラットフォーム変更やアルゴリズム変動で売上${fmtYen(metrics.revenue || 0)}にリスクがあります`;
      break;
  }

  const recLabel = recommendation === "strong" ? "強く推奨" : recommendation === "moderate" ? "推奨" : "経過観察";
  const recReason = recommendation === "strong"
    ? `確信度${confidence}点・優先度${priorityScore ?? 0}点ともに閾値を超えているため「${recLabel}」と判定しました`
    : recommendation === "moderate"
      ? `確信度${confidence}点・優先度${priorityScore ?? 0}点が中程度のため「${recLabel}」と判定しました`
      : `確信度または優先度が基準を下回っているため「${recLabel}」としています。データが蓄積されると判定が変わる可能性があります`;

  return {
    title: `${candidate.targetName}の判断理由`,
    summary: `${recLabel}：${reasonDetail}。`,
    factors,
    recommendation: recReason,
  };
}

export function generateTrendSummaryExplanation(trends: TrendDetectionResult[]): ExplanationBlock {
  const declining = trends.filter(t => t.trendDirection === "declining" || t.trendDirection === "critical");
  const factors: ExplanationBlock["factors"] = [];

  for (const t of trends) {
    const direction = t.trendDirection === "improving" ? "改善中" :
      t.trendDirection === "stable" ? "安定" :
        t.trendDirection === "critical" ? "危険" : "悪化中";
    factors.push({
      label: t.details.description.split("：")[0] || t.metricType,
      value: `${direction} (変化率${t.changeRate >= 0 ? "+" : ""}${fmtPct(t.changeRate)})`,
      impact: t.trendDirection === "improving" ? "positive" :
        t.trendDirection === "stable" ? "neutral" : "negative",
    });
  }

  const summary = declining.length === 0
    ? `${trends.length}指標を監視中。現在悪化傾向のある指標はありません。`
    : `${trends.length}指標のうち${declining.length}件が悪化傾向です。直近30日 vs 前30日の比較で検出しました。`;

  const parts: string[] = [];
  for (const t of declining) {
    if (t.metricType === "profit_margin") {
      parts.push(`粗利率が${fmtPct(Math.abs(t.changeRate))}低下。コスト増加または値引きの影響が考えられます`);
    } else if (t.metricType === "inventory_turnover") {
      parts.push(`在庫回転率が低下。販売ペースの減速または過剰在庫の可能性があります`);
    } else if (t.metricType === "dependency_hhi") {
      parts.push(`依存度HHIが上昇。特定モールへの集中が進んでいます`);
    }
  }

  return {
    title: "トレンド分析の判断理由",
    summary,
    factors,
    recommendation: parts.length > 0 ? parts.join("。") + "。" : undefined,
  };
}

export function generatePrioritySummaryExplanation(rankings: PriorityRankingItem[]): ExplanationBlock {
  const factors: ExplanationBlock["factors"] = [];

  const top3 = rankings.slice(0, 3);
  for (const r of top3) {
    factors.push({
      label: `#${r.rank} ${r.title}`,
      value: `優先${r.priorityScore}点 = 影響${r.impactScore}×0.5 + 緊急${r.urgencyScore}×0.3 + キャッシュ${r.cashImpactScore}×0.2`,
      impact: r.priorityScore >= 70 ? "negative" : r.priorityScore >= 50 ? "neutral" : "positive",
    });
  }

  const totalImprovement = rankings.reduce((s, r) => s + r.estimatedImprovement, 0);
  const summary = rankings.length === 0
    ? "現在優先的に対処すべき項目はありません。"
    : `${rankings.length}件のアクションを3つの軸（影響度50%・緊急度30%・キャッシュ影響20%）でスコアリングしました。全項目の改善見込合計は${fmtYen(totalImprovement)}です。`;

  return {
    title: "優先順位の決定理由",
    summary,
    factors,
    recommendation: rankings.length > 0
      ? `最優先は「${rankings[0].title}」です。影響度${rankings[0].impactScore}点（${fmtYen(rankings[0].estimatedImprovement)} / ${fmtYen(PARAMS.impact_baseline_yen)}基準）で算出されています。`
      : undefined,
  };
}

export function generateAllExplanations(
  opportunityLoss: OpportunityLossResult | null,
  cashHealth: CashHealthResult | null,
  pullbackDecisions: any[],
  trendDetections: TrendDetectionResult[],
  priorityRankings: PriorityRankingItem[],
): DecisionExplanations {
  const oppExpl = opportunityLoss
    ? generateOpportunityLossExplanation(opportunityLoss)
    : { title: "機会損失", summary: "データなし", factors: [] };

  const cashExpl = cashHealth
    ? generateCashHealthExplanation(cashHealth)
    : { title: "キャッシュ健全度", summary: "データなし", factors: [] };

  const pullbackExpls = pullbackDecisions.map(d => {
    const pri = priorityRankings.find(r => r.targetId === d.targetId);
    return generatePullbackExplanation(d, pri?.priorityScore);
  });

  const trendExpl = generateTrendSummaryExplanation(trendDetections);
  const priorityExpl = generatePrioritySummaryExplanation(priorityRankings);

  return {
    opportunityLoss: oppExpl,
    cashHealth: cashExpl,
    pullbackDecisions: pullbackExpls,
    trendSummary: trendExpl,
    prioritySummary: priorityExpl,
  };
}
