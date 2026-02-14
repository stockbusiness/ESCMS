import { type InsertAlert, type AlertSeverity } from "@shared/schema";
import type { IOsAlertRepository, IOsDependencyRepository, IOsAnalyticsQueryRepository } from "../repositories/types";

export interface DecisionEngineRepositories {
  alert: IOsAlertRepository;
  dependency: IOsDependencyRepository;
  analyticsQuery: IOsAnalyticsQueryRepository;
}

interface DetectionResult {
  type: string;
  severity: AlertSeverity;
  title: string;
  description: string;
  metrics: any;
  entityType?: string;
  entityId?: string;
  platform?: string;
  priorityScore: number;
}

function calculatePriorityScore(baseSeverity: AlertSeverity, impactScope: 'product' | 'channel' | 'global', changeSpeed: 'slow' | 'medium' | 'fast'): number {
  const severityScores: Record<string, number> = { info: 10, warning: 50, critical: 100 };
  const impactFactors: Record<string, number> = { product: 1.0, channel: 1.5, global: 2.0 };
  const urgencyFactors: Record<string, number> = { slow: 1.0, medium: 1.3, fast: 1.8 };

  return Math.round(severityScores[baseSeverity] * impactFactors[impactScope] * urgencyFactors[changeSpeed]);
}

export async function detectProfitMarginDecline(organizationId: string, repos: DecisionEngineRepositories): Promise<DetectionResult[]> {
  const results: DetectionResult[] = [];

  const recentRows = await repos.analyticsQuery.getPlatformProfitByPeriod(organizationId, 7, 0);
  const previousRows = await repos.analyticsQuery.getPlatformProfitByPeriod(organizationId, 14, 7);

  const recentTotal = { profit: 0, revenue: 0 };
  const previousTotal = { profit: 0, revenue: 0 };
  recentRows.forEach(r => { recentTotal.profit += r.profit; recentTotal.revenue += r.revenue; });
  previousRows.forEach(r => { previousTotal.profit += r.profit; previousTotal.revenue += r.revenue; });

  if (previousTotal.revenue >= 10000 && recentTotal.revenue >= 10000) {
    const recentMargin = (recentTotal.profit / recentTotal.revenue) * 100;
    const previousMargin = (previousTotal.profit / previousTotal.revenue) * 100;
    const changeRate = previousMargin !== 0 ? ((recentMargin - previousMargin) / Math.abs(previousMargin)) * 100 : 0;

    if (changeRate <= -20) {
      results.push({
        type: 'profit_margin_decline',
        severity: 'critical',
        title: `利益率低下: 全体 (${changeRate.toFixed(1)}%)`,
        description: `全体の直近7日間の利益率が前期比${Math.abs(changeRate).toFixed(1)}%低下しました（${previousMargin.toFixed(1)}% → ${recentMargin.toFixed(1)}%）`,
        metrics: { currentValue: recentMargin, previousValue: previousMargin, changePercent: changeRate },
        priorityScore: calculatePriorityScore('critical', 'global', 'medium'),
      });
    } else if (changeRate <= -10) {
      results.push({
        type: 'profit_margin_decline',
        severity: 'warning',
        title: `利益率低下: 全体 (${changeRate.toFixed(1)}%)`,
        description: `全体の直近7日間の利益率が前期比${Math.abs(changeRate).toFixed(1)}%低下しました（${previousMargin.toFixed(1)}% → ${recentMargin.toFixed(1)}%）`,
        metrics: { currentValue: recentMargin, previousValue: previousMargin, changePercent: changeRate },
        priorityScore: calculatePriorityScore('warning', 'global', 'medium'),
      });
    }
  }

  return results;
}

export async function detectRevenueSuddenDecline(organizationId: string, repos: DecisionEngineRepositories): Promise<DetectionResult[]> {
  const results: DetectionResult[] = [];

  const { recentAvg, previousAvg } = await repos.analyticsQuery.getDailyRevenueAvg(organizationId, 3, 10, 3);

  if (previousAvg >= 5000) {
    const changeRate = ((recentAvg - previousAvg) / Math.abs(previousAvg)) * 100;

    if (changeRate <= -50) {
      results.push({
        type: 'revenue_sudden_decline',
        severity: 'critical',
        title: `売上急減: ${changeRate.toFixed(1)}%`,
        description: `直近3日間の平均日次売上が前期7日間比${Math.abs(changeRate).toFixed(1)}%減少しました`,
        metrics: { currentAvgDaily: recentAvg, previousAvgDaily: previousAvg, changePercent: changeRate },
        priorityScore: calculatePriorityScore('critical', 'global', 'fast'),
      });
    } else if (changeRate <= -30) {
      results.push({
        type: 'revenue_sudden_decline',
        severity: 'warning',
        title: `売上減少: ${changeRate.toFixed(1)}%`,
        description: `直近3日間の平均日次売上が前期7日間比${Math.abs(changeRate).toFixed(1)}%減少しました`,
        metrics: { currentAvgDaily: recentAvg, previousAvgDaily: previousAvg, changePercent: changeRate },
        priorityScore: calculatePriorityScore('warning', 'global', 'fast'),
      });
    }
  }

  return results;
}

export async function detectDependencyRisk(organizationId: string, repos: DecisionEngineRepositories): Promise<DetectionResult[]> {
  const results: DetectionResult[] = [];
  const latest = await repos.dependency.getLatestDependencyMetrics(organizationId);
  if (!latest) return results;

  const mallDep = parseFloat(latest.mallDependencyRatio || '0');
  if (mallDep >= 80) {
    results.push({
      type: 'dependency_risk',
      severity: 'critical',
      title: `モール依存度: ${latest.topMallPlatform} (${mallDep.toFixed(1)}%)`,
      description: `売上の${mallDep.toFixed(1)}%が${latest.topMallPlatform}に集中しています。リスク分散を検討してください。`,
      metrics: { mallDependencyRatio: mallDep, topPlatform: latest.topMallPlatform },
      platform: latest.topMallPlatform || undefined,
      priorityScore: calculatePriorityScore('critical', 'global', 'slow'),
    });
  } else if (mallDep >= 60) {
    results.push({
      type: 'dependency_risk',
      severity: 'warning',
      title: `モール依存注意: ${latest.topMallPlatform} (${mallDep.toFixed(1)}%)`,
      description: `売上の${mallDep.toFixed(1)}%が${latest.topMallPlatform}に集中しています`,
      metrics: { mallDependencyRatio: mallDep, topPlatform: latest.topMallPlatform },
      platform: latest.topMallPlatform || undefined,
      priorityScore: calculatePriorityScore('warning', 'global', 'slow'),
    });
  }

  const skuConc = parseFloat(latest.skuConcentrationRatio || '0');
  if (skuConc >= 80) {
    results.push({
      type: 'dependency_risk',
      severity: 'warning',
      title: `SKU集中リスク: 上位5SKUで${skuConc.toFixed(1)}%`,
      description: `売上の${skuConc.toFixed(1)}%が上位5SKUに集中しています`,
      metrics: { skuConcentrationRatio: skuConc },
      priorityScore: calculatePriorityScore('warning', 'global', 'slow'),
    });
  }

  return results;
}

export async function runDecisionEngine(organizationId: string, repos: DecisionEngineRepositories): Promise<{ newAlerts: number; resolvedAlerts: number }> {
  const allDetections: DetectionResult[] = [];

  const [profitDeclines, revenueDeclines, dependencyRisks] = await Promise.all([
    detectProfitMarginDecline(organizationId, repos),
    detectRevenueSuddenDecline(organizationId, repos),
    detectDependencyRisk(organizationId, repos),
  ]);

  allDetections.push(...profitDeclines, ...revenueDeclines, ...dependencyRisks);

  let newAlerts = 0;
  let resolvedAlerts = 0;

  const detectedTypes = new Set(allDetections.map(d => d.type));

  for (const detection of allDetections) {
    const existing = await repos.alert.getActiveAlertsByType(organizationId, detection.type);
    if (existing.length === 0) {
      const alert: InsertAlert = {
        organizationId,
        type: detection.type,
        severity: detection.severity,
        status: 'active',
        title: detection.title,
        description: detection.description,
        metrics: detection.metrics,
        entityType: detection.entityType || null,
        entityId: detection.entityId || null,
        platform: detection.platform || null,
        priorityScore: detection.priorityScore,
      };
      await repos.alert.createAlert(alert);
      newAlerts++;
    }
  }

  const alertTypes = ['profit_margin_decline', 'revenue_sudden_decline', 'dependency_risk'];
  for (const type of alertTypes) {
    if (!detectedTypes.has(type)) {
      const resolved = await repos.alert.resolveAlertsByType(organizationId, type);
      resolvedAlerts += resolved;
    }
  }

  return { newAlerts, resolvedAlerts };
}
