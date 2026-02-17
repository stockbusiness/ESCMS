import { getOsRepositories } from "../repositories";
import { calculateOpportunityLosses } from "../engines/opportunity-loss";
import { calculateCashHealthScore } from "../engines/cash-health";
import { generatePullbackDecisions } from "../engines/pullback-decision";
import { detectDeteriorationTrends } from "../engines/trend-detection";
import { calculatePriorityRankings } from "../engines/priority-ranking";
import { generateAllExplanations } from "../engines/explanation-generator";
import { simulateAction, type SimulationRequest } from "../engines/simulation";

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

  return repos.decisionOs.saveFullDecisionResults(organizationId, calculatedDate, {
    opportunityResult,
    cashHealthResult,
    trendResult,
    pullbackResult,
    priorityRankings,
  });
}

export async function getLatestDecisionOsResultsUseCase(organizationId: string) {
  const repos = getOsRepositories();
  return repos.decisionOs.getLatestResults(organizationId);
}

export async function executeDecisionActionUseCase(actionId: string, userId: string, organizationId: string) {
  const repos = getOsRepositories();
  const action = await repos.decisionOs.getAction(actionId, organizationId);
  if (!action) throw new Error("ACTION_NOT_FOUND");

  const executedAt = new Date();
  const measurementDueAt = new Date(executedAt);
  measurementDueAt.setDate(measurementDueAt.getDate() + 30);

  return repos.decisionOs.updateAction(actionId, {
    status: "executed",
    executedAt,
    executedBy: userId,
    measurementDueAt,
  });
}

export async function measureDecisionActionUseCase(actionId: string, organizationId: string) {
  const repos = getOsRepositories();
  const action = await repos.decisionOs.getAction(actionId, organizationId);
  if (!action) throw new Error("ACTION_NOT_FOUND");
  if (action.status !== "executed") throw new Error("ACTION_NOT_EXECUTED");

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

  const beforeProfit = (action.beforeMetrics as any)?.profit || 0;
  const afterProfit = afterMetrics.profit;
  const estimatedImprovement = parseFloat(action.estimatedImprovement || '0');

  let accuracyScore = 0;
  if (estimatedImprovement > 0) {
    const actualImprovement = afterProfit - beforeProfit;
    accuracyScore = Math.min(100, Math.max(0, Math.round((actualImprovement / estimatedImprovement) * 100)));
  }

  return repos.decisionOs.updateAction(actionId, {
    status: "measured",
    afterMetrics,
    accuracyScore,
  });
}

export async function getDecisionActionsHistoryUseCase(organizationId: string, limit: number = 20) {
  const repos = getOsRepositories();
  return repos.decisionOs.getActionsHistory(organizationId, limit);
}

export async function cancelDecisionActionUseCase(actionId: string, organizationId: string) {
  const repos = getOsRepositories();
  const action = await repos.decisionOs.getAction(actionId, organizationId);
  if (!action) throw new Error("ACTION_NOT_FOUND");
  if (action.status !== "pending") throw new Error("ONLY_PENDING_CAN_CANCEL");

  return repos.decisionOs.updateAction(actionId, {
    status: "cancelled",
  });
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

  const explanations = generateAllExplanations(oppResult as any, cashResult as any, pullbacks, trends, rankings);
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
  let monthlyRevenue = 0;
  let monthlyAdCost = 0;
  if (storeIds.length > 0) {
    const summary = await repos.analyticsQuery.getOrderSummary(storeIds, thirtyDaysAgo.toISOString(), now.toISOString());
    monthlyProfit = parseFloat(summary?.totalProfit || '0');
    monthlyRevenue = parseFloat(summary?.totalRevenue || '0');
    const adCostData = await repos.analyticsQuery.getTotalAdCost(organizationId, thirtyDaysAgo);
    monthlyAdCost = adCostData || 0;
  }

  let inventoryValue = 0;
  const products = await repos.product.getProducts({ organizationId });
  for (const p of products) {
    const costPrice = p.costPrice ? parseFloat(p.costPrice) : 0;
    const stock = (p.inventory || []).reduce((s: number, i: any) => s + (i.quantity || 0), 0);
    inventoryValue += costPrice * stock;
  }

  const result = await simulateAction(organizationId, request, repos, {
    totalLoss,
    cashHealthScore: cashScore,
    monthlyProfit,
    monthlyRevenue,
    monthlyAdCost,
    inventoryValue,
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
