import { db } from "../../../db";
import {
  osOpportunityLosses,
  osCashHealthScores,
  osDecisionActions,
  osTrendDetections,
  osPriorityRankings,
} from "@shared/schema";
import { eq, and, desc } from "drizzle-orm";

export class OsDecisionOsRepository {
  async saveFullDecisionResults(organizationId: string, calculatedDate: Date, params: {
    opportunityResult: any;
    cashHealthResult: any;
    trendResult: any[];
    pullbackResult: any[];
    priorityRankings: any[];
  }) {
    return await db.transaction(async (tx) => {
      const [savedLoss] = await tx.insert(osOpportunityLosses).values({
        organizationId,
        calculatedDate,
        inventoryHoldingLoss: params.opportunityResult.inventoryHoldingLoss,
        unprofitableSkuLoss: params.opportunityResult.unprofitableSkuLoss,
        adWasteLoss: params.opportunityResult.adWasteLoss,
        dependencyRiskLoss: params.opportunityResult.dependencyRiskLoss,
        totalLoss: params.opportunityResult.totalLoss,
        details: params.opportunityResult.details,
      }).returning();

      const [savedCash] = await tx.insert(osCashHealthScores).values({
        organizationId,
        calculatedDate,
        overallScore: params.cashHealthResult.overallScore,
        inventoryTiedUpDays: params.cashHealthResult.inventoryTiedUpDays,
        inventoryTiedUpScore: params.cashHealthResult.inventoryTiedUpScore,
        grossProfitCashEstimate: params.cashHealthResult.grossProfitCashEstimate,
        grossProfitScore: params.cashHealthResult.grossProfitScore,
        adPrepaymentImpact: params.cashHealthResult.adPrepaymentImpact,
        adPrepaymentScore: params.cashHealthResult.adPrepaymentScore,
        details: params.cashHealthResult.details,
      }).returning();

      for (const trend of params.trendResult) {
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
      for (const candidate of params.pullbackResult.slice(0, 5)) {
        const candidatePriority = params.priorityRankings.find((r: any) => r.targetId === candidate.targetId)?.priorityScore ?? 0;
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
        rankings: params.priorityRankings,
      }).returning();

      return {
        opportunityLoss: savedLoss,
        cashHealth: savedCash,
        pullbackDecisions: savedActions,
        trendDetections: params.trendResult,
        priorityRankings: savedRanking,
      };
    });
  }

  async getLatestResults(organizationId: string) {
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

  async getAction(actionId: string, organizationId: string) {
    const [action] = await db.select().from(osDecisionActions)
      .where(and(
        eq(osDecisionActions.id, actionId),
        eq(osDecisionActions.organizationId, organizationId),
      ));
    return action || null;
  }

  async updateAction(actionId: string, data: Partial<any>) {
    const [updated] = await db.update(osDecisionActions)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(osDecisionActions.id, actionId))
      .returning();
    return updated;
  }

  async getActionsHistory(organizationId: string, limit: number = 20) {
    return db.select().from(osDecisionActions)
      .where(eq(osDecisionActions.organizationId, organizationId))
      .orderBy(desc(osDecisionActions.createdAt))
      .limit(limit);
  }
}
