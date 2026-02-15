import { getOsRepositories } from "../repositories";
import { calculateOpportunityLosses } from "../engines/opportunity-loss";
import { calculateCashHealthScore } from "../engines/cash-health";
import { generatePullbackDecisions } from "../engines/pullback-decision";
import { detectDeteriorationTrends } from "../engines/trend-detection";
import { calculatePriorityRankings } from "../engines/priority-ranking";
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
