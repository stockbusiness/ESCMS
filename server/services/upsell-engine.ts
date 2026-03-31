import { db } from "../db";
import { eq, sql, and, gte, lte, count, desc } from "drizzle-orm";
import {
  organizations, stores, orders, syncLogs, usageCounters, billingEvents,
  upsellEvents, upsellOffers, userMetrics, upsellScores,
  type UpsellTriggerType, type UpsellTriggerCategory, type UpsellOfferType,
  type InsertUpsellEvent, type InsertUpsellOffer, type UserMetrics, type UpsellScore,
} from "@shared/schema";

interface TriggerConfig {
  triggerType: UpsellTriggerType;
  category: UpsellTriggerCategory;
  offerType: UpsellOfferType;
  message: string;
  ctaText: string;
  ctaUrl: string;
  timing: "immediate" | "next_business_day" | "monthly" | "weekly" | "delayed_48h" | "delayed_7d";
}

const TRIGGER_CONFIGS: TriggerConfig[] = [
  {
    triggerType: "mall_limit_80pct",
    category: "growth",
    offerType: "plan_upgrade",
    message: "連携モールが上限の80%に達しています。上位プランでさらに多くのモールを接続できます。",
    ctaText: "プランを確認する",
    ctaUrl: "/plan",
    timing: "immediate",
  },
  {
    triggerType: "order_growth_150pct",
    category: "growth",
    offerType: "scale_consultation",
    message: "先月比で受注が{growthRate}%増加しました！スケールアップのご相談をお待ちしております。",
    ctaText: "無料相談を予約する",
    ctaUrl: "/support",
    timing: "next_business_day",
  },
  {
    triggerType: "revenue_over_500k",
    category: "growth",
    offerType: "consul_menu",
    message: "月間売上が{revenue}万円を突破しました！コンサルメニューで更なる成長をサポートします。",
    ctaText: "コンサルメニューを見る",
    ctaUrl: "/support",
    timing: "monthly",
  },
  {
    triggerType: "mall_add_failure",
    category: "growth",
    offerType: "plan_upsell",
    message: "モール追加に複数回失敗しています。上位プランではより多くのモールに対応可能です。",
    ctaText: "プランアップを検討する",
    ctaUrl: "/plan",
    timing: "immediate",
  },
  {
    triggerType: "unprocessed_orders_72h",
    category: "issue",
    offerType: "operation_support",
    message: "未処理の受注が{count}件あります。運用設定のサポートをご利用ください。",
    ctaText: "サポートに相談する",
    ctaUrl: "/support",
    timing: "delayed_48h",
  },
  {
    triggerType: "error_weekly_5plus",
    category: "issue",
    offerType: "technical_support",
    message: "今週{errorCount}件のエラーが発生しています。テクニカルサポートをご利用ください。",
    ctaText: "テクニカルサポートへ",
    ctaUrl: "/support",
    timing: "immediate",
  },
  {
    triggerType: "login_frequency_drop",
    category: "issue",
    offerType: "churn_prevention",
    message: "最近ご利用が減っているようです。困っていることがあればご相談ください。",
    ctaText: "担当に連絡する",
    ctaUrl: "/support",
    timing: "delayed_7d",
  },
  {
    triggerType: "single_mall_dominance",
    category: "issue",
    offerType: "mall_consul",
    message: "特定モールの売上が突出しています。リスク分散のためのモール特化コンサルをご検討ください。",
    ctaText: "依存度分析を見る",
    ctaUrl: "/dependency-analysis",
    timing: "monthly",
  },
  {
    triggerType: "inventory_sync_daily",
    category: "usage",
    offerType: "inventory_consul",
    message: "在庫同期機能を毎日ご利用いただきありがとうございます！在庫最適化コンサルで更に効率化できます。",
    ctaText: "在庫最適化を見る",
    ctaUrl: "/inventory-optimization",
    timing: "weekly",
  },
  {
    triggerType: "report_view_weekly_3plus",
    category: "usage",
    offerType: "data_support",
    message: "レポート機能を活発にご利用いただいています！データ活用支援メニューでより深い分析が可能です。",
    ctaText: "データ活用支援を見る",
    ctaUrl: "/analytics",
    timing: "weekly",
  },
  {
    triggerType: "csv_export_frequent",
    category: "usage",
    offerType: "api_automation",
    message: "CSVエクスポートを頻繁にご利用いただいています。API連携で自動化してみませんか？",
    ctaText: "API連携を確認する",
    ctaUrl: "/api-docs",
    timing: "monthly",
  },
];

export function getTriggerConfig(triggerType: UpsellTriggerType): TriggerConfig | undefined {
  return TRIGGER_CONFIGS.find(c => c.triggerType === triggerType);
}

export function getAllTriggerConfigs(): TriggerConfig[] {
  return TRIGGER_CONFIGS;
}

export function calculateGrowthScore(orderCount: number, prevOrderCount: number): number {
  if (prevOrderCount <= 0) return orderCount > 0 ? 10 : 0;
  const ratio = orderCount / prevOrderCount - 1;
  return Math.min(Math.max(ratio * 10, 0), 10);
}

export function calculateIssueScore(errorCount: number, unprocessedDays: number): number {
  const errorPart = Math.min(errorCount / 5, 10);
  const unprocessedPart = Math.min(unprocessedDays / 3, 10);
  return Math.min(errorPart + unprocessedPart, 10);
}

export function calculateUsageScore(featureUsageCount: number): number {
  return Math.min(featureUsageCount / 20, 10);
}

export function calculateTotalScore(growth: number, issue: number, usage: number): number {
  return growth * 2.0 + issue * 1.5 + usage * 1.0;
}

export interface MetricsData {
  organizationId: string;
  mallCount: number;
  orderCount: number;
  prevOrderCount: number;
  errorCount: number;
  loginDays: number;
  prevLoginDays: number;
  revenueTotal: number;
  featureUsageCount: number;
  csvExportCount: number;
  unprocessedOrderCount: number;
  lastSyncAt: Date | null;
}

export async function collectOrgMetrics(orgId: string): Promise<MetricsData> {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const orgStores = await db.select({ id: stores.id }).from(stores)
    .where(eq(stores.organizationId, orgId));
  const storeIds = orgStores.map(s => s.id);

  if (storeIds.length === 0) {
    return {
      organizationId: orgId,
      mallCount: 0, orderCount: 0, prevOrderCount: 0, errorCount: 0,
      loginDays: 0, prevLoginDays: 0, revenueTotal: 0,
      featureUsageCount: 0, csvExportCount: 0, unprocessedOrderCount: 0, lastSyncAt: null,
    };
  }

  const [currentOrders, prevOrders, revenueResult, errorResult, unprocessedResult, usageResult, lastSync] = await Promise.all([
    db.select({ cnt: count() }).from(orders)
      .where(and(
        sql`${orders.storeId} = ANY(${storeIds})`,
        gte(orders.orderDate, thirtyDaysAgo)
      )),
    db.select({ cnt: count() }).from(orders)
      .where(and(
        sql`${orders.storeId} = ANY(${storeIds})`,
        gte(orders.orderDate, sixtyDaysAgo),
        lte(orders.orderDate, thirtyDaysAgo)
      )),
    db.select({ total: sql<string>`COALESCE(SUM(${orders.totalAmount}::numeric), 0)` }).from(orders)
      .where(and(
        sql`${orders.storeId} = ANY(${storeIds})`,
        gte(orders.orderDate, thirtyDaysAgo)
      )),
    db.select({ cnt: count() }).from(syncLogs)
      .where(and(
        sql`${syncLogs.storeId} = ANY(${storeIds})`,
        eq(syncLogs.status, "error"),
        gte(syncLogs.createdAt, sevenDaysAgo)
      )),
    db.select({ cnt: count() }).from(orders)
      .where(and(
        sql`${orders.storeId} = ANY(${storeIds})`,
        eq(orders.status, "pending"),
        lte(orders.orderDate, new Date(now.getTime() - 72 * 60 * 60 * 1000))
      )),
    db.select().from(usageCounters).where(eq(usageCounters.organizationId, orgId)),
    db.select({ lastSync: sql<Date | null>`MAX(${syncLogs.createdAt})` }).from(syncLogs)
      .where(sql`${syncLogs.storeId} = ANY(${storeIds})`),
  ]);

  const usage = usageResult[0];

  return {
    organizationId: orgId,
    mallCount: storeIds.length,
    orderCount: currentOrders[0]?.cnt || 0,
    prevOrderCount: prevOrders[0]?.cnt || 0,
    errorCount: errorResult[0]?.cnt || 0,
    loginDays: 0,
    prevLoginDays: 0,
    revenueTotal: parseFloat(revenueResult[0]?.total || "0"),
    featureUsageCount: (usage?.csvExportCount || 0),
    csvExportCount: usage?.csvExportCount || 0,
    unprocessedOrderCount: unprocessedResult[0]?.cnt || 0,
    lastSyncAt: lastSync[0]?.lastSync || null,
  };
}

export interface DetectedTrigger {
  triggerType: UpsellTriggerType;
  category: UpsellTriggerCategory;
  offerType: UpsellOfferType;
  message: string;
  ctaText: string;
  ctaUrl: string;
  score: number;
  metadata: Record<string, any>;
}

export function detectTriggers(metrics: MetricsData, planType: string, mallLimit: number): DetectedTrigger[] {
  const detected: DetectedTrigger[] = [];

  if (mallLimit > 0 && metrics.mallCount >= mallLimit * 0.8) {
    const config = getTriggerConfig("mall_limit_80pct")!;
    detected.push({
      ...config,
      score: metrics.mallCount >= mallLimit ? 10 : 7,
      metadata: { mallCount: metrics.mallCount, mallLimit, usage: Math.round(metrics.mallCount / mallLimit * 100) },
    });
  }

  if (metrics.prevOrderCount > 0) {
    const growthRate = Math.round((metrics.orderCount / metrics.prevOrderCount) * 100);
    if (growthRate >= 150) {
      const config = getTriggerConfig("order_growth_150pct")!;
      detected.push({
        ...config,
        message: config.message.replace("{growthRate}", String(growthRate - 100)),
        score: growthRate >= 200 ? 10 : 7,
        metadata: { growthRate, orderCount: metrics.orderCount, prevOrderCount: metrics.prevOrderCount },
      });
    }
  }

  if (metrics.revenueTotal >= 500000) {
    const config = getTriggerConfig("revenue_over_500k")!;
    const revenueMan = Math.round(metrics.revenueTotal / 10000);
    detected.push({
      ...config,
      message: config.message.replace("{revenue}", String(revenueMan)),
      score: metrics.revenueTotal >= 1000000 ? 10 : 6,
      metadata: { revenueTotal: metrics.revenueTotal },
    });
  }

  if (metrics.unprocessedOrderCount >= 1) {
    const config = getTriggerConfig("unprocessed_orders_72h")!;
    detected.push({
      ...config,
      message: config.message.replace("{count}", String(metrics.unprocessedOrderCount)),
      score: metrics.unprocessedOrderCount >= 10 ? 10 : 5,
      metadata: { unprocessedCount: metrics.unprocessedOrderCount },
    });
  }

  if (metrics.errorCount >= 5) {
    const config = getTriggerConfig("error_weekly_5plus")!;
    detected.push({
      ...config,
      message: config.message.replace("{errorCount}", String(metrics.errorCount)),
      score: metrics.errorCount >= 10 ? 10 : 6,
      metadata: { errorCount: metrics.errorCount },
    });
  }

  if (metrics.prevLoginDays > 0 && metrics.loginDays <= metrics.prevLoginDays * 0.5) {
    const config = getTriggerConfig("login_frequency_drop")!;
    detected.push({
      ...config,
      score: 8,
      metadata: { loginDays: metrics.loginDays, prevLoginDays: metrics.prevLoginDays },
    });
  }

  if (metrics.csvExportCount >= 10) {
    const config = getTriggerConfig("csv_export_frequent")!;
    detected.push({
      ...config,
      score: 4,
      metadata: { csvExportCount: metrics.csvExportCount },
    });
  }

  return detected;
}

export async function computeAndStoreScores(orgId: string, metrics: MetricsData): Promise<UpsellScore> {
  const growth = calculateGrowthScore(metrics.orderCount, metrics.prevOrderCount);
  const unprocessedDays = metrics.unprocessedOrderCount > 0 ? 3 : 0;
  const issue = calculateIssueScore(metrics.errorCount, unprocessedDays);
  const usage = calculateUsageScore(metrics.featureUsageCount);
  const total = calculateTotalScore(growth, issue, usage);
  const alertFired = total >= 8;

  const existing = await db.select().from(upsellScores).where(eq(upsellScores.organizationId, orgId));

  let result: UpsellScore;
  if (existing.length > 0) {
    const [updated] = await db.update(upsellScores)
      .set({
        growthScore: String(growth),
        issueScore: String(issue),
        usageScore: String(usage),
        totalScore: String(total),
        alertFired,
        calculatedAt: new Date(),
      })
      .where(eq(upsellScores.organizationId, orgId))
      .returning();
    result = updated;
  } else {
    const [inserted] = await db.insert(upsellScores)
      .values({
        organizationId: orgId,
        growthScore: String(growth),
        issueScore: String(issue),
        usageScore: String(usage),
        totalScore: String(total),
        alertFired,
      })
      .returning();
    result = inserted;
  }

  return result;
}

export async function updateOrgMetrics(orgId: string, metrics: MetricsData): Promise<void> {
  const existing = await db.select().from(userMetrics).where(eq(userMetrics.organizationId, orgId));

  if (existing.length > 0) {
    await db.update(userMetrics)
      .set({
        mallCount: metrics.mallCount,
        orderCount: metrics.orderCount,
        prevOrderCount: metrics.prevOrderCount,
        errorCount: metrics.errorCount,
        loginDays: metrics.loginDays,
        prevLoginDays: metrics.prevLoginDays,
        revenueTotal: String(metrics.revenueTotal),
        featureUsageCount: metrics.featureUsageCount,
        csvExportCount: metrics.csvExportCount,
        unprocessedOrderCount: metrics.unprocessedOrderCount,
        lastSyncAt: metrics.lastSyncAt,
        calculatedAt: new Date(),
      })
      .where(eq(userMetrics.organizationId, orgId));
  } else {
    await db.insert(userMetrics).values({
      organizationId: orgId,
      mallCount: metrics.mallCount,
      orderCount: metrics.orderCount,
      prevOrderCount: metrics.prevOrderCount,
      errorCount: metrics.errorCount,
      loginDays: metrics.loginDays,
      prevLoginDays: metrics.prevLoginDays,
      revenueTotal: String(metrics.revenueTotal),
      featureUsageCount: metrics.featureUsageCount,
      csvExportCount: metrics.csvExportCount,
      unprocessedOrderCount: metrics.unprocessedOrderCount,
      lastSyncAt: metrics.lastSyncAt,
    });
  }
}

export async function createUpsellOffer(
  orgId: string,
  trigger: DetectedTrigger,
  userId?: string,
  abVariant?: string,
): Promise<void> {
  const suppressDays = 7;
  const recentOffer = await db.select().from(upsellOffers)
    .where(and(
      eq(upsellOffers.organizationId, orgId),
      eq(upsellOffers.triggerType, trigger.triggerType),
      gte(upsellOffers.createdAt, new Date(Date.now() - suppressDays * 24 * 60 * 60 * 1000)),
    ));

  if (recentOffer.length > 0) return;

  const variant = abVariant || (Math.random() < 0.5 ? "A" : "B");

  await db.insert(upsellOffers).values({
    organizationId: orgId,
    userId: userId || null,
    offerType: trigger.offerType,
    triggerType: trigger.triggerType,
    message: trigger.message,
    ctaText: trigger.ctaText,
    ctaUrl: trigger.ctaUrl,
    score: String(trigger.score),
    abVariant: variant,
  });
}

export async function recordTriggerEvent(
  orgId: string,
  triggerType: UpsellTriggerType,
  category: UpsellTriggerCategory,
  score: number,
  metadata: Record<string, any>,
  userId?: string,
): Promise<void> {
  await db.insert(upsellEvents).values({
    organizationId: orgId,
    userId: userId || null,
    triggerType,
    triggerCategory: category,
    score: String(score),
    metadata,
  });
}
