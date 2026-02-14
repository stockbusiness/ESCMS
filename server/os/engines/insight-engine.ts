import { type InsertInsight, type InsightSeverity } from "@shared/schema";
import { getEngineParams, type EngineParams } from "./engine-config";
import type {
  IOsInsightRepository,
  IOsInventoryRepository,
  IOsProductRepository,
  IOsEngineConfigRepository,
  IOsAnalyticsQueryRepository,
} from "../repositories/types";

export interface InsightEngineRepositories {
  insight: IOsInsightRepository;
  inventory: IOsInventoryRepository;
  product: IOsProductRepository;
  engineConfig: IOsEngineConfigRepository;
  analyticsQuery: IOsAnalyticsQueryRepository;
}

interface BaselineResult {
  avg: number;
  inStockRatio: number;
  qualityLow: boolean;
  windowDays: number;
  method: 'direct' | 'extended' | 'category_fallback' | 'tenant_fallback';
  warnings: string[];
}

interface RobustZResult {
  robustZ: number;
  mad: number;
  median: number;
  sampleSize: number;
  epsApplied: boolean;
}

interface ConfidenceResult {
  score: number;
  penalties: string[];
}

interface InsightCandidate {
  ruleType: string;
  severity: InsightSeverity;
  title: string;
  description: string;
  confidence: number;
  robustZ: number;
  baselineAvg: number;
  currentValue: number;
  evidence: Record<string, any>;
  productId: string;
  storeId: string | null;
}

export async function calculateBaselineInStockRatio(
  organizationId: string,
  productId: string,
  storeId: string | null,
  windowDays: number,
  repos: InsightEngineRepositories
): Promise<number> {
  const dateTo = new Date();
  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - windowDays);

  const inStockDays = await repos.inventory.getInStockDays(organizationId, productId, storeId, dateFrom, dateTo);
  return windowDays > 0 ? inStockDays / windowDays : 0;
}

export async function calculateBaselineAvg(
  organizationId: string,
  productId: string,
  storeId: string | null,
  params: EngineParams,
  repos: InsightEngineRepositories
): Promise<BaselineResult> {
  const warnings: string[] = [];
  let windowDays = params.baselineWindow;
  let method: BaselineResult['method'] = 'direct';

  const dateTo = new Date();

  let inStockRatio = await calculateBaselineInStockRatio(organizationId, productId, storeId, windowDays, repos);

  if (inStockRatio < params.baselineInStockThreshold) {
    warnings.push('baseline_quality_low');
    method = 'extended';

    for (let extDays = windowDays * 2; extDays <= params.baselineWindowMax; extDays += windowDays) {
      inStockRatio = await calculateBaselineInStockRatio(organizationId, productId, storeId, extDays, repos);
      if (inStockRatio >= params.baselineInStockThreshold) {
        windowDays = extDays;
        break;
      }
      windowDays = extDays;
    }

    if (inStockRatio < params.baselineInStockThreshold) {
      const product = await repos.product.getProduct(productId);
      const category = product?.category;

      if (category) {
        const categoryMedian = await repos.product.getCategorySalesMedian(organizationId, category);
        if (categoryMedian > 0) {
          return {
            avg: categoryMedian,
            inStockRatio,
            qualityLow: true,
            windowDays,
            method: 'category_fallback',
            warnings: [...warnings, 'category_fallback_used'],
          };
        }
      }

      const tenantMedian = await repos.product.getTenantSalesMedian(organizationId);
      return {
        avg: tenantMedian,
        inStockRatio,
        qualityLow: true,
        windowDays,
        method: 'tenant_fallback',
        warnings: [...warnings, 'tenant_fallback_used'],
      };
    }
  }

  const extDateFrom = new Date();
  extDateFrom.setDate(extDateFrom.getDate() - windowDays);

  const data = await repos.inventory.getDailyInventoryData(organizationId, productId, storeId, extDateFrom, dateTo);
  const inStockData = data.filter((d: any) => d.isInStock);
  const totalSold = inStockData.reduce((sum: number, d: any) => sum + d.quantitySold, 0);
  const inStockDayCount = Math.max(inStockData.length, 1);
  const avg = totalSold / inStockDayCount;

  return {
    avg,
    inStockRatio,
    qualityLow: inStockRatio < params.baselineInStockThreshold,
    windowDays,
    method,
    warnings,
  };
}

function calculateMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function calculateMAD(values: number[]): number {
  if (values.length === 0) return 0;
  const median = calculateMedian(values);
  const deviations = values.map(v => Math.abs(v - median));
  return calculateMedian(deviations);
}

export async function calculateRobustZ(
  organizationId: string,
  productId: string,
  storeId: string | null,
  currentValue: number,
  params: EngineParams,
  repos: InsightEngineRepositories
): Promise<RobustZResult> {
  const dateTo = new Date();
  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - params.madPopulationWindow);

  const data = await repos.inventory.getDailyInventoryData(organizationId, productId, storeId, dateFrom, dateTo);
  const inStockData = data.filter((d: any) => d.isInStock);
  const values = inStockData.map((d: any) => d.quantitySold);

  const median = calculateMedian(values);
  let mad = calculateMAD(values);
  let epsApplied = false;

  if (mad === 0) {
    mad = params.madEps;
    epsApplied = true;
  }

  const k = 1.4826;
  const robustZ = (currentValue - median) / (k * mad);

  await repos.insight.upsertMadCache({
    organizationId,
    productId,
    storeId: storeId || null,
    metricType: 'quantity_sold',
    date: dateTo,
    madValue: mad.toFixed(6),
    medianValue: median.toFixed(6),
    sampleSize: values.length,
  });

  return {
    robustZ,
    mad,
    median,
    sampleSize: values.length,
    epsApplied,
  };
}

export async function calculateDOWAdjustedValue(
  organizationId: string,
  productId: string,
  storeId: string | null,
  currentValue: number,
  dayOfWeek: number,
  params: EngineParams,
  repos: InsightEngineRepositories
): Promise<{ adjusted: number; dowFactor: number; sampleCount: number }> {
  const dateTo = new Date();
  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - params.madPopulationWindow);

  const data = await repos.inventory.getDailyInventoryData(organizationId, productId, storeId, dateFrom, dateTo);
  const inStockData = data.filter((d: any) => d.isInStock);

  const dataDays = inStockData.length;
  const minSamples = dataDays >= params.dowSampleMinDataDaysThreshold
    ? params.dowSampleMinLong
    : params.dowSampleMinShort;

  const dowData = inStockData.filter((d: any) => d.dayOfWeek === dayOfWeek);

  if (dowData.length < minSamples) {
    return { adjusted: currentValue, dowFactor: 1.0, sampleCount: dowData.length };
  }

  const samplesUsed = Math.min(dowData.length, params.dowSampleMax);
  const recentDowData = dowData.slice(-samplesUsed);
  const dowAvg = recentDowData.reduce((sum: number, d: any) => sum + d.quantitySold, 0) / recentDowData.length;
  const overallAvg = inStockData.reduce((sum: number, d: any) => sum + d.quantitySold, 0) / Math.max(inStockData.length, 1);

  const dowFactor = overallAvg > 0 ? dowAvg / overallAvg : 1.0;
  const adjusted = dowFactor > 0 ? currentValue / dowFactor : currentValue;

  return { adjusted, dowFactor, sampleCount: recentDowData.length };
}

export function calculateConfidence(
  baseline: BaselineResult,
  robustZResult: RobustZResult,
  dataDays: number,
  params: EngineParams
): ConfidenceResult {
  let score = params.confidenceBase;
  const penalties: string[] = [];

  if (baseline.qualityLow) {
    score -= params.confidencePenaltyLowQuality;
    penalties.push(`baseline_quality_low: -${params.confidencePenaltyLowQuality}`);
  }

  if (dataDays < params.confidenceMinDataDays) {
    score -= params.confidencePenaltyShortData;
    penalties.push(`short_data (${dataDays} days): -${params.confidencePenaltyShortData}`);
  }

  if (robustZResult.epsApplied) {
    score -= 10;
    penalties.push('eps_applied: -10');
  }

  if (baseline.method === 'category_fallback') {
    score -= 15;
    penalties.push('category_fallback: -15');
  } else if (baseline.method === 'tenant_fallback') {
    score -= 25;
    penalties.push('tenant_fallback: -25');
  }

  if (robustZResult.sampleSize < 7) {
    score -= 15;
    penalties.push(`small_sample (${robustZResult.sampleSize}): -15`);
  }

  return { score: Math.max(score, 0), penalties };
}

export async function checkSuppression(
  organizationId: string,
  ruleType: string,
  productId: string,
  storeId: string | null,
  params: EngineParams,
  repos: InsightEngineRepositories
): Promise<boolean> {
  const existing = await repos.insight.getActiveInsightsByRule(organizationId, ruleType, productId);

  for (const insight of existing) {
    if (insight.status === 'suppressed' && insight.suppressedUntil) {
      if (new Date() < new Date(insight.suppressedUntil)) {
        return true;
      }
    }

    const cooldownEnd = new Date(insight.createdAt);
    cooldownEnd.setHours(cooldownEnd.getHours() + params.suppressionCooldownHours);
    if (new Date() < cooldownEnd) {
      return true;
    }
  }

  return false;
}

export async function runDemandAnomalyDetection(
  organizationId: string,
  productId: string,
  storeId: string | null,
  repos: InsightEngineRepositories
): Promise<InsightCandidate | null> {
  const params = await getEngineParams(organizationId, repos.engineConfig);

  const dateTo = new Date();
  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - 1);

  const recentData = await repos.inventory.getDailyInventoryData(organizationId, productId, storeId, dateFrom, dateTo);
  if (recentData.length === 0) return null;

  const latestDay = recentData[recentData.length - 1];
  const currentValue = latestDay.quantitySold;
  const dayOfWeek = latestDay.dayOfWeek;

  const baseline = await calculateBaselineAvg(organizationId, productId, storeId, params, repos);

  const { adjusted: dowAdjusted, dowFactor, sampleCount: dowSamples } =
    await calculateDOWAdjustedValue(organizationId, productId, storeId, currentValue, dayOfWeek, params, repos);

  const robustZResult = await calculateRobustZ(organizationId, productId, storeId, dowAdjusted, params, repos);

  const allData = await repos.inventory.getDailyInventoryData(
    organizationId, productId, storeId,
    new Date(Date.now() - params.madPopulationWindow * 86400000), dateTo
  );
  const dataDays = allData.length;

  const confidence = calculateConfidence(baseline, robustZResult, dataDays, params);

  const absZ = Math.abs(robustZResult.robustZ);

  let severity: InsightSeverity | null = null;
  if (absZ >= params.robustZThresholdCritical) {
    severity = 'critical';
  } else if (absZ >= params.robustZThresholdWarning) {
    severity = 'warning';
  }

  if (!severity) return null;

  const suppressed = await checkSuppression(organizationId, 'demand_anomaly', productId, storeId, params, repos);
  if (suppressed) return null;

  const direction = robustZResult.robustZ > 0 ? '増加' : '減少';
  const product = await repos.product.getProduct(productId);
  const productName = product?.name || productId;

  return {
    ruleType: 'demand_anomaly',
    severity,
    title: `需要異常検知: ${productName} (${direction})`,
    description: `${productName}の販売数が通常から${direction}しています。robust_z=${robustZResult.robustZ.toFixed(2)}, 信頼度=${confidence.score}%`,
    confidence: confidence.score,
    robustZ: robustZResult.robustZ,
    baselineAvg: baseline.avg,
    currentValue,
    evidence: {
      baseline: {
        avg: baseline.avg,
        inStockRatio: baseline.inStockRatio,
        qualityLow: baseline.qualityLow,
        windowDays: baseline.windowDays,
        method: baseline.method,
        warnings: baseline.warnings,
      },
      robustZ: {
        value: robustZResult.robustZ,
        mad: robustZResult.mad,
        median: robustZResult.median,
        sampleSize: robustZResult.sampleSize,
        epsApplied: robustZResult.epsApplied,
      },
      dow: {
        dayOfWeek,
        factor: dowFactor,
        sampleCount: dowSamples,
        rawValue: currentValue,
        adjustedValue: dowAdjusted,
      },
      confidence: {
        score: confidence.score,
        penalties: confidence.penalties,
      },
    },
    productId,
    storeId,
  };
}

export async function runStockoutDetection(
  organizationId: string,
  productId: string,
  storeId: string | null,
  repos: InsightEngineRepositories
): Promise<InsightCandidate | null> {
  const params = await getEngineParams(organizationId, repos.engineConfig);

  const dateTo = new Date();
  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - params.baselineWindow);

  const data = await repos.inventory.getDailyInventoryData(organizationId, productId, storeId, dateFrom, dateTo);
  if (data.length === 0) return null;

  const outOfStockDays = data.filter((d: any) => !d.isInStock).length;
  const ratio = outOfStockDays / data.length;

  if (ratio < 0.3) return null;

  const suppressed = await checkSuppression(organizationId, 'stockout_risk', productId, storeId, params, repos);
  if (suppressed) return null;

  const product = await repos.product.getProduct(productId);
  const productName = product?.name || productId;

  const severity: InsightSeverity = ratio >= 0.7 ? 'critical' : 'warning';
  const confidence = Math.min(100, Math.round(60 + (data.length / params.baselineWindow) * 40));

  return {
    ruleType: 'stockout_risk',
    severity,
    title: `欠品リスク: ${productName}`,
    description: `${productName}が直近${data.length}日中${outOfStockDays}日で欠品しています（${(ratio * 100).toFixed(0)}%）`,
    confidence,
    robustZ: 0,
    baselineAvg: 0,
    currentValue: outOfStockDays,
    evidence: {
      outOfStockDays,
      totalDays: data.length,
      ratio,
    },
    productId,
    storeId,
  };
}

export async function runInsightEngine(organizationId: string, repos: InsightEngineRepositories): Promise<{ newInsights: number; resolvedInsights: number }> {
  const productList = await repos.product.getProducts({ organizationId });
  let newInsights = 0;
  let resolvedInsights = 0;

  for (const product of productList) {
    const inventoryList = product.inventory || [];
    const scopes: { storeId: string | null }[] = inventoryList.length > 0
      ? inventoryList.map((inv: any) => ({ storeId: inv.storeId || null }))
      : [{ storeId: null }];

    for (const scope of scopes) {
      const demandResult = await runDemandAnomalyDetection(organizationId, product.id, scope.storeId, repos);
      if (demandResult) {
        const existing = await repos.insight.getActiveInsightsByRule(organizationId, demandResult.ruleType, product.id);
        if (existing.length === 0) {
          const insight: InsertInsight = {
            organizationId,
            productId: product.id,
            storeId: scope.storeId || null,
            ruleType: demandResult.ruleType,
            severity: demandResult.severity,
            status: 'active',
            title: demandResult.title,
            description: demandResult.description,
            confidence: demandResult.confidence,
            robustZ: demandResult.robustZ.toFixed(4),
            baselineAvg: demandResult.baselineAvg.toFixed(4),
            currentValue: demandResult.currentValue.toFixed(4),
            evidence: demandResult.evidence,
            metrics: {
              severity: demandResult.severity,
              robustZ: demandResult.robustZ,
              confidence: demandResult.confidence,
            },
          };
          await repos.insight.createInsight(insight);
          newInsights++;
        }
      }

      const stockoutResult = await runStockoutDetection(organizationId, product.id, scope.storeId, repos);
      if (stockoutResult) {
        const existing = await repos.insight.getActiveInsightsByRule(organizationId, stockoutResult.ruleType, product.id);
        if (existing.length === 0) {
          const insight: InsertInsight = {
            organizationId,
            productId: product.id,
            storeId: scope.storeId || null,
            ruleType: stockoutResult.ruleType,
            severity: stockoutResult.severity,
            status: 'active',
            title: stockoutResult.title,
            description: stockoutResult.description,
            confidence: stockoutResult.confidence,
            robustZ: '0',
            baselineAvg: '0',
            currentValue: stockoutResult.currentValue.toFixed(4),
            evidence: stockoutResult.evidence,
            metrics: {
              severity: stockoutResult.severity,
              confidence: stockoutResult.confidence,
            },
          };
          await repos.insight.createInsight(insight);
          newInsights++;
        }
      }
    }
  }

  const ruleTypes = ['demand_anomaly', 'stockout_risk'];
  for (const ruleType of ruleTypes) {
    const activeInsights = await repos.insight.getActiveInsightsByRule(organizationId, ruleType);
    for (const insight of activeInsights) {
      if (!insight.productId) continue;
      const storeId = insight.storeId || null;

      if (ruleType === 'demand_anomaly') {
        const result = await runDemandAnomalyDetection(organizationId, insight.productId, storeId, repos);
        if (!result) {
          await repos.insight.resolveInsightsByRule(organizationId, ruleType, insight.productId);
          resolvedInsights++;
        }
      } else if (ruleType === 'stockout_risk') {
        const result = await runStockoutDetection(organizationId, insight.productId, storeId, repos);
        if (!result) {
          await repos.insight.resolveInsightsByRule(organizationId, ruleType, insight.productId);
          resolvedInsights++;
        }
      }
    }
  }

  return { newInsights, resolvedInsights };
}

export async function collectDailyInventoryData(organizationId: string, repos: InsightEngineRepositories): Promise<number> {
  const productList = await repos.product.getProducts({ organizationId });
  const orgStoreIds = await repos.analyticsQuery.getStoreIdsForOrg(organizationId);

  if (orgStoreIds.length === 0) return 0;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayOfWeek = today.getDay();

  const records: any[] = [];

  for (const product of productList) {
    const salesByStore = await repos.analyticsQuery.getSalesByStore(orgStoreIds, product.name, today);
    const inventoryList = product.inventory || [];

    if (inventoryList.length > 0) {
      for (const inv of inventoryList) {
        const salesRow = salesByStore.find(r => r.storeId === inv.storeId);
        const qtySold = salesRow ? salesRow.qtySold : 0;
        const inStock = inv.quantity > 0;

        records.push({
          organizationId,
          productId: product.id,
          storeId: inv.storeId || null,
          date: today,
          quantitySold: qtySold,
          quantityInStock: inv.quantity,
          isInStock: inStock,
          dayOfWeek,
        });
      }
    } else {
      const totalSales = salesByStore.reduce((s, r) => s + r.qtySold, 0);
      records.push({
        organizationId,
        productId: product.id,
        storeId: null,
        date: today,
        quantitySold: totalSales,
        quantityInStock: 0,
        isInStock: false,
        dayOfWeek,
      });
    }
  }

  if (records.length > 0) {
    await repos.inventory.bulkCreateDailyInventoryData(records);
  }

  return records.length;
}
