import { storage } from "../storage";

export async function getPlatformComparisonUseCase(orgId: string | undefined, dateFrom?: string, dateTo?: string) {
  return storage.getPlatformComparison(dateFrom, dateTo, orgId);
}

export async function getRevenueTrendUseCase(orgId: string | undefined, dateFrom?: string, dateTo?: string, period?: string) {
  return storage.getRevenueTrend(dateFrom, dateTo, period, orgId);
}

export async function getAnalyticsSummaryUseCase(orgId: string | undefined, dateFrom?: string, dateTo?: string) {
  return storage.getAnalyticsSummary(dateFrom, dateTo, orgId);
}

export async function getTopProductsUseCase(orgId: string | undefined, dateFrom?: string, dateTo?: string, limit: number = 10) {
  return storage.getTopProducts(dateFrom, dateTo, limit, orgId);
}

export async function getDailySummariesUseCase(orgId: string, dateFrom?: string, dateTo?: string) {
  return storage.getDailySummaries(orgId, dateFrom, dateTo);
}

export async function aggregateDailySummaryUseCase(orgId: string, targetDate: Date) {
  return storage.aggregateDailySummary(orgId, targetDate);
}

export async function getProductPerformanceUseCase(orgId: string, dateFrom?: string, dateTo?: string, limit?: number) {
  return storage.getProductPerformance(orgId, dateFrom, dateTo, limit);
}

export async function aggregateProductPerformanceUseCase(orgId: string, targetDate: Date) {
  return storage.aggregateProductPerformance(orgId, targetDate);
}

export async function getCustomerLtvRankingUseCase(orgId: string, limit: number = 20) {
  return storage.getCustomerLtvRanking(orgId, limit);
}

export async function recalculateCustomerLtvUseCase(customerId: string) {
  await storage.recalculateCustomerLtv(customerId);
  return storage.getCustomer(customerId);
}

export async function getProductProfitRankingUseCase(orgId: string, dateFrom?: string, dateTo?: string, limit: number = 10) {
  return storage.getProductProfitRanking(orgId, dateFrom, dateTo, limit);
}

export async function exportAnalyticsCsvUseCase(orgId: string | undefined, dateFrom?: string, dateTo?: string, type?: string): Promise<{ filename: string; csvContent: string }> {
  if (type === "platform") {
    const result = await storage.getPlatformComparison(dateFrom, dateTo, orgId);
    const csv = ["プラットフォーム,注文件数,売上合計,平均注文額"];
    result.forEach((r: any) => csv.push(`${r.platform},${r.totalOrders},${r.totalRevenue},${parseFloat(r.avgOrderValue).toFixed(0)}`));
    return { filename: "platform_report.csv", csvContent: "\uFEFF" + csv.join("\n") };
  } else {
    const result = await storage.getRevenueTrend(dateFrom, dateTo, "daily", orgId);
    const csv = ["日付,注文件数,売上合計"];
    result.forEach((r: any) => csv.push(`${r.date},${r.totalOrders},${r.totalRevenue}`));
    return { filename: "revenue_report.csv", csvContent: "\uFEFF" + csv.join("\n") };
  }
}
