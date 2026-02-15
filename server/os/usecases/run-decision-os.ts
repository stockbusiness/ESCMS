import { getOsRepositories } from "../repositories";
import { calculateOpportunityLosses } from "../engines/opportunity-loss";
import { calculateCashHealthScore } from "../engines/cash-health";
import { generatePullbackDecisions } from "../engines/pullback-decision";
import { detectDeteriorationTrends } from "../engines/trend-detection";
import { calculatePriorityRankings } from "../engines/priority-ranking";
import { generateAllExplanations } from "../engines/explanation-generator";
import { simulateAction, type SimulationRequest } from "../engines/simulation";
import { db } from "../../db";
import {
  osOpportunityLosses,
  osCashHealthScores,
  osDecisionActions,
  osTrendDetections,
  osPriorityRankings,
  type InsertOsDecisionAction,
} from "@shared/schema";
import { eq, and, desc, sql } from "drizzle-orm";

export async function runFullDecisionOsUseCase(organizationId: string) {
  const repos = getOsRepositories();
  const calculatedDate = new Date();

  const [opportunityResult, cashHealthResult, pullbackResult, trendResult] = await Promise.all([
    calculateOpportunityLosses(organizationId, repos),
    calculateCashHealthScore(organizationId, repos),
    generatePullbackDecisions(organizationId, repos),
    detectDeteriorationTrends(organizationId, repos),
  ]);

  const priorityRankings = calculatePriorityRankings(opportunityResult, pullbackResult, trendResult, cashHealthResult.overallScore);

  return await db.transaction(async (tx) => {
    const [savedLoss] = await tx.insert(osOpportunityLosses).values({
      organizationId,
      calculatedDate,
      inventoryHoldingLoss: opportunityResult.inventoryHoldingLoss,
      unprofitableSkuLoss: opportunityResult.unprofitableSkuLoss,
      adWasteLoss: opportunityResult.adWasteLoss,
      dependencyRiskLoss: opportunityResult.dependencyRiskLoss,
      totalLoss: opportunityResult.totalLoss,
      details: opportunityResult.details,
    }).returning();

    const [savedCash] = await tx.insert(osCashHealthScores).values({
      organizationId,
      calculatedDate,
      overallScore: cashHealthResult.overallScore,
      inventoryTiedUpDays: cashHealthResult.inventoryTiedUpDays,
      inventoryTiedUpScore: cashHealthResult.inventoryTiedUpScore,
      grossProfitCashEstimate: cashHealthResult.grossProfitCashEstimate,
      grossProfitScore: cashHealthResult.grossProfitScore,
      adPrepaymentImpact: cashHealthResult.adPrepaymentImpact,
      adPrepaymentScore: cashHealthResult.adPrepaymentScore,
      details: cashHealthResult.details,
    }).returning();

    for (const trend of trendResult) {
      await tx.insert(osTrendDetections).values({
        organizationId,
        metricType: trend.metricType,
        currentValue: trend.currentValue.toFixed(4),
        previousValue: trend.previousValue.toFixed(4),
        changeRate: trend.changeRate.toFixed(4),
        trendDirection: trend.trendDirection,
        periodDays: 30,
        details: trend.details,
      });
    }

    const savedActions: any[] = [];
    for (const candidate of pullbackResult.slice(0, 5)) {
      const candidatePriority = priorityRankings.find(r => r.targetId === candidate.targetId)?.priorityScore ?? 0;
      let recommendation: "strong" | "moderate" | "watch" = "watch";
      if (candidate.confidenceScore >= 75 && candidatePriority >= 70) {
        recommendation = "strong";
      } else if (candidate.confidenceScore >= 50 && candidatePriority >= 50) {
        recommendation = "moderate";
      }

      const [action] = await tx.insert(osDecisionActions).values({
        organizationId,
        actionType: candidate.actionType,
        targetName: candidate.targetName,
        targetId: candidate.targetId || null,
        recommendation,
        confidenceScore: candidate.confidenceScore,
        estimatedImprovement: candidate.estimatedImprovement.toFixed(2),
        status: "pending",
        beforeMetrics: candidate.currentMetrics,
        details: {
          reason: candidate.reason,
          currentMetrics: candidate.currentMetrics,
        },
      }).returning();
      savedActions.push(action);
    }

    const [savedRanking] = await tx.insert(osPriorityRankings).values({
      organizationId,
      calculatedDate,
      rankings: priorityRankings,
    }).returning();

    return {
      opportunityLoss: savedLoss,
      cashHealth: savedCash,
      pullbackDecisions: savedActions,
      trendDetections: trendResult,
      priorityRankings: savedRanking,
    };
  });
}

export async function getLatestDecisionOsResultsUseCase(organizationId: string) {
  const [latestLoss] = await db.select().from(osOpportunityLosses)
    .where(eq(osOpportunityLosses.organizationId, organizationId))
    .orderBy(desc(osOpportunityLosses.createdAt)).limit(1);

  const [latestCash] = await db.select().from(osCashHealthScores)
    .where(eq(osCashHealthScores.organizationId, organizationId))
    .orderBy(desc(osCashHealthScores.createdAt)).limit(1);

  const latestTrends = await db.select().from(osTrendDetections)
    .where(eq(osTrendDetections.organizationId, organizationId))
    .orderBy(desc(osTrendDetections.createdAt)).limit(10);

  const pendingActions = await db.select().from(osDecisionActions)
    .where(and(
      eq(osDecisionActions.organizationId, organizationId),
      eq(osDecisionActions.status, "pending"),
    ))
    .orderBy(desc(osDecisionActions.createdAt)).limit(10);

  const [latestRanking] = await db.select().from(osPriorityRankings)
    .where(eq(osPriorityRankings.organizationId, organizationId))
    .orderBy(desc(osPriorityRankings.createdAt)).limit(1);

  return {
    opportunityLoss: latestLoss || null,
    cashHealth: latestCash || null,
    trendDetections: latestTrends,
    pullbackDecisions: pendingActions,
    priorityRankings: latestRanking || null,
  };
}

export async function executeDecisionActionUseCase(actionId: string, userId: string, organizationId: string) {
  const [action] = await db.select().from(osDecisionActions)
    .where(and(
      eq(osDecisionActions.id, actionId),
      eq(osDecisionActions.organizationId, organizationId),
    ));

  if (!action) throw new Error("ACTION_NOT_FOUND");

  const executedAt = new Date();
  const measurementDueAt = new Date(executedAt);
  measurementDueAt.setDate(measurementDueAt.getDate() + 30);

  const [updated] = await db.update(osDecisionActions)
    .set({
      status: "executed",
      executedAt,
      executedBy: userId,
      measurementDueAt,
      updatedAt: new Date(),
    })
    .where(eq(osDecisionActions.id, actionId))
    .returning();

  return updated;
}

export async function measureDecisionActionUseCase(actionId: string, organizationId: string) {
  const [action] = await db.select().from(osDecisionActions)
    .where(and(
      eq(osDecisionActions.id, actionId),
      eq(osDecisionActions.organizationId, organizationId),
    ));

  if (!action) throw new Error("ACTION_NOT_FOUND");
  if (action.status !== "executed") throw new Error("ACTION_NOT_EXECUTED");

  const repos = getOsRepositories();
  const storeIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);

  if (storeIds.length === 0) {
    return action;
  }

  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const summary = await repos.analyticsQuery.getOrderSummary(storeIds, thirtyDaysAgo.toISOString(), now.toISOString());

  const afterMetrics = {
    revenue: parseFloat(summary?.totalRevenue || '0'),
    profit: parseFloat(summary?.totalProfit || '0'),
    cost: parseFloat(summary?.totalCost || '0'),
  };

  const beforeRevenue = (action.beforeMetrics as any)?.revenue || 0;
  const afterProfit = afterMetrics.profit;
  const beforeProfit = (action.beforeMetrics as any)?.profit || 0;
  const estimatedImprovement = parseFloat(action.estimatedImprovement || '0');

  let accuracyScore = 0;
  if (estimatedImprovement > 0) {
    const actualImprovement = afterProfit - beforeProfit;
    accuracyScore = Math.min(100, Math.max(0, Math.round((actualImprovement / estimatedImprovement) * 100)));
  }

  const [updated] = await db.update(osDecisionActions)
    .set({
      status: "measured",
      afterMetrics,
      accuracyScore,
      updatedAt: new Date(),
    })
    .where(eq(osDecisionActions.id, actionId))
    .returning();

  return updated;
}

export async function getDecisionActionsHistoryUseCase(organizationId: string, limit: number = 20) {
  return db.select().from(osDecisionActions)
    .where(eq(osDecisionActions.organizationId, organizationId))
    .orderBy(desc(osDecisionActions.createdAt))
    .limit(limit);
}

export async function cancelDecisionActionUseCase(actionId: string, organizationId: string) {
  const [action] = await db.select().from(osDecisionActions)
    .where(and(
      eq(osDecisionActions.id, actionId),
      eq(osDecisionActions.organizationId, organizationId),
    ));

  if (!action) throw new Error("ACTION_NOT_FOUND");
  if (action.status !== "pending") throw new Error("ONLY_PENDING_CAN_CANCEL");

  const [updated] = await db.update(osDecisionActions)
    .set({ status: "cancelled", updatedAt: new Date() })
    .where(eq(osDecisionActions.id, actionId))
    .returning();

  return updated;
}

export async function getDecisionExplanationsUseCase(organizationId: string) {
  const latest = await getLatestDecisionOsResultsUseCase(organizationId);
  if (!latest.opportunityLoss && !latest.cashHealth) {
    return { explanations: null, message: "判断OS結果がありません。先に実行してください。" };
  }

  const oppDetails = (latest.opportunityLoss as any)?.details || {};
  const cashDetails = (latest.cashHealth as any)?.details || {};

  const oppResult = latest.opportunityLoss ? {
    totalLoss: (latest.opportunityLoss as any).totalLoss || "0",
    inventoryHoldingLoss: (latest.opportunityLoss as any).inventoryHoldingLoss || "0",
    unprofitableSkuLoss: (latest.opportunityLoss as any).unprofitableSkuLoss || "0",
    adWasteLoss: (latest.opportunityLoss as any).adWasteLoss || "0",
    dependencyRiskLoss: (latest.opportunityLoss as any).dependencyRiskLoss || "0",
    details: oppDetails,
  } : null;

  const cashResult = latest.cashHealth ? {
    overallScore: (latest.cashHealth as any).overallScore || 0,
    inventoryTiedUpDays: (latest.cashHealth as any).inventoryTiedUpDays || "0",
    inventoryTiedUpScore: (latest.cashHealth as any).inventoryTiedUpScore || 0,
    grossProfitScore: (latest.cashHealth as any).grossProfitScore || 0,
    adPrepaymentScore: (latest.cashHealth as any).adPrepaymentScore || 0,
    details: cashDetails,
  } : null;

  const trends = (latest.trendDetections || []).map((t: any) => ({
    metricType: t.metricType,
    currentValue: parseFloat(t.currentValue || '0'),
    previousValue: parseFloat(t.previousValue || '0'),
    changeRate: parseFloat(t.changeRate || '0'),
    trendDirection: t.trendDirection,
    details: t.details || { description: t.metricType },
  }));

  const pullbacks = latest.pullbackDecisions || [];
  const rankings = ((latest.priorityRankings as any)?.rankings || []);

  const explanations = generateAllExplanations(oppResult, cashResult, pullbacks, trends, rankings);
  return { explanations };
}

export async function simulateDecisionActionUseCase(organizationId: string, request: SimulationRequest) {
  const repos = getOsRepositories();
  const latest = await getLatestDecisionOsResultsUseCase(organizationId);

  const totalLoss = latest.opportunityLoss ? parseFloat((latest.opportunityLoss as any).totalLoss || '0') : 0;
  const cashScore = latest.cashHealth ? (latest.cashHealth as any).overallScore || 0 : 50;

  const storeIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);
  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  let monthlyProfit = 0;
  if (storeIds.length > 0) {
    const summary = await repos.analyticsQuery.getOrderSummary(storeIds, thirtyDaysAgo.toISOString(), now.toISOString());
    monthlyProfit = parseFloat(summary?.totalProfit || '0');
  }

  const result = await simulateAction(organizationId, request, repos, {
    totalLoss,
    cashHealthScore: cashScore,
    monthlyProfit,
  });

  return result;
}

export async function getGrowthAlertPreviewUseCase(organizationId: string) {
  const repos = getOsRepositories();
  const storeIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);

  if (storeIds.length === 0) {
    return {
      hasData: false,
      teaser: {
        estimatedLoss: 0,
        alertCount: 0,
        message: "ECストアを接続すると、機会損失を自動検出します",
      },
    };
  }

  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const summary = await repos.analyticsQuery.getOrderSummary(storeIds, thirtyDaysAgo.toISOString(), now.toISOString());
  const totalRevenue = parseFloat(summary?.totalRevenue || '0');
  const totalProfit = parseFloat(summary?.totalProfit || '0');

  const estimatedLossRate = totalProfit > 0 ? 0.08 : 0.15;
  const estimatedLoss = Math.round(totalRevenue * estimatedLossRate);

  const alertCount = totalRevenue > 0 ? Math.max(1, Math.min(5, Math.floor(totalRevenue / 500000))) : 0;

  return {
    hasData: true,
    teaser: {
      estimatedLoss,
      alertCount,
      message: alertCount > 0
        ? `推定${alertCount}件の改善ポイントが見つかりました`
        : "現在のデータを分析中です",
    },
  };
}
