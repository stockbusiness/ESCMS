import {
  stores, connections, orders, orderItems, shipments, syncLogs,
  organizations, organizationMembers, users, customers,
  plugins, organizationPlugins,
  products, inventory,
  systemSettings, subscriptions,
  skuMappings, customerIdentifiers, changeHistory,
  dailySummaries, productPerformance,
  auditLogs, systemBackups,
  type Store, type InsertStore,
  type Connection, type InsertConnection,
  type Order, type InsertOrder, type OrderWithItems,
  type OrderItem, type InsertOrderItem,
  type Shipment, type InsertShipment,
  type SyncLog, type InsertSyncLog,
  type StoreWithConnection,
  type Organization, type InsertOrganization,
  type OrganizationMember, type InsertOrganizationMember,
  type User, type UserRole,
  type Customer, type InsertCustomer, type CustomerWithOrders,
  type Plugin, type InsertPlugin,
  type OrganizationPlugin, type InsertOrganizationPlugin,
  type PluginWithStatus,
  type Product, type InsertProduct,
  type Inventory, type InsertInventory,
  type ProductWithInventory,
  type SystemSetting, type InsertSystemSetting,
  type Subscription, type InsertSubscription,
  type SkuMapping, type InsertSkuMapping,
  type CustomerIdentifier, type InsertCustomerIdentifier,
  type ChangeHistory, type InsertChangeHistory,
  automationRules,
  type AutomationRule, type InsertAutomationRule,
  emailTemplates,
  type EmailTemplate, type InsertEmailTemplate,
  inquiries,
  type Inquiry, type InsertInquiry,
  applications,
  type Application, type InsertApplication,
  type DailySummary, type InsertDailySummary,
  type ProductPerformance, type InsertProductPerformance,
  apiKeys, apiKeyUsage,
  type ApiKey, type InsertApiKey,
  inventorySnapshots, inventoryStockouts, webhookSubscriptions, webhookDeliveries, dependencyMetrics, alerts,
  type InventorySnapshot, type InsertInventorySnapshot,
  type InventoryStockout, type InsertInventoryStockout,
  type WebhookSubscription, type InsertWebhookSubscription,
  type WebhookDelivery, type InsertWebhookDelivery,
  type DependencyMetric, type InsertDependencyMetric,
  type Alert, type InsertAlert,
  type AlertSeverity, type AlertStatus,
  dailyInventoryData, madCache, engineConfig, insights,
  type DailyInventoryData, type InsertDailyInventoryData,
  type MadCache, type InsertMadCache,
  type EngineConfig, type InsertEngineConfig,
  type Insight, type InsertInsight,
  type InsightSeverity, type InsightStatus,
  supportTickets, ticketReplies, ticketCredits,
  type SupportTicket, type InsertSupportTicket,
  type TicketReply, type InsertTicketReply,
  type TicketCredit, type InsertTicketCredit,
  type TicketStatus, type SupportTicketWithReplies,
  supportMenus, supportPurchases,
  type SupportMenu, type InsertSupportMenu,
  type SupportPurchase, type InsertSupportPurchase,
  usageCounters, billingEvents,
  type UsageCounter, type InsertUsageCounter,
  type BillingEvent, type InsertBillingEvent,
  type PlanType,
  type StaffPagePermission,
  osProfitSummaries,
  type OsProfitSummary, type InsertOsProfitSummary,
  adCosts,
  type AdCost, type InsertAdCost,
  monthlyReports,
  type MonthlyReport, type InsertMonthlyReport,
  commitrevConfigs, commitrevEventLogs, commitrevCampaigns,
  type CommitrevConfig, type InsertCommitrevConfig,
  type CommitrevEventLog, type InsertCommitrevEventLog,
  type CommitrevCampaign, type InsertCommitrevCampaign,
  senderSettings,
  type SenderSetting, type InsertSenderSetting,
  suppliers, purchaseOrders, purchaseOrderItems,
  type Supplier, type InsertSupplier,
  type PurchaseOrder, type InsertPurchaseOrder,
  type PurchaseOrderItem, type InsertPurchaseOrderItem,
  type PurchaseOrderWithItems,
  smtpSettings, emailLogs,
  type SmtpSetting, type InsertSmtpSetting,
  type EmailLog, type InsertEmailLog,
  inventoryAllocationRules,
  type InventoryAllocationRule, type InsertInventoryAllocationRule,
  yupuriDriveConfigs,
  type YupuriDriveConfig, type InsertYupuriDriveConfig,
  yupuriBatches,
  type YupuriBatch, type InsertYupuriBatch, type YupuriBatchStatus,
  carrierDriveFolders,
  type CarrierDriveFolder, type InsertCarrierDriveFolder, type CarrierType,
  warehouses, warehouseShipments, priceRules, priceRuleLogs, listingTemplates,
  type Warehouse, type InsertWarehouse,
  type WarehouseShipment, type InsertWarehouseShipment,
  type PriceRule, type InsertPriceRule,
  type PriceRuleLog, type InsertPriceRuleLog,
  type ListingTemplate, type InsertListingTemplate,
  featureUnlocks, activityTracking, appNotifications,
  type FeatureUnlock, type InsertFeatureUnlock,
  type ActivityTracking,
  type AppNotification, type InsertAppNotification,
  globalTriggers, orgPhase3Unlocks,
  type GlobalTrigger, type InsertGlobalTrigger,
  type OrgPhase3Unlock, type InsertOrgPhase3Unlock,
  type AuditLog, type InsertAuditLog,
  type SystemBackup,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, asc, and, sql, gte, lte, count, sum, avg, inArray, isNull, or, ilike } from "drizzle-orm";

export interface IStorage {
  // Stores
  getStores(organizationId?: string): Promise<StoreWithConnection[]>;
  getStore(id: string): Promise<StoreWithConnection | undefined>;
  createStore(store: InsertStore): Promise<Store>;
  updateStore(id: string, store: Partial<InsertStore>): Promise<Store | undefined>;
  deleteStore(id: string): Promise<boolean>;
  repairOrphanedStores(): Promise<number>;

  // Connections
  getConnection(storeId: string): Promise<Connection | undefined>;
  upsertConnection(connection: InsertConnection): Promise<Connection>;
  updateConnectionLastSyncAt(storeId: string): Promise<Connection | undefined>;

  // Orders
  getOrders(filters?: { 
    organizationId?: string;
    platform?: string; 
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    minAmount?: number;
    maxAmount?: number;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{ data: Order[]; total: number; page: number; limit: number }>;
  getOrder(id: string): Promise<OrderWithItems | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: string, data: Partial<InsertOrder>): Promise<Order | undefined>;
  updateOrderStatus(id: string, status: string): Promise<Order | undefined>;
  updateOrderStatusBulk(ids: string[], status: string): Promise<number>;

  // Order Items
  createOrderItems(items: InsertOrderItem[]): Promise<OrderItem[]>;

  // Order Items
  getOrderItems(orderId: string): Promise<OrderItem[]>;

  // Shipments
  getShipments(organizationId?: string): Promise<(Shipment & { order: Order })[]>;
  createShipment(shipment: InsertShipment): Promise<Shipment>;
  updateShipment(id: string, data: { carrier?: string; trackingNumber?: string; shippedAt?: Date }): Promise<Shipment | undefined>;
  updateShipmentSyncStatus(id: string, synced: boolean, externalFulfillmentId?: string): Promise<Shipment | undefined>;

  // Sync Logs
  getSyncLogs(filters?: { status?: string; organizationId?: string }): Promise<(SyncLog & { store?: Store })[]>;
  createSyncLog(log: InsertSyncLog): Promise<SyncLog>;

  // Dashboard
  getDashboardStats(organizationId?: string): Promise<{
    totalOrders: number;
    pendingOrders: number;
    processingOrders: number;
    shippedOrders: number;
    todayOrders: number;
    totalRevenue: string;
    recentOrders: OrderWithItems[];
    stores: Store[];
    recentLogs: SyncLog[];
  }>;

  getDashboardChartData(organizationId?: string, days?: number, startDate?: Date, endDate?: Date): Promise<{
    date: string;
    orders: number;
    revenue: number;
  }[]>;

  // Organizations
  getOrganizations(): Promise<Organization[]>;
  getOrganization(id: string): Promise<Organization | undefined>;
  createOrganization(org: InsertOrganization): Promise<Organization>;
  updateOrganization(id: string, org: Partial<InsertOrganization>): Promise<Organization | undefined>;
  deleteOrganization(id: string): Promise<boolean>;

  // Organization Members
  getOrganizationMembers(organizationId: string): Promise<(OrganizationMember & { user?: User })[]>;
  getMembershipsByUser(userId: string): Promise<(OrganizationMember & { organization: Organization })[]>;
  getUserRole(userId: string, organizationId: string): Promise<UserRole | null>;
  isSystemAdmin(userId: string): Promise<boolean>;
  addMember(member: InsertOrganizationMember): Promise<OrganizationMember>;
  updateMemberRole(id: string, role: UserRole, allowedPages?: string[] | null, pagePermissions?: StaffPagePermission[] | null): Promise<OrganizationMember | undefined>;
  updateMemberAllowedPages(id: string, allowedPages: string[], pagePermissions?: StaffPagePermission[] | null): Promise<OrganizationMember | undefined>;
  removeMember(id: string): Promise<boolean>;

  // Customers
  getCustomers(filters?: { organizationId?: string; search?: string; sortBy?: string; sortOrder?: string; status?: string; page?: number; limit?: number }): Promise<{ data: (Customer & { mergeStatus: string; mergedSourceCount: number })[]; total: number; page: number; limit: number }>;
  getCustomer(id: string): Promise<CustomerWithOrders | undefined>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  updateCustomer(id: string, data: Partial<InsertCustomer>): Promise<Customer | undefined>;
  findOrCreateCustomer(name: string, email: string | null, phone: string | null, address?: string | null, postalCode?: string | null, city?: string | null, country?: string | null, organizationId?: string): Promise<Customer>;
  mergeCustomers(targetId: string, sourceId: string): Promise<Customer | undefined>;
  getDuplicateCandidates(organizationId?: string): Promise<{ customer: Customer; duplicates: Customer[] }[]>;
  getMergedCustomerHistory(organizationId?: string): Promise<{ target: Customer; sources: Customer[] }[]>;
  fixCustomerOrganization(organizationId: string): Promise<number>;
  recalcCustomerStats(customerId: string): Promise<void>;
  getCustomerStats(organizationId?: string): Promise<{ totalCustomers: number; averageSpend: number; repeatRate: number }>;
  getCustomerTrend(period: 'monthly' | 'yearly', organizationId?: string): Promise<{ label: string; count: number }[]>;

  // Users
  getAllUsers(): Promise<User[]>;
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByEmailVerificationToken(token: string): Promise<User | undefined>;
  createUser(data: { email: string; password: string; firstName: string; lastName: string }): Promise<User>;
  updateUser(id: string, data: { email?: string; firstName?: string; lastName?: string; password?: string }): Promise<User | undefined>;
  updateUserEmailVerification(userId: string, data: { emailVerifiedAt?: Date | null; emailVerificationToken?: string | null; emailVerificationTokenExpiresAt?: Date | null }): Promise<User | undefined>;
  deleteUser(id: string): Promise<boolean>;

  // Plugins
  getPlugins(): Promise<Plugin[]>;
  getPlugin(id: string): Promise<Plugin | undefined>;
  createPlugin(plugin: InsertPlugin): Promise<Plugin>;
  updatePlugin(id: string, data: Partial<InsertPlugin>): Promise<Plugin | undefined>;
  deletePlugin(id: string): Promise<boolean>;
  getOrganizationPlugins(organizationId: string): Promise<PluginWithStatus[]>;
  enablePlugin(organizationId: string, pluginId: string): Promise<OrganizationPlugin>;
  disablePlugin(organizationId: string, pluginId: string): Promise<boolean>;
  isPluginEnabled(organizationId: string, pluginId: string): Promise<boolean>;
  seedDefaultPlugins(): Promise<void>;

  // System Settings
  getSystemSetting(key: string): Promise<SystemSetting | undefined>;
  setSystemSetting(key: string, value: string | null, isEncrypted?: boolean): Promise<SystemSetting>;
  getSystemSettings(): Promise<SystemSetting[]>;

  // Audit Logs
  createAuditLog(data: InsertAuditLog): Promise<AuditLog>;
  getAuditLogs(limit?: number, offset?: number): Promise<{ logs: AuditLog[]; total: number }>;

  // System Backups
  getSystemBackups(): Promise<SystemBackup[]>;

  // Subscriptions
  getSubscription(organizationId: string, pluginId: string): Promise<Subscription | undefined>;
  getSubscriptionByCheckoutSession(sessionId: string): Promise<Subscription | undefined>;
  getSubscriptionByStripeId(stripeSubscriptionId: string): Promise<Subscription | undefined>;
  getOrganizationSubscriptions(organizationId: string): Promise<Subscription[]>;
  createSubscription(data: InsertSubscription): Promise<Subscription>;
  updateSubscription(id: string, data: Partial<Subscription>): Promise<Subscription | undefined>;

  // Products & Inventory
  getProducts(filters?: { search?: string; category?: string; lowStock?: boolean; organizationId?: string }): Promise<ProductWithInventory[]>;
  getProduct(id: string): Promise<ProductWithInventory | undefined>;
  getProductBySkuAndOrg(sku: string, organizationId: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, data: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: string): Promise<boolean>;
  getInventory(productId: string): Promise<(Inventory & { store?: Store | null })[]>;
  updateInventory(productId: string, storeId: string | null, quantity: number): Promise<Inventory>;
  getInventoryStats(organizationId?: string): Promise<{ totalProducts: number; totalStock: number; lowStockCount: number; outOfStockCount: number }>;

  // Automation Rules
  getAutomationRules(organizationId?: string): Promise<AutomationRule[]>;
  getAutomationRule(id: string): Promise<AutomationRule | undefined>;
  createAutomationRule(rule: InsertAutomationRule): Promise<AutomationRule>;
  updateAutomationRule(id: string, data: Partial<InsertAutomationRule>): Promise<AutomationRule | undefined>;
  deleteAutomationRule(id: string): Promise<boolean>;
  toggleAutomationRule(id: string, isActive: boolean): Promise<AutomationRule | undefined>;
  incrementRuleExecution(id: string): Promise<void>;
  getActiveRulesForTrigger(triggerType: string, organizationId?: string): Promise<AutomationRule[]>;

  // Email Templates
  getEmailTemplates(organizationId?: string): Promise<EmailTemplate[]>;
  getEmailTemplate(id: string): Promise<EmailTemplate | undefined>;
  createEmailTemplate(template: InsertEmailTemplate): Promise<EmailTemplate>;
  updateEmailTemplate(id: string, data: Partial<InsertEmailTemplate>): Promise<EmailTemplate | undefined>;
  deleteEmailTemplate(id: string): Promise<boolean>;
  getTemplatesByType(templateType: string, organizationId?: string): Promise<EmailTemplate[]>;

  // Analytics
  getPlatformComparison(dateFrom?: string, dateTo?: string, organizationId?: string): Promise<any[]>;
  getRevenueTrend(dateFrom?: string, dateTo?: string, period?: string, organizationId?: string): Promise<any[]>;
  getAnalyticsSummary(dateFrom?: string, dateTo?: string, organizationId?: string): Promise<any>;
  getTopProducts(dateFrom?: string, dateTo?: string, limit?: number, organizationId?: string): Promise<any[]>;

  // Inquiries
  getInquiries(filters?: { status?: string; type?: string }): Promise<Inquiry[]>;
  getInquiry(id: string): Promise<Inquiry | undefined>;
  createInquiry(inquiry: InsertInquiry): Promise<Inquiry>;
  updateInquiryStatus(id: string, status: string): Promise<Inquiry | undefined>;
  replyInquiry(id: string, payload: { repliedAt: Date }): Promise<Inquiry | undefined>;

  // IMAP Settings
  getImapSetting(orgId: string): Promise<import("../shared/schema").ImapSetting | undefined>;
  upsertImapSetting(orgId: string, data: Partial<import("../shared/schema").ImapSetting>): Promise<import("../shared/schema").ImapSetting>;

  // Inbound Webhook Sources
  getInboundWebhookSources(orgId: string): Promise<import("../shared/schema").InboundWebhookSource[]>;
  getInboundWebhookSourceByKey(sourceKey: string): Promise<import("../shared/schema").InboundWebhookSource | undefined>;
  createInboundWebhookSource(orgId: string, data: any): Promise<import("../shared/schema").InboundWebhookSource>;
  updateInboundWebhookSource(id: number, data: any): Promise<import("../shared/schema").InboundWebhookSource | undefined>;
  deleteInboundWebhookSource(id: number): Promise<void>;
  incrementWebhookReceived(id: number): Promise<void>;

  // Applications (申し込み管理)
  createApplication(data: InsertApplication): Promise<Application>;
  getApplications(filters?: { status?: string }): Promise<Application[]>;
  getApplicationById(id: string): Promise<Application | undefined>;
  updateApplication(id: string, data: Partial<Application>): Promise<Application | undefined>;

  // Phase 2 Analytics & Aggregation
  aggregateDailySummary(organizationId: string, date: Date): Promise<DailySummary[]>;
  getDailySummaries(organizationId: string, dateFrom?: string, dateTo?: string): Promise<DailySummary[]>;
  aggregateProductPerformance(organizationId: string, date: Date): Promise<ProductPerformance[]>;
  getProductPerformance(organizationId: string, dateFrom?: string, dateTo?: string, limit?: number): Promise<ProductPerformance[]>;
  recalculateCustomerLtv(customerId: string): Promise<void>;
  getCustomerLtvRanking(organizationId: string, limit?: number): Promise<Customer[]>;
  getProfitAnalysis(organizationId: string, dateFrom?: string, dateTo?: string): Promise<any>;
  getProductProfitRanking(organizationId: string, dateFrom?: string, dateTo?: string, limit?: number): Promise<any[]>;

  // API Key Management
  getApiKeys(organizationId: string): Promise<ApiKey[]>;
  getApiKeyById(id: string): Promise<ApiKey | undefined>;
  getApiKeyByHash(keyHash: string): Promise<ApiKey | undefined>;
  createApiKey(apiKey: InsertApiKey): Promise<ApiKey>;
  updateApiKey(id: string, data: Partial<{ name: string; permissions: string[]; rateLimitPerMinute: number; rateLimitPerDay: number; isActive: boolean; expiresAt: Date | null }>): Promise<ApiKey | undefined>;
  deleteApiKey(id: string): Promise<boolean>;
  recordApiKeyUsage(apiKeyId: string, endpoint: string, method: string, statusCode: number, responseTimeMs: number): Promise<void>;
  getApiKeyUsageStats(apiKeyId: string, days?: number): Promise<{ date: string; count: number; avgResponseTime: number }[]>;
  checkRateLimit(apiKeyId: string, rateLimitPerMinute: number, rateLimitPerDay: number): Promise<{ allowed: boolean; minuteCount: number; dayCount: number }>;

  // SKU Mappings
  getSkuMappings(productId: string): Promise<SkuMapping[]>;
  getSkuMappingsByOrg(organizationId: string): Promise<(SkuMapping & { product?: Product; store?: Store })[]>;
  getSkuMappingById(id: string): Promise<SkuMapping | undefined>;
  createSkuMapping(mapping: InsertSkuMapping): Promise<SkuMapping>;
  updateSkuMapping(id: string, data: Partial<InsertSkuMapping>): Promise<SkuMapping | undefined>;
  deleteSkuMapping(id: string): Promise<boolean>;
  findProductByExternalSku(externalSku: string, platform: string, storeId?: string): Promise<Product | undefined>;
  findSkuMappingExact(productId: string, platform: string, externalSku: string, storeId?: string | null): Promise<SkuMapping | undefined>;

  // Customer Identifiers
  getCustomerIdentifiers(customerId: string): Promise<CustomerIdentifier[]>;
  createCustomerIdentifier(identifier: InsertCustomerIdentifier): Promise<CustomerIdentifier>;
  getCustomerIdentifierById(id: string): Promise<CustomerIdentifier | undefined>;
  deleteCustomerIdentifier(id: string): Promise<boolean>;
  findCustomerByIdentifier(identifierType: string, identifierValue: string): Promise<Customer | undefined>;

  // Change History
  getChangeHistory(entityType: string, entityId: string): Promise<ChangeHistory[]>;
  createChangeHistory(entry: InsertChangeHistory): Promise<ChangeHistory>;

  // Order profit update
  updateOrderProfit(id: string, data: { platformFee?: string; shippingCost?: string; costTotal?: string; profit?: string }): Promise<Order | undefined>;

  // Inventory Snapshots
  getInventorySnapshots(organizationId: string, productId?: string, dateFrom?: string, dateTo?: string): Promise<InventorySnapshot[]>;
  createInventorySnapshot(snapshot: InsertInventorySnapshot): Promise<InventorySnapshot>;

  // Inventory Stockouts
  getInventoryStockouts(organizationId: string, productId?: string): Promise<InventoryStockout[]>;
  createInventoryStockout(stockout: InsertInventoryStockout): Promise<InventoryStockout>;
  resolveInventoryStockout(id: string): Promise<InventoryStockout | undefined>;

  // Webhook Subscriptions
  getWebhookSubscriptions(organizationId: string): Promise<WebhookSubscription[]>;
  getWebhookSubscription(id: string): Promise<WebhookSubscription | undefined>;
  createWebhookSubscription(subscription: InsertWebhookSubscription): Promise<WebhookSubscription>;
  updateWebhookSubscription(id: string, data: Partial<InsertWebhookSubscription>): Promise<WebhookSubscription | undefined>;
  deleteWebhookSubscription(id: string): Promise<boolean>;
  getActiveWebhooksByEvent(event: string, organizationId: string): Promise<WebhookSubscription[]>;

  // Webhook Deliveries
  getWebhookDeliveries(subscriptionId: string, limit?: number): Promise<WebhookDelivery[]>;
  getWebhookDeliveryById(id: string): Promise<WebhookDelivery | undefined>;
  createWebhookDelivery(delivery: InsertWebhookDelivery): Promise<WebhookDelivery>;
  updateWebhookDelivery(id: string, data: Partial<{ statusCode: number; responseBody: string; attemptCount: number; status: string; nextRetryAt: Date | null }>): Promise<WebhookDelivery | undefined>;

  // Dependency Metrics
  getDependencyMetrics(organizationId: string, limit?: number): Promise<DependencyMetric[]>;
  getLatestDependencyMetrics(organizationId: string): Promise<DependencyMetric | undefined>;
  createDependencyMetrics(metrics: InsertDependencyMetric): Promise<DependencyMetric>;

  // Alerts
  getAlerts(organizationId: string, filters?: { severity?: string; status?: string; type?: string }): Promise<Alert[]>;
  getAlert(id: string): Promise<Alert | undefined>;
  createAlert(alert: InsertAlert): Promise<Alert>;
  updateAlertStatus(id: string, status: AlertStatus, userId?: string): Promise<Alert | undefined>;
  getActiveAlertsByType(organizationId: string, type: string): Promise<Alert[]>;
  resolveAlertsByType(organizationId: string, type: string): Promise<number>;
  getAlertStats(organizationId: string): Promise<{ active: number; warning: number; critical: number }>;

  // v2.2 Daily Inventory Data
  getDailyInventoryData(organizationId: string, productId: string, storeId: string | null, dateFrom: Date, dateTo: Date): Promise<DailyInventoryData[]>;
  createDailyInventoryData(data: InsertDailyInventoryData): Promise<DailyInventoryData>;
  bulkCreateDailyInventoryData(data: InsertDailyInventoryData[]): Promise<number>;
  getInStockDays(organizationId: string, productId: string, storeId: string | null, dateFrom: Date, dateTo: Date): Promise<number>;

  // v2.2 MAD Cache
  getMadCache(organizationId: string, productId: string, storeId: string | null, metricType: string, days?: number): Promise<MadCache[]>;
  upsertMadCache(data: InsertMadCache): Promise<MadCache>;

  // v2.2 Engine Config
  getEngineConfig(organizationId: string): Promise<EngineConfig[]>;
  getEngineConfigValue(organizationId: string, paramKey: string): Promise<string | undefined>;
  setEngineConfig(organizationId: string, paramKey: string, paramValue: string, description?: string): Promise<EngineConfig>;

  // v2.2 Insights
  getInsights(organizationId: string, filters?: { severity?: string; status?: string; ruleType?: string; productId?: string }): Promise<Insight[]>;
  getInsight(id: string): Promise<Insight | undefined>;
  createInsight(insight: InsertInsight): Promise<Insight>;
  updateInsightStatus(id: string, status: InsightStatus, userId?: string): Promise<Insight | undefined>;
  suppressInsight(id: string, until: Date): Promise<Insight | undefined>;
  getActiveInsightsByRule(organizationId: string, ruleType: string, productId?: string): Promise<Insight[]>;
  resolveInsightsByRule(organizationId: string, ruleType: string, productId?: string): Promise<number>;
  getInsightStats(organizationId: string): Promise<{ active: number; warning: number; critical: number; suppressed: number; avgConfidence: number }>;
  getCategorySalesMedian(organizationId: string, category: string): Promise<number>;
  getTenantSalesMedian(organizationId: string): Promise<number>;

  // Support Tickets
  getSupportTickets(organizationId?: string, filters?: { status?: string; category?: string; userId?: string }): Promise<SupportTicket[]>;
  getSupportTicket(id: string): Promise<SupportTicketWithReplies | undefined>;
  createSupportTicket(ticket: InsertSupportTicket): Promise<SupportTicket>;
  updateSupportTicketStatus(id: string, status: TicketStatus): Promise<SupportTicket | undefined>;
  assignSupportTicket(id: string, assignedTo: string): Promise<SupportTicket | undefined>;

  // Ticket Replies
  getTicketReplies(ticketId: string): Promise<TicketReply[]>;
  createTicketReply(reply: InsertTicketReply): Promise<TicketReply>;

  // Ticket Credits
  getTicketCredits(organizationId: string): Promise<TicketCredit | undefined>;
  initializeTicketCredits(organizationId: string): Promise<TicketCredit>;
  useTicketCredit(organizationId: string): Promise<TicketCredit | undefined>;
  addTicketCredits(organizationId: string, amount: number): Promise<TicketCredit | undefined>;
  resetMonthlyCredits(organizationId: string): Promise<TicketCredit | undefined>;

  // Admin: all tickets
  getAllSupportTickets(filters?: { status?: string; category?: string; priority?: string }): Promise<(SupportTicket & { userName?: string; organizationName?: string })[]>;

  // Support Menus
  getSupportMenus(activeOnly?: boolean): Promise<SupportMenu[]>;
  getSupportMenu(id: string): Promise<SupportMenu | undefined>;
  createSupportMenu(menu: InsertSupportMenu): Promise<SupportMenu>;
  updateSupportMenu(id: string, data: Partial<InsertSupportMenu & { isActive: boolean }>): Promise<SupportMenu | undefined>;
  deleteSupportMenu(id: string): Promise<boolean>;

  // Support Purchases
  getSupportPurchases(organizationId: string): Promise<SupportPurchase[]>;
  createSupportPurchase(purchase: InsertSupportPurchase & { stripeCheckoutSessionId?: string }): Promise<SupportPurchase>;
  getSupportPurchaseByCheckoutSession(sessionId: string): Promise<SupportPurchase | undefined>;
  updateSupportPurchaseStatus(id: string, status: "pending" | "completed" | "failed" | "refunded", paymentIntentId?: string): Promise<SupportPurchase | undefined>;

  // OS Profit Summaries
  getOsProfitSummaries(organizationId: string, periodType?: string, dateFrom?: string, dateTo?: string, platform?: string | null): Promise<OsProfitSummary[]>;
  upsertOsProfitSummary(data: InsertOsProfitSummary): Promise<OsProfitSummary>;
  bulkUpsertOsProfitSummaries(data: InsertOsProfitSummary[]): Promise<number>;
  finalizeOsProfitSummaries(organizationId: string, periodType: string, dateFrom: Date, dateTo: Date): Promise<number>;

  // Plan & Usage Management
  getUsageCounters(organizationId: string): Promise<UsageCounter | undefined>;
  initializeUsageCounters(organizationId: string): Promise<UsageCounter>;
  incrementSkuCount(organizationId: string): Promise<UsageCounter | undefined>;
  decrementSkuCount(organizationId: string): Promise<UsageCounter | undefined>;
  incrementMallCount(organizationId: string): Promise<UsageCounter | undefined>;
  decrementMallCount(organizationId: string): Promise<UsageCounter | undefined>;
  incrementCsvExportCount(organizationId: string): Promise<UsageCounter | undefined>;
  resetCsvExportCount(organizationId: string): Promise<UsageCounter | undefined>;
  recalculateUsageCounts(organizationId: string): Promise<UsageCounter>;
  updateOrganizationPlan(organizationId: string, planType: PlanType): Promise<Organization | undefined>;
  updateOrganizationStripe(organizationId: string, data: {
    stripeCustomerId?: string;
    stripeSubscriptionId?: string | null;
    stripeSubscriptionStatus?: string | null;
    stripePlanType?: PlanType | null;
    stripeCurrentPeriodEnd?: Date | null;
    planType?: PlanType;
  }): Promise<Organization | undefined>;
  getOrganizationByStripeCustomer(stripeCustomerId: string): Promise<Organization | undefined>;
  createBillingEvent(event: InsertBillingEvent): Promise<BillingEvent>;
  getBillingEvents(organizationId: string): Promise<BillingEvent[]>;

  // Ad Costs
  getAdCosts(organizationId: string, options?: { platform?: string; dateFrom?: string; dateTo?: string }): Promise<AdCost[]>;
  getAdCost(id: string): Promise<AdCost | undefined>;
  createAdCost(data: InsertAdCost): Promise<AdCost>;
  updateAdCost(id: string, data: Partial<InsertAdCost>): Promise<AdCost>;
  deleteAdCost(id: string): Promise<void>;
  getAdCostSummary(organizationId: string, dateFrom?: string, dateTo?: string): Promise<{ totalAdCost: number; platformBreakdown: { platform: string; total: number }[] }>;

  // Monthly Reports
  getMonthlyReports(organizationId: string): Promise<MonthlyReport[]>;
  getMonthlyReport(id: string): Promise<MonthlyReport | undefined>;
  getMonthlyReportByPeriod(organizationId: string, year: number, month: number): Promise<MonthlyReport | undefined>;
  createMonthlyReport(data: InsertMonthlyReport): Promise<MonthlyReport>;
  updateMonthlyReport(id: string, data: Partial<any>): Promise<MonthlyReport>;

  // CommitRev
  getCommitrevConfig(organizationId: string): Promise<CommitrevConfig | undefined>;
  upsertCommitrevConfig(data: InsertCommitrevConfig): Promise<CommitrevConfig>;
  deleteCommitrevConfig(organizationId: string): Promise<boolean>;
  getCommitrevEventLogs(organizationId: string, limit?: number): Promise<CommitrevEventLog[]>;
  createCommitrevEventLog(data: InsertCommitrevEventLog): Promise<CommitrevEventLog>;
  // CommitRev Campaigns
  getCommitrevCampaigns(configId: string): Promise<CommitrevCampaign[]>;
  getCommitrevCampaignsByOrg(organizationId: string): Promise<CommitrevCampaign[]>;
  createCommitrevCampaign(data: InsertCommitrevCampaign): Promise<CommitrevCampaign>;
  updateCommitrevCampaign(id: string, data: Partial<InsertCommitrevCampaign>): Promise<CommitrevCampaign | undefined>;
  deleteCommitrevCampaign(id: string): Promise<boolean>;

  // Sender Settings
  getSenderSettings(organizationId?: string): Promise<SenderSetting[]>;
  getDefaultSenderSetting(organizationId?: string): Promise<SenderSetting | undefined>;
  upsertSenderSetting(data: InsertSenderSetting): Promise<SenderSetting>;

  // Suppliers
  getSuppliers(organizationId?: string): Promise<Supplier[]>;
  getSupplier(id: string): Promise<Supplier | undefined>;
  createSupplier(data: InsertSupplier): Promise<Supplier>;
  updateSupplier(id: string, data: Partial<InsertSupplier>): Promise<Supplier | undefined>;
  deleteSupplier(id: string): Promise<boolean>;

  // Purchase Orders
  getPurchaseOrders(organizationId?: string): Promise<PurchaseOrderWithItems[]>;
  getPurchaseOrder(id: string): Promise<PurchaseOrderWithItems | undefined>;
  createPurchaseOrder(data: InsertPurchaseOrder, items: Omit<InsertPurchaseOrderItem, "purchaseOrderId">[]): Promise<PurchaseOrder>;
  updatePurchaseOrderStatus(id: string, status: string): Promise<PurchaseOrder | undefined>;
  getPurchaseOrderItemById(itemId: string): Promise<PurchaseOrderItem | undefined>;
  receivePurchaseOrderItem(itemId: string, receivedQuantity: number): Promise<PurchaseOrderItem | undefined>;

  // SMTP Settings
  getSmtpSetting(organizationId: string): Promise<SmtpSetting | undefined>;
  upsertSmtpSetting(data: InsertSmtpSetting): Promise<SmtpSetting>;

  // Email Logs
  getEmailLogs(organizationId: string, limit?: number): Promise<EmailLog[]>;
  createEmailLog(data: InsertEmailLog): Promise<EmailLog>;

  // Inventory Allocation Rules
  getInventoryAllocationRules(organizationId?: string): Promise<InventoryAllocationRule[]>;
  getInventoryAllocationRuleById(id: string): Promise<InventoryAllocationRule | undefined>;
  upsertInventoryAllocationRule(data: InsertInventoryAllocationRule): Promise<InventoryAllocationRule>;
  deleteInventoryAllocationRule(id: string): Promise<boolean>;

  // YupuriR Drive Config
  getYupuriDriveConfig(organizationId: string): Promise<YupuriDriveConfig | undefined>;
  upsertYupuriDriveConfig(data: Partial<InsertYupuriDriveConfig> & { organizationId: string }): Promise<YupuriDriveConfig>;
  updateYupuriDriveTokens(id: string, accessToken: string, expiresAt: Date): Promise<void>;

  // YupuriR Batches
  createYupuriBatch(data: InsertYupuriBatch): Promise<YupuriBatch>;
  getYupuriBatches(organizationId: string, carrierType?: string): Promise<YupuriBatch[]>;
  getYupuriBatch(id: string): Promise<YupuriBatch | undefined>;
  updateYupuriBatchStatus(id: string, status: YupuriBatchStatus, errorMessage?: string, driveFileId?: string, printedCount?: number): Promise<void>;
  updateYupuriBatchFileName(id: string, fileName: string): Promise<void>;

  // Carrier Drive Folders (Yamato/Sagawa)
  getCarrierDriveFolders(organizationId: string, carrierType: CarrierType): Promise<CarrierDriveFolder | undefined>;
  upsertCarrierDriveFolders(data: Partial<InsertCarrierDriveFolder> & { organizationId: string; carrierType: CarrierType }): Promise<CarrierDriveFolder>;

  // Warehouses
  getWarehouses(organizationId: string): Promise<Warehouse[]>;
  getWarehouse(id: string): Promise<Warehouse | undefined>;
  createWarehouse(data: InsertWarehouse): Promise<Warehouse>;
  updateWarehouse(id: string, data: Partial<InsertWarehouse>): Promise<Warehouse | undefined>;
  deleteWarehouse(id: string): Promise<boolean>;

  // Warehouse Shipments
  getWarehouseShipments(filters?: { organizationId?: string; warehouseId?: string; status?: string }): Promise<(WarehouseShipment & { order?: Order; warehouse?: Warehouse })[]>;
  getWarehouseShipment(id: string): Promise<WarehouseShipment | undefined>;
  createWarehouseShipment(data: InsertWarehouseShipment): Promise<WarehouseShipment>;
  updateWarehouseShipment(id: string, data: Partial<InsertWarehouseShipment>): Promise<WarehouseShipment | undefined>;

  // Price Rules
  getPriceRules(organizationId: string): Promise<PriceRule[]>;
  getPriceRule(id: string): Promise<PriceRule | undefined>;
  createPriceRule(data: InsertPriceRule): Promise<PriceRule>;
  updatePriceRule(id: string, data: Partial<InsertPriceRule>): Promise<PriceRule | undefined>;
  deletePriceRule(id: string): Promise<boolean>;
  getPriceRuleLogs(priceRuleId: string, limit?: number): Promise<PriceRuleLog[]>;
  createPriceRuleLog(data: InsertPriceRuleLog): Promise<PriceRuleLog>;

  // Listing Templates
  getListingTemplates(organizationId: string): Promise<ListingTemplate[]>;
  getListingTemplate(id: string): Promise<ListingTemplate | undefined>;
  createListingTemplate(data: InsertListingTemplate): Promise<ListingTemplate>;
  updateListingTemplate(id: string, data: Partial<InsertListingTemplate>): Promise<ListingTemplate | undefined>;
  deleteListingTemplate(id: string): Promise<boolean>;

  // Feature Unlocks
  getFeatureUnlocks(orgId: string): Promise<FeatureUnlock[]>;
  unlockFeature(orgId: string, featureKey: string, unlockedBy: string, adminUserId?: number): Promise<FeatureUnlock>;
  lockFeature(orgId: string, featureKey: string): Promise<void>;
  isFeatureUnlocked(orgId: string, featureKey: string): Promise<boolean>;

  // Activity Tracking
  trackActivity(orgId: string, activityType: string, incrementBy?: number): Promise<ActivityTracking>;
  getActivityTracking(orgId: string): Promise<ActivityTracking[]>;

  // App Notifications
  createAppNotification(data: InsertAppNotification): Promise<AppNotification>;
  getAppNotifications(orgId: string, userId?: number): Promise<AppNotification[]>;
  markNotificationRead(id: number): Promise<void>;
  markAllNotificationsRead(orgId: string, userId: number): Promise<void>;
  getUnreadNotificationCount(orgId: string, userId: number): Promise<number>;

  // Phase 3: Global Triggers
  getGlobalTriggers(): Promise<GlobalTrigger[]>;
  getUnreachedGlobalTriggers(): Promise<GlobalTrigger[]>;
  getGlobalTrigger(triggerKey: string): Promise<GlobalTrigger | undefined>;
  upsertGlobalTrigger(data: InsertGlobalTrigger): Promise<GlobalTrigger>;
  markGlobalTriggerReached(triggerKey: string, triggeredBy: string): Promise<GlobalTrigger>;
  updateAnnouncementSent(triggerKey: string): Promise<void>;

  // Phase 3: Org Phase 3 Unlocks
  createPhase3Unlock(orgId: string, featureKey: string, triggerKey: string, method: string): Promise<OrgPhase3Unlock>;
  getPhase3Unlocks(orgId: string): Promise<OrgPhase3Unlock[]>;
  getActiveOrganizationCount(): Promise<number>;
  getAllOrganizationIds(): Promise<string[]>;
}

export class DatabaseStorage implements IStorage {
  private async getOrgStoreIds(organizationId: string): Promise<string[]> {
    const orgStores = await db.select({ id: stores.id }).from(stores).where(eq(stores.organizationId, organizationId));
    return orgStores.map(s => s.id);
  }

  // Stores
  async getStores(organizationId?: string): Promise<StoreWithConnection[]> {
    const result = await db.query.stores.findMany({
      with: {
        connection: true,
      },
      where: organizationId ? eq(stores.organizationId, organizationId) : undefined,
      orderBy: [desc(stores.createdAt)],
    });
    return result;
  }

  async getStore(id: string): Promise<StoreWithConnection | undefined> {
    const result = await db.query.stores.findFirst({
      where: eq(stores.id, id),
      with: {
        connection: true,
      },
    });
    return result || undefined;
  }

  async repairOrphanedStores(): Promise<number> {
    const orphanedStores = await db.select().from(stores).where(isNull(stores.organizationId));
    if (orphanedStores.length === 0) return 0;

    const allOrgs = await db.select().from(organizations).orderBy(desc(organizations.createdAt));
    if (allOrgs.length === 0) {
      console.log(`[repair] ${orphanedStores.length} orphaned stores found but no organizations exist`);
      return 0;
    }

    let targetOrg = allOrgs[0];
    if (allOrgs.length > 1) {
      for (const org of allOrgs) {
        const members = await db.select().from(organizationMembers)
          .where(and(
            eq(organizationMembers.organizationId, org.id),
            eq(organizationMembers.role, "member"),
          ));
        if (members.length > 0) {
          targetOrg = org;
          break;
        }
      }
    }

    let repaired = 0;
    for (const store of orphanedStores) {
      await db.update(stores)
        .set({ organizationId: targetOrg.id })
        .where(eq(stores.id, store.id));
      repaired++;
      console.log(`[repair] Orphaned store "${store.name}" (${store.id}) assigned to org "${targetOrg.name}" (${targetOrg.id})`);
    }
    return repaired;
  }

  async createStore(store: InsertStore): Promise<Store> {
    const [newStore] = await db.insert(stores).values(store as any).returning();
    return newStore;
  }

  async updateStore(id: string, store: Partial<InsertStore>): Promise<Store | undefined> {
    const [updated] = await db.update(stores).set(store as any).where(eq(stores.id, id)).returning();
    return updated || undefined;
  }

  async deleteStore(id: string): Promise<boolean> {
    const result = await db.delete(stores).where(eq(stores.id, id)).returning();
    return result.length > 0;
  }

  // Connections
  async getConnection(storeId: string): Promise<Connection | undefined> {
    const result = await db.query.connections.findFirst({
      where: eq(connections.storeId, storeId),
    });
    return result || undefined;
  }

  async upsertConnection(connection: InsertConnection): Promise<Connection> {
    const existing = await this.getConnection(connection.storeId);
    if (existing) {
      const [updated] = await db
        .update(connections)
        .set({ ...connection, updatedAt: new Date() })
        .where(eq(connections.storeId, connection.storeId))
        .returning();
      return updated;
    }
    const [newConnection] = await db.insert(connections).values(connection).returning();
    return newConnection;
  }

  async updateConnectionLastSyncAt(storeId: string): Promise<Connection | undefined> {
    const [updated] = await db
      .update(connections)
      .set({ lastSyncAt: new Date(), updatedAt: new Date() })
      .where(eq(connections.storeId, storeId))
      .returning();
    return updated || undefined;
  }

  // Orders
  async getOrders(filters?: { 
    organizationId?: string;
    platform?: string; 
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    minAmount?: number;
    maxAmount?: number;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{ data: Order[]; total: number; page: number; limit: number }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 50;
    const conditions: any[] = [];

    if (filters?.organizationId) {
      const storeIds = await this.getOrgStoreIds(filters.organizationId);
      if (storeIds.length === 0) return { data: [], total: 0, page, limit };
      conditions.push(inArray(orders.storeId, storeIds));
    }
    
    if (filters?.platform && filters.platform !== "all") {
      conditions.push(eq(orders.platform, filters.platform as any));
    }
    
    if (filters?.search && filters.search.trim() !== "") {
      const searchTerm = `%${filters.search.toLowerCase()}%`;
      conditions.push(
        sql`(LOWER(${orders.externalOrderId}) LIKE ${searchTerm} OR LOWER(${orders.customerName}) LIKE ${searchTerm})`
      );
    }

    if (filters?.dateFrom) {
      conditions.push(gte(orders.orderDate, new Date(filters.dateFrom)));
    }
    if (filters?.dateTo) {
      const endDate = new Date(filters.dateTo);
      endDate.setHours(23, 59, 59, 999);
      conditions.push(lte(orders.orderDate, endDate));
    }

    if (filters?.minAmount !== undefined && filters.minAmount > 0) {
      conditions.push(gte(orders.totalAmount, String(filters.minAmount)));
    }
    if (filters?.maxAmount !== undefined && filters.maxAmount > 0) {
      conditions.push(lte(orders.totalAmount, String(filters.maxAmount)));
    }

    if (filters?.status && filters.status !== "all") {
      conditions.push(eq(orders.status, filters.status as any));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [countResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(orders)
      .where(whereClause);
    const total = Number(countResult.count);

    const data = await db
      .select()
      .from(orders)
      .where(whereClause)
      .orderBy(desc(orders.orderDate))
      .limit(limit)
      .offset((page - 1) * limit);

    return { data, total, page, limit };
  }

  async getOrder(id: string): Promise<OrderWithItems | undefined> {
    const result = await db.query.orders.findFirst({
      where: eq(orders.id, id),
      with: {
        items: true,
        shipment: true,
        store: true,
        customer: true,
      },
    });
    return result || undefined;
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    const [newOrder] = await db.insert(orders).values(order as any).returning();
    return newOrder;
  }

  async updateOrder(id: string, data: Partial<InsertOrder>): Promise<Order | undefined> {
    const [updated] = await db
      .update(orders)
      .set({ ...data, updatedAt: new Date() } as any)
      .where(eq(orders.id, id))
      .returning();
    return updated || undefined;
  }

  async updateOrderStatus(id: string, status: string): Promise<Order | undefined> {
    const [updated] = await db
      .update(orders)
      .set({ status: status as any, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();
    return updated || undefined;
  }

  async updateOrderStatusBulk(ids: string[], status: string): Promise<number> {
    if (ids.length === 0) return 0;
    const result = await db
      .update(orders)
      .set({ status: status as any, updatedAt: new Date() })
      .where(inArray(orders.id, ids));
    return ids.length;
  }

  // Order Items
  async createOrderItems(items: InsertOrderItem[]): Promise<OrderItem[]> {
    if (items.length === 0) return [];
    const newItems = await db.insert(orderItems).values(items).returning();
    return newItems;
  }

  async getOrderItems(orderId: string): Promise<OrderItem[]> {
    const result = await db.query.orderItems.findMany({
      where: eq(orderItems.orderId, orderId),
    });
    return result;
  }

  // Shipments
  async getShipments(organizationId?: string): Promise<(Shipment & { order: Order })[]> {
    if (organizationId) {
      const storeIds = await this.getOrgStoreIds(organizationId);
      if (storeIds.length === 0) return [];
      const orgOrderIds = await db.select({ id: orders.id }).from(orders).where(inArray(orders.storeId, storeIds));
      const orderIdList = orgOrderIds.map(o => o.id);
      if (orderIdList.length === 0) return [];
      const result = await db.query.shipments.findMany({
        with: { order: true },
        where: inArray(shipments.orderId, orderIdList),
        orderBy: [desc(shipments.shippedAt)],
      });
      return result as (Shipment & { order: Order })[];
    }
    const result = await db.query.shipments.findMany({
      with: {
        order: true,
      },
      orderBy: [desc(shipments.shippedAt)],
    });
    return result as (Shipment & { order: Order })[];
  }

  async createShipment(shipment: InsertShipment): Promise<Shipment> {
    const [newShipment] = await db.insert(shipments).values(shipment).returning();
    return newShipment;
  }

  async updateShipment(id: string, data: { carrier?: string; trackingNumber?: string; shippedAt?: Date }): Promise<Shipment | undefined> {
    const [updated] = await db
      .update(shipments)
      .set(data)
      .where(eq(shipments.id, id))
      .returning();
    return updated || undefined;
  }

  async updateShipmentSyncStatus(id: string, synced: boolean, externalFulfillmentId?: string): Promise<Shipment | undefined> {
    const [updated] = await db
      .update(shipments)
      .set({ 
        syncedToExternal: synced, 
        externalFulfillmentId: externalFulfillmentId || null,
      })
      .where(eq(shipments.id, id))
      .returning();
    return updated || undefined;
  }

  // Sync Logs
  async getSyncLogs(filters?: { status?: string; organizationId?: string }): Promise<(SyncLog & { store?: Store })[]> {
    const conditions: any[] = [];
    if (filters?.organizationId) {
      const storeIds = await this.getOrgStoreIds(filters.organizationId);
      if (storeIds.length === 0) return [];
      conditions.push(inArray(syncLogs.storeId, storeIds));
    }
    if (filters?.status) {
      conditions.push(eq(syncLogs.status, filters.status as any));
    }
    const result = await db.query.syncLogs.findMany({
      with: {
        store: true,
      },
      where: conditions.length > 0 ? and(...conditions) : undefined,
      orderBy: [desc(syncLogs.createdAt)],
      limit: 100,
    });
    return result as (SyncLog & { store?: Store })[];
  }

  async createSyncLog(log: InsertSyncLog): Promise<SyncLog> {
    const [newLog] = await db.insert(syncLogs).values(log as any).returning();
    return newLog;
  }

  // Dashboard
  async getDashboardStats(organizationId?: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const fourteenDaysAgo = new Date(today);
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

    let storeIds: string[] | undefined;
    if (organizationId) {
      storeIds = await this.getOrgStoreIds(organizationId);
      if (storeIds.length === 0) {
        return {
          totalOrders: 0,
          pendingOrders: 0,
          processingOrders: 0,
          shippedOrders: 0,
          todayOrders: 0,
          yesterdayOrders: 0,
          last7daysOrders: 0,
          prev7daysOrders: 0,
          last7daysRevenue: "0",
          prev7daysRevenue: "0",
          totalRevenue: "0",
          recentOrders: [],
          stores: [],
          recentLogs: [],
        };
      }
    }

    const orderFilter = storeIds ? inArray(orders.storeId, storeIds) : undefined;
    const storeFilter = organizationId ? eq(stores.organizationId, organizationId) : undefined;
    const syncLogFilter = storeIds ? inArray(syncLogs.storeId, storeIds) : undefined;

    const [
      allOrders,
      pendingCount,
      processingCount,
      shippedCount,
      todayCount,
      yesterdayCount,
      last7daysData,
      prev7daysData,
      storesList,
      recentLogsList,
    ] = await Promise.all([
      db.select().from(orders).where(orderFilter),
      db.select({ count: sql<number>`count(*)` }).from(orders).where(orderFilter ? and(eq(orders.status, "pending"), orderFilter) : eq(orders.status, "pending")),
      db.select({ count: sql<number>`count(*)` }).from(orders).where(orderFilter ? and(eq(orders.status, "processing"), orderFilter) : eq(orders.status, "processing")),
      db.select({ count: sql<number>`count(*)` }).from(orders).where(orderFilter ? and(eq(orders.status, "shipped"), orderFilter) : eq(orders.status, "shipped")),
      db.select({ count: sql<number>`count(*)` }).from(orders).where(orderFilter ? and(gte(orders.orderDate, today), orderFilter) : gte(orders.orderDate, today)),
      db.select({ count: sql<number>`count(*)` }).from(orders).where(
        orderFilter
          ? and(gte(orders.orderDate, yesterday), lte(orders.orderDate, today), orderFilter)
          : and(gte(orders.orderDate, yesterday), lte(orders.orderDate, today))
      ),
      db.select({ count: sql<number>`count(*)`, revenue: sql<string>`coalesce(sum(total_amount::numeric), 0)` }).from(orders).where(
        orderFilter
          ? and(gte(orders.orderDate, sevenDaysAgo), orderFilter)
          : gte(orders.orderDate, sevenDaysAgo)
      ),
      db.select({ count: sql<number>`count(*)`, revenue: sql<string>`coalesce(sum(total_amount::numeric), 0)` }).from(orders).where(
        orderFilter
          ? and(gte(orders.orderDate, fourteenDaysAgo), lte(orders.orderDate, sevenDaysAgo), orderFilter)
          : and(gte(orders.orderDate, fourteenDaysAgo), lte(orders.orderDate, sevenDaysAgo))
      ),
      db.select().from(stores).where(storeFilter).orderBy(desc(stores.createdAt)),
      db.query.syncLogs.findMany({
        with: { store: true },
        where: syncLogFilter,
        orderBy: [desc(syncLogs.createdAt)],
        limit: 5,
      }),
    ]);

    const totalRevenue = allOrders.reduce((sum, order) => {
      return sum + parseFloat(order.totalAmount);
    }, 0);

    const recentOrders = await db.query.orders.findMany({
      where: orderFilter,
      orderBy: [desc(orders.orderDate)],
      limit: 5,
      with: { items: true },
    });

    return {
      totalOrders: allOrders.length,
      pendingOrders: Number(pendingCount[0]?.count ?? 0),
      processingOrders: Number(processingCount[0]?.count ?? 0),
      shippedOrders: Number(shippedCount[0]?.count ?? 0),
      todayOrders: Number(todayCount[0]?.count ?? 0),
      yesterdayOrders: Number(yesterdayCount[0]?.count ?? 0),
      last7daysOrders: Number(last7daysData[0]?.count ?? 0),
      prev7daysOrders: Number(prev7daysData[0]?.count ?? 0),
      last7daysRevenue: Number(last7daysData[0]?.revenue ?? 0).toFixed(0),
      prev7daysRevenue: Number(prev7daysData[0]?.revenue ?? 0).toFixed(0),
      totalRevenue: totalRevenue.toFixed(0),
      recentOrders,
      stores: storesList,
      recentLogs: recentLogsList,
    };
  }

  async getDashboardChartData(organizationId?: string, days?: number, startDate?: Date, endDate?: Date): Promise<{ date: string; orders: number; revenue: number }[]> {
    const numDays = days ?? 30;

    let rangeStart: Date;
    let rangeEnd: Date;

    if (startDate && endDate) {
      rangeStart = new Date(startDate);
      rangeStart.setHours(0, 0, 0, 0);
      rangeEnd = new Date(endDate);
      rangeEnd.setHours(23, 59, 59, 999);
    } else {
      rangeEnd = new Date();
      rangeEnd.setHours(23, 59, 59, 999);
      rangeStart = new Date();
      rangeStart.setDate(rangeStart.getDate() - (numDays - 1));
      rangeStart.setHours(0, 0, 0, 0);
    }

    const totalDays = Math.round((rangeEnd.getTime() - rangeStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    const conditions: any[] = [
      gte(orders.orderDate, rangeStart),
      lte(orders.orderDate, rangeEnd),
    ];

    if (organizationId) {
      const storeIds = await this.getOrgStoreIds(organizationId);
      if (storeIds.length === 0) {
        const emptyData: Record<string, { orders: number; revenue: number }> = {};
        for (let i = 0; i < totalDays; i++) {
          const date = new Date(rangeStart);
          date.setDate(date.getDate() + i);
          emptyData[date.toISOString().split("T")[0]] = { orders: 0, revenue: 0 };
        }
        return Object.entries(emptyData).map(([date, data]) => ({ date, orders: data.orders, revenue: data.revenue }));
      }
      conditions.push(inArray(orders.storeId, storeIds));
    }

    const ordersData = await db
      .select()
      .from(orders)
      .where(and(...conditions))
      .orderBy(orders.orderDate);

    const dailyData: Record<string, { orders: number; revenue: number }> = {};

    for (let i = 0; i < totalDays; i++) {
      const date = new Date(rangeStart);
      date.setDate(date.getDate() + i);
      const dateStr = date.toISOString().split("T")[0];
      dailyData[dateStr] = { orders: 0, revenue: 0 };
    }

    for (const order of ordersData) {
      const dateStr = new Date(order.orderDate).toISOString().split("T")[0];
      if (dailyData[dateStr]) {
        dailyData[dateStr].orders++;
        dailyData[dateStr].revenue += parseFloat(order.totalAmount);
      }
    }

    return Object.entries(dailyData).map(([date, data]) => ({
      date,
      orders: data.orders,
      revenue: Math.round(data.revenue),
    }));
  }

  // Organizations
  async getOrganizations(): Promise<Organization[]> {
    const result = await db.query.organizations.findMany({
      orderBy: [desc(organizations.createdAt)],
    });
    return result;
  }

  async getOrganization(id: string): Promise<Organization | undefined> {
    const result = await db.query.organizations.findFirst({
      where: eq(organizations.id, id),
    });
    return result || undefined;
  }

  async createOrganization(org: InsertOrganization): Promise<Organization> {
    const [newOrg] = await db.insert(organizations).values(org as any).returning();
    const allPlugins = await db.select().from(plugins);
    for (const plugin of allPlugins) {
      await db.insert(organizationPlugins).values({
        organizationId: newOrg.id,
        pluginId: plugin.id,
        isActive: true,
      }).onConflictDoNothing();
    }
    return newOrg;
  }

  async updateOrganization(id: string, org: Partial<InsertOrganization>): Promise<Organization | undefined> {
    const [updated] = await db
      .update(organizations)
      .set({ ...org, updatedAt: new Date() } as any)
      .where(eq(organizations.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteOrganization(id: string): Promise<boolean> {
    return await db.transaction(async (tx) => {
      await tx.delete(organizationMembers).where(eq(organizationMembers.organizationId, id));
      await tx.update(stores).set({ organizationId: null }).where(eq(stores.organizationId, id));
      const result = await tx.delete(organizations).where(eq(organizations.id, id)).returning();
      return result.length > 0;
    });
  }

  // Organization Members
  async getOrganizationMembers(organizationId: string): Promise<(OrganizationMember & { user?: User })[]> {
    const members = await db.query.organizationMembers.findMany({
      where: eq(organizationMembers.organizationId, organizationId),
    });
    
    // Fetch user details for each member
    const result = await Promise.all(
      members.map(async (member) => {
        const user = await db.query.users.findFirst({
          where: eq(users.id, member.userId),
        });
        return { ...member, user: user || undefined };
      })
    );
    
    return result;
  }

  async getMembershipsByUser(userId: string): Promise<(OrganizationMember & { organization: Organization })[]> {
    const members = await db.query.organizationMembers.findMany({
      where: eq(organizationMembers.userId, userId),
      with: {
        organization: true,
      },
    });
    return members as (OrganizationMember & { organization: Organization })[];
  }

  async getUserRole(userId: string, organizationId: string): Promise<UserRole | null> {
    const member = await db.query.organizationMembers.findFirst({
      where: and(
        eq(organizationMembers.userId, userId),
        eq(organizationMembers.organizationId, organizationId)
      ),
    });
    return member?.role as UserRole || null;
  }

  async isSystemAdmin(userId: string): Promise<boolean> {
    const member = await db.query.organizationMembers.findFirst({
      where: and(
        eq(organizationMembers.userId, userId),
        eq(organizationMembers.role, "system_admin")
      ),
    });
    return !!member;
  }

  async addMember(member: InsertOrganizationMember): Promise<OrganizationMember> {
    const [newMember] = await db.insert(organizationMembers).values(member as any).returning();
    return newMember;
  }

  async updateMemberRole(id: string, role: UserRole, allowedPages?: string[] | null, pagePermissions?: StaffPagePermission[] | null): Promise<OrganizationMember | undefined> {
    const setData: any = { role };
    if (role === "staff") {
      setData.allowedPages = allowedPages || [];
      setData.pagePermissions = pagePermissions || null;
    } else {
      setData.allowedPages = null;
      setData.pagePermissions = null;
    }
    const [updated] = await db
      .update(organizationMembers)
      .set(setData)
      .where(eq(organizationMembers.id, id))
      .returning();
    return updated || undefined;
  }

  async updateMemberAllowedPages(id: string, allowedPages: string[], pagePermissions?: StaffPagePermission[] | null): Promise<OrganizationMember | undefined> {
    const setData: any = { allowedPages };
    if (pagePermissions !== undefined) {
      setData.pagePermissions = pagePermissions;
    }
    const [updated] = await db
      .update(organizationMembers)
      .set(setData)
      .where(eq(organizationMembers.id, id))
      .returning();
    return updated || undefined;
  }

  async removeMember(id: string): Promise<boolean> {
    const result = await db.delete(organizationMembers).where(eq(organizationMembers.id, id)).returning();
    return result.length > 0;
  }

  // Customers
  async getCustomers(filters?: { organizationId?: string; search?: string; sortBy?: string; sortOrder?: string; status?: string; page?: number; limit?: number }): Promise<{ data: (Customer & { mergeStatus: string; mergedSourceCount: number })[]; total: number; page: number; limit: number }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 50;
    const conditions: any[] = [isNull(customers.mergedIntoId)];

    if (filters?.organizationId) {
      conditions.push(eq(customers.organizationId, filters.organizationId));
    }

    if (filters?.search && filters.search.trim() !== "") {
      const searchTerm = `%${filters.search.toLowerCase()}%`;
      conditions.push(
        or(
          ilike(customers.canonicalName, searchTerm),
          ilike(customers.email, searchTerm),
          ilike(customers.phone, searchTerm),
          ilike(customers.address, searchTerm),
          ilike(customers.postalCode, searchTerm),
          sql`EXISTS (
            SELECT 1 FROM ${orders}
            LEFT JOIN ${orderItems} ON ${orderItems.orderId} = ${orders.id}
            WHERE ${orders.customerId} = ${customers.id}
            AND (
              ${ilike(orderItems.productName, searchTerm)}
              OR CAST(${orders.orderDate} AS TEXT) ILIKE ${searchTerm}
            )
          )`,
        )
      );
    }

    let orderByClause;
    const sortBy = filters?.sortBy || 'totalOrders';
    const sortDir = filters?.sortOrder === 'asc' ? asc : desc;

    switch (sortBy) {
      case 'totalSpent':
        orderByClause = sortDir(customers.totalSpent);
        break;
      case 'canonicalName':
        orderByClause = sortDir(customers.canonicalName);
        break;
      case 'lastOrderDate':
        orderByClause = sortDir(customers.lastOrderDate);
        break;
      case 'totalOrders':
      default:
        orderByClause = sortDir(customers.totalOrders);
        break;
    }

    const mergedSourceCounts = await db
      .select({
        targetId: customers.mergedIntoId,
        count: sql<number>`count(*)`,
      })
      .from(customers)
      .where(sql`${customers.mergedIntoId} IS NOT NULL`)
      .groupBy(customers.mergedIntoId);

    const mergeCountMap = new Map(mergedSourceCounts.map(r => [r.targetId, Number(r.count)]));

    if (filters?.status && filters.status !== "all") {
      const allResult = await db
        .selectDistinct()
        .from(customers)
        .where(and(...conditions))
        .orderBy(orderByClause);

      const allActive = allResult;
      const duplicateIdSet = new Set<string>();
      for (let i = 0; i < allActive.length; i++) {
        for (let j = i + 1; j < allActive.length; j++) {
          const a = allActive[i];
          const b = allActive[j];
          let isMatch = false;
          if (a.email && b.email && a.email.toLowerCase() === b.email.toLowerCase()) isMatch = true;
          if (!isMatch && a.phone && b.phone) {
            const normA = a.phone.replace(/[-\s\(\)]/g, "");
            const normB = b.phone.replace(/[-\s\(\)]/g, "");
            if (normA === normB) isMatch = true;
          }
          if (!isMatch && a.canonicalName === b.canonicalName && a.canonicalName.trim() !== "") isMatch = true;
          if (isMatch) {
            duplicateIdSet.add(a.id);
            duplicateIdSet.add(b.id);
          }
        }
      }

      const enriched = allResult.map(c => {
        const mergedSourceCount = mergeCountMap.get(c.id) || 0;
        let mergeStatus = "normal";
        if (mergedSourceCount > 0) {
          mergeStatus = "merge_target";
        } else if (duplicateIdSet.has(c.id)) {
          mergeStatus = "has_duplicates";
        }
        return { ...c, mergeStatus, mergedSourceCount };
      });

      const filtered = enriched.filter(c => c.mergeStatus === filters.status);
      const total = filtered.length;
      const data = filtered.slice((page - 1) * limit, page * limit);
      return { data, total, page, limit };
    }

    const whereClause = and(...conditions);

    const [countResult] = await db
      .select({ count: sql<number>`count(DISTINCT ${customers.id})` })
      .from(customers)
      .where(whereClause);
    const total = Number(countResult.count);

    const result = await db
      .selectDistinct()
      .from(customers)
      .where(whereClause)
      .orderBy(orderByClause)
      .limit(limit)
      .offset((page - 1) * limit);

    const enriched = result.map(c => {
      const mergedSourceCount = mergeCountMap.get(c.id) || 0;
      let mergeStatus = "normal";
      if (mergedSourceCount > 0) {
        mergeStatus = "merge_target";
      }
      return { ...c, mergeStatus, mergedSourceCount };
    });

    return { data: enriched, total, page, limit };
  }

  async getCustomer(id: string): Promise<CustomerWithOrders | undefined> {
    const customer = await db.query.customers.findFirst({
      where: eq(customers.id, id),
      with: {
        orders: {
          orderBy: [desc(orders.orderDate)],
        },
      },
    });
    return customer ? (customer as CustomerWithOrders) : undefined;
  }

  async createCustomer(customer: InsertCustomer): Promise<Customer> {
    const [newCustomer] = await db.insert(customers).values(customer).returning();
    return newCustomer;
  }

  async updateCustomer(id: string, data: Partial<InsertCustomer>): Promise<Customer | undefined> {
    const [updated] = await db
      .update(customers)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(customers.id, id))
      .returning();
    return updated || undefined;
  }

  async findOrCreateCustomer(
    name: string,
    email: string | null,
    phone: string | null,
    address?: string | null,
    postalCode?: string | null,
    city?: string | null,
    country?: string | null,
    organizationId?: string,
  ): Promise<Customer> {
    const matchConditions: any[] = [];

    const orgCondition = organizationId ? eq(customers.organizationId, organizationId) : isNull(customers.organizationId);

    if (email && email.trim() !== "") {
      matchConditions.push(
        and(
          ilike(customers.email, email.trim().toLowerCase()),
          isNull(customers.mergedIntoId),
          orgCondition,
        )
      );
    }

    if (phone && phone.trim() !== "") {
      const normalizedPhone = phone.replace(/[-\s\(\)]/g, "");
      matchConditions.push(
        and(
          sql`REPLACE(REPLACE(REPLACE(REPLACE(${customers.phone}, '-', ''), ' ', ''), '(', ''), ')', '') = ${normalizedPhone}`,
          isNull(customers.mergedIntoId),
          orgCondition,
        )
      );
    }

    if (matchConditions.length > 0) {
      const existing = await db
        .select()
        .from(customers)
        .where(or(...matchConditions))
        .limit(1);

      if (existing.length > 0) {
        const cust = existing[0];
        const updates: Partial<InsertCustomer> = {};
        if (!cust.email && email) updates.email = email.trim().toLowerCase();
        if (!cust.phone && phone) updates.phone = phone.trim();
        if (!cust.address && address) updates.address = address;
        if (!cust.postalCode && postalCode) updates.postalCode = postalCode;
        if (!cust.city && city) updates.city = city;
        if (!cust.country && country) updates.country = country;
        if (Object.keys(updates).length > 0) {
          await this.updateCustomer(cust.id, updates);
        }
        return cust;
      }
    }

    return this.createCustomer({
      canonicalName: name,
      email: email?.trim().toLowerCase() || null,
      phone: phone?.trim() || null,
      address: address || null,
      postalCode: postalCode || null,
      city: city || null,
      country: country || null,
      note: null,
      mergedIntoId: null,
      totalOrders: 0,
      totalSpent: "0",
      lastOrderDate: null,
      organizationId: organizationId || null,
    });
  }

  async mergeCustomers(targetId: string, sourceId: string): Promise<Customer | undefined> {
    return await db.transaction(async (tx) => {
      await tx
        .update(orders)
        .set({ customerId: targetId })
        .where(eq(orders.customerId, sourceId));

      await tx
        .update(customers)
        .set({ mergedIntoId: targetId, updatedAt: new Date() })
        .where(eq(customers.id, sourceId));

      const orderStats = await tx
        .select({
          totalOrders: sql<number>`count(*)`,
          totalSpent: sql<string>`COALESCE(sum(${orders.totalAmount}::numeric), 0)`,
          lastOrderDate: sql<Date>`max(${orders.orderDate})`,
        })
        .from(orders)
        .where(eq(orders.customerId, targetId));

      const stats = orderStats[0];
      const [updated] = await tx
        .update(customers)
        .set({
          totalOrders: Number(stats?.totalOrders || 0),
          totalSpent: String(stats?.totalSpent || "0"),
          lastOrderDate: stats?.lastOrderDate || null,
          updatedAt: new Date(),
        })
        .where(eq(customers.id, targetId))
        .returning();

      return updated || undefined;
    });
  }

  async getDuplicateCandidates(organizationId?: string): Promise<{ customer: Customer; duplicates: Customer[] }[]> {
    const orgFilter = organizationId ? sql` AND a.organization_id = ${organizationId} AND b.organization_id = ${organizationId}` : sql``;
    const duplicatePairs = await db.execute(sql`
      SELECT DISTINCT
        LEAST(a.id, b.id) AS id_a,
        GREATEST(a.id, b.id) AS id_b
      FROM customers a
      JOIN customers b ON a.id < b.id
        AND a.merged_into_id IS NULL
        AND b.merged_into_id IS NULL
      WHERE (
        (a.email IS NOT NULL AND b.email IS NOT NULL AND LOWER(a.email) = LOWER(b.email))
        OR (a.phone IS NOT NULL AND b.phone IS NOT NULL AND REGEXP_REPLACE(a.phone, '[-\\s\\(\\)]', '', 'g') = REGEXP_REPLACE(b.phone, '[-\\s\\(\\)]', '', 'g'))
        OR (LENGTH(REGEXP_REPLACE(LOWER(a.canonical_name), '[\\s\u3000]', '', 'g')) > 1 AND REGEXP_REPLACE(LOWER(a.canonical_name), '[\\s\u3000]', '', 'g') = REGEXP_REPLACE(LOWER(b.canonical_name), '[\\s\u3000]', '', 'g'))
      )${orgFilter}
    `);

    const pairs = duplicatePairs.rows as { id_a: string; id_b: string }[];
    if (pairs.length === 0) return [];

    const involvedIds = new Set<string>();
    for (const p of pairs) {
      involvedIds.add(p.id_a);
      involvedIds.add(p.id_b);
    }

    const involvedCustomers = await db
      .select()
      .from(customers)
      .where(inArray(customers.id, Array.from(involvedIds)));

    const customerMap = new Map(involvedCustomers.map(c => [c.id, c]));

    const groups: { customer: Customer; duplicates: Customer[] }[] = [];
    const processed = new Set<string>();

    const adjacency = new Map<string, Set<string>>();
    for (const p of pairs) {
      if (!adjacency.has(p.id_a)) adjacency.set(p.id_a, new Set());
      if (!adjacency.has(p.id_b)) adjacency.set(p.id_b, new Set());
      adjacency.get(p.id_a)!.add(p.id_b);
      adjacency.get(p.id_b)!.add(p.id_a);
    }

    for (const [id, neighbors] of adjacency) {
      if (processed.has(id)) continue;
      const primary = customerMap.get(id);
      if (!primary) continue;

      const dupes: Customer[] = [];
      for (const neighborId of neighbors) {
        if (processed.has(neighborId)) continue;
        const dup = customerMap.get(neighborId);
        if (dup) {
          dupes.push(dup);
          processed.add(neighborId);
        }
      }

      if (dupes.length > 0) {
        processed.add(id);
        groups.push({ customer: primary, duplicates: dupes });
      }
    }

    return groups;
  }

  async getMergedCustomerHistory(organizationId?: string): Promise<{ target: Customer; sources: Customer[] }[]> {
    const conditions: any[] = [sql`${customers.mergedIntoId} IS NOT NULL`];
    if (organizationId) {
      conditions.push(eq(customers.organizationId, organizationId));
    }
    const mergedSources = await db
      .select()
      .from(customers)
      .where(and(...conditions))
      .orderBy(desc(customers.updatedAt));

    if (mergedSources.length === 0) return [];

    const targetIdSet = new Set(mergedSources.map(s => s.mergedIntoId!));
    const targetIds = Array.from(targetIdSet);
    const targets = await db
      .select()
      .from(customers)
      .where(inArray(customers.id, targetIds));

    const targetMap = new Map<string, Customer>();
    for (const t of targets) {
      targetMap.set(t.id, t);
    }

    const groups = new Map<string, { target: Customer; sources: Customer[] }>();
    for (const source of mergedSources) {
      const targetId = source.mergedIntoId!;
      const target = targetMap.get(targetId);
      if (!target) continue;
      if (!groups.has(targetId)) {
        groups.set(targetId, { target, sources: [] });
      }
      groups.get(targetId)!.sources.push(source);
    }

    return Array.from(groups.values());
  }

  async fixCustomerOrganization(organizationId: string): Promise<number> {
    const orphanCustomers = await db
      .select({ id: customers.id })
      .from(customers)
      .where(isNull(customers.organizationId));

    if (orphanCustomers.length === 0) return 0;

    const orphanIds = orphanCustomers.map(c => c.id);
    const result = await db
      .update(customers)
      .set({ organizationId, updatedAt: new Date() })
      .where(inArray(customers.id, orphanIds));

    console.log(`[customer-fix] Fixed ${orphanIds.length} customers with missing organization_id -> ${organizationId}`);
    return orphanIds.length;
  }

  async recalcCustomerStats(customerId: string): Promise<void> {
    const orderStats = await db
      .select({
        totalOrders: sql<number>`count(*)`,
        totalSpent: sql<string>`COALESCE(sum(${orders.totalAmount}::numeric), 0)`,
        lastOrderDate: sql<Date>`max(${orders.orderDate})`,
      })
      .from(orders)
      .where(eq(orders.customerId, customerId));

    const stats = orderStats[0];
    let lastDate: Date | null = null;
    if (stats?.lastOrderDate) {
      lastDate = stats.lastOrderDate instanceof Date ? stats.lastOrderDate : new Date(stats.lastOrderDate);
      if (isNaN(lastDate.getTime())) lastDate = null;
    }
    await db
      .update(customers)
      .set({
        totalOrders: Number(stats?.totalOrders || 0),
        totalSpent: String(stats?.totalSpent || "0"),
        lastOrderDate: lastDate,
        updatedAt: new Date(),
      })
      .where(eq(customers.id, customerId));
  }

  async getCustomerStats(organizationId?: string): Promise<{ totalCustomers: number; averageSpend: number; repeatRate: number }> {
    const baseConditions: any[] = [isNull(customers.mergedIntoId)];
    if (organizationId) {
      baseConditions.push(eq(customers.organizationId, organizationId));
    }

    const totalResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(customers)
      .where(and(...baseConditions));
    const totalCustomers = Number(totalResult[0]?.count || 0);

    const avgResult = await db
      .select({ avg: sql<number>`COALESCE(AVG(${customers.totalSpent}::numeric), 0)` })
      .from(customers)
      .where(and(...baseConditions, sql`${customers.totalOrders} > 0`));
    const averageSpend = Number(avgResult[0]?.avg || 0);

    const withOrdersResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(customers)
      .where(and(...baseConditions, gte(customers.totalOrders, 1)));
    const withOrders = Number(withOrdersResult[0]?.count || 0);

    const repeatResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(customers)
      .where(and(...baseConditions, gte(customers.totalOrders, 2)));
    const repeatCount = Number(repeatResult[0]?.count || 0);

    const repeatRate = withOrders > 0 ? (repeatCount / withOrders) * 100 : 0;

    return { totalCustomers, averageSpend, repeatRate };
  }

  async getCustomerTrend(period: 'monthly' | 'yearly', organizationId?: string): Promise<{ label: string; count: number }[]> {
    const baseConditions: any[] = [isNull(customers.mergedIntoId)];
    if (organizationId) {
      baseConditions.push(eq(customers.organizationId, organizationId));
    }

    if (period === 'monthly') {
      const twelveMonthsAgo = new Date();
      twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

      const result = await db
        .select({
          label: sql<string>`TO_CHAR(${customers.createdAt}, 'YYYY/MM')`,
          count: sql<number>`count(*)`,
        })
        .from(customers)
        .where(and(
          ...baseConditions,
          gte(customers.createdAt, twelveMonthsAgo),
        ))
        .groupBy(sql`TO_CHAR(${customers.createdAt}, 'YYYY/MM')`)
        .orderBy(sql`TO_CHAR(${customers.createdAt}, 'YYYY/MM')`);

      return result.map(r => ({ label: r.label, count: Number(r.count) }));
    } else {
      const result = await db
        .select({
          label: sql<string>`TO_CHAR(${customers.createdAt}, 'YYYY')`,
          count: sql<number>`count(*)`,
        })
        .from(customers)
        .where(and(...baseConditions))
        .groupBy(sql`TO_CHAR(${customers.createdAt}, 'YYYY')`)
        .orderBy(sql`TO_CHAR(${customers.createdAt}, 'YYYY')`);

      return result.map(r => ({ label: r.label, count: Number(r.count) }));
    }
  }

  // Users
  async getAllUsers(): Promise<User[]> {
    const result = await db.query.users.findMany({
      orderBy: [desc(users.createdAt)],
    });
    return result;
  }

  async getUser(id: string): Promise<User | undefined> {
    const result = await db.query.users.findFirst({
      where: eq(users.id, id),
    });
    return result || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.query.users.findFirst({
      where: eq(users.email, email.toLowerCase()),
    });
    return result || undefined;
  }

  async createUser(data: { email: string; password: string; firstName: string; lastName: string }): Promise<User> {
    const [newUser] = await db.insert(users).values({
      email: data.email.toLowerCase(),
      password: data.password,
      firstName: data.firstName,
      lastName: data.lastName,
    }).returning();
    return newUser;
  }

  async updateUser(id: string, data: { email?: string; firstName?: string; lastName?: string; password?: string }): Promise<User | undefined> {
    const updateData: Partial<{ email: string; firstName: string; lastName: string; password: string }> = {};
    if (data.email) updateData.email = data.email.toLowerCase();
    if (data.firstName) updateData.firstName = data.firstName;
    if (data.lastName) updateData.lastName = data.lastName;
    if (data.password) updateData.password = data.password;
    
    if (Object.keys(updateData).length === 0) return undefined;
    
    const [updated] = await db
      .update(users)
      .set(updateData)
      .where(eq(users.id, id))
      .returning();
    return updated || undefined;
  }

  async getUserByEmailVerificationToken(token: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.emailVerificationToken, token)).limit(1);
    return user || undefined;
  }

  async updateUserEmailVerification(userId: string, data: { emailVerifiedAt?: Date | null; emailVerificationToken?: string | null; emailVerificationTokenExpiresAt?: Date | null }): Promise<User | undefined> {
    const [updated] = await db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return updated || undefined;
  }

  async deleteUser(id: string): Promise<boolean> {
    await db.delete(organizationMembers).where(eq(organizationMembers.userId, id));
    const result = await db.delete(users).where(eq(users.id, id)).returning();
    return result.length > 0;
  }

  // Plugins
  async getPlugins(): Promise<Plugin[]> {
    const result = await db.query.plugins.findMany({
      orderBy: [asc(plugins.sortOrder)],
    });
    return result;
  }

  async getPlugin(id: string): Promise<Plugin | undefined> {
    const result = await db.query.plugins.findFirst({
      where: eq(plugins.id, id),
    });
    return result || undefined;
  }

  async createPlugin(plugin: InsertPlugin): Promise<Plugin> {
    const [newPlugin] = await db.insert(plugins).values(plugin).returning();
    return newPlugin;
  }

  async updatePlugin(id: string, data: Partial<InsertPlugin>): Promise<Plugin | undefined> {
    const [updated] = await db.update(plugins).set(data).where(eq(plugins.id, id)).returning();
    return updated || undefined;
  }

  async deletePlugin(id: string): Promise<boolean> {
    const result = await db.delete(plugins).where(eq(plugins.id, id)).returning();
    return result.length > 0;
  }

  async getOrganizationPlugins(organizationId: string): Promise<PluginWithStatus[]> {
    const allPlugins = await db.query.plugins.findMany({
      orderBy: [asc(plugins.sortOrder)],
    });

    const orgPlugins = await db
      .select()
      .from(organizationPlugins)
      .where(and(
        eq(organizationPlugins.organizationId, organizationId),
        eq(organizationPlugins.isActive, true),
      ));

    const orgSubs = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.organizationId, organizationId));

    const enabledMap = new Map(orgPlugins.map(op => [op.pluginId, op]));
    const subsMap = new Map(orgSubs.map(s => [s.pluginId, s]));

    return allPlugins.map(plugin => ({
      ...plugin,
      isEnabled: plugin.isCore || enabledMap.has(plugin.id),
      activatedAt: enabledMap.get(plugin.id)?.activatedAt || null,
      subscriptionStatus: subsMap.get(plugin.id)?.status || null,
      stripeSubscriptionId: subsMap.get(plugin.id)?.stripeSubscriptionId || null,
    }));
  }

  async enablePlugin(organizationId: string, pluginId: string): Promise<OrganizationPlugin> {
    const existing = await db.query.organizationPlugins.findFirst({
      where: and(
        eq(organizationPlugins.organizationId, organizationId),
        eq(organizationPlugins.pluginId, pluginId),
      ),
    });

    if (existing) {
      const [updated] = await db
        .update(organizationPlugins)
        .set({ isActive: true, activatedAt: new Date(), deactivatedAt: null })
        .where(eq(organizationPlugins.id, existing.id))
        .returning();
      return updated;
    }

    const [newOrgPlugin] = await db
      .insert(organizationPlugins)
      .values({ organizationId, pluginId, isActive: true })
      .returning();
    return newOrgPlugin;
  }

  async disablePlugin(organizationId: string, pluginId: string): Promise<boolean> {
    const result = await db
      .update(organizationPlugins)
      .set({ isActive: false, deactivatedAt: new Date() })
      .where(and(
        eq(organizationPlugins.organizationId, organizationId),
        eq(organizationPlugins.pluginId, pluginId),
      ))
      .returning();
    return result.length > 0;
  }

  async isPluginEnabled(organizationId: string, pluginId: string): Promise<boolean> {
    const plugin = await this.getPlugin(pluginId);
    if (plugin?.isCore) return true;

    const orgPlugin = await db.query.organizationPlugins.findFirst({
      where: and(
        eq(organizationPlugins.organizationId, organizationId),
        eq(organizationPlugins.pluginId, pluginId),
        eq(organizationPlugins.isActive, true),
      ),
    });
    return !!orgPlugin;
  }

  async seedDefaultPlugins(): Promise<void> {
    const defaultPlugins = [
      { id: "dashboard", name: "ダッシュボード", description: "売上・注文推移チャート、統計カード表示", category: "core", monthlyPrice: 0, isCore: true, sortOrder: 0 },
      { id: "orders", name: "受注管理", description: "全ECプラットフォームの注文一覧・詳細表示・CSV出力", category: "core", monthlyPrice: 0, isCore: true, sortOrder: 1 },
      { id: "amazon_jp", name: "Amazon JP連携", description: "Amazon.co.jpの注文同期・出荷連携", category: "ec_integration", monthlyPrice: 0, isCore: false, sortOrder: 10 },
      { id: "amazon_us", name: "Amazon US連携", description: "Amazon.comの注文同期・出荷連携", category: "ec_integration", monthlyPrice: 0, isCore: false, sortOrder: 11 },
      { id: "shopify", name: "Shopify連携", description: "Shopifyストアの注文同期・フルフィルメント連携", category: "ec_integration", monthlyPrice: 0, isCore: false, sortOrder: 12 },
      { id: "wix", name: "WIX連携", description: "WIX eCommerceの注文同期", category: "ec_integration", monthlyPrice: 0, isCore: false, sortOrder: 13 },
      { id: "customer_management", name: "顧客管理（名寄せ）", description: "顧客の自動マッチング・統合・分析", category: "operations", monthlyPrice: 0, isCore: false, sortOrder: 20 },
      { id: "shipment_management", name: "出荷管理", description: "出荷登録・追跡・外部プラットフォーム連携", category: "operations", monthlyPrice: 0, isCore: false, sortOrder: 21 },
      { id: "sync_logs", name: "同期ログ", description: "同期履歴の確認・エラー監視", category: "operations", monthlyPrice: 0, isCore: false, sortOrder: 22 },
      { id: "inventory_management", name: "在庫・商品管理", description: "商品マスタ管理・在庫数管理・低在庫アラート", category: "operations", monthlyPrice: 0, isCore: false, sortOrder: 23 },
      { id: "automation_rules", name: "自動処理ルール", description: "条件に基づく受注ステータス自動変更・通知ルール設定", category: "automation", monthlyPrice: 0, isCore: false, sortOrder: 30 },
      { id: "email_automation", name: "メール自動通知", description: "注文確認・出荷通知・フォローアップメールの自動送信", category: "automation", monthlyPrice: 0, isCore: false, sortOrder: 31 },
      { id: "advanced_analytics", name: "売上・利益分析", description: "プラットフォーム別比較・期間指定レポート・CSVエクスポート", category: "analytics", monthlyPrice: 0, isCore: false, sortOrder: 40 },
    ];

    for (const plugin of defaultPlugins) {
      await db.insert(plugins).values(plugin).onConflictDoNothing({ target: plugins.id });
    }
  }

  // System Settings
  async getSystemSetting(key: string): Promise<SystemSetting | undefined> {
    const result = await db.query.systemSettings.findFirst({
      where: eq(systemSettings.key, key),
    });
    return result || undefined;
  }

  async setSystemSetting(key: string, value: string | null, isEncrypted: boolean = false): Promise<SystemSetting> {
    const existing = await this.getSystemSetting(key);
    if (existing) {
      const [updated] = await db
        .update(systemSettings)
        .set({ value, isEncrypted, updatedAt: new Date() })
        .where(eq(systemSettings.key, key))
        .returning();
      return updated;
    }
    const [created] = await db
      .insert(systemSettings)
      .values({ key, value, isEncrypted })
      .returning();
    return created;
  }

  async getSystemSettings(): Promise<SystemSetting[]> {
    return await db.query.systemSettings.findMany();
  }

  // Subscriptions
  async getSubscription(organizationId: string, pluginId: string): Promise<Subscription | undefined> {
    const result = await db.query.subscriptions.findFirst({
      where: and(
        eq(subscriptions.organizationId, organizationId),
        eq(subscriptions.pluginId, pluginId),
      ),
    });
    return result || undefined;
  }

  async getSubscriptionByCheckoutSession(sessionId: string): Promise<Subscription | undefined> {
    const result = await db.query.subscriptions.findFirst({
      where: eq(subscriptions.stripeCheckoutSessionId, sessionId),
    });
    return result || undefined;
  }

  async getSubscriptionByStripeId(stripeSubscriptionId: string): Promise<Subscription | undefined> {
    const result = await db.query.subscriptions.findFirst({
      where: eq(subscriptions.stripeSubscriptionId, stripeSubscriptionId),
    });
    return result || undefined;
  }

  async getOrganizationSubscriptions(organizationId: string): Promise<Subscription[]> {
    return await db.query.subscriptions.findMany({
      where: eq(subscriptions.organizationId, organizationId),
    });
  }

  async createSubscription(data: InsertSubscription): Promise<Subscription> {
    const [created] = await db.insert(subscriptions).values(data).returning();
    return created;
  }

  async updateSubscription(id: string, data: Partial<Subscription>): Promise<Subscription | undefined> {
    const [updated] = await db
      .update(subscriptions)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(subscriptions.id, id))
      .returning();
    return updated || undefined;
  }

  // Products & Inventory
  async getProducts(filters?: { search?: string; category?: string; lowStock?: boolean; organizationId?: string }): Promise<ProductWithInventory[]> {
    const conditions: any[] = [];
    if (filters?.search) {
      conditions.push(or(
        ilike(products.name, `%${filters.search}%`),
        ilike(products.sku, `%${filters.search}%`),
        ilike(products.janCode, `%${filters.search}%`),
      ));
    }
    if (filters?.category) {
      conditions.push(eq(products.category, filters.category));
    }
    if (filters?.organizationId) {
      conditions.push(eq(products.organizationId, filters.organizationId));
    }

    const result = await db.query.products.findMany({
      where: conditions.length > 0 ? and(...conditions) : undefined,
      with: {
        inventory: {
          with: {
            store: true,
          },
        },
      },
      orderBy: [desc(products.updatedAt)],
    });

    const mapped = result.map(p => {
      const totalStock = p.inventory.reduce((sum, inv) => sum + inv.quantity, 0);
      const totalReserved = p.inventory.reduce((sum, inv) => sum + inv.reservedQuantity, 0);
      return {
        ...p,
        totalStock,
        totalReserved,
        availableStock: totalStock - totalReserved,
      };
    });

    if (filters?.lowStock) {
      return mapped.filter(p => {
        const threshold = p.inventory[0]?.lowStockThreshold ?? 5;
        return p.availableStock <= threshold && p.availableStock > 0;
      });
    }

    return mapped;
  }

  async getProduct(id: string): Promise<ProductWithInventory | undefined> {
    const result = await db.query.products.findFirst({
      where: eq(products.id, id),
      with: {
        inventory: {
          with: {
            store: true,
          },
        },
      },
    });
    if (!result) return undefined;
    const totalStock = result.inventory.reduce((sum, inv) => sum + inv.quantity, 0);
    const totalReserved = result.inventory.reduce((sum, inv) => sum + inv.reservedQuantity, 0);
    return {
      ...result,
      totalStock,
      totalReserved,
      availableStock: totalStock - totalReserved,
    };
  }

  async getProductBySkuAndOrg(sku: string, organizationId: string): Promise<Product | undefined> {
    const result = await db.query.products.findFirst({
      where: and(eq(products.sku, sku), eq(products.organizationId, organizationId)),
    });
    return result || undefined;
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const [newProduct] = await db.insert(products).values(product).returning();
    return newProduct;
  }

  async updateProduct(id: string, data: Partial<InsertProduct>): Promise<Product | undefined> {
    const [updated] = await db.update(products).set({ ...data, updatedAt: new Date() }).where(eq(products.id, id)).returning();
    return updated || undefined;
  }

  async deleteProduct(id: string): Promise<boolean> {
    const result = await db.delete(products).where(eq(products.id, id)).returning();
    return result.length > 0;
  }

  async getInventory(productId: string): Promise<(Inventory & { store?: Store | null })[]> {
    const result = await db.query.inventory.findMany({
      where: eq(inventory.productId, productId),
      with: {
        store: true,
      },
    });
    return result;
  }

  async updateInventory(productId: string, storeId: string | null, quantity: number): Promise<Inventory> {
    const conditions = [eq(inventory.productId, productId)];
    if (storeId) {
      conditions.push(eq(inventory.storeId, storeId));
    } else {
      conditions.push(isNull(inventory.storeId));
    }
    
    const existing = await db.query.inventory.findFirst({
      where: and(...conditions),
    });

    if (existing) {
      const [updated] = await db
        .update(inventory)
        .set({ quantity, lastUpdatedAt: new Date() })
        .where(eq(inventory.id, existing.id))
        .returning();
      return updated;
    }

    const [newInv] = await db
      .insert(inventory)
      .values({ productId, storeId, quantity, lastUpdatedAt: new Date() })
      .returning();
    return newInv;
  }

  async getInventoryStats(organizationId?: string): Promise<{ totalProducts: number; totalStock: number; lowStockCount: number; outOfStockCount: number }> {
    const prods = await this.getProducts({ organizationId });
    const totalProducts = prods.length;
    const totalStock = prods.reduce((sum, p) => sum + p.totalStock, 0);
    const lowStockCount = prods.filter(p => {
      const threshold = p.inventory[0]?.lowStockThreshold ?? 5;
      return p.availableStock > 0 && p.availableStock <= threshold;
    }).length;
    const outOfStockCount = prods.filter(p => p.availableStock <= 0).length;
    return { totalProducts, totalStock, lowStockCount, outOfStockCount };
  }

  // Automation Rules
  async getAutomationRules(organizationId?: string): Promise<AutomationRule[]> {
    if (organizationId) {
      return db.query.automationRules.findMany({
        where: eq(automationRules.organizationId, organizationId),
        orderBy: [desc(automationRules.updatedAt)],
      });
    }
    return db.query.automationRules.findMany({
      orderBy: [desc(automationRules.updatedAt)],
    });
  }

  async getAutomationRule(id: string): Promise<AutomationRule | undefined> {
    const result = await db.query.automationRules.findFirst({
      where: eq(automationRules.id, id),
    });
    return result || undefined;
  }

  async createAutomationRule(rule: InsertAutomationRule): Promise<AutomationRule> {
    const [newRule] = await db.insert(automationRules).values(rule).returning();
    return newRule;
  }

  async updateAutomationRule(id: string, data: Partial<InsertAutomationRule>): Promise<AutomationRule | undefined> {
    const [updated] = await db.update(automationRules).set({ ...data, updatedAt: new Date() }).where(eq(automationRules.id, id)).returning();
    return updated || undefined;
  }

  async deleteAutomationRule(id: string): Promise<boolean> {
    const result = await db.delete(automationRules).where(eq(automationRules.id, id)).returning();
    return result.length > 0;
  }

  async toggleAutomationRule(id: string, isActive: boolean): Promise<AutomationRule | undefined> {
    const [updated] = await db.update(automationRules).set({ isActive, updatedAt: new Date() }).where(eq(automationRules.id, id)).returning();
    return updated || undefined;
  }

  async incrementRuleExecution(id: string): Promise<void> {
    await db.update(automationRules).set({
      executionCount: sql`${automationRules.executionCount} + 1`,
      lastExecutedAt: new Date(),
    }).where(eq(automationRules.id, id));
  }

  async getActiveRulesForTrigger(triggerType: string, organizationId?: string): Promise<AutomationRule[]> {
    const conditions = [
      eq(automationRules.isActive, true),
      eq(automationRules.triggerType, triggerType),
    ];
    if (organizationId) {
      conditions.push(eq(automationRules.organizationId, organizationId));
    }
    return db.query.automationRules.findMany({
      where: and(...conditions),
    });
  }

  // Email Templates
  async getEmailTemplates(organizationId?: string): Promise<EmailTemplate[]> {
    if (organizationId) {
      return db.query.emailTemplates.findMany({
        where: eq(emailTemplates.organizationId, organizationId),
        orderBy: [asc(emailTemplates.templateType), asc(emailTemplates.language)],
      });
    }
    return db.query.emailTemplates.findMany({
      orderBy: [asc(emailTemplates.templateType), asc(emailTemplates.language)],
    });
  }

  async getEmailTemplate(id: string): Promise<EmailTemplate | undefined> {
    const result = await db.query.emailTemplates.findFirst({
      where: eq(emailTemplates.id, id),
    });
    return result || undefined;
  }

  async createEmailTemplate(template: InsertEmailTemplate): Promise<EmailTemplate> {
    const [newTemplate] = await db.insert(emailTemplates).values(template).returning();
    return newTemplate;
  }

  async updateEmailTemplate(id: string, data: Partial<InsertEmailTemplate>): Promise<EmailTemplate | undefined> {
    const [updated] = await db.update(emailTemplates).set({ ...data, updatedAt: new Date() }).where(eq(emailTemplates.id, id)).returning();
    return updated || undefined;
  }

  async deleteEmailTemplate(id: string): Promise<boolean> {
    const result = await db.delete(emailTemplates).where(eq(emailTemplates.id, id)).returning();
    return result.length > 0;
  }

  async getTemplatesByType(templateType: string, organizationId?: string): Promise<EmailTemplate[]> {
    const conditions = [eq(emailTemplates.templateType, templateType), eq(emailTemplates.isActive, true)];
    if (organizationId) {
      conditions.push(eq(emailTemplates.organizationId, organizationId));
    }
    return db.query.emailTemplates.findMany({
      where: and(...conditions),
    });
  }

  // Analytics
  async getPlatformComparison(dateFrom?: string, dateTo?: string, organizationId?: string): Promise<any[]> {
    const conditions: any[] = [];
    if (dateFrom) conditions.push(gte(orders.orderDate, new Date(dateFrom)));
    if (dateTo) conditions.push(lte(orders.orderDate, new Date(dateTo)));
    if (organizationId) {
      const storeIds = await this.getOrgStoreIds(organizationId);
      if (storeIds.length === 0) return [];
      conditions.push(inArray(orders.storeId, storeIds));
    }

    const result = await db
      .select({
        platform: orders.platform,
        totalOrders: count(orders.id),
        totalRevenue: sql<string>`COALESCE(SUM(CAST(${orders.totalAmount} AS NUMERIC)), 0)::text`,
        avgOrderValue: sql<string>`COALESCE(AVG(CAST(${orders.totalAmount} AS NUMERIC)), 0)::text`,
      })
      .from(orders)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .groupBy(orders.platform);

    return result;
  }

  async getRevenueTrend(dateFrom?: string, dateTo?: string, period?: string, organizationId?: string): Promise<any[]> {
    const conditions: any[] = [];
    if (dateFrom) conditions.push(gte(orders.orderDate, new Date(dateFrom)));
    if (dateTo) conditions.push(lte(orders.orderDate, new Date(dateTo)));
    if (organizationId) {
      const storeIds = await this.getOrgStoreIds(organizationId);
      if (storeIds.length === 0) return [];
      conditions.push(inArray(orders.storeId, storeIds));
    }

    let dateFormat = "YYYY-MM-DD";
    if (period === "monthly") dateFormat = "YYYY-MM";
    if (period === "yearly") dateFormat = "YYYY";

    const result = await db
      .select({
        date: sql<string>`TO_CHAR(${orders.orderDate}, ${dateFormat})`,
        totalOrders: count(orders.id),
        totalRevenue: sql<string>`COALESCE(SUM(CAST(${orders.totalAmount} AS NUMERIC)), 0)::text`,
      })
      .from(orders)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .groupBy(sql`TO_CHAR(${orders.orderDate}, ${dateFormat})`)
      .orderBy(sql`TO_CHAR(${orders.orderDate}, ${dateFormat})`);

    return result;
  }

  async getAnalyticsSummary(dateFrom?: string, dateTo?: string, organizationId?: string): Promise<any> {
    const conditions: any[] = [];
    if (dateFrom) conditions.push(gte(orders.orderDate, new Date(dateFrom)));
    if (dateTo) conditions.push(lte(orders.orderDate, new Date(dateTo)));
    if (organizationId) {
      const storeIds = await this.getOrgStoreIds(organizationId);
      if (storeIds.length === 0) return { totalOrders: 0, totalRevenue: "0", avgOrderValue: "0", maxOrderValue: "0" };
      conditions.push(inArray(orders.storeId, storeIds));
    }

    const [summary] = await db
      .select({
        totalOrders: count(orders.id),
        totalRevenue: sql<string>`COALESCE(SUM(CAST(${orders.totalAmount} AS NUMERIC)), 0)::text`,
        avgOrderValue: sql<string>`COALESCE(AVG(CAST(${orders.totalAmount} AS NUMERIC)), 0)::text`,
        maxOrderValue: sql<string>`COALESCE(MAX(CAST(${orders.totalAmount} AS NUMERIC)), 0)::text`,
      })
      .from(orders)
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    return summary;
  }

  async getTopProducts(dateFrom?: string, dateTo?: string, limit?: number, organizationId?: string): Promise<any[]> {
    const conditions: any[] = [];
    if (dateFrom) conditions.push(gte(orders.orderDate, new Date(dateFrom)));
    if (dateTo) conditions.push(lte(orders.orderDate, new Date(dateTo)));
    if (organizationId) {
      const storeIds = await this.getOrgStoreIds(organizationId);
      if (storeIds.length === 0) return [];
      conditions.push(inArray(orders.storeId, storeIds));
    }

    const result = await db
      .select({
        productName: orderItems.productName,
        totalQuantity: sql<number>`CAST(SUM(${orderItems.quantity}) AS INTEGER)`,
        totalRevenue: sql<string>`COALESCE(SUM(CAST(${orderItems.totalPrice} AS NUMERIC)), 0)::text`,
        orderCount: count(sql`DISTINCT ${orderItems.orderId}`),
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .groupBy(orderItems.productName)
      .orderBy(sql`SUM(CAST(${orderItems.totalPrice} AS NUMERIC)) DESC`)
      .limit(limit || 10);

    return result;
  }

  async getInquiries(filters?: { status?: string; type?: string }): Promise<Inquiry[]> {
    const conditions: any[] = [];
    if (filters?.status) conditions.push(eq(inquiries.status, filters.status));
    if (filters?.type) conditions.push(eq(inquiries.type, filters.type));
    if (conditions.length > 0) {
      return db.select().from(inquiries).where(and(...conditions)).orderBy(desc(inquiries.createdAt));
    }
    return db.select().from(inquiries).orderBy(desc(inquiries.createdAt));
  }

  async getInquiry(id: string): Promise<Inquiry | undefined> {
    const [inquiry] = await db.select().from(inquiries).where(eq(inquiries.id, id));
    return inquiry;
  }

  async createInquiry(data: InsertInquiry): Promise<Inquiry> {
    const [inquiry] = await db.insert(inquiries).values(data).returning();
    return inquiry;
  }

  async updateInquiryStatus(id: string, status: string): Promise<Inquiry | undefined> {
    const [inquiry] = await db.update(inquiries).set({ status }).where(eq(inquiries.id, id)).returning();
    return inquiry;
  }

  async replyInquiry(id: string, payload: { repliedAt: Date }): Promise<Inquiry | undefined> {
    const current = await this.getInquiry(id);
    if (!current) return undefined;
    const [inquiry] = await db.update(inquiries).set({
      repliedAt: payload.repliedAt,
      replyCount: (current.replyCount ?? 0) + 1,
      status: "contacted",
    }).where(eq(inquiries.id, id)).returning();
    return inquiry;
  }

  async getImapSetting(orgId: string) {
    const { imapSettings } = await import("../shared/schema");
    const [row] = await db.select().from(imapSettings).where(eq(imapSettings.orgId, orgId));
    return row;
  }

  async upsertImapSetting(orgId: string, data: any) {
    const { imapSettings } = await import("../shared/schema");
    const existing = await this.getImapSetting(orgId);
    if (existing) {
      const [row] = await db.update(imapSettings).set({ ...data, updatedAt: new Date() }).where(eq(imapSettings.orgId, orgId)).returning();
      return row;
    } else {
      const [row] = await db.insert(imapSettings).values({ orgId, ...data }).returning();
      return row;
    }
  }

  async getInboundWebhookSources(orgId: string) {
    const { inboundWebhookSources } = await import("../shared/schema");
    return db.select().from(inboundWebhookSources).where(eq(inboundWebhookSources.orgId, orgId)).orderBy(desc(inboundWebhookSources.createdAt));
  }

  async getInboundWebhookSourceByKey(sourceKey: string) {
    const { inboundWebhookSources } = await import("../shared/schema");
    const [row] = await db.select().from(inboundWebhookSources).where(eq(inboundWebhookSources.sourceKey, sourceKey));
    return row;
  }

  async createInboundWebhookSource(orgId: string, data: any) {
    const { inboundWebhookSources } = await import("../shared/schema");
    const { randomBytes } = await import("crypto");
    const sourceKey = randomBytes(24).toString("hex");
    const [row] = await db.insert(inboundWebhookSources).values({ orgId, sourceKey, ...data }).returning();
    return row;
  }

  async updateInboundWebhookSource(id: number, data: any) {
    const { inboundWebhookSources } = await import("../shared/schema");
    const [row] = await db.update(inboundWebhookSources).set({ ...data, updatedAt: new Date() }).where(eq(inboundWebhookSources.id, id)).returning();
    return row;
  }

  async deleteInboundWebhookSource(id: number) {
    const { inboundWebhookSources } = await import("../shared/schema");
    await db.delete(inboundWebhookSources).where(eq(inboundWebhookSources.id, id));
  }

  async incrementWebhookReceived(id: number) {
    const { inboundWebhookSources } = await import("../shared/schema");
    const [row] = await db.select().from(inboundWebhookSources).where(eq(inboundWebhookSources.id, id));
    if (!row) return;
    await db.update(inboundWebhookSources).set({
      totalReceived: (row.totalReceived ?? 0) + 1,
      lastReceivedAt: new Date(),
      updatedAt: new Date(),
    }).where(eq(inboundWebhookSources.id, id));
  }

  // Applications (申し込み管理)
  async createApplication(data: InsertApplication): Promise<Application> {
    const [application] = await db.insert(applications).values(data as any).returning();
    return application;
  }

  async getApplications(filters?: { status?: string }): Promise<Application[]> {
    const conditions: any[] = [];
    if (filters?.status) {
      conditions.push(eq(applications.status, filters.status));
    }
    return db.select().from(applications)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(applications.createdAt));
  }

  async getApplicationById(id: string): Promise<Application | undefined> {
    const [application] = await db.select().from(applications).where(eq(applications.id, id));
    return application;
  }

  async updateApplication(id: string, data: Partial<Application>): Promise<Application | undefined> {
    const [application] = await db.update(applications)
      .set({ ...data, updatedAt: new Date() } as any)
      .where(eq(applications.id, id))
      .returning();
    return application;
  }

  // SKU Mappings
  async getSkuMappings(productId: string): Promise<SkuMapping[]> {
    return db.select().from(skuMappings).where(eq(skuMappings.productId, productId)).orderBy(desc(skuMappings.createdAt));
  }

  async getSkuMappingById(id: string): Promise<SkuMapping | undefined> {
    const [result] = await db.select().from(skuMappings).where(eq(skuMappings.id, id)).limit(1);
    return result;
  }

  async getSkuMappingsByOrg(organizationId: string): Promise<(SkuMapping & { product?: Product; store?: Store })[]> {
    const orgProducts = await db.select({ id: products.id }).from(products).where(eq(products.organizationId, organizationId));
    if (orgProducts.length === 0) return [];
    const productIds = orgProducts.map(p => p.id);
    const mappings = await db.query.skuMappings.findMany({
      where: inArray(skuMappings.productId, productIds),
      with: { product: true, store: true },
      orderBy: [desc(skuMappings.createdAt)],
    });
    return mappings as any;
  }

  async createSkuMapping(mapping: InsertSkuMapping): Promise<SkuMapping> {
    const [result] = await db.insert(skuMappings).values(mapping as any).returning();
    return result;
  }

  async updateSkuMapping(id: string, data: Partial<InsertSkuMapping>): Promise<SkuMapping | undefined> {
    const [result] = await db.update(skuMappings).set({ ...data, updatedAt: new Date() } as any).where(eq(skuMappings.id, id)).returning();
    return result;
  }

  async deleteSkuMapping(id: string): Promise<boolean> {
    const result = await db.delete(skuMappings).where(eq(skuMappings.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async findSkuMappingExact(productId: string, platform: string, externalSku: string, storeId?: string | null): Promise<SkuMapping | undefined> {
    const conditions = [
      eq(skuMappings.productId, productId),
      eq(skuMappings.platform, platform as any),
      eq(skuMappings.externalSku, externalSku),
    ];
    if (storeId) {
      conditions.push(eq(skuMappings.storeId, storeId));
    }
    const [result] = await db.select().from(skuMappings).where(and(...conditions)).limit(1);
    return result;
  }

  async findProductByExternalSku(externalSku: string, platform: string, storeId?: string): Promise<Product | undefined> {
    const conditions = [eq(skuMappings.externalSku, externalSku), eq(skuMappings.platform, platform as any)];
    if (storeId) conditions.push(eq(skuMappings.storeId, storeId));
    const [mapping] = await db.select().from(skuMappings).where(and(...conditions)).limit(1);
    if (!mapping) return undefined;
    const [product] = await db.select().from(products).where(eq(products.id, mapping.productId));
    return product;
  }

  // Customer Identifiers
  async getCustomerIdentifiers(customerId: string): Promise<CustomerIdentifier[]> {
    return db.select().from(customerIdentifiers).where(eq(customerIdentifiers.customerId, customerId)).orderBy(desc(customerIdentifiers.createdAt));
  }

  async createCustomerIdentifier(identifier: InsertCustomerIdentifier): Promise<CustomerIdentifier> {
    const [result] = await db.insert(customerIdentifiers).values(identifier as any).returning();
    return result;
  }

  async getCustomerIdentifierById(id: string): Promise<CustomerIdentifier | undefined> {
    const [result] = await db.select().from(customerIdentifiers).where(eq(customerIdentifiers.id, id)).limit(1);
    return result;
  }

  async deleteCustomerIdentifier(id: string): Promise<boolean> {
    const result = await db.delete(customerIdentifiers).where(eq(customerIdentifiers.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async findCustomerByIdentifier(identifierType: string, identifierValue: string): Promise<Customer | undefined> {
    const [identifier] = await db.select().from(customerIdentifiers)
      .where(and(eq(customerIdentifiers.identifierType, identifierType as any), eq(customerIdentifiers.identifierValue, identifierValue)))
      .limit(1);
    if (!identifier) return undefined;
    const [customer] = await db.select().from(customers).where(eq(customers.id, identifier.customerId));
    return customer;
  }

  // Change History
  async getChangeHistory(entityType: string, entityId: string): Promise<ChangeHistory[]> {
    return db.select().from(changeHistory)
      .where(and(eq(changeHistory.entityType, entityType), eq(changeHistory.entityId, entityId)))
      .orderBy(desc(changeHistory.changedAt));
  }

  async createChangeHistory(entry: InsertChangeHistory): Promise<ChangeHistory> {
    const [result] = await db.insert(changeHistory).values(entry).returning();
    return result;
  }

  // Order profit update
  async updateOrderProfit(id: string, data: { platformFee?: string; shippingCost?: string; costTotal?: string; profit?: string }): Promise<Order | undefined> {
    const [result] = await db.update(orders).set({
      ...data,
      updatedAt: new Date(),
    }).where(eq(orders.id, id)).returning();
    return result;
  }

  // Phase 2 Analytics & Aggregation

  async aggregateDailySummary(organizationId: string, date: Date): Promise<DailySummary[]> {
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);

    const orgStores = await db.select({ id: stores.id }).from(stores).where(eq(stores.organizationId, organizationId));
    if (orgStores.length === 0) return [];
    const storeIds = orgStores.map(s => s.id);

    const grouped = await db
      .select({
        platform: orders.platform,
        totalOrders: count(orders.id),
        totalRevenue: sql<string>`COALESCE(SUM(CAST(${orders.totalAmount} AS NUMERIC)), 0)::text`,
        totalProfit: sql<string>`COALESCE(SUM(CAST(${orders.profit} AS NUMERIC)), 0)::text`,
        totalCost: sql<string>`COALESCE(SUM(CAST(${orders.costTotal} AS NUMERIC)), 0)::text`,
        totalPlatformFees: sql<string>`COALESCE(SUM(CAST(${orders.platformFee} AS NUMERIC)), 0)::text`,
        totalShippingCost: sql<string>`COALESCE(SUM(CAST(${orders.shippingCost} AS NUMERIC)), 0)::text`,
        avgOrderValue: sql<string>`COALESCE(AVG(CAST(${orders.totalAmount} AS NUMERIC)), 0)::text`,
        cancelledOrders: sql<number>`CAST(SUM(CASE WHEN ${orders.status} = 'cancelled' THEN 1 ELSE 0 END) AS INTEGER)`,
      })
      .from(orders)
      .where(and(
        inArray(orders.storeId, storeIds),
        gte(orders.orderDate, dayStart),
        lte(orders.orderDate, dayEnd),
      ))
      .groupBy(orders.platform);

    await db.delete(dailySummaries).where(
      and(
        eq(dailySummaries.organizationId, organizationId),
        gte(dailySummaries.date, dayStart),
        lte(dailySummaries.date, dayEnd),
      )
    );

    const summaries: DailySummary[] = [];
    for (const row of grouped) {
      const [inserted] = await db.insert(dailySummaries).values({
        organizationId,
        date: dayStart,
        platform: row.platform as any,
        totalOrders: Number(row.totalOrders),
        totalRevenue: row.totalRevenue,
        totalProfit: row.totalProfit,
        totalCost: row.totalCost,
        totalPlatformFees: row.totalPlatformFees,
        totalShippingCost: row.totalShippingCost,
        avgOrderValue: row.avgOrderValue,
        cancelledOrders: row.cancelledOrders,
      }).returning();
      summaries.push(inserted);
    }

    return summaries;
  }

  async getDailySummaries(organizationId: string, dateFrom?: string, dateTo?: string): Promise<DailySummary[]> {
    const conditions: any[] = [eq(dailySummaries.organizationId, organizationId)];
    if (dateFrom) conditions.push(gte(dailySummaries.date, new Date(dateFrom)));
    if (dateTo) {
      const endDate = new Date(dateTo);
      endDate.setHours(23, 59, 59, 999);
      conditions.push(lte(dailySummaries.date, endDate));
    }
    return db.select().from(dailySummaries).where(and(...conditions)).orderBy(desc(dailySummaries.date));
  }

  async aggregateProductPerformance(organizationId: string, date: Date): Promise<ProductPerformance[]> {
    const dayStart = new Date(date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date);
    dayEnd.setHours(23, 59, 59, 999);

    const orgStores = await db.select({ id: stores.id }).from(stores).where(eq(stores.organizationId, organizationId));
    if (orgStores.length === 0) return [];
    const storeIds = orgStores.map(s => s.id);

    const grouped = await db
      .select({
        productName: orderItems.productName,
        sku: orderItems.sku,
        totalQuantity: sql<number>`CAST(SUM(${orderItems.quantity}) AS INTEGER)`,
        totalRevenue: sql<string>`COALESCE(SUM(CAST(${orderItems.totalPrice} AS NUMERIC)), 0)::text`,
        orderCount: count(sql`DISTINCT ${orderItems.orderId}`),
        avgSellingPrice: sql<string>`COALESCE(AVG(CAST(${orderItems.unitPrice} AS NUMERIC)), 0)::text`,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(and(
        inArray(orders.storeId, storeIds),
        gte(orders.orderDate, dayStart),
        lte(orders.orderDate, dayEnd),
      ))
      .groupBy(orderItems.productName, orderItems.sku);

    await db.delete(productPerformance).where(
      and(
        eq(productPerformance.organizationId, organizationId),
        gte(productPerformance.date, dayStart),
        lte(productPerformance.date, dayEnd),
      )
    );

    const results: ProductPerformance[] = [];
    for (const row of grouped) {
      const revenue = parseFloat(row.totalRevenue);
      const margin = revenue > 0 ? 0 : 0;

      const [inserted] = await db.insert(productPerformance).values({
        organizationId,
        productName: row.productName,
        sku: row.sku,
        period: "daily",
        date: dayStart,
        totalQuantity: row.totalQuantity,
        totalRevenue: row.totalRevenue,
        totalProfit: "0",
        totalCost: "0",
        orderCount: Number(row.orderCount),
        avgSellingPrice: row.avgSellingPrice,
        profitMargin: String(margin),
      }).returning();
      results.push(inserted);
    }

    return results;
  }

  async getProductPerformance(organizationId: string, dateFrom?: string, dateTo?: string, limit?: number): Promise<ProductPerformance[]> {
    const conditions: any[] = [eq(productPerformance.organizationId, organizationId)];
    if (dateFrom) conditions.push(gte(productPerformance.date, new Date(dateFrom)));
    if (dateTo) {
      const endDate = new Date(dateTo);
      endDate.setHours(23, 59, 59, 999);
      conditions.push(lte(productPerformance.date, endDate));
    }
    const query = db.select().from(productPerformance).where(and(...conditions)).orderBy(desc(productPerformance.totalRevenue));
    if (limit) {
      return query.limit(limit);
    }
    return query;
  }

  async recalculateCustomerLtv(customerId: string): Promise<void> {
    const customerOrders = await db.select().from(orders).where(eq(orders.customerId, customerId)).orderBy(asc(orders.orderDate));

    if (customerOrders.length === 0) {
      await db.update(customers).set({
        totalOrders: 0,
        totalSpent: "0",
        totalProfit: "0",
        avgOrderValue: "0",
        firstOrderDate: null,
        lastOrderDate: null,
        lifetimeDays: 0,
        ltv: "0",
        updatedAt: new Date(),
      }).where(eq(customers.id, customerId));
      return;
    }

    const totalOrders = customerOrders.length;
    const totalSpent = customerOrders.reduce((sum, o) => sum + parseFloat(o.totalAmount), 0);
    const totalProfit = customerOrders.reduce((sum, o) => sum + parseFloat(o.profit || "0"), 0);
    const avgOrderValue = totalSpent / totalOrders;
    const firstOrderDate = customerOrders[0].orderDate;
    const lastOrderDate = customerOrders[customerOrders.length - 1].orderDate;
    const lifetimeDays = Math.floor((lastOrderDate.getTime() - firstOrderDate.getTime()) / (1000 * 60 * 60 * 24));

    await db.update(customers).set({
      totalOrders,
      totalSpent: totalSpent.toFixed(2),
      totalProfit: totalProfit.toFixed(2),
      avgOrderValue: avgOrderValue.toFixed(2),
      firstOrderDate,
      lastOrderDate,
      lifetimeDays,
      ltv: totalSpent.toFixed(2),
      updatedAt: new Date(),
    }).where(eq(customers.id, customerId));
  }

  async getCustomerLtvRanking(organizationId: string, limit?: number): Promise<Customer[]> {
    const orgStores = await db.select({ id: stores.id }).from(stores).where(eq(stores.organizationId, organizationId));
    if (orgStores.length === 0) return [];
    const storeIds = orgStores.map(s => s.id);

    const customerIds = await db
      .selectDistinct({ customerId: orders.customerId })
      .from(orders)
      .where(and(
        inArray(orders.storeId, storeIds),
        sql`${orders.customerId} IS NOT NULL`,
      ));

    const ids = customerIds.map(c => c.customerId).filter((id): id is string => id !== null);
    if (ids.length === 0) return [];

    return db
      .select()
      .from(customers)
      .where(inArray(customers.id, ids))
      .orderBy(sql`CAST(${customers.ltv} AS NUMERIC) DESC`)
      .limit(limit || 50);
  }

  async getProfitAnalysis(organizationId: string, dateFrom?: string, dateTo?: string): Promise<any> {
    const orgStores = await db.select({ id: stores.id }).from(stores).where(eq(stores.organizationId, organizationId));
    if (orgStores.length === 0) {
      return {
        totalRevenue: "0", totalProfit: "0", totalCost: "0",
        totalPlatformFees: "0", totalShippingCost: "0",
        profitMargin: "0", orderCount: 0, platformBreakdown: [],
      };
    }
    const storeIds = orgStores.map(s => s.id);

    const conditions: any[] = [inArray(orders.storeId, storeIds)];
    if (dateFrom) conditions.push(gte(orders.orderDate, new Date(dateFrom)));
    if (dateTo) {
      const endDate = new Date(dateTo);
      endDate.setHours(23, 59, 59, 999);
      conditions.push(lte(orders.orderDate, endDate));
    }

    const [summary] = await db
      .select({
        totalRevenue: sql<string>`COALESCE(SUM(CAST(${orders.totalAmount} AS NUMERIC)), 0)::text`,
        totalProfit: sql<string>`COALESCE(SUM(CAST(${orders.profit} AS NUMERIC)), 0)::text`,
        totalCost: sql<string>`COALESCE(SUM(CAST(${orders.costTotal} AS NUMERIC)), 0)::text`,
        totalPlatformFees: sql<string>`COALESCE(SUM(CAST(${orders.platformFee} AS NUMERIC)), 0)::text`,
        totalShippingCost: sql<string>`COALESCE(SUM(CAST(${orders.shippingCost} AS NUMERIC)), 0)::text`,
        orderCount: count(orders.id),
      })
      .from(orders)
      .where(and(...conditions));

    const revenue = parseFloat(summary.totalRevenue);
    const profit = parseFloat(summary.totalProfit);
    const profitMargin = revenue > 0 ? ((profit / revenue) * 100).toFixed(2) : "0";

    const platformBreakdown = await db
      .select({
        platform: orders.platform,
        totalRevenue: sql<string>`COALESCE(SUM(CAST(${orders.totalAmount} AS NUMERIC)), 0)::text`,
        totalProfit: sql<string>`COALESCE(SUM(CAST(${orders.profit} AS NUMERIC)), 0)::text`,
        totalCost: sql<string>`COALESCE(SUM(CAST(${orders.costTotal} AS NUMERIC)), 0)::text`,
        totalPlatformFees: sql<string>`COALESCE(SUM(CAST(${orders.platformFee} AS NUMERIC)), 0)::text`,
        totalShippingCost: sql<string>`COALESCE(SUM(CAST(${orders.shippingCost} AS NUMERIC)), 0)::text`,
        orderCount: count(orders.id),
      })
      .from(orders)
      .where(and(...conditions))
      .groupBy(orders.platform);

    return {
      ...summary,
      profitMargin,
      platformBreakdown,
    };
  }

  async getProductProfitRanking(organizationId: string, dateFrom?: string, dateTo?: string, limit?: number): Promise<any[]> {
    const orgStores = await db.select({ id: stores.id }).from(stores).where(eq(stores.organizationId, organizationId));
    if (orgStores.length === 0) return [];
    const storeIds = orgStores.map(s => s.id);

    const conditions: any[] = [inArray(orders.storeId, storeIds)];
    if (dateFrom) conditions.push(gte(orders.orderDate, new Date(dateFrom)));
    if (dateTo) {
      const endDate = new Date(dateTo);
      endDate.setHours(23, 59, 59, 999);
      conditions.push(lte(orders.orderDate, endDate));
    }

    return db
      .select({
        productName: orderItems.productName,
        sku: orderItems.sku,
        totalQuantity: sql<number>`CAST(SUM(${orderItems.quantity}) AS INTEGER)`,
        totalRevenue: sql<string>`COALESCE(SUM(CAST(${orderItems.totalPrice} AS NUMERIC)), 0)::text`,
        estimatedProfit: sql<string>`COALESCE(SUM(CAST(${orderItems.totalPrice} AS NUMERIC) * 0.3), 0)::text`,
        orderCount: count(sql`DISTINCT ${orderItems.orderId}`),
        avgSellingPrice: sql<string>`COALESCE(AVG(CAST(${orderItems.unitPrice} AS NUMERIC)), 0)::text`,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(and(...conditions))
      .groupBy(orderItems.productName, orderItems.sku)
      .orderBy(sql`SUM(CAST(${orderItems.totalPrice} AS NUMERIC)) DESC`)
      .limit(limit || 20);
  }
  // API Key Management
  async getApiKeys(organizationId: string): Promise<ApiKey[]> {
    return db.select().from(apiKeys).where(eq(apiKeys.organizationId, organizationId)).orderBy(desc(apiKeys.createdAt));
  }

  async getApiKeyById(id: string): Promise<ApiKey | undefined> {
    const result = await db.select().from(apiKeys).where(eq(apiKeys.id, id));
    return result[0] || undefined;
  }

  async getApiKeyByHash(keyHash: string): Promise<ApiKey | undefined> {
    const result = await db
      .select()
      .from(apiKeys)
      .where(
        and(
          eq(apiKeys.keyHash, keyHash),
          eq(apiKeys.isActive, true),
          or(isNull(apiKeys.expiresAt), gte(apiKeys.expiresAt, new Date()))
        )
      );
    return result[0] || undefined;
  }

  async createApiKey(apiKey: InsertApiKey): Promise<ApiKey> {
    const [newApiKey] = await db.insert(apiKeys).values(apiKey as any).returning();
    return newApiKey;
  }

  async updateApiKey(id: string, data: Partial<{ name: string; permissions: string[]; rateLimitPerMinute: number; rateLimitPerDay: number; isActive: boolean; expiresAt: Date | null }>): Promise<ApiKey | undefined> {
    const [updated] = await db.update(apiKeys).set(data).where(eq(apiKeys.id, id)).returning();
    return updated || undefined;
  }

  async deleteApiKey(id: string): Promise<boolean> {
    const result = await db.delete(apiKeys).where(eq(apiKeys.id, id)).returning();
    return result.length > 0;
  }

  async recordApiKeyUsage(apiKeyId: string, endpoint: string, method: string, statusCode: number, responseTimeMs: number): Promise<void> {
    await db.insert(apiKeyUsage).values({ apiKeyId, endpoint, method, statusCode, responseTimeMs });
    await db.update(apiKeys).set({ totalRequests: sql`${apiKeys.totalRequests} + 1`, lastUsedAt: new Date() }).where(eq(apiKeys.id, apiKeyId));
  }

  async getApiKeyUsageStats(apiKeyId: string, days: number = 30): Promise<{ date: string; count: number; avgResponseTime: number }[]> {
    const result = await db.execute(sql`
      SELECT DATE(${apiKeyUsage.timestamp}) as date, COUNT(*)::integer as count, COALESCE(AVG(${apiKeyUsage.responseTimeMs}), 0)::float as "avgResponseTime"
      FROM api_key_usage
      WHERE ${apiKeyUsage.apiKeyId} = ${apiKeyId} AND ${apiKeyUsage.timestamp} >= NOW() - interval '1 day' * ${days}
      GROUP BY DATE(${apiKeyUsage.timestamp})
      ORDER BY date DESC
    `);
    return result.rows as { date: string; count: number; avgResponseTime: number }[];
  }

  async checkRateLimit(apiKeyId: string, rateLimitPerMinute: number, rateLimitPerDay: number): Promise<{ allowed: boolean; minuteCount: number; dayCount: number }> {
    const [minuteResult] = await db.execute(sql`
      SELECT COUNT(*)::integer as count FROM api_key_usage
      WHERE ${apiKeyUsage.apiKeyId} = ${apiKeyId} AND ${apiKeyUsage.timestamp} >= NOW() - interval '1 minute'
    `).then(r => r.rows as { count: number }[]);

    const [dayResult] = await db.execute(sql`
      SELECT COUNT(*)::integer as count FROM api_key_usage
      WHERE ${apiKeyUsage.apiKeyId} = ${apiKeyId} AND ${apiKeyUsage.timestamp} >= NOW() - interval '1 day'
    `).then(r => r.rows as { count: number }[]);

    const minuteCount = minuteResult?.count ?? 0;
    const dayCount = dayResult?.count ?? 0;

    return {
      allowed: minuteCount < rateLimitPerMinute && dayCount < rateLimitPerDay,
      minuteCount,
      dayCount,
    };
  }

  // Inventory Snapshots
  async getInventorySnapshots(organizationId: string, productId?: string, dateFrom?: string, dateTo?: string): Promise<InventorySnapshot[]> {
    const conditions: any[] = [eq(inventorySnapshots.organizationId, organizationId)];
    if (productId) conditions.push(eq(inventorySnapshots.productId, productId));
    if (dateFrom) conditions.push(gte(inventorySnapshots.date, new Date(dateFrom)));
    if (dateTo) conditions.push(lte(inventorySnapshots.date, new Date(dateTo)));
    return db.select().from(inventorySnapshots).where(and(...conditions)).orderBy(desc(inventorySnapshots.date));
  }

  async createInventorySnapshot(snapshot: InsertInventorySnapshot): Promise<InventorySnapshot> {
    const [created] = await db.insert(inventorySnapshots).values(snapshot).returning();
    return created;
  }

  // Inventory Stockouts
  async getInventoryStockouts(organizationId: string, productId?: string): Promise<InventoryStockout[]> {
    const conditions: any[] = [eq(inventoryStockouts.organizationId, organizationId)];
    if (productId) conditions.push(eq(inventoryStockouts.productId, productId));
    return db.select().from(inventoryStockouts).where(and(...conditions)).orderBy(desc(inventoryStockouts.startedAt));
  }

  async createInventoryStockout(stockout: InsertInventoryStockout): Promise<InventoryStockout> {
    const [created] = await db.insert(inventoryStockouts).values(stockout).returning();
    return created;
  }

  async resolveInventoryStockout(id: string): Promise<InventoryStockout | undefined> {
    const [updated] = await db.update(inventoryStockouts)
      .set({ 
        endedAt: new Date(),
        durationDays: sql`EXTRACT(DAY FROM NOW() - ${inventoryStockouts.startedAt})::integer`
      })
      .where(eq(inventoryStockouts.id, id))
      .returning();
    return updated || undefined;
  }

  // Webhook Subscriptions
  async getWebhookSubscriptions(organizationId: string): Promise<WebhookSubscription[]> {
    return db.select().from(webhookSubscriptions).where(eq(webhookSubscriptions.organizationId, organizationId)).orderBy(desc(webhookSubscriptions.createdAt));
  }

  async getWebhookSubscription(id: string): Promise<WebhookSubscription | undefined> {
    const result = await db.select().from(webhookSubscriptions).where(eq(webhookSubscriptions.id, id));
    return result[0] || undefined;
  }

  async createWebhookSubscription(subscription: InsertWebhookSubscription): Promise<WebhookSubscription> {
    const [created] = await db.insert(webhookSubscriptions).values(subscription as any).returning();
    return created;
  }

  async updateWebhookSubscription(id: string, data: Partial<InsertWebhookSubscription>): Promise<WebhookSubscription | undefined> {
    const [updated] = await db.update(webhookSubscriptions).set({ ...data, updatedAt: new Date() } as any).where(eq(webhookSubscriptions.id, id)).returning();
    return updated || undefined;
  }

  async deleteWebhookSubscription(id: string): Promise<boolean> {
    const result = await db.delete(webhookSubscriptions).where(eq(webhookSubscriptions.id, id)).returning();
    return result.length > 0;
  }

  async getActiveWebhooksByEvent(event: string, organizationId: string): Promise<WebhookSubscription[]> {
    const results = await db.select().from(webhookSubscriptions)
      .where(and(
        eq(webhookSubscriptions.organizationId, organizationId),
        eq(webhookSubscriptions.isActive, true),
        sql`${webhookSubscriptions.events}::jsonb @> ${JSON.stringify([event])}::jsonb`
      ));
    return results;
  }

  // Webhook Deliveries
  async getWebhookDeliveries(subscriptionId: string, limit: number = 50): Promise<WebhookDelivery[]> {
    return db.select().from(webhookDeliveries).where(eq(webhookDeliveries.subscriptionId, subscriptionId)).orderBy(desc(webhookDeliveries.createdAt)).limit(limit);
  }

  async getWebhookDeliveryById(id: string): Promise<WebhookDelivery | undefined> {
    const [delivery] = await db.select().from(webhookDeliveries).where(eq(webhookDeliveries.id, id)).limit(1);
    return delivery || undefined;
  }

  async createWebhookDelivery(delivery: InsertWebhookDelivery): Promise<WebhookDelivery> {
    const [created] = await db.insert(webhookDeliveries).values(delivery as any).returning();
    return created;
  }

  async updateWebhookDelivery(id: string, data: Partial<{ statusCode: number; responseBody: string; attemptCount: number; status: string; nextRetryAt: Date | null }>): Promise<WebhookDelivery | undefined> {
    const [updated] = await db.update(webhookDeliveries).set(data as any).where(eq(webhookDeliveries.id, id)).returning();
    return updated || undefined;
  }

  // Dependency Metrics
  async getDependencyMetrics(organizationId: string, limit: number = 30): Promise<DependencyMetric[]> {
    return db.select().from(dependencyMetrics).where(eq(dependencyMetrics.organizationId, organizationId)).orderBy(desc(dependencyMetrics.periodEnd)).limit(limit);
  }

  async getLatestDependencyMetrics(organizationId: string): Promise<DependencyMetric | undefined> {
    const result = await db.select().from(dependencyMetrics).where(eq(dependencyMetrics.organizationId, organizationId)).orderBy(desc(dependencyMetrics.periodEnd)).limit(1);
    return result[0] || undefined;
  }

  async createDependencyMetrics(metrics: InsertDependencyMetric): Promise<DependencyMetric> {
    const [created] = await db.insert(dependencyMetrics).values(metrics).returning();
    return created;
  }

  // Alerts
  async getAlerts(organizationId: string, filters?: { severity?: string; status?: string; type?: string }): Promise<Alert[]> {
    const conditions: any[] = [eq(alerts.organizationId, organizationId)];
    if (filters?.severity) conditions.push(sql`${alerts.severity} = ${filters.severity}`);
    if (filters?.status) conditions.push(sql`${alerts.status} = ${filters.status}`);
    if (filters?.type) conditions.push(eq(alerts.type, filters.type));
    return db.select().from(alerts).where(and(...conditions)).orderBy(desc(alerts.priorityScore), desc(alerts.createdAt));
  }

  async getAlert(id: string): Promise<Alert | undefined> {
    const result = await db.select().from(alerts).where(eq(alerts.id, id));
    return result[0] || undefined;
  }

  async createAlert(alert: InsertAlert): Promise<Alert> {
    const [created] = await db.insert(alerts).values(alert as any).returning();
    return created;
  }

  async updateAlertStatus(id: string, status: AlertStatus, userId?: string): Promise<Alert | undefined> {
    const updateData: any = { status };
    if (status === 'acknowledged') {
      updateData.acknowledgedAt = new Date();
      updateData.acknowledgedBy = userId || null;
    } else if (status === 'resolved') {
      updateData.resolvedAt = new Date();
      updateData.resolvedBy = userId || null;
    }
    const [updated] = await db.update(alerts).set(updateData).where(eq(alerts.id, id)).returning();
    return updated || undefined;
  }

  async getActiveAlertsByType(organizationId: string, type: string): Promise<Alert[]> {
    return db.select().from(alerts).where(and(
      eq(alerts.organizationId, organizationId),
      eq(alerts.type, type),
      sql`${alerts.status} = 'active'`
    ));
  }

  async resolveAlertsByType(organizationId: string, type: string): Promise<number> {
    const result = await db.update(alerts)
      .set({ status: 'resolved' as AlertStatus, resolvedAt: new Date() })
      .where(and(
        eq(alerts.organizationId, organizationId),
        eq(alerts.type, type),
        sql`${alerts.status} = 'active'`
      ))
      .returning();
    return result.length;
  }

  async getAlertStats(organizationId: string): Promise<{ active: number; warning: number; critical: number }> {
    const activeAlerts = await db.select().from(alerts)
      .where(and(eq(alerts.organizationId, organizationId), sql`${alerts.status} = 'active'`));
    return {
      active: activeAlerts.length,
      warning: activeAlerts.filter(a => a.severity === 'warning').length,
      critical: activeAlerts.filter(a => a.severity === 'critical').length,
    };
  }

  // ===== v2.2 Daily Inventory Data =====
  async getDailyInventoryData(organizationId: string, productId: string, storeId: string | null, dateFrom: Date, dateTo: Date): Promise<DailyInventoryData[]> {
    let conditions = [
      eq(dailyInventoryData.organizationId, organizationId),
      eq(dailyInventoryData.productId, productId),
      gte(dailyInventoryData.date, dateFrom),
      lte(dailyInventoryData.date, dateTo),
    ];
    if (storeId) {
      conditions.push(eq(dailyInventoryData.storeId, storeId));
    }
    return db.select().from(dailyInventoryData).where(and(...conditions)).orderBy(asc(dailyInventoryData.date));
  }

  async createDailyInventoryData(data: InsertDailyInventoryData): Promise<DailyInventoryData> {
    const [result] = await db.insert(dailyInventoryData).values(data).returning();
    return result;
  }

  async bulkCreateDailyInventoryData(data: InsertDailyInventoryData[]): Promise<number> {
    if (data.length === 0) return 0;
    await db.insert(dailyInventoryData).values(data);
    return data.length;
  }

  async getInStockDays(organizationId: string, productId: string, storeId: string | null, dateFrom: Date, dateTo: Date): Promise<number> {
    let conditions = [
      eq(dailyInventoryData.organizationId, organizationId),
      eq(dailyInventoryData.productId, productId),
      eq(dailyInventoryData.isInStock, true),
      gte(dailyInventoryData.date, dateFrom),
      lte(dailyInventoryData.date, dateTo),
    ];
    if (storeId) {
      conditions.push(eq(dailyInventoryData.storeId, storeId));
    }
    const result = await db.select({ count: count() }).from(dailyInventoryData).where(and(...conditions));
    return result[0]?.count || 0;
  }

  // ===== v2.2 MAD Cache =====
  async getMadCache(organizationId: string, productId: string, storeId: string | null, metricType: string, days: number = 90): Promise<MadCache[]> {
    const dateFrom = new Date();
    dateFrom.setDate(dateFrom.getDate() - days);
    let conditions = [
      eq(madCache.organizationId, organizationId),
      eq(madCache.productId, productId),
      eq(madCache.metricType, metricType),
      gte(madCache.date, dateFrom),
    ];
    if (storeId) {
      conditions.push(eq(madCache.storeId, storeId));
    }
    return db.select().from(madCache).where(and(...conditions)).orderBy(desc(madCache.date));
  }

  async upsertMadCache(data: InsertMadCache): Promise<MadCache> {
    const [result] = await db.insert(madCache).values(data).returning();
    return result;
  }

  // ===== v2.2 Engine Config =====
  async getEngineConfig(organizationId: string): Promise<EngineConfig[]> {
    return db.select().from(engineConfig).where(eq(engineConfig.organizationId, organizationId));
  }

  async getEngineConfigValue(organizationId: string, paramKey: string): Promise<string | undefined> {
    const result = await db.select().from(engineConfig).where(
      and(eq(engineConfig.organizationId, organizationId), eq(engineConfig.paramKey, paramKey))
    );
    return result[0]?.paramValue;
  }

  async setEngineConfig(organizationId: string, paramKey: string, paramValue: string, description?: string): Promise<EngineConfig> {
    const existing = await db.select().from(engineConfig).where(
      and(eq(engineConfig.organizationId, organizationId), eq(engineConfig.paramKey, paramKey))
    );
    if (existing.length > 0) {
      const [updated] = await db.update(engineConfig)
        .set({ paramValue, description: description || existing[0].description, updatedAt: new Date() })
        .where(eq(engineConfig.id, existing[0].id))
        .returning();
      return updated;
    }
    const [created] = await db.insert(engineConfig).values({
      organizationId, paramKey, paramValue, description,
    }).returning();
    return created;
  }

  // ===== v2.2 Insights =====
  async getInsights(organizationId: string, filters?: { severity?: string; status?: string; ruleType?: string; productId?: string }): Promise<Insight[]> {
    let conditions = [eq(insights.organizationId, organizationId)];
    if (filters?.severity) conditions.push(eq(insights.severity, filters.severity as InsightSeverity));
    if (filters?.status) conditions.push(eq(insights.status, filters.status as InsightStatus));
    if (filters?.ruleType) conditions.push(eq(insights.ruleType, filters.ruleType));
    if (filters?.productId) conditions.push(eq(insights.productId, filters.productId));
    return db.select().from(insights).where(and(...conditions)).orderBy(desc(insights.createdAt));
  }

  async getInsight(id: string): Promise<Insight | undefined> {
    const result = await db.select().from(insights).where(eq(insights.id, id));
    return result[0];
  }

  async createInsight(insight: InsertInsight): Promise<Insight> {
    const [result] = await db.insert(insights).values(insight as any).returning();
    return result;
  }

  async updateInsightStatus(id: string, status: InsightStatus, userId?: string): Promise<Insight | undefined> {
    const updates: any = { status };
    if (status === 'acknowledged') {
      updates.acknowledgedAt = new Date();
      updates.acknowledgedBy = userId || null;
    } else if (status === 'resolved') {
      updates.resolvedAt = new Date();
      updates.resolvedBy = userId || null;
    }
    const [result] = await db.update(insights).set(updates).where(eq(insights.id, id)).returning();
    return result;
  }

  async suppressInsight(id: string, until: Date): Promise<Insight | undefined> {
    const [result] = await db.update(insights)
      .set({ status: 'suppressed' as InsightStatus, suppressedUntil: until })
      .where(eq(insights.id, id)).returning();
    return result;
  }

  async getActiveInsightsByRule(organizationId: string, ruleType: string, productId?: string): Promise<Insight[]> {
    let conditions = [
      eq(insights.organizationId, organizationId),
      eq(insights.ruleType, ruleType),
      eq(insights.status, 'active' as InsightStatus),
    ];
    if (productId) conditions.push(eq(insights.productId, productId));
    return db.select().from(insights).where(and(...conditions));
  }

  async resolveInsightsByRule(organizationId: string, ruleType: string, productId?: string): Promise<number> {
    let conditions = [
      eq(insights.organizationId, organizationId),
      eq(insights.ruleType, ruleType),
      eq(insights.status, 'active' as InsightStatus),
    ];
    if (productId) conditions.push(eq(insights.productId, productId));
    const result = await db.update(insights)
      .set({ status: 'resolved' as InsightStatus, resolvedAt: new Date() })
      .where(and(...conditions)).returning();
    return result.length;
  }

  async getInsightStats(organizationId: string): Promise<{ active: number; warning: number; critical: number; suppressed: number; avgConfidence: number }> {
    const allInsights = await db.select().from(insights).where(eq(insights.organizationId, organizationId));
    const active = allInsights.filter(i => i.status === 'active').length;
    const warning = allInsights.filter(i => i.severity === 'warning' && i.status === 'active').length;
    const critical = allInsights.filter(i => i.severity === 'critical' && i.status === 'active').length;
    const suppressed = allInsights.filter(i => i.status === 'suppressed').length;
    const activeInsights = allInsights.filter(i => i.status === 'active');
    const avgConfidence = activeInsights.length > 0 ? activeInsights.reduce((sum, i) => sum + i.confidence, 0) / activeInsights.length : 0;
    return { active, warning, critical, suppressed, avgConfidence: Math.round(avgConfidence) };
  }

  async getCategorySalesMedian(organizationId: string, category: string): Promise<number> {
    const result = await db.execute(sql`
      SELECT COALESCE(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY did.quantity_sold), 0) as median_sales
      FROM daily_inventory_data did
      JOIN products p ON did."product_id" = p.id
      WHERE did."organization_id" = ${organizationId}
      AND p.category = ${category}
      AND did.date >= NOW() - interval '30 days'
      AND did.is_in_stock = true
    `);
    return parseFloat((result.rows[0] as any)?.median_sales || '0');
  }

  async getTenantSalesMedian(organizationId: string): Promise<number> {
    const result = await db.execute(sql`
      SELECT COALESCE(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY quantity_sold), 0) as median_sales
      FROM daily_inventory_data
      WHERE "organization_id" = ${organizationId}
      AND date >= NOW() - interval '30 days'
      AND is_in_stock = true
    `);
    return parseFloat((result.rows[0] as any)?.median_sales || '0');
  }

  // ===== Support Tickets =====

  async getSupportTickets(organizationId?: string, filters?: { status?: string; category?: string; userId?: string }): Promise<SupportTicket[]> {
    const conditions = [];
    if (organizationId) conditions.push(eq(supportTickets.organizationId, organizationId));
    if (filters?.status) conditions.push(eq(supportTickets.status, filters.status as TicketStatus));
    if (filters?.category) conditions.push(eq(supportTickets.category, filters.category as any));
    if (filters?.userId) conditions.push(eq(supportTickets.userId, filters.userId));

    return db.select().from(supportTickets)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(supportTickets.createdAt));
  }

  async getSupportTicket(id: string): Promise<SupportTicketWithReplies | undefined> {
    const ticket = await db.select().from(supportTickets).where(eq(supportTickets.id, id)).limit(1);
    if (!ticket[0]) return undefined;
    const replies = await db.select().from(ticketReplies)
      .where(eq(ticketReplies.ticketId, id))
      .orderBy(asc(ticketReplies.createdAt));
    return { ...ticket[0], replies, replyCount: replies.length };
  }

  async createSupportTicket(ticket: InsertSupportTicket): Promise<SupportTicket> {
    const [created] = await db.insert(supportTickets).values(ticket as any).returning();
    return created;
  }

  async updateSupportTicketStatus(id: string, status: TicketStatus): Promise<SupportTicket | undefined> {
    const updates: any = { status, updatedAt: new Date() };
    if (status === 'resolved') updates.resolvedAt = new Date();
    if (status === 'closed') updates.closedAt = new Date();
    const [updated] = await db.update(supportTickets).set(updates).where(eq(supportTickets.id, id)).returning();
    return updated;
  }

  async assignSupportTicket(id: string, assignedTo: string): Promise<SupportTicket | undefined> {
    const [updated] = await db.update(supportTickets)
      .set({ assignedTo, status: 'in_progress' as TicketStatus, updatedAt: new Date() })
      .where(eq(supportTickets.id, id)).returning();
    return updated;
  }

  // Ticket Replies
  async getTicketReplies(ticketId: string): Promise<TicketReply[]> {
    return db.select().from(ticketReplies)
      .where(eq(ticketReplies.ticketId, ticketId))
      .orderBy(asc(ticketReplies.createdAt));
  }

  async createTicketReply(reply: InsertTicketReply): Promise<TicketReply> {
    const [created] = await db.insert(ticketReplies).values(reply).returning();
    if (reply.isStaffReply) {
      await db.update(supportTickets)
        .set({ status: 'waiting_customer' as TicketStatus, updatedAt: new Date() })
        .where(eq(supportTickets.id, reply.ticketId));
    }
    return created;
  }

  // Ticket Credits
  async getTicketCredits(organizationId: string): Promise<TicketCredit | undefined> {
    const [credit] = await db.select().from(ticketCredits).where(eq(ticketCredits.organizationId, organizationId)).limit(1);
    if (credit) {
      const now = new Date();
      const lastReset = new Date(credit.lastResetAt);
      if (now.getMonth() !== lastReset.getMonth() || now.getFullYear() !== lastReset.getFullYear()) {
        return this.resetMonthlyCredits(organizationId);
      }
    }
    return credit;
  }

  async initializeTicketCredits(organizationId: string): Promise<TicketCredit> {
    const existing = await db.select().from(ticketCredits).where(eq(ticketCredits.organizationId, organizationId)).limit(1);
    if (existing[0]) return existing[0];
    const [created] = await db.insert(ticketCredits).values({
      organizationId,
      totalCredits: 3,
      usedCredits: 0,
      freeMonthlyCredits: 3,
    }).returning();
    return created;
  }

  async useTicketCredit(organizationId: string): Promise<TicketCredit | undefined> {
    let credit = await this.getTicketCredits(organizationId);
    if (!credit) credit = await this.initializeTicketCredits(organizationId);
    const remaining = credit.totalCredits - credit.usedCredits;
    if (remaining <= 0) return undefined;
    const [updated] = await db.update(ticketCredits)
      .set({ usedCredits: credit.usedCredits + 1, updatedAt: new Date() })
      .where(eq(ticketCredits.organizationId, organizationId)).returning();
    return updated;
  }

  async addTicketCredits(organizationId: string, amount: number): Promise<TicketCredit | undefined> {
    let credit = await this.getTicketCredits(organizationId);
    if (!credit) credit = await this.initializeTicketCredits(organizationId);
    const [updated] = await db.update(ticketCredits)
      .set({ totalCredits: credit.totalCredits + amount, updatedAt: new Date() })
      .where(eq(ticketCredits.organizationId, organizationId)).returning();
    return updated;
  }

  async resetMonthlyCredits(organizationId: string): Promise<TicketCredit | undefined> {
    const [credit] = await db.select().from(ticketCredits).where(eq(ticketCredits.organizationId, organizationId)).limit(1);
    if (!credit) return undefined;
    const [updated] = await db.update(ticketCredits).set({
      totalCredits: credit.freeMonthlyCredits,
      usedCredits: 0,
      lastResetAt: new Date(),
      updatedAt: new Date(),
    }).where(eq(ticketCredits.organizationId, organizationId)).returning();
    return updated;
  }

  // Admin: all tickets with user/org info
  async getAllSupportTickets(filters?: { status?: string; category?: string; priority?: string }): Promise<(SupportTicket & { userName?: string; organizationName?: string })[]> {
    const conditions = [];
    if (filters?.status) conditions.push(eq(supportTickets.status, filters.status as TicketStatus));
    if (filters?.category) conditions.push(eq(supportTickets.category, filters.category as any));
    if (filters?.priority) conditions.push(eq(supportTickets.priority, filters.priority as any));

    const tickets = await db.select().from(supportTickets)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(supportTickets.createdAt));

    const enriched = await Promise.all(tickets.map(async (ticket) => {
      const [user] = await db.select().from(users).where(eq(users.id, ticket.userId)).limit(1);
      const [org] = await db.select().from(organizations).where(eq(organizations.id, ticket.organizationId)).limit(1);
      return {
        ...ticket,
        userName: user ? `${user.lastName || ''} ${user.firstName || ''}`.trim() : undefined,
        organizationName: org?.name,
      };
    }));
    return enriched;
  }

  // Support Menus
  async getSupportMenus(activeOnly?: boolean): Promise<SupportMenu[]> {
    const conditions = activeOnly ? eq(supportMenus.isActive, true) : undefined;
    return await db.select().from(supportMenus)
      .where(conditions)
      .orderBy(asc(supportMenus.sortOrder), desc(supportMenus.createdAt));
  }

  async getSupportMenu(id: string): Promise<SupportMenu | undefined> {
    const [menu] = await db.select().from(supportMenus).where(eq(supportMenus.id, id)).limit(1);
    return menu;
  }

  async createSupportMenu(menu: InsertSupportMenu): Promise<SupportMenu> {
    const [created] = await db.insert(supportMenus).values(menu).returning();
    return created;
  }

  async updateSupportMenu(id: string, data: Partial<InsertSupportMenu & { isActive: boolean }>): Promise<SupportMenu | undefined> {
    const [updated] = await db.update(supportMenus)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(supportMenus.id, id))
      .returning();
    return updated;
  }

  async deleteSupportMenu(id: string): Promise<boolean> {
    const result = await db.delete(supportMenus).where(eq(supportMenus.id, id)).returning();
    return result.length > 0;
  }

  // Support Purchases
  async getSupportPurchases(organizationId: string): Promise<SupportPurchase[]> {
    return await db.select().from(supportPurchases)
      .where(eq(supportPurchases.organizationId, organizationId))
      .orderBy(desc(supportPurchases.createdAt));
  }

  async createSupportPurchase(purchase: InsertSupportPurchase & { stripeCheckoutSessionId?: string }): Promise<SupportPurchase> {
    const [created] = await db.insert(supportPurchases).values(purchase).returning();
    return created;
  }

  async getSupportPurchaseByCheckoutSession(sessionId: string): Promise<SupportPurchase | undefined> {
    const [purchase] = await db.select().from(supportPurchases)
      .where(eq(supportPurchases.stripeCheckoutSessionId, sessionId))
      .limit(1);
    return purchase;
  }

  async updateSupportPurchaseStatus(id: string, status: "pending" | "completed" | "failed" | "refunded", paymentIntentId?: string): Promise<SupportPurchase | undefined> {
    const updateData: any = { status };
    if (paymentIntentId) updateData.stripePaymentIntentId = paymentIntentId;
    const [updated] = await db.update(supportPurchases)
      .set(updateData)
      .where(eq(supportPurchases.id, id))
      .returning();
    return updated;
  }

  // Plan & Usage Management
  async getUsageCounters(organizationId: string): Promise<UsageCounter | undefined> {
    const [counter] = await db.select().from(usageCounters)
      .where(eq(usageCounters.organizationId, organizationId))
      .limit(1);
    return counter;
  }

  async initializeUsageCounters(organizationId: string): Promise<UsageCounter> {
    const existing = await this.getUsageCounters(organizationId);
    if (existing) return existing;
    const skuCount = await db.select({ count: count() }).from(products)
      .where(eq(products.organizationId, organizationId));
    const mallCount = await db.select({ count: count() }).from(stores)
      .where(eq(stores.organizationId, organizationId));
    const [created] = await db.insert(usageCounters).values({
      organizationId,
      currentSkuCount: skuCount[0]?.count || 0,
      currentMallCount: mallCount[0]?.count || 0,
      csvExportCount: 0,
      csvExportResetAt: new Date(),
    }).returning();
    return created;
  }

  async incrementSkuCount(organizationId: string): Promise<UsageCounter | undefined> {
    await this.initializeUsageCounters(organizationId);
    const [updated] = await db.update(usageCounters)
      .set({ currentSkuCount: sql`${usageCounters.currentSkuCount} + 1`, updatedAt: new Date() })
      .where(eq(usageCounters.organizationId, organizationId))
      .returning();
    return updated;
  }

  async decrementSkuCount(organizationId: string): Promise<UsageCounter | undefined> {
    await this.initializeUsageCounters(organizationId);
    const [updated] = await db.update(usageCounters)
      .set({ currentSkuCount: sql`GREATEST(${usageCounters.currentSkuCount} - 1, 0)`, updatedAt: new Date() })
      .where(eq(usageCounters.organizationId, organizationId))
      .returning();
    return updated;
  }

  async incrementMallCount(organizationId: string): Promise<UsageCounter | undefined> {
    await this.initializeUsageCounters(organizationId);
    const [updated] = await db.update(usageCounters)
      .set({ currentMallCount: sql`${usageCounters.currentMallCount} + 1`, updatedAt: new Date() })
      .where(eq(usageCounters.organizationId, organizationId))
      .returning();
    return updated;
  }

  async decrementMallCount(organizationId: string): Promise<UsageCounter | undefined> {
    await this.initializeUsageCounters(organizationId);
    const [updated] = await db.update(usageCounters)
      .set({ currentMallCount: sql`GREATEST(${usageCounters.currentMallCount} - 1, 0)`, updatedAt: new Date() })
      .where(eq(usageCounters.organizationId, organizationId))
      .returning();
    return updated;
  }

  async incrementCsvExportCount(organizationId: string): Promise<UsageCounter | undefined> {
    const counter = await this.initializeUsageCounters(organizationId);
    const now = new Date();
    const resetAt = new Date(counter.csvExportResetAt);
    const monthsSinceReset = (now.getFullYear() - resetAt.getFullYear()) * 12 + (now.getMonth() - resetAt.getMonth());
    if (monthsSinceReset >= 1) {
      const [updated] = await db.update(usageCounters)
        .set({ csvExportCount: 1, csvExportResetAt: now, updatedAt: now })
        .where(eq(usageCounters.organizationId, organizationId))
        .returning();
      return updated;
    }
    const [updated] = await db.update(usageCounters)
      .set({ csvExportCount: sql`${usageCounters.csvExportCount} + 1`, updatedAt: now })
      .where(eq(usageCounters.organizationId, organizationId))
      .returning();
    return updated;
  }

  async resetCsvExportCount(organizationId: string): Promise<UsageCounter | undefined> {
    const [updated] = await db.update(usageCounters)
      .set({ csvExportCount: 0, csvExportResetAt: new Date(), updatedAt: new Date() })
      .where(eq(usageCounters.organizationId, organizationId))
      .returning();
    return updated;
  }

  async recalculateUsageCounts(organizationId: string): Promise<UsageCounter> {
    const skuCount = await db.select({ count: count() }).from(products)
      .where(eq(products.organizationId, organizationId));
    const mallCount = await db.select({ count: count() }).from(stores)
      .where(eq(stores.organizationId, organizationId));
    const existing = await this.getUsageCounters(organizationId);
    if (existing) {
      const [updated] = await db.update(usageCounters)
        .set({ currentSkuCount: skuCount[0]?.count || 0, currentMallCount: mallCount[0]?.count || 0, updatedAt: new Date() })
        .where(eq(usageCounters.organizationId, organizationId))
        .returning();
      return updated;
    }
    return this.initializeUsageCounters(organizationId);
  }

  async updateOrganizationPlan(organizationId: string, planType: PlanType): Promise<Organization | undefined> {
    const [updated] = await db.update(organizations)
      .set({ planType, planStartedAt: new Date(), updatedAt: new Date() })
      .where(eq(organizations.id, organizationId))
      .returning();
    return updated;
  }

  async updateOrganizationStripe(organizationId: string, data: {
    stripeCustomerId?: string;
    stripeSubscriptionId?: string | null;
    stripeSubscriptionStatus?: string | null;
    stripePlanType?: PlanType | null;
    stripeCurrentPeriodEnd?: Date | null;
    planType?: PlanType;
  }): Promise<Organization | undefined> {
    const setData: Record<string, any> = { updatedAt: new Date() };
    if (data.stripeCustomerId !== undefined) setData.stripeCustomerId = data.stripeCustomerId;
    if (data.stripeSubscriptionId !== undefined) setData.stripeSubscriptionId = data.stripeSubscriptionId;
    if (data.stripeSubscriptionStatus !== undefined) setData.stripeSubscriptionStatus = data.stripeSubscriptionStatus;
    if (data.stripePlanType !== undefined) setData.stripePlanType = data.stripePlanType;
    if (data.stripeCurrentPeriodEnd !== undefined) setData.stripeCurrentPeriodEnd = data.stripeCurrentPeriodEnd;
    if (data.planType !== undefined) { setData.planType = data.planType; setData.planStartedAt = new Date(); }
    const [updated] = await db.update(organizations)
      .set(setData)
      .where(eq(organizations.id, organizationId))
      .returning();
    return updated;
  }

  async getOrganizationByStripeCustomer(stripeCustomerId: string): Promise<Organization | undefined> {
    const result = await db.query.organizations.findFirst({
      where: eq(organizations.stripeCustomerId, stripeCustomerId),
    });
    return result;
  }

  async createBillingEvent(event: InsertBillingEvent): Promise<BillingEvent> {
    const [created] = await db.insert(billingEvents).values(event as any).returning();
    return created;
  }

  async getBillingEvents(organizationId: string): Promise<BillingEvent[]> {
    return await db.select().from(billingEvents)
      .where(eq(billingEvents.organizationId, organizationId))
      .orderBy(desc(billingEvents.triggeredAt));
  }

  // OS Profit Summaries
  async getOsProfitSummaries(organizationId: string, periodType?: string, dateFrom?: string, dateTo?: string, platform?: string | null): Promise<OsProfitSummary[]> {
    const conditions: any[] = [eq(osProfitSummaries.organizationId, organizationId)];
    if (periodType) conditions.push(eq(osProfitSummaries.periodType, periodType as any));
    if (dateFrom) conditions.push(gte(osProfitSummaries.periodDate, new Date(dateFrom)));
    if (dateTo) {
      const endDate = new Date(dateTo);
      endDate.setHours(23, 59, 59, 999);
      conditions.push(lte(osProfitSummaries.periodDate, endDate));
    }
    if (platform !== undefined) {
      if (platform === null) {
        conditions.push(isNull(osProfitSummaries.platform));
      } else {
        conditions.push(eq(osProfitSummaries.platform, platform as any));
      }
    }
    return db.select().from(osProfitSummaries).where(and(...conditions)).orderBy(desc(osProfitSummaries.periodDate));
  }

  async upsertOsProfitSummary(data: InsertOsProfitSummary): Promise<OsProfitSummary> {
    const existing = await db.select().from(osProfitSummaries).where(
      and(
        eq(osProfitSummaries.organizationId, data.organizationId),
        eq(osProfitSummaries.periodType, (data.periodType || "daily") as any),
        eq(osProfitSummaries.periodDate, data.periodDate),
        data.platform ? eq(osProfitSummaries.platform, data.platform) : isNull(osProfitSummaries.platform),
      )
    );

    if (existing.length > 0 && existing[0].isFinalized) {
      return existing[0];
    }

    if (existing.length > 0) {
      const [updated] = await db.update(osProfitSummaries)
        .set({
          totalRevenue: data.totalRevenue,
          totalProfit: data.totalProfit,
          totalCost: data.totalCost,
          platformFees: data.platformFees,
          shippingCost: data.shippingCost,
          orderCount: data.orderCount,
          profitMargin: data.profitMargin,
          calculatedAt: new Date(),
        })
        .where(eq(osProfitSummaries.id, existing[0].id))
        .returning();
      return updated;
    }

    const [created] = await db.insert(osProfitSummaries).values(data as any).returning();
    return created;
  }

  async bulkUpsertOsProfitSummaries(data: InsertOsProfitSummary[]): Promise<number> {
    let count = 0;
    for (const item of data) {
      await this.upsertOsProfitSummary(item);
      count++;
    }
    return count;
  }

  async finalizeOsProfitSummaries(organizationId: string, periodType: string, dateFrom: Date, dateTo: Date): Promise<number> {
    const result = await db.update(osProfitSummaries)
      .set({ isFinalized: true, calculatedAt: new Date() })
      .where(
        and(
          eq(osProfitSummaries.organizationId, organizationId),
          eq(osProfitSummaries.periodType, periodType as any),
          gte(osProfitSummaries.periodDate, dateFrom),
          lte(osProfitSummaries.periodDate, dateTo),
          eq(osProfitSummaries.isFinalized, false),
        )
      )
      .returning();
    return result.length;
  }

  // Ad Costs
  async getAdCosts(organizationId: string, options?: { platform?: string; dateFrom?: string; dateTo?: string }): Promise<AdCost[]> {
    const conditions = [eq(adCosts.organizationId, organizationId)];
    if (options?.platform) {
      conditions.push(eq(adCosts.platform, options.platform as any));
    }
    if (options?.dateFrom) {
      conditions.push(gte(adCosts.periodStart, new Date(options.dateFrom)));
    }
    if (options?.dateTo) {
      conditions.push(lte(adCosts.periodEnd, new Date(options.dateTo)));
    }
    return db.select().from(adCosts).where(and(...conditions)).orderBy(desc(adCosts.periodStart));
  }

  async getAdCost(id: string): Promise<AdCost | undefined> {
    const [result] = await db.select().from(adCosts).where(eq(adCosts.id, id));
    return result || undefined;
  }

  async createAdCost(data: InsertAdCost): Promise<AdCost> {
    const [created] = await db.insert(adCosts).values(data as any).returning();
    return created;
  }

  async updateAdCost(id: string, data: Partial<InsertAdCost>): Promise<AdCost> {
    const [updated] = await db.update(adCosts)
      .set({ ...data, updatedAt: new Date() } as any)
      .where(eq(adCosts.id, id))
      .returning();
    return updated;
  }

  async deleteAdCost(id: string): Promise<void> {
    await db.delete(adCosts).where(eq(adCosts.id, id));
  }

  async getAdCostSummary(organizationId: string, dateFrom?: string, dateTo?: string): Promise<{ totalAdCost: number; platformBreakdown: { platform: string; total: number }[] }> {
    const conditions = [eq(adCosts.organizationId, organizationId)];
    if (dateFrom) {
      conditions.push(gte(adCosts.periodStart, new Date(dateFrom)));
    }
    if (dateTo) {
      conditions.push(lte(adCosts.periodEnd, new Date(dateTo)));
    }

    const totalResult = await db.select({
      total: sum(adCosts.costAmount),
    }).from(adCosts).where(and(...conditions));

    const breakdownResult = await db.select({
      platform: adCosts.platform,
      total: sum(adCosts.costAmount),
    }).from(adCosts).where(and(...conditions)).groupBy(adCosts.platform);

    return {
      totalAdCost: parseFloat(totalResult[0]?.total || "0"),
      platformBreakdown: breakdownResult.map(r => ({
        platform: r.platform || "unknown",
        total: parseFloat(r.total || "0"),
      })),
    };
  }

  // Monthly Reports
  async getMonthlyReports(organizationId: string): Promise<MonthlyReport[]> {
    return db.select().from(monthlyReports)
      .where(eq(monthlyReports.organizationId, organizationId))
      .orderBy(desc(monthlyReports.year), desc(monthlyReports.month));
  }

  async getMonthlyReport(id: string): Promise<MonthlyReport | undefined> {
    const [result] = await db.select().from(monthlyReports).where(eq(monthlyReports.id, id));
    return result || undefined;
  }

  async getMonthlyReportByPeriod(organizationId: string, year: number, month: number): Promise<MonthlyReport | undefined> {
    const [result] = await db.select().from(monthlyReports).where(
      and(
        eq(monthlyReports.organizationId, organizationId),
        eq(monthlyReports.year, year),
        eq(monthlyReports.month, month),
      )
    );
    return result || undefined;
  }

  async createMonthlyReport(data: InsertMonthlyReport): Promise<MonthlyReport> {
    const [created] = await db.insert(monthlyReports).values(data as any).returning();
    return created;
  }

  async updateMonthlyReport(id: string, data: Partial<any>): Promise<MonthlyReport> {
    const [updated] = await db.update(monthlyReports)
      .set(data)
      .where(eq(monthlyReports.id, id))
      .returning();
    return updated;
  }

  // CommitRev
  async getCommitrevConfig(organizationId: string): Promise<CommitrevConfig | undefined> {
    const result = await db.query.commitrevConfigs.findFirst({
      where: eq(commitrevConfigs.organizationId, organizationId),
    });
    return result || undefined;
  }

  async upsertCommitrevConfig(data: InsertCommitrevConfig): Promise<CommitrevConfig> {
    const existing = await this.getCommitrevConfig(data.organizationId);
    if (existing) {
      const [updated] = await db.update(commitrevConfigs)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(commitrevConfigs.id, existing.id))
        .returning();
      return updated;
    }
    const [created] = await db.insert(commitrevConfigs).values(data).returning();
    return created;
  }

  async deleteCommitrevConfig(organizationId: string): Promise<boolean> {
    const result = await db.delete(commitrevConfigs)
      .where(eq(commitrevConfigs.organizationId, organizationId))
      .returning();
    return result.length > 0;
  }

  async getCommitrevEventLogs(organizationId: string, limit: number = 50): Promise<CommitrevEventLog[]> {
    return await db.query.commitrevEventLogs.findMany({
      where: eq(commitrevEventLogs.organizationId, organizationId),
      orderBy: [desc(commitrevEventLogs.createdAt)],
      limit,
    });
  }

  async createCommitrevEventLog(data: InsertCommitrevEventLog): Promise<CommitrevEventLog> {
    const [created] = await db.insert(commitrevEventLogs).values(data as any).returning();
    return created;
  }

  async getCommitrevCampaigns(configId: string): Promise<CommitrevCampaign[]> {
    return await db.query.commitrevCampaigns.findMany({
      where: eq(commitrevCampaigns.configId, configId),
      orderBy: [commitrevCampaigns.createdAt],
    });
  }

  async getCommitrevCampaignsByOrg(organizationId: string): Promise<CommitrevCampaign[]> {
    const config = await this.getCommitrevConfig(organizationId);
    if (!config) return [];
    return this.getCommitrevCampaigns(config.id);
  }

  async createCommitrevCampaign(data: InsertCommitrevCampaign): Promise<CommitrevCampaign> {
    const [result] = await db.insert(commitrevCampaigns).values(data).returning();
    return result;
  }

  async updateCommitrevCampaign(id: string, data: Partial<InsertCommitrevCampaign>): Promise<CommitrevCampaign | undefined> {
    const [result] = await db.update(commitrevCampaigns)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(commitrevCampaigns.id, id))
      .returning();
    return result;
  }

  async deleteCommitrevCampaign(id: string): Promise<boolean> {
    const result = await db.delete(commitrevCampaigns)
      .where(eq(commitrevCampaigns.id, id))
      .returning();
    return result.length > 0;
  }

  // Sender Settings
  async getSenderSettings(organizationId?: string): Promise<SenderSetting[]> {
    if (organizationId) {
      return await db.query.senderSettings.findMany({
        where: eq(senderSettings.organizationId, organizationId),
        orderBy: [desc(senderSettings.createdAt)],
      });
    }
    return await db.query.senderSettings.findMany({
      orderBy: [desc(senderSettings.createdAt)],
    });
  }

  async getDefaultSenderSetting(organizationId?: string): Promise<SenderSetting | undefined> {
    if (!organizationId) return undefined;
    const result = await db.query.senderSettings.findFirst({
      where: and(
        eq(senderSettings.organizationId, organizationId),
        eq(senderSettings.isDefault, true),
      ),
    });
    return result || undefined;
  }

  async upsertSenderSetting(data: InsertSenderSetting): Promise<SenderSetting> {
    const existing = await db.query.senderSettings.findFirst({
      where: and(
        eq(senderSettings.organizationId, data.organizationId),
        eq(senderSettings.isDefault, true),
      ),
    });
    if (existing) {
      const [updated] = await db.update(senderSettings)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(senderSettings.id, existing.id))
        .returning();
      return updated;
    }
    const [created] = await db.insert(senderSettings).values(data).returning();
    return created;
  }

  // Suppliers
  async getSuppliers(organizationId?: string): Promise<Supplier[]> {
    if (organizationId) {
      return await db.query.suppliers.findMany({
        where: eq(suppliers.organizationId, organizationId),
        orderBy: [asc(suppliers.name)],
      });
    }
    return await db.query.suppliers.findMany({ orderBy: [asc(suppliers.name)] });
  }

  async getSupplier(id: string): Promise<Supplier | undefined> {
    const result = await db.query.suppliers.findFirst({
      where: eq(suppliers.id, id),
    });
    return result || undefined;
  }

  async createSupplier(data: InsertSupplier): Promise<Supplier> {
    const [created] = await db.insert(suppliers).values(data).returning();
    return created;
  }

  async updateSupplier(id: string, data: Partial<InsertSupplier>): Promise<Supplier | undefined> {
    const [updated] = await db.update(suppliers)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(suppliers.id, id))
      .returning();
    return updated;
  }

  async deleteSupplier(id: string): Promise<boolean> {
    const result = await db.delete(suppliers).where(eq(suppliers.id, id)).returning();
    return result.length > 0;
  }

  // Purchase Orders
  async getPurchaseOrders(organizationId?: string): Promise<PurchaseOrderWithItems[]> {
    const result = await db.query.purchaseOrders.findMany({
      where: organizationId ? eq(purchaseOrders.organizationId, organizationId) : undefined,
      with: {
        supplier: true,
        items: {
          with: {
            product: true,
          },
        },
      },
      orderBy: [desc(purchaseOrders.createdAt)],
    });
    return result as PurchaseOrderWithItems[];
  }

  async getPurchaseOrder(id: string): Promise<PurchaseOrderWithItems | undefined> {
    const result = await db.query.purchaseOrders.findFirst({
      where: eq(purchaseOrders.id, id),
      with: {
        supplier: true,
        items: {
          with: {
            product: true,
          },
        },
      },
    });
    return (result as PurchaseOrderWithItems) || undefined;
  }

  async createPurchaseOrder(data: InsertPurchaseOrder, items: Omit<InsertPurchaseOrderItem, "purchaseOrderId">[]): Promise<PurchaseOrder> {
    const totalAmount = items.reduce((sum, item) => sum + Number(item.unitCost) * item.quantity, 0);
    const [po] = await db.insert(purchaseOrders).values({ ...data, totalAmount: String(totalAmount) } as any).returning();
    if (items.length > 0) {
      await db.insert(purchaseOrderItems).values(
        items.map((item) => ({ ...item, purchaseOrderId: po.id }))
      );
    }
    return po;
  }

  async updatePurchaseOrderStatus(id: string, status: string): Promise<PurchaseOrder | undefined> {
    const [updated] = await db.update(purchaseOrders)
      .set({ status: status as any, updatedAt: new Date() })
      .where(eq(purchaseOrders.id, id))
      .returning();
    return updated;
  }

  async getPurchaseOrderItemById(itemId: string): Promise<PurchaseOrderItem | undefined> {
    const [item] = await db.select().from(purchaseOrderItems).where(eq(purchaseOrderItems.id, itemId));
    return item;
  }

  async receivePurchaseOrderItem(itemId: string, receivedQuantity: number): Promise<PurchaseOrderItem | undefined> {
    const [updated] = await db.update(purchaseOrderItems)
      .set({ receivedQuantity })
      .where(eq(purchaseOrderItems.id, itemId))
      .returning();
    return updated;
  }

  // SMTP Settings
  async getSmtpSetting(organizationId: string): Promise<SmtpSetting | undefined> {
    const result = await db.query.smtpSettings.findFirst({
      where: eq(smtpSettings.organizationId, organizationId),
    });
    return result || undefined;
  }

  async upsertSmtpSetting(data: InsertSmtpSetting): Promise<SmtpSetting> {
    const existing = await this.getSmtpSetting(data.organizationId);
    if (existing) {
      const [updated] = await db.update(smtpSettings)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(smtpSettings.id, existing.id))
        .returning();
      return updated;
    }
    const [created] = await db.insert(smtpSettings).values(data).returning();
    return created;
  }

  // Email Logs
  async getEmailLogs(organizationId: string, limit: number = 50): Promise<EmailLog[]> {
    return await db.query.emailLogs.findMany({
      where: eq(emailLogs.organizationId, organizationId),
      orderBy: [desc(emailLogs.createdAt)],
      limit,
    });
  }

  async createEmailLog(data: InsertEmailLog): Promise<EmailLog> {
    const [created] = await db.insert(emailLogs).values(data as any).returning();
    return created;
  }

  // Inventory Allocation Rules
  async getInventoryAllocationRules(organizationId?: string): Promise<InventoryAllocationRule[]> {
    if (organizationId) {
      return await db.query.inventoryAllocationRules.findMany({
        where: eq(inventoryAllocationRules.organizationId, organizationId),
      });
    }
    return await db.query.inventoryAllocationRules.findMany();
  }

  async getInventoryAllocationRuleById(id: string): Promise<InventoryAllocationRule | undefined> {
    const [rule] = await db.select().from(inventoryAllocationRules).where(eq(inventoryAllocationRules.id, id));
    return rule;
  }

  async upsertInventoryAllocationRule(data: InsertInventoryAllocationRule): Promise<InventoryAllocationRule> {
    const existing = await db.query.inventoryAllocationRules.findFirst({
      where: and(
        eq(inventoryAllocationRules.organizationId, data.organizationId),
        data.productId ? eq(inventoryAllocationRules.productId, data.productId) : isNull(inventoryAllocationRules.productId),
        eq(inventoryAllocationRules.storeId, data.storeId),
      ),
    });
    if (existing) {
      const [updated] = await db.update(inventoryAllocationRules)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(inventoryAllocationRules.id, existing.id))
        .returning();
      return updated;
    }
    const [created] = await db.insert(inventoryAllocationRules).values(data).returning();
    return created;
  }

  async deleteInventoryAllocationRule(id: string): Promise<boolean> {
    const result = await db.delete(inventoryAllocationRules).where(eq(inventoryAllocationRules.id, id)).returning();
    return result.length > 0;
  }

  async getYupuriDriveConfig(organizationId: string): Promise<YupuriDriveConfig | undefined> {
    const [config] = await db.select().from(yupuriDriveConfigs).where(eq(yupuriDriveConfigs.organizationId, organizationId));
    return config;
  }

  async upsertYupuriDriveConfig(data: Partial<InsertYupuriDriveConfig> & { organizationId: string }): Promise<YupuriDriveConfig> {
    const existing = await this.getYupuriDriveConfig(data.organizationId);
    if (existing) {
      const [updated] = await db.update(yupuriDriveConfigs)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(yupuriDriveConfigs.id, existing.id))
        .returning();
      return updated;
    }
    const [created] = await db.insert(yupuriDriveConfigs).values(data as any).returning();
    return created;
  }

  async updateYupuriDriveTokens(id: string, accessToken: string, expiresAt: Date): Promise<void> {
    await db.update(yupuriDriveConfigs)
      .set({ googleAccessToken: accessToken, googleTokenExpiresAt: expiresAt, updatedAt: new Date() })
      .where(eq(yupuriDriveConfigs.id, id));
  }

  async createYupuriBatch(data: InsertYupuriBatch): Promise<YupuriBatch> {
    const [created] = await db.insert(yupuriBatches).values(data as any).returning();
    return created;
  }

  async getYupuriBatches(organizationId: string, carrierType?: string): Promise<YupuriBatch[]> {
    const conditions = [eq(yupuriBatches.organizationId, organizationId)];
    if (carrierType) {
      conditions.push(eq(yupuriBatches.carrierType, carrierType));
    }
    return db.select().from(yupuriBatches)
      .where(and(...conditions))
      .orderBy(desc(yupuriBatches.createdAt))
      .limit(50);
  }

  async getYupuriBatch(id: string): Promise<YupuriBatch | undefined> {
    const [batch] = await db.select().from(yupuriBatches).where(eq(yupuriBatches.id, id));
    return batch;
  }

  async updateYupuriBatchStatus(id: string, status: YupuriBatchStatus, errorMessage?: string, driveFileId?: string, printedCount?: number): Promise<void> {
    const updateData: any = { status, updatedAt: new Date() };
    if (errorMessage !== undefined) updateData.errorMessage = errorMessage;
    if (driveFileId !== undefined) updateData.driveFileId = driveFileId;
    if (printedCount !== undefined) {
      updateData.printedCount = printedCount;
      updateData.resultReceivedAt = new Date();
    }
    await db.update(yupuriBatches).set(updateData).where(eq(yupuriBatches.id, id));
  }

  async updateYupuriBatchFileName(id: string, fileName: string): Promise<void> {
    await db.update(yupuriBatches)
      .set({ fileName, updatedAt: new Date() })
      .where(eq(yupuriBatches.id, id));
  }

  async getCarrierDriveFolders(organizationId: string, carrierType: CarrierType): Promise<CarrierDriveFolder | undefined> {
    const [config] = await db.select().from(carrierDriveFolders)
      .where(and(
        eq(carrierDriveFolders.organizationId, organizationId),
        eq(carrierDriveFolders.carrierType, carrierType),
      ));
    return config;
  }

  async upsertCarrierDriveFolders(data: Partial<InsertCarrierDriveFolder> & { organizationId: string; carrierType: CarrierType }): Promise<CarrierDriveFolder> {
    const existing = await this.getCarrierDriveFolders(data.organizationId, data.carrierType);
    if (existing) {
      const [updated] = await db.update(carrierDriveFolders)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(carrierDriveFolders.id, existing.id))
        .returning();
      return updated;
    }
    const [created] = await db.insert(carrierDriveFolders).values(data as any).returning();
    return created;
  }

  // Warehouses
  async getWarehouses(organizationId: string): Promise<Warehouse[]> {
    return db.select().from(warehouses).where(eq(warehouses.organizationId, organizationId)).orderBy(desc(warehouses.createdAt));
  }

  async getWarehouse(id: string): Promise<Warehouse | undefined> {
    const [w] = await db.select().from(warehouses).where(eq(warehouses.id, id));
    return w;
  }

  async createWarehouse(data: InsertWarehouse): Promise<Warehouse> {
    const [w] = await db.insert(warehouses).values(data as any).returning();
    return w;
  }

  async updateWarehouse(id: string, data: Partial<InsertWarehouse>): Promise<Warehouse | undefined> {
    const [w] = await db.update(warehouses).set({ ...data, updatedAt: new Date() } as any).where(eq(warehouses.id, id)).returning();
    return w;
  }

  async deleteWarehouse(id: string): Promise<boolean> {
    const result = await db.delete(warehouses).where(eq(warehouses.id, id));
    return (result as any).rowCount > 0;
  }

  // Warehouse Shipments
  async getWarehouseShipments(filters?: { organizationId?: string; warehouseId?: string; status?: string }): Promise<(WarehouseShipment & { order?: Order; warehouse?: Warehouse })[]> {
    let query = db.select({
      warehouseShipment: warehouseShipments,
      order: orders,
      warehouse: warehouses,
    }).from(warehouseShipments)
      .leftJoin(orders, eq(warehouseShipments.orderId, orders.id))
      .leftJoin(warehouses, eq(warehouseShipments.warehouseId, warehouses.id))
      .orderBy(desc(warehouseShipments.createdAt));

    const conditions: any[] = [];
    if (filters?.warehouseId) conditions.push(eq(warehouseShipments.warehouseId, filters.warehouseId));
    if (filters?.status) conditions.push(eq(warehouseShipments.status, filters.status as any));
    if (filters?.organizationId) conditions.push(eq(warehouses.organizationId, filters.organizationId));

    const rows = conditions.length > 0
      ? await (query as any).where(and(...conditions))
      : await query;

    return rows.map((r: any) => ({
      ...r.warehouseShipment,
      order: r.order || undefined,
      warehouse: r.warehouse || undefined,
    }));
  }

  async getWarehouseShipment(id: string): Promise<WarehouseShipment | undefined> {
    const [ws] = await db.select().from(warehouseShipments).where(eq(warehouseShipments.id, id));
    return ws;
  }

  async createWarehouseShipment(data: InsertWarehouseShipment): Promise<WarehouseShipment> {
    const [ws] = await db.insert(warehouseShipments).values(data as any).returning();
    return ws;
  }

  async updateWarehouseShipment(id: string, data: Partial<InsertWarehouseShipment>): Promise<WarehouseShipment | undefined> {
    const [ws] = await db.update(warehouseShipments).set({ ...data, updatedAt: new Date() } as any).where(eq(warehouseShipments.id, id)).returning();
    return ws;
  }

  // Price Rules
  async getPriceRules(organizationId: string): Promise<PriceRule[]> {
    return db.select().from(priceRules).where(eq(priceRules.organizationId, organizationId)).orderBy(desc(priceRules.createdAt));
  }

  async getPriceRule(id: string): Promise<PriceRule | undefined> {
    const [r] = await db.select().from(priceRules).where(eq(priceRules.id, id));
    return r;
  }

  async createPriceRule(data: InsertPriceRule): Promise<PriceRule> {
    const [r] = await db.insert(priceRules).values(data as any).returning();
    return r;
  }

  async updatePriceRule(id: string, data: Partial<InsertPriceRule>): Promise<PriceRule | undefined> {
    const [r] = await db.update(priceRules).set({ ...data, updatedAt: new Date() } as any).where(eq(priceRules.id, id)).returning();
    return r;
  }

  async deletePriceRule(id: string): Promise<boolean> {
    const result = await db.delete(priceRules).where(eq(priceRules.id, id));
    return (result as any).rowCount > 0;
  }

  async getPriceRuleLogs(priceRuleId: string, limit: number = 50): Promise<PriceRuleLog[]> {
    return db.select().from(priceRuleLogs).where(eq(priceRuleLogs.priceRuleId, priceRuleId)).orderBy(desc(priceRuleLogs.executedAt)).limit(limit);
  }

  async createPriceRuleLog(data: InsertPriceRuleLog): Promise<PriceRuleLog> {
    const [l] = await db.insert(priceRuleLogs).values(data).returning();
    return l;
  }

  // Listing Templates
  async getListingTemplates(organizationId: string): Promise<ListingTemplate[]> {
    return db.select().from(listingTemplates).where(eq(listingTemplates.organizationId, organizationId)).orderBy(desc(listingTemplates.createdAt));
  }

  async getListingTemplate(id: string): Promise<ListingTemplate | undefined> {
    const [t] = await db.select().from(listingTemplates).where(eq(listingTemplates.id, id));
    return t;
  }

  async createListingTemplate(data: InsertListingTemplate): Promise<ListingTemplate> {
    const [t] = await db.insert(listingTemplates).values(data as any).returning();
    return t;
  }

  async updateListingTemplate(id: string, data: Partial<InsertListingTemplate>): Promise<ListingTemplate | undefined> {
    const [t] = await db.update(listingTemplates).set({ ...data, updatedAt: new Date() } as any).where(eq(listingTemplates.id, id)).returning();
    return t;
  }

  async deleteListingTemplate(id: string): Promise<boolean> {
    const result = await db.delete(listingTemplates).where(eq(listingTemplates.id, id));
    return (result as any).rowCount > 0;
  }

  async getFeatureUnlocks(orgId: string): Promise<FeatureUnlock[]> {
    return db.select().from(featureUnlocks).where(eq(featureUnlocks.organizationId, orgId));
  }

  async unlockFeature(orgId: string, featureKey: string, unlockedBy: string, adminUserId?: number): Promise<FeatureUnlock> {
    const [result] = await db
      .insert(featureUnlocks)
      .values({ organizationId: orgId, featureKey, unlockedBy, adminUserId: adminUserId ?? null })
      .onConflictDoUpdate({
        target: [featureUnlocks.organizationId, featureUnlocks.featureKey],
        set: { unlockedBy, adminUserId: adminUserId ?? null, unlockedAt: new Date() },
      })
      .returning();
    return result;
  }

  async lockFeature(orgId: string, featureKey: string): Promise<void> {
    await db.delete(featureUnlocks).where(
      and(eq(featureUnlocks.organizationId, orgId), eq(featureUnlocks.featureKey, featureKey))
    );
  }

  async isFeatureUnlocked(orgId: string, featureKey: string): Promise<boolean> {
    const [result] = await db.select().from(featureUnlocks).where(
      and(eq(featureUnlocks.organizationId, orgId), eq(featureUnlocks.featureKey, featureKey))
    );
    return !!result;
  }

  async trackActivity(orgId: string, activityType: string, incrementBy: number = 1): Promise<ActivityTracking> {
    const [result] = await db
      .insert(activityTracking)
      .values({ organizationId: orgId, activityType, count: incrementBy })
      .onConflictDoUpdate({
        target: [activityTracking.organizationId, activityTracking.activityType],
        set: {
          count: sql`${activityTracking.count} + ${incrementBy}`,
          lastOccurredAt: new Date(),
        },
      })
      .returning();
    return result;
  }

  async getActivityTracking(orgId: string): Promise<ActivityTracking[]> {
    return db.select().from(activityTracking).where(eq(activityTracking.organizationId, orgId));
  }

  async createAppNotification(data: InsertAppNotification): Promise<AppNotification> {
    const [result] = await db.insert(appNotifications).values(data).returning();
    return result;
  }

  async getAppNotifications(orgId: string, userId?: number): Promise<AppNotification[]> {
    const conditions = [eq(appNotifications.organizationId, orgId)];
    if (userId !== undefined) {
      conditions.push(or(isNull(appNotifications.userId), eq(appNotifications.userId, userId))!);
    }
    return db.select().from(appNotifications)
      .where(and(...conditions))
      .orderBy(desc(appNotifications.createdAt))
      .limit(50);
  }

  async markNotificationRead(id: number): Promise<void> {
    await db.update(appNotifications).set({ isRead: true }).where(eq(appNotifications.id, id));
  }

  async markAllNotificationsRead(orgId: string, userId: number): Promise<void> {
    await db.update(appNotifications).set({ isRead: true }).where(
      and(
        eq(appNotifications.organizationId, orgId),
        or(isNull(appNotifications.userId), eq(appNotifications.userId, userId))
      )
    );
  }

  async getUnreadNotificationCount(orgId: string, userId: number): Promise<number> {
    const [result] = await db
      .select({ count: count() })
      .from(appNotifications)
      .where(
        and(
          eq(appNotifications.organizationId, orgId),
          eq(appNotifications.isRead, false),
          or(isNull(appNotifications.userId), eq(appNotifications.userId, userId))
        )
      );
    return result?.count ?? 0;
  }

  async getGlobalTriggers(): Promise<GlobalTrigger[]> {
    return db.select().from(globalTriggers).orderBy(asc(globalTriggers.threshold));
  }

  async getUnreachedGlobalTriggers(): Promise<GlobalTrigger[]> {
    return db.select().from(globalTriggers)
      .where(isNull(globalTriggers.triggeredAt))
      .orderBy(asc(globalTriggers.threshold));
  }

  async getGlobalTrigger(triggerKey: string): Promise<GlobalTrigger | undefined> {
    const [result] = await db.select().from(globalTriggers)
      .where(eq(globalTriggers.triggerKey, triggerKey));
    return result;
  }

  async upsertGlobalTrigger(data: InsertGlobalTrigger): Promise<GlobalTrigger> {
    const [result] = await db
      .insert(globalTriggers)
      .values(data)
      .onConflictDoUpdate({
        target: [globalTriggers.triggerKey],
        set: { threshold: data.threshold, featureKeys: data.featureKeys },
      })
      .returning();
    return result;
  }

  async markGlobalTriggerReached(triggerKey: string, triggeredBy: string): Promise<GlobalTrigger> {
    const [result] = await db
      .update(globalTriggers)
      .set({ triggeredAt: new Date(), triggeredBy })
      .where(and(eq(globalTriggers.triggerKey, triggerKey), isNull(globalTriggers.triggeredAt)))
      .returning();
    return result;
  }

  async updateAnnouncementSent(triggerKey: string): Promise<void> {
    await db
      .update(globalTriggers)
      .set({ announcementSentAt: new Date() })
      .where(eq(globalTriggers.triggerKey, triggerKey));
  }

  async createPhase3Unlock(orgId: string, featureKey: string, triggerKey: string, method: string): Promise<OrgPhase3Unlock> {
    const existing = await db.select().from(orgPhase3Unlocks).where(
      and(eq(orgPhase3Unlocks.organizationId, orgId), eq(orgPhase3Unlocks.featureKey, featureKey))
    );
    if (existing.length > 0) return existing[0];
    const [result] = await db
      .insert(orgPhase3Unlocks)
      .values({ organizationId: orgId, featureKey, triggerKey, unlockMethod: method })
      .returning();
    return result;
  }

  async getPhase3Unlocks(orgId: string): Promise<OrgPhase3Unlock[]> {
    return db.select().from(orgPhase3Unlocks)
      .where(eq(orgPhase3Unlocks.organizationId, orgId));
  }

  async getActiveOrganizationCount(): Promise<number> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const [result] = await db
      .select({ count: count() })
      .from(organizations)
      .where(
        and(
          eq(organizations.isActive, true),
          sql`EXISTS (SELECT 1 FROM stores WHERE stores.organization_id = ${organizations.id})`,
          sql`EXISTS (SELECT 1 FROM users u JOIN organization_members om ON om.user_id = u.id WHERE om.organization_id = ${organizations.id} AND u.updated_at >= ${thirtyDaysAgo})`
        )
      );
    return result?.count ?? 0;
  }

  async getAllOrganizationIds(): Promise<string[]> {
    const results = await db.select({ id: organizations.id }).from(organizations)
      .where(eq(organizations.isActive, true));
    return results.map(r => r.id);
  }

  async createAuditLog(data: InsertAuditLog): Promise<AuditLog> {
    const [log] = await db.insert(auditLogs).values(data).returning();
    return log;
  }

  async getAuditLogs(limit = 50, offset = 0): Promise<{ logs: AuditLog[]; total: number }> {
    const [{ total }] = await db.select({ total: count() }).from(auditLogs);
    const logs = await db.select().from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit)
      .offset(offset);
    return { logs, total: Number(total) };
  }

  async getSystemBackups(): Promise<SystemBackup[]> {
    return await db.select().from(systemBackups).orderBy(desc(systemBackups.createdAt));
  }
}

export const storage = new DatabaseStorage();
