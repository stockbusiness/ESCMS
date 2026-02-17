import type {
  InsertAlert,
  InsertInsight,
  InsertDependencyMetric,
  InsertInventorySnapshot,
  InsertInventoryStockout,
  InsightSeverity,
  AlertSeverity,
  OsJobType,
  OsJobStatus,
} from "@shared/schema";

export interface IOsAlertRepository {
  getActiveAlertsByType(organizationId: string, type: string): Promise<any[]>;
  createAlert(alert: InsertAlert): Promise<any>;
  resolveAlertsByType(organizationId: string, type: string): Promise<number>;
}

export interface IOsInsightRepository {
  getActiveInsightsByRule(organizationId: string, ruleType: string, productId?: string): Promise<any[]>;
  createInsight(insight: InsertInsight): Promise<any>;
  resolveInsightsByRule(organizationId: string, ruleType: string, productId?: string): Promise<number>;
  upsertMadCache(data: {
    organizationId: string;
    productId: string;
    storeId: string | null;
    metricType: string;
    date: Date;
    madValue: string;
    medianValue: string;
    sampleSize: number;
  }): Promise<void>;
}

export interface IOsDependencyRepository {
  getLatestDependencyMetrics(organizationId: string): Promise<any | null>;
  createDependencyMetrics(metrics: InsertDependencyMetric): Promise<any>;
}

export interface IOsInventoryRepository {
  getInStockDays(organizationId: string, productId: string, storeId: string | null, dateFrom: Date, dateTo: Date): Promise<number>;
  getDailyInventoryData(organizationId: string, productId: string, storeId: string | null, dateFrom: Date, dateTo: Date): Promise<any[]>;
  bulkCreateDailyInventoryData(records: any[]): Promise<void>;
  createInventorySnapshot(snapshot: InsertInventorySnapshot): Promise<any>;
  getInventorySnapshots(organizationId: string, productId: string, dateFrom: string, dateTo: string): Promise<any[]>;
  getInventoryStockouts(organizationId: string, productId: string): Promise<any[]>;
  createInventoryStockout(stockout: InsertInventoryStockout): Promise<any>;
  resolveInventoryStockout(id: string): Promise<void>;
}

export interface IOsProductRepository {
  getProducts(filter: { organizationId: string }): Promise<any[]>;
  getProduct(productId: string): Promise<any | null>;
  getCategorySalesMedian(organizationId: string, category: string): Promise<number>;
  getTenantSalesMedian(organizationId: string): Promise<number>;
}

export interface IOsEngineConfigRepository {
  getEngineConfig(organizationId: string): Promise<any[]>;
}

export interface IOsProfitRepository {
  getOsProfitSummaries(
    organizationId: string,
    periodType: string,
    dateFrom?: string,
    dateTo?: string,
    platform?: string | null,
  ): Promise<any[]>;
  upsertOsProfitSummary(data: any): Promise<void>;
  finalizeOsProfitSummaries(organizationId: string, periodType: string, dateFrom: Date, dateTo: Date): Promise<void>;
}

export interface IOsOrganizationRepository {
  getOrganization(organizationId: string): Promise<any | null>;
  getOrganizations(): Promise<any[]>;
}

export interface IOsJobRepository {
  findByIdempotencyKey(idempotencyKey: string): Promise<any | null>;
  createJob(data: { organizationId: string; jobType: OsJobType; status: OsJobStatus; idempotencyKey: string }): Promise<any>;
  updateJobStatus(jobId: string, update: { status?: OsJobStatus; result?: any; errorMessage?: string | null; startedAt?: Date | null; completedAt?: Date | null }): Promise<void>;
  getJob(jobId: string): Promise<any | null>;
  getLatestJob(organizationId: string, jobType: OsJobType): Promise<any | null>;
  getJobHistory(organizationId: string, jobType?: OsJobType, limit?: number): Promise<any[]>;
}

export interface IOsSystemSettingRepository {
  getSystemSetting(key: string): Promise<{ value: string } | undefined>;
}

export interface IOsReportRepository {
  getMonthlyReportByPeriod(organizationId: string, year: number, month: number): Promise<any | undefined>;
  getMonthlyReport(id: string): Promise<any | undefined>;
  createMonthlyReport(data: any): Promise<any>;
  updateMonthlyReport(id: string, data: Partial<any>): Promise<any>;
  getAdCostSummary(organizationId: string, dateFrom: string, dateTo: string): Promise<{ totalAdCost: number; platformBreakdown: { platform: string; total: number }[] }>;
  getOrgStores(organizationId: string): Promise<{ id: string; platform: string }[]>;
  getOrdersInPeriod(storeIds: string[], monthStart: Date, monthEnd: Date): Promise<any[]>;
  getTopProductsByOrders(orderIds: string[], limit?: number): Promise<{ productName: string; revenue: number; quantity: number }[]>;
}

export interface IOsDecisionOsRepository {
  saveFullDecisionResults(organizationId: string, calculatedDate: Date, params: {
    opportunityResult: any;
    cashHealthResult: any;
    trendResult: any[];
    pullbackResult: any[];
    priorityRankings: any[];
  }): Promise<any>;
  getLatestResults(organizationId: string): Promise<any>;
  getAction(actionId: string, organizationId: string): Promise<any | null>;
  updateAction(actionId: string, data: Partial<any>): Promise<any>;
  getActionsHistory(organizationId: string, limit?: number): Promise<any[]>;
}

export interface IOsAnalyticsQueryRepository {
  getPlatformProfitByPeriod(organizationId: string, daysFrom: number, daysTo: number): Promise<{ platform: string; profit: number; revenue: number }[]>;
  getDailyRevenueAvg(organizationId: string, daysRecent: number, daysPreviousFrom: number, daysPreviousTo: number): Promise<{ recentAvg: number; previousAvg: number }>;
  getStoreIdsForOrg(organizationId: string): Promise<string[]>;
  getPlatformRevenue(storeIds: string[], periodStart: Date, periodEnd: Date): Promise<any[]>;
  getTopSkuRevenue(storeIds: string[], periodStart: Date, periodEnd: Date, limit: number): Promise<{ productName: string; revenue: number }[]>;
  getTotalSkuRevenue(storeIds: string[], periodStart: Date, periodEnd: Date): Promise<number>;
  getTopCustomerRevenue(storeIds: string[], periodStart: Date, periodEnd: Date, limit: number): Promise<{ customerName: string; revenue: number }[]>;
  getTotalCustomerRevenue(storeIds: string[], periodStart: Date, periodEnd: Date): Promise<number>;
  getSalesByStore(storeIds: string[], productName: string, dateFrom: Date): Promise<{ storeId: string; qtySold: number }[]>;
  getSalesTotal(storeIds: string[], productName: string, dateFrom: Date): Promise<number>;
  getStorePlatforms(organizationId: string): Promise<{ id: string; platform: string }[]>;
  getPlatformOrderAggregation(storeIds: string[], dateFrom: Date, dateTo: Date): Promise<any[]>;
  getOrderSummary(storeIds: string[], dateFrom?: string, dateTo?: string): Promise<any>;
  getOrderPlatformBreakdown(storeIds: string[], dateFrom?: string, dateTo?: string): Promise<any[]>;
  getAdCostsByCampaign(organizationId: string, dateFrom: Date): Promise<{ campaignName: string; platform: string; totalCost: number }[]>;
  getTotalAdCost(organizationId: string, dateFrom: Date): Promise<number>;
  getRevenueAndProfitByStores(storeIds: string[], dateFrom: Date): Promise<{ monthlyRevenue: number; monthlyProfit: number }>;
  getUnprofitableCustomers(storeIds: string[], periodStart: Date, periodEnd: Date, limit: number): Promise<{ customerName: string; customerId: string | null; orderCount: number; totalRevenue: number; totalProfit: number }[]>;
  getDailyRevenue(storeIds: string[], dateFrom: Date, dateTo: Date): Promise<{ date: string; revenue: number; profit: number }[]>;
  getOrderCountByPeriod(storeIds: string[], dateFrom: Date, dateTo: Date): Promise<number>;
}
