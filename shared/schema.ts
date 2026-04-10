import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, decimal, boolean, jsonb, serial, uniqueIndex, index, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Export auth models
export * from "./models/auth";

// 機能公開ロードマップ: Phase 1（即時解放）/ Phase 2（個別アンロック）
export const phase1FeatureKeys = [
  "dashboard",
  "orders",
  "connections",
  "shipments",
  "products",
  "members",
  "support",
  "manual",
  "sync_logs",
] as const;

export const phase2FeatureKeys = [
  "customers",
  "analytics",
  "reports",
  "sku_mappings",
  "csv_export",
  "carrier",
  "email_automation",
  "alerts",
] as const;

export const phase3FeatureKeys = [
  "insights",
  "dependency_analysis",
  "inventory_history",
  "warehouses",
  "listing_templates",
  "purchase_orders",
  "customer_merge",
] as const;

export const allFeatureKeys = [...phase1FeatureKeys, ...phase2FeatureKeys, ...phase3FeatureKeys] as const;
export type FeatureKey = typeof allFeatureKeys[number];

export const featureKeyLabels: Record<FeatureKey, string> = {
  dashboard: "ダッシュボード",
  orders: "受注管理",
  connections: "マルチチャネル接続",
  shipments: "出荷管理",
  products: "在庫管理・CSV取込",
  members: "メンバー管理",
  support: "サポートチケット",
  manual: "マニュアル・FAQ",
  sync_logs: "同期ログ",
  customers: "顧客管理・名寄せ",
  analytics: "利益分析・LTV",
  reports: "高度な分析・レポート",
  sku_mappings: "SKUマッピング",
  csv_export: "CSVエクスポート",
  carrier: "送り状連携",
  email_automation: "メール自動配信",
  alerts: "アラートシステム",
  insights: "異常検知（INSIGHT）",
  dependency_analysis: "依存度分析",
  inventory_history: "在庫履歴・回転率",
  warehouses: "倉庫連携",
  listing_templates: "出品テンプレート",
  purchase_orders: "発注・仕入管理",
  customer_merge: "顧客マージ",
};

export const phase2UnlockDescriptions: Record<typeof phase2FeatureKeys[number], { condition: string; benefit: string }> = {
  customers: {
    condition: "注文データ同期50件以上",
    benefit: "メールアドレスベースの顧客名寄せ、購入履歴追跡、リピーター分析ができます。",
  },
  analytics: {
    condition: "モール接続2つ以上 & 同期7日経過",
    benefit: "クロスプラットフォームの利益分析、商品別利益ランキング、顧客LTV分析ができます。",
  },
  reports: {
    condition: "ダッシュボード訪問10回以上",
    benefit: "プラットフォーム比較チャート、売上トレンド分析、売れ筋商品ランキングを確認できます。",
  },
  sku_mappings: {
    condition: "接続モール2つ以上 & 商品同期あり",
    benefit: "異なるプラットフォーム間のSKU紐付けで同一商品を横断的に把握できます。",
  },
  csv_export: {
    condition: "分析ページ訪問3回以上",
    benefit: "注文・商品・分析データなどのCSV出力が無制限で利用できます。",
  },
  carrier: {
    condition: "出荷登録10件以上",
    benefit: "ヤマト・佐川・日本郵便の送り状を自動出力し、作業時間を大幅に短縮できます。",
  },
  email_automation: {
    condition: "注文同期100件以上",
    benefit: "注文確認・発送通知・フォローアップのメールを自動送信できます。",
  },
  alerts: {
    condition: "同期14日継続 & 商品数10SKU以上",
    benefit: "利益率低下・売上急減・欠品リスクを自動検知します。",
  },
};

export const phase2NotificationMessages: Record<typeof phase2FeatureKeys[number], { title: string; message: string }> = {
  customers: {
    title: "顧客管理・名寄せが使えるようになりました",
    message: "注文データが50件に達しました。複数モールにまたがる顧客を自動で名寄せし、リピーター分析が可能になります。",
  },
  analytics: {
    title: "利益分析・LTVが使えるようになりました",
    message: "2つ目のモール接続から7日が経過しました。クロスプラットフォームの利益率・顧客LTVを確認できます。",
  },
  reports: {
    title: "高度な分析・レポートが使えるようになりました",
    message: "ダッシュボードを10回確認されました。プラットフォーム比較・売上トレンド・売れ筋ランキングの詳細分析が使えます。",
  },
  sku_mappings: {
    title: "SKUマッピングが使えるようになりました",
    message: "複数モールの商品データが揃いました。異なるプラットフォーム間のSKUを紐付け、横断管理できます。",
  },
  csv_export: {
    title: "CSVエクスポートが使えるようになりました",
    message: "分析ページを3回確認されました。注文・商品・分析データをCSVで自由に出力できます。",
  },
  carrier: {
    title: "送り状連携が使えるようになりました",
    message: "出荷登録が10件を超えました。ヤマト・佐川・日本郵便の送り状を自動出力し、追跡番号を一括登録できます。",
  },
  email_automation: {
    title: "メール自動配信が使えるようになりました",
    message: "注文データが100件に達しました。注文確認・発送通知・フォローアップメールを自動化できます。",
  },
  alerts: {
    title: "アラートシステムが使えるようになりました",
    message: "14日間のデータが蓄積されました。利益率低下・売上急減・欠品リスクを自動検知してお知らせします。",
  },
};

export const phase2ActionGuides: Record<typeof phase2FeatureKeys[number], string> = {
  customers: "受注管理ページで注文を同期すると、自動的に解放されます。",
  analytics: "マルチチャネル接続ページから2つ目のモールを接続してください。",
  reports: "ダッシュボードを定期的に確認してください。",
  sku_mappings: "2つ目のモールを接続し、商品データを同期してください。",
  csv_export: "分析ページを確認してください。",
  carrier: "出荷管理ページから出荷を登録すると、自動的に解放されます。",
  email_automation: "注文の同期を続けてください。100件に達すると自動的に解放されます。",
  alerts: "データ同期を継続し、商品を10SKU以上登録してください。",
};

// Phase 3: 全体トリガー通知文
export const globalTriggerNotifications: Record<string, { title: string; message: string }> = {
  trigger_100: {
    title: '新機能「異常検知」が解放されました',
    message: "ESCMSの登録が100社を突破しました。利益率低下・売上急減・欠品リスクを統計的に自動検知する「異常検知（INSIGHT）」が全ユーザーに解放されました。",
  },
  trigger_300: {
    title: "新機能「在庫履歴・回転率」が解放されました",
    message: "登録300社を達成しました。「在庫履歴・回転率」が全ユーザーに解放されました。在庫の日次スナップショットから回転率・売り切れリスクを分析できます。",
  },
  trigger_500: {
    title: '新機能「倉庫連携」が解放されました',
    message: "登録500社を達成しました。FBA・OpenLogi・StockCrewとの倉庫連携および出荷自動化パイプラインが解放されました。",
  },
  trigger_1000: {
    title: "新機能3つが解放されました",
    message: "登録1,000社を達成しました。「出品テンプレート」「発注・仕入管理」「顧客マージ」が全ユーザーに解放されました。",
  },
};

// Phase 3: トリガー定義
export const globalTriggerDefinitions = [
  { triggerKey: "trigger_100", threshold: 100, featureKeys: ["insights"] },
  { triggerKey: "trigger_300", threshold: 300, featureKeys: ["inventory_history"] },
  { triggerKey: "trigger_500", threshold: 500, featureKeys: ["warehouses"] },
  { triggerKey: "trigger_1000", threshold: 1000, featureKeys: ["listing_templates", "purchase_orders", "customer_merge"] },
] as const;

// Phase 3: ロック画面説明文
export const phase3UnlockDescriptions: Record<typeof phase3FeatureKeys[number], { condition: string; benefit: string }> = {
  insights: {
    condition: "全体トリガー: アクティブ組織数100社達成で解放",
    benefit: "利益率低下・売上急減・欠品リスクを統計的に自動検知します。",
  },
  dependency_analysis: {
    condition: "Standardプラン以上でご利用いただけます",
    benefit: "HHI（ハーフィンダール指数）によるモール依存リスクを可視化します。",
  },
  inventory_history: {
    condition: "全体トリガー: アクティブ組織数300社達成で解放",
    benefit: "在庫の日次スナップショットから回転率・売り切れリスクを分析します。",
  },
  warehouses: {
    condition: "全体トリガー: アクティブ組織数500社達成で解放",
    benefit: "FBA・OpenLogi・StockCrewとの倉庫連携および出荷自動化パイプラインが使えます。",
  },
  listing_templates: {
    condition: "全体トリガー: アクティブ組織数1,000社達成で解放",
    benefit: "HTML出品テンプレートで商品説明を統一的に管理・適用できます。",
  },
  purchase_orders: {
    condition: "全体トリガー: アクティブ組織数1,000社達成で解放",
    benefit: "仕入先マスタ・発注・入荷・在庫引当の一連のフローを管理します。",
  },
  customer_merge: {
    condition: "全体トリガー: アクティブ組織数1,000社達成で解放",
    benefit: "複数プラットフォームにまたがる顧客データを統合・マージします。",
  },
};

// ECプラットフォームの種類
export const platformTypes = ["amazon_jp", "amazon_us", "shopify", "wix", "rakuten", "yahoo_shopping", "au_pay", "mercari_shops", "base", "stores_jp", "color_me", "makeshop", "futureshop", "qoo10", "ebay", "etsy"] as const;
export type PlatformType = typeof platformTypes[number];

// 注文ステータス
export const orderStatuses = ["pending", "processing", "shipped", "cancelled"] as const;
export type OrderStatus = typeof orderStatuses[number];

// 同期ステータス
export const syncStatuses = ["success", "error", "pending", "partial"] as const;
export type SyncStatus = typeof syncStatuses[number];

// ユーザーロール
export const userRoles = ["system_admin", "org_admin", "staff", "member"] as const;
export type UserRole = typeof userRoles[number];

// スタッフ権限レベル
export const staffPermissionLevels = ["view", "edit", "full"] as const;
export type StaffPermissionLevel = typeof staffPermissionLevels[number];

export const staffPermissionLevelLabels: Record<StaffPermissionLevel, string> = {
  view: "閲覧のみ",
  edit: "編集可",
  full: "フルアクセス",
};

export type StaffPagePermission = {
  page: StaffPageKey;
  level: StaffPermissionLevel;
};

// スタッフがアクセス可能なページキー
export const staffPageKeys = [
  "dashboard",
  "orders",
  "shipments",
  "customers",
  "customer_merge",
  "products",
  "sku_mappings",
  "analytics",
  "alerts",
  "dependency_analysis",
  "insights",
  "sync_logs",
  "support",
  "api_docs",
  "settings",
  "connections",
  "automation_rules",
  "email_templates",
  "inventory_optimization",
  "purchase_orders",
  "warehouses",
  "price_rules",
  "listing_templates",
] as const;
export type StaffPageKey = typeof staffPageKeys[number];

export const staffPageLabels: Record<StaffPageKey, string> = {
  dashboard: "ダッシュボード",
  orders: "受注一覧",
  shipments: "出荷管理",
  customers: "顧客管理",
  customer_merge: "名寄せ管理",
  products: "在庫・商品管理",
  sku_mappings: "SKUマッピング",
  analytics: "売上分析",
  alerts: "アラート",
  dependency_analysis: "依存度分析",
  insights: "INSIGHT",
  sync_logs: "同期ログ",
  support: "サポート",
  api_docs: "APIドキュメント",
  settings: "アカウント設定",
  connections: "EC接続設定",
  automation_rules: "自動化ルール",
  email_templates: "メールテンプレート",
  inventory_optimization: "在庫最適化",
  purchase_orders: "発注・仕入管理",
  warehouses: "倉庫連携",
  price_rules: "価格自動ルール",
  listing_templates: "出品テンプレート",
};

export const staffPageToUrl: Record<StaffPageKey, string> = {
  dashboard: "/",
  orders: "/orders",
  shipments: "/shipments",
  customers: "/customers",
  customer_merge: "/customers/merge",
  products: "/products",
  sku_mappings: "/sku-mappings",
  analytics: "/analytics",
  alerts: "/alerts",
  dependency_analysis: "/dependency-analysis",
  insights: "/insights",
  sync_logs: "/logs",
  support: "/support",
  api_docs: "/api-docs",
  settings: "/settings",
  connections: "/connections",
  automation_rules: "/automation-rules",
  email_templates: "/email-templates",
  inventory_optimization: "/inventory-optimization",
  purchase_orders: "/purchase-orders",
  warehouses: "/warehouses",
  price_rules: "/price-rules",
  listing_templates: "/listing-templates",
};

// プランタイプ
export const planTypes = ["free", "standard", "pro"] as const;
export type PlanType = typeof planTypes[number];

// プラン制限の型定義
export interface PlanLimitsType {
  skuLimit: number;
  mallLimit: number;
  csvExportMonthly: number;
  csvRowLimit: number;
  historyDays: number;
  historyGranularity: "monthly" | "daily";
  savedReportsLimit: number;
  simplifiedProfitAnalysis: boolean;
  simplifiedLtv: boolean;
  simplifiedRoas: boolean;
  simplifiedDependency: boolean;
  detailedProfitAnalysis: boolean;
  skuProfitRanking: boolean;
  dailyProfitTrend: boolean;
  adCostAllocation: boolean;
  inventoryLossAllocation: boolean;
  autoFeeCalculation: boolean;
  segmentLtv: boolean;
  channelProfitAnalysis: boolean;
  advancedRoas: boolean;
  anomalyCauseAnalysis: boolean;
  cashFlowAnalysis: boolean;
  apiAccess: boolean;
  automationRules: boolean;
  aiFeatures: boolean;
  autoReports: boolean;
  externalBiIntegration: boolean;
  adAutoLinking: boolean;
  inventoryOptimization: boolean;
}

export type PlanFeatureKey = keyof Pick<PlanLimitsType,
  "simplifiedProfitAnalysis" | "simplifiedLtv" | "simplifiedRoas" | "simplifiedDependency" |
  "detailedProfitAnalysis" | "skuProfitRanking" | "dailyProfitTrend" | "adCostAllocation" |
  "inventoryLossAllocation" | "autoFeeCalculation" | "segmentLtv" | "channelProfitAnalysis" |
  "advancedRoas" | "anomalyCauseAnalysis" | "cashFlowAnalysis" | "apiAccess" |
  "automationRules" | "aiFeatures" | "autoReports" | "externalBiIntegration" |
  "adAutoLinking" | "inventoryOptimization"
>;

// プラン別制限デフォルト定数（DB未設定時のフォールバック）
export const defaultPlanLimits: Record<PlanType, PlanLimitsType> = {
  free: {
    skuLimit: 500,
    mallLimit: -1,
    csvExportMonthly: -1,
    csvRowLimit: -1,
    historyDays: -1,
    historyGranularity: "daily",
    savedReportsLimit: -1,
    simplifiedProfitAnalysis: true,
    simplifiedLtv: true,
    simplifiedRoas: true,
    simplifiedDependency: true,
    detailedProfitAnalysis: false,
    skuProfitRanking: false,
    dailyProfitTrend: false,
    adCostAllocation: false,
    inventoryLossAllocation: false,
    autoFeeCalculation: false,
    segmentLtv: false,
    channelProfitAnalysis: false,
    advancedRoas: false,
    anomalyCauseAnalysis: false,
    cashFlowAnalysis: false,
    apiAccess: true,
    automationRules: false,
    aiFeatures: false,
    autoReports: false,
    externalBiIntegration: false,
    adAutoLinking: false,
    inventoryOptimization: false,
  },
  standard: {
    skuLimit: 3000,
    mallLimit: -1,
    csvExportMonthly: -1,
    csvRowLimit: -1,
    historyDays: 365,
    historyGranularity: "daily",
    savedReportsLimit: -1,
    simplifiedProfitAnalysis: true,
    simplifiedLtv: true,
    simplifiedRoas: true,
    simplifiedDependency: true,
    detailedProfitAnalysis: true,
    skuProfitRanking: true,
    dailyProfitTrend: true,
    adCostAllocation: true,
    inventoryLossAllocation: true,
    autoFeeCalculation: true,
    segmentLtv: true,
    channelProfitAnalysis: true,
    advancedRoas: true,
    anomalyCauseAnalysis: true,
    cashFlowAnalysis: true,
    apiAccess: true,
    automationRules: true,
    aiFeatures: false,
    autoReports: false,
    externalBiIntegration: false,
    adAutoLinking: false,
    inventoryOptimization: true,
  },
  pro: {
    skuLimit: -1,
    mallLimit: -1,
    csvExportMonthly: -1,
    csvRowLimit: -1,
    historyDays: -1,
    historyGranularity: "daily",
    savedReportsLimit: -1,
    simplifiedProfitAnalysis: true,
    simplifiedLtv: true,
    simplifiedRoas: true,
    simplifiedDependency: true,
    detailedProfitAnalysis: true,
    skuProfitRanking: true,
    dailyProfitTrend: true,
    adCostAllocation: true,
    inventoryLossAllocation: true,
    autoFeeCalculation: true,
    segmentLtv: true,
    channelProfitAnalysis: true,
    advancedRoas: true,
    anomalyCauseAnalysis: true,
    cashFlowAnalysis: true,
    apiAccess: true,
    automationRules: true,
    aiFeatures: true,
    autoReports: true,
    externalBiIntegration: true,
    adAutoLinking: true,
    inventoryOptimization: true,
  },
};

// 後方互換エイリアス
export const planLimits = defaultPlanLimits;

// プラン表示情報型定義
export interface PlanDisplayInfoType {
  name: string;
  price: string;
  description: string;
  tagline: string;
}

export const defaultPlanDisplayInfo: Record<PlanType, PlanDisplayInfoType> = {
  free: { name: "フリー", price: "¥0", description: "EC統合・データ接続・可視化・事実提示がすべて無制限", tagline: "事実を把握する" },
  standard: { name: "スタンダード", price: "¥9,800/月", description: "SKU最適化・広告×在庫横断判断・キャッシュフロー分析", tagline: "判断を支援する" },
  pro: { name: "プロ", price: "¥29,800/月", description: "経営判断レイヤー・AI予測・自動レポート・API連携・伴走支援", tagline: "経営を自動化する" },
};
export const planDisplayInfo = defaultPlanDisplayInfo;

// プラン設定テーブル（DB管理用）
export const planConfigurations = pgTable("plan_configurations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  planType: text("plan_type").notNull().unique().$type<PlanType>(),
  limits: jsonb("limits").notNull().$type<PlanLimitsType>(),
  displayInfo: jsonb("display_info").notNull().$type<PlanDisplayInfoType>(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// 組織（クライアント）テーブル
export const organizations = pgTable("organizations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  planType: text("plan_type").notNull().$type<PlanType>().default("free"),
  planStartedAt: timestamp("plan_started_at").defaultNow(),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  stripeSubscriptionStatus: text("stripe_subscription_status"),
  stripePlanType: text("stripe_plan_type").$type<PlanType>(),
  stripeCurrentPeriodEnd: timestamp("stripe_current_period_end"),
  onboardingCompletedAt: timestamp("onboarding_completed_at"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// 組織メンバーシップテーブル
export const organizationMembers = pgTable("organization_members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  role: text("role").notNull().$type<UserRole>().default("member"),
  allowedPages: jsonb("allowed_pages").$type<StaffPageKey[]>(),
  pagePermissions: jsonb("page_permissions").$type<StaffPagePermission[]>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// 店舗テーブル
export const stores = pgTable("stores", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").references(() => organizations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  platform: text("platform").notNull().$type<PlatformType>(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// 接続情報テーブル（OAuth・トークン管理）
export const connections = pgTable("connections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  storeId: varchar("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  tokenExpiresAt: timestamp("token_expires_at"),
  webhookSecret: text("webhook_secret"),
  additionalData: jsonb("additional_data"),
  lastSyncAt: timestamp("last_sync_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// 顧客マスタテーブル（名寄せ用）
export const customers = pgTable("customers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").references(() => organizations.id, { onDelete: "cascade" }),
  canonicalName: text("canonical_name").notNull(),
  email: text("email"),
  phone: text("phone"),
  address: text("address"),
  postalCode: text("postal_code"),
  city: text("city"),
  country: text("country"),
  note: text("note"),
  mergedIntoId: varchar("merged_into_id"),
  totalOrders: integer("total_orders").notNull().default(0),
  totalSpent: decimal("total_spent", { precision: 14, scale: 2 }).notNull().default("0"),
  totalProfit: decimal("total_profit", { precision: 14, scale: 2 }).default("0"),
  avgOrderValue: decimal("avg_order_value", { precision: 14, scale: 2 }).default("0"),
  firstOrderDate: timestamp("first_order_date"),
  lastOrderDate: timestamp("last_order_date"),
  ltv: decimal("ltv", { precision: 14, scale: 2 }).default("0"),
  lifetimeDays: integer("lifetime_days").default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// 受注テーブル
export const orders = pgTable("orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  storeId: varchar("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  customerId: varchar("customer_id").references(() => customers.id, { onDelete: "set null" }),
  externalOrderId: text("external_order_id").notNull(),
  platform: text("platform").notNull().$type<PlatformType>(),
  status: text("status").notNull().$type<OrderStatus>().default("pending"),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email"),
  customerPhone: text("customer_phone"),
  shippingAddress: text("shipping_address"),
  shippingPostalCode: text("shipping_postal_code"),
  shippingCity: text("shipping_city"),
  shippingAddress2: text("shipping_address_2"),
  shippingCountry: text("shipping_country"),
  fulfillmentChannel: text("fulfillment_channel"),
  totalAmount: decimal("total_amount", { precision: 12, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("JPY"),
  platformFee: decimal("platform_fee", { precision: 12, scale: 2 }),
  shippingCost: decimal("shipping_cost", { precision: 12, scale: 2 }),
  costTotal: decimal("cost_total", { precision: 12, scale: 2 }),
  profit: decimal("profit", { precision: 12, scale: 2 }),
  orderDate: timestamp("order_date").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// 受注明細テーブル
export const orderItems = pgTable("order_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productName: text("product_name").notNull(),
  sku: text("sku"),
  quantity: integer("quantity").notNull(),
  unitPrice: decimal("unit_price", { precision: 12, scale: 2 }).notNull(),
  totalPrice: decimal("total_price", { precision: 12, scale: 2 }).notNull(),
});

// 出荷情報テーブル
export const shipments = pgTable("shipments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  carrier: text("carrier").notNull(),
  trackingNumber: text("tracking_number").notNull(),
  shippedAt: timestamp("shipped_at").notNull().defaultNow(),
  syncedToExternal: boolean("synced_to_external").notNull().default(false),
  externalFulfillmentId: text("external_fulfillment_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// 同期ログテーブル
export const syncLogs = pgTable("sync_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  storeId: varchar("store_id").references(() => stores.id, { onDelete: "cascade" }),
  action: text("action").notNull(),
  status: text("status").notNull().$type<SyncStatus>(),
  message: text("message"),
  details: jsonb("details"),
  duration: integer("duration"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// プラグインテーブル
export const plugins = pgTable("plugins", {
  id: varchar("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  category: text("category").notNull(),
  monthlyPrice: integer("monthly_price").notNull().default(0),
  isCore: boolean("is_core").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// 組織プラグインテーブル
export const organizationPlugins = pgTable("organization_plugins", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  pluginId: varchar("plugin_id").notNull().references(() => plugins.id, { onDelete: "cascade" }),
  isActive: boolean("is_active").notNull().default(true),
  activatedAt: timestamp("activated_at").notNull().defaultNow(),
  deactivatedAt: timestamp("deactivated_at"),
});

// 商品マスタテーブル
export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").references(() => organizations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  sku: text("sku"),
  janCode: text("jan_code"),
  description: text("description"),
  category: text("category"),
  unitPrice: decimal("unit_price", { precision: 12, scale: 2 }),
  costPrice: decimal("cost_price", { precision: 12, scale: 2 }),
  imageUrl: text("image_url"),
  commitrevProductCode: text("commitrev_product_code"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// 在庫テーブル
export const inventory = pgTable("inventory", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  storeId: varchar("store_id").references(() => stores.id, { onDelete: "set null" }),
  quantity: integer("quantity").notNull().default(0),
  reservedQuantity: integer("reserved_quantity").notNull().default(0),
  lowStockThreshold: integer("low_stock_threshold").default(5),
  lastUpdatedAt: timestamp("last_updated_at").notNull().defaultNow(),
});

// 自動処理ルールテーブル
export const automationRules = pgTable("automation_rules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").references(() => organizations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  triggerType: text("trigger_type").notNull(),
  conditions: jsonb("conditions").notNull(),
  actions: jsonb("actions").notNull(),
  executionCount: integer("execution_count").notNull().default(0),
  lastExecutedAt: timestamp("last_executed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// メールテンプレートテーブル
export const emailTemplates = pgTable("email_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").references(() => organizations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  templateType: text("template_type").notNull(),
  language: text("language").notNull().default("ja"),
  subject: text("subject").notNull(),
  bodyHtml: text("body_html").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  variables: jsonb("variables"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const systemSettings = pgTable("system_settings", {
  key: varchar("key").primaryKey(),
  value: text("value"),
  isEncrypted: boolean("is_encrypted").notNull().default(false),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const subscriptions = pgTable("subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  pluginId: varchar("plugin_id").notNull().references(() => plugins.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("pending"),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  stripeCheckoutSessionId: text("stripe_checkout_session_id"),
  currentPeriodEnd: timestamp("current_period_end"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// SKUマッピングテーブル（モール横断SKU正規化）
export const skuMappings = pgTable("sku_mappings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  storeId: varchar("store_id").references(() => stores.id, { onDelete: "set null" }),
  platform: text("platform").notNull().$type<PlatformType>(),
  externalSku: text("external_sku").notNull(),
  externalProductId: text("external_product_id"),
  externalProductName: text("external_product_name"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// 顧客識別子テーブル（横断的顧客ID統合）
export const customerIdentifiers = pgTable("customer_identifiers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  customerId: varchar("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  identifierType: text("identifier_type").notNull().$type<"email" | "phone" | "external_id" | "address" | "name">(),
  identifierValue: text("identifier_value").notNull(),
  platform: text("platform").$type<PlatformType>(),
  confidence: decimal("confidence", { precision: 3, scale: 2 }).default("1.00"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// 変更履歴テーブル（イベントソーシング型）
export const changeHistory = pgTable("change_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  entityType: text("entity_type").notNull(),
  entityId: varchar("entity_id").notNull(),
  field: text("field").notNull(),
  oldValue: text("old_value"),
  newValue: text("new_value"),
  changedBy: varchar("changed_by"),
  changedAt: timestamp("changed_at").notNull().defaultNow(),
  metadata: jsonb("metadata"),
});

// 日次サマリーテーブル（分析基盤）
export const dailySummaries = pgTable("daily_summaries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  date: timestamp("date").notNull(),
  platform: text("platform").$type<PlatformType>(),
  totalOrders: integer("total_orders").notNull().default(0),
  totalRevenue: decimal("total_revenue", { precision: 14, scale: 2 }).notNull().default("0"),
  totalProfit: decimal("total_profit", { precision: 14, scale: 2 }).default("0"),
  totalCost: decimal("total_cost", { precision: 14, scale: 2 }).default("0"),
  totalPlatformFees: decimal("total_platform_fees", { precision: 14, scale: 2 }).default("0"),
  totalShippingCost: decimal("total_shipping_cost", { precision: 14, scale: 2 }).default("0"),
  avgOrderValue: decimal("avg_order_value", { precision: 14, scale: 2 }).default("0"),
  newCustomers: integer("new_customers").default(0),
  returningCustomers: integer("returning_customers").default(0),
  cancelledOrders: integer("cancelled_orders").default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// 商品別実績テーブル
export const productPerformance = pgTable("product_performance", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  productId: varchar("product_id").references(() => products.id, { onDelete: "set null" }),
  productName: text("product_name").notNull(),
  sku: text("sku"),
  period: text("period").notNull().default("daily"),
  date: timestamp("date").notNull(),
  totalQuantity: integer("total_quantity").notNull().default(0),
  totalRevenue: decimal("total_revenue", { precision: 14, scale: 2 }).notNull().default("0"),
  totalProfit: decimal("total_profit", { precision: 14, scale: 2 }).default("0"),
  totalCost: decimal("total_cost", { precision: 14, scale: 2 }).default("0"),
  orderCount: integer("order_count").notNull().default(0),
  returnCount: integer("return_count").default(0),
  avgSellingPrice: decimal("avg_selling_price", { precision: 14, scale: 2 }).default("0"),
  profitMargin: decimal("profit_margin", { precision: 5, scale: 2 }).default("0"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// 問い合わせ・資料請求テーブル
export const inquiries = pgTable("inquiries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: text("type").notNull().default("inquiry"),
  companyName: text("company_name").notNull(),
  contactName: text("contact_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  message: text("message"),
  status: text("status").notNull().default("unread"),
  repliedAt: timestamp("replied_at"),
  replyCount: integer("reply_count").notNull().default(0),
  source: text("source"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const imapSettings = pgTable("imap_settings", {
  id: serial("id").primaryKey(),
  orgId: varchar("org_id").notNull().unique(),
  enabled: boolean("enabled").notNull().default(false),
  host: text("host").notNull().default(""),
  port: integer("port").notNull().default(993),
  secure: boolean("secure").notNull().default(true),
  username: text("username").notNull().default(""),
  password: text("password").notNull().default(""),
  folder: text("folder").notNull().default("INBOX"),
  pollIntervalMinutes: integer("poll_interval_minutes").notNull().default(5),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const inboundWebhookSources = pgTable("inbound_webhook_sources", {
  id: serial("id").primaryKey(),
  orgId: varchar("org_id").notNull(),
  name: text("name").notNull(),
  enabled: boolean("enabled").notNull().default(true),
  sourceKey: varchar("source_key", { length: 48 }).notNull().unique(),
  nameField: text("name_field").notNull().default("name"),
  emailField: text("email_field").notNull().default("email"),
  companyField: text("company_field"),
  phoneField: text("phone_field"),
  messageField: text("message_field"),
  totalReceived: integer("total_received").notNull().default(0),
  lastReceivedAt: timestamp("last_received_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertImapSettingSchema = createInsertSchema(imapSettings).omit({ id: true, createdAt: true, updatedAt: true, orgId: true });
export const insertInboundWebhookSourceSchema = createInsertSchema(inboundWebhookSources).omit({ id: true, createdAt: true, updatedAt: true, orgId: true, sourceKey: true, totalReceived: true, lastReceivedAt: true });

export type ImapSetting = typeof imapSettings.$inferSelect;
export type InboundWebhookSource = typeof inboundWebhookSources.$inferSelect;

// 無料申し込みテーブル
export const applications = pgTable("applications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyName: text("company_name").notNull(),
  contactName: text("contact_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  platforms: text("platforms").array(),
  monthlyOrderVolume: text("monthly_order_volume"),
  message: text("message"),
  inquiryType: text("inquiry_type").notNull().default("application"),
  status: text("status").notNull().default("applied"),
  meetingNote: text("meeting_note"),
  meetingDate: timestamp("meeting_date"),
  contractedAt: timestamp("contracted_at"),
  rejectedAt: timestamp("rejected_at"),
  rejectedReason: text("rejected_reason"),
  createdUserId: varchar("created_user_id"),
  createdOrgId: varchar("created_org_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// リレーション定義
export const organizationsRelations = relations(organizations, ({ many }) => ({
  members: many(organizationMembers),
  stores: many(stores),
  plugins: many(organizationPlugins),
  subscriptions: many(subscriptions),
}));

export const organizationMembersRelations = relations(organizationMembers, ({ one }) => ({
  organization: one(organizations, {
    fields: [organizationMembers.organizationId],
    references: [organizations.id],
  }),
}));

export const storesRelations = relations(stores, ({ many, one }) => ({
  organization: one(organizations, {
    fields: [stores.organizationId],
    references: [organizations.id],
  }),
  connection: one(connections, {
    fields: [stores.id],
    references: [connections.storeId],
  }),
  orders: many(orders),
  syncLogs: many(syncLogs),
}));

export const connectionsRelations = relations(connections, ({ one }) => ({
  store: one(stores, {
    fields: [connections.storeId],
    references: [stores.id],
  }),
}));

export const customersRelations = relations(customers, ({ many }) => ({
  orders: many(orders),
  identifiers: many(customerIdentifiers),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  store: one(stores, {
    fields: [orders.storeId],
    references: [stores.id],
  }),
  customer: one(customers, {
    fields: [orders.customerId],
    references: [customers.id],
  }),
  items: many(orderItems),
  shipment: one(shipments, {
    fields: [orders.id],
    references: [shipments.orderId],
  }),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
}));

export const shipmentsRelations = relations(shipments, ({ one }) => ({
  order: one(orders, {
    fields: [shipments.orderId],
    references: [orders.id],
  }),
}));

export const syncLogsRelations = relations(syncLogs, ({ one }) => ({
  store: one(stores, {
    fields: [syncLogs.storeId],
    references: [stores.id],
  }),
}));

export const pluginsRelations = relations(plugins, ({ many }) => ({
  organizationPlugins: many(organizationPlugins),
}));

export const organizationPluginsRelations = relations(organizationPlugins, ({ one }) => ({
  organization: one(organizations, {
    fields: [organizationPlugins.organizationId],
    references: [organizations.id],
  }),
  plugin: one(plugins, {
    fields: [organizationPlugins.pluginId],
    references: [plugins.id],
  }),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [products.organizationId],
    references: [organizations.id],
  }),
  inventory: many(inventory),
  skuMappings: many(skuMappings),
}));

export const inventoryRelations = relations(inventory, ({ one }) => ({
  product: one(products, {
    fields: [inventory.productId],
    references: [products.id],
  }),
  store: one(stores, {
    fields: [inventory.storeId],
    references: [stores.id],
  }),
}));

export const automationRulesRelations = relations(automationRules, ({ one }) => ({
  organization: one(organizations, {
    fields: [automationRules.organizationId],
    references: [organizations.id],
  }),
}));

export const emailTemplatesRelations = relations(emailTemplates, ({ one }) => ({
  organization: one(organizations, {
    fields: [emailTemplates.organizationId],
    references: [organizations.id],
  }),
}));

export const subscriptionsRelations = relations(subscriptions, ({ one }) => ({
  organization: one(organizations, {
    fields: [subscriptions.organizationId],
    references: [organizations.id],
  }),
  plugin: one(plugins, {
    fields: [subscriptions.pluginId],
    references: [plugins.id],
  }),
}));

export const skuMappingsRelations = relations(skuMappings, ({ one }) => ({
  product: one(products, {
    fields: [skuMappings.productId],
    references: [products.id],
  }),
  store: one(stores, {
    fields: [skuMappings.storeId],
    references: [stores.id],
  }),
}));

export const customerIdentifiersRelations = relations(customerIdentifiers, ({ one }) => ({
  customer: one(customers, {
    fields: [customerIdentifiers.customerId],
    references: [customers.id],
  }),
}));

// 利用量カウンターテーブル
export const usageCounters = pgTable("usage_counters", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  currentSkuCount: integer("current_sku_count").notNull().default(0),
  currentMallCount: integer("current_mall_count").notNull().default(0),
  csvExportCount: integer("csv_export_count").notNull().default(0),
  csvExportResetAt: timestamp("csv_export_reset_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// 課金イベントテーブル（アップセルトリガー記録）
export const billingEvents = pgTable("billing_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  triggerType: text("trigger_type").notNull().$type<"csv_limit" | "sku_limit" | "mall_limit" | "history_limit" | "feature_lock" | "plan_upgrade" | "plan_downgrade">(),
  triggerDetail: text("trigger_detail"),
  convertedFlag: boolean("converted_flag").notNull().default(false),
  triggeredAt: timestamp("triggered_at").notNull().defaultNow(),
});

// Insert Schemas for plan management
export const insertUsageCounterSchema = createInsertSchema(usageCounters).omit({ id: true, updatedAt: true });
export const insertBillingEventSchema = createInsertSchema(billingEvents).omit({ id: true, triggeredAt: true });

// Types for plan management
export type UsageCounter = typeof usageCounters.$inferSelect;
export type InsertUsageCounter = z.infer<typeof insertUsageCounterSchema>;
export type BillingEvent = typeof billingEvents.$inferSelect;
export type InsertBillingEvent = z.infer<typeof insertBillingEventSchema>;

// Insert Schemas
export const insertCustomerSchema = createInsertSchema(customers).omit({ id: true, createdAt: true, updatedAt: true });
export const insertOrganizationSchema = createInsertSchema(organizations).omit({ id: true, createdAt: true, updatedAt: true });
export const insertOrganizationMemberSchema = createInsertSchema(organizationMembers).omit({ id: true, createdAt: true });
export const insertStoreSchema = createInsertSchema(stores).omit({ id: true, createdAt: true });
export const insertConnectionSchema = createInsertSchema(connections).omit({ id: true, createdAt: true, updatedAt: true });
export const insertOrderSchema = createInsertSchema(orders).omit({ id: true, createdAt: true, updatedAt: true });
export const insertOrderItemSchema = createInsertSchema(orderItems).omit({ id: true });
export const insertShipmentSchema = createInsertSchema(shipments).omit({ id: true, createdAt: true });
export const insertSyncLogSchema = createInsertSchema(syncLogs).omit({ id: true, createdAt: true });
export const insertPluginSchema = createInsertSchema(plugins).omit({ createdAt: true });
export const insertOrganizationPluginSchema = createInsertSchema(organizationPlugins).omit({ id: true });
export const insertProductSchema = createInsertSchema(products).omit({ id: true, createdAt: true, updatedAt: true });
export const insertInventorySchema = createInsertSchema(inventory).omit({ id: true });
export const insertAutomationRuleSchema = createInsertSchema(automationRules).omit({ id: true, createdAt: true, updatedAt: true, executionCount: true, lastExecutedAt: true });
export const insertEmailTemplateSchema = createInsertSchema(emailTemplates).omit({ id: true, createdAt: true, updatedAt: true });
export const insertSystemSettingSchema = createInsertSchema(systemSettings);
export const insertSubscriptionSchema = createInsertSchema(subscriptions).omit({ id: true, createdAt: true, updatedAt: true });
export const insertInquirySchema = createInsertSchema(inquiries).omit({ id: true, createdAt: true, status: true });
export const insertApplicationSchema = createInsertSchema(applications).omit({ id: true, createdAt: true, updatedAt: true, status: true, meetingNote: true, meetingDate: true, contractedAt: true, rejectedAt: true, rejectedReason: true, createdUserId: true, createdOrgId: true });
export const insertDailySummarySchema = createInsertSchema(dailySummaries).omit({ id: true, createdAt: true });
export const insertProductPerformanceSchema = createInsertSchema(productPerformance).omit({ id: true, createdAt: true });
export const insertSkuMappingSchema = createInsertSchema(skuMappings).omit({ id: true, createdAt: true, updatedAt: true });
export const insertCustomerIdentifierSchema = createInsertSchema(customerIdentifiers).omit({ id: true, createdAt: true });
export const insertChangeHistorySchema = createInsertSchema(changeHistory).omit({ id: true, changedAt: true });

// Types
export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;

export type Organization = typeof organizations.$inferSelect;
export type InsertOrganization = z.infer<typeof insertOrganizationSchema>;

export type OrganizationMember = typeof organizationMembers.$inferSelect;
export type InsertOrganizationMember = z.infer<typeof insertOrganizationMemberSchema>;

export type Store = typeof stores.$inferSelect;
export type InsertStore = z.infer<typeof insertStoreSchema>;

export type Connection = typeof connections.$inferSelect;
export type InsertConnection = z.infer<typeof insertConnectionSchema>;

export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;

export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;

export type Shipment = typeof shipments.$inferSelect;
export type InsertShipment = z.infer<typeof insertShipmentSchema>;

export type SyncLog = typeof syncLogs.$inferSelect;
export type InsertSyncLog = z.infer<typeof insertSyncLogSchema>;

export type Plugin = typeof plugins.$inferSelect;
export type InsertPlugin = z.infer<typeof insertPluginSchema>;
export type OrganizationPlugin = typeof organizationPlugins.$inferSelect;
export type InsertOrganizationPlugin = z.infer<typeof insertOrganizationPluginSchema>;

export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Inventory = typeof inventory.$inferSelect;
export type InsertInventory = z.infer<typeof insertInventorySchema>;

export type AutomationRule = typeof automationRules.$inferSelect;
export type InsertAutomationRule = z.infer<typeof insertAutomationRuleSchema>;

export type EmailTemplate = typeof emailTemplates.$inferSelect;
export type InsertEmailTemplate = z.infer<typeof insertEmailTemplateSchema>;

export type ProductWithInventory = Product & {
  inventory: (Inventory & { store?: Store | null })[];
  totalStock: number;
  totalReserved: number;
  availableStock: number;
};

export type SystemSetting = typeof systemSettings.$inferSelect;
export type InsertSystemSetting = z.infer<typeof insertSystemSettingSchema>;

export type Subscription = typeof subscriptions.$inferSelect;
export type InsertSubscription = z.infer<typeof insertSubscriptionSchema>;

export type Inquiry = typeof inquiries.$inferSelect;
export type InsertInquiry = z.infer<typeof insertInquirySchema>;

export type Application = typeof applications.$inferSelect;
export type InsertApplication = z.infer<typeof insertApplicationSchema>;

export type SkuMapping = typeof skuMappings.$inferSelect;
export type InsertSkuMapping = z.infer<typeof insertSkuMappingSchema>;

export type CustomerIdentifier = typeof customerIdentifiers.$inferSelect;
export type InsertCustomerIdentifier = z.infer<typeof insertCustomerIdentifierSchema>;

export type ChangeHistory = typeof changeHistory.$inferSelect;
export type InsertChangeHistory = z.infer<typeof insertChangeHistorySchema>;

export type DailySummary = typeof dailySummaries.$inferSelect;
export type InsertDailySummary = z.infer<typeof insertDailySummarySchema>;

export type ProductPerformance = typeof productPerformance.$inferSelect;
export type InsertProductPerformance = z.infer<typeof insertProductPerformanceSchema>;

export type InventorySnapshot = typeof inventorySnapshots.$inferSelect;
export type InsertInventorySnapshot = z.infer<typeof insertInventorySnapshotSchema>;

export type InventoryStockout = typeof inventoryStockouts.$inferSelect;
export type InsertInventoryStockout = z.infer<typeof insertInventoryStockoutSchema>;

export type WebhookSubscription = typeof webhookSubscriptions.$inferSelect;
export type InsertWebhookSubscription = z.infer<typeof insertWebhookSubscriptionSchema>;

export type WebhookDelivery = typeof webhookDeliveries.$inferSelect;
export type InsertWebhookDelivery = z.infer<typeof insertWebhookDeliverySchema>;

export type DependencyMetric = typeof dependencyMetrics.$inferSelect;
export type InsertDependencyMetric = z.infer<typeof insertDependencyMetricsSchema>;

export type Alert = typeof alerts.$inferSelect;
export type InsertAlert = z.infer<typeof insertAlertSchema>;

export type PluginWithStatus = Plugin & {
  isEnabled?: boolean;
  activatedAt?: Date | null;
  subscriptionStatus?: string | null;
  stripeSubscriptionId?: string | null;
};

// APIキーテーブル
export const apiKeys = pgTable("api_keys", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  keyPrefix: varchar("key_prefix", { length: 8 }).notNull(),
  keyHash: text("key_hash").notNull(),
  permissions: jsonb("permissions").notNull().$type<string[]>().default(["read:orders", "read:customers", "read:products", "read:analytics"]),
  rateLimitPerMinute: integer("rate_limit_per_minute").notNull().default(60),
  rateLimitPerDay: integer("rate_limit_per_day").notNull().default(10000),
  isActive: boolean("is_active").notNull().default(true),
  expiresAt: timestamp("expires_at"),
  lastUsedAt: timestamp("last_used_at"),
  totalRequests: integer("total_requests").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertApiKeySchema = createInsertSchema(apiKeys).omit({
  id: true,
  createdAt: true,
  lastUsedAt: true,
  totalRequests: true,
});

export type ApiKey = typeof apiKeys.$inferSelect;
export type InsertApiKey = z.infer<typeof insertApiKeySchema>;

// APIキー使用ログテーブル
export const apiKeyUsage = pgTable("api_key_usage", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  apiKeyId: varchar("api_key_id").notNull().references(() => apiKeys.id, { onDelete: "cascade" }),
  endpoint: text("endpoint").notNull(),
  method: varchar("method", { length: 10 }).notNull(),
  statusCode: integer("status_code").notNull(),
  responseTimeMs: integer("response_time_ms"),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

export type ApiKeyUsage = typeof apiKeyUsage.$inferSelect;

// 在庫スナップショット
export const inventorySnapshots = pgTable("inventory_snapshots", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  productId: varchar("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  storeId: varchar("store_id").references(() => stores.id, { onDelete: "set null" }),
  date: timestamp("date").notNull(),
  quantity: integer("quantity").notNull().default(0),
  reservedQuantity: integer("reserved_quantity").notNull().default(0),
  availableQuantity: integer("available_quantity").notNull().default(0),
  turnoverRate: decimal("turnover_rate", { precision: 8, scale: 4 }),
  sellThroughRate: decimal("sell_through_rate", { precision: 8, scale: 4 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// 欠品記録
export const inventoryStockouts = pgTable("inventory_stockouts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  productId: varchar("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  storeId: varchar("store_id").references(() => stores.id, { onDelete: "set null" }),
  startedAt: timestamp("started_at").notNull(),
  endedAt: timestamp("ended_at"),
  durationDays: integer("duration_days"),
});

// Webhookサブスクリプション
export const webhookSubscriptions = pgTable("webhook_subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  targetUrl: text("target_url").notNull(),
  secret: text("secret").notNull(),
  events: jsonb("events").notNull().$type<string[]>(),
  isActive: boolean("is_active").notNull().default(true),
  lastDeliveredAt: timestamp("last_delivered_at"),
  failureCount: integer("failure_count").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Webhook配信ログ
export const webhookDeliveries = pgTable("webhook_deliveries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  subscriptionId: varchar("subscription_id").notNull().references(() => webhookSubscriptions.id, { onDelete: "cascade" }),
  event: text("event").notNull(),
  payload: jsonb("payload").notNull(),
  statusCode: integer("status_code"),
  responseBody: text("response_body"),
  attemptCount: integer("attempt_count").notNull().default(1),
  status: text("status").notNull().default("pending").$type<"pending" | "success" | "failed">(),
  nextRetryAt: timestamp("next_retry_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// 依存度メトリクス
export const dependencyMetrics = pgTable("dependency_metrics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  mallDependencyRatio: decimal("mall_dependency_ratio", { precision: 8, scale: 4 }),
  topMallPlatform: text("top_mall_platform"),
  skuConcentrationRatio: decimal("sku_concentration_ratio", { precision: 8, scale: 4 }),
  customerDependencyRatio: decimal("customer_dependency_ratio", { precision: 8, scale: 4 }),
  profitConcentrationIndex: decimal("profit_concentration_index", { precision: 8, scale: 4 }),
  topProfitPlatform: text("top_profit_platform"),
  hhi: decimal("hhi", { precision: 10, scale: 2 }),
  details: jsonb("details"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// アラート
export const alertSeverities = ["info", "warning", "critical"] as const;
export type AlertSeverity = typeof alertSeverities[number];

export const alertStatuses = ["active", "acknowledged", "resolved"] as const;
export type AlertStatus = typeof alertStatuses[number];

export const alerts = pgTable("alerts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  severity: text("severity").notNull().$type<AlertSeverity>().default("warning"),
  status: text("status").notNull().$type<AlertStatus>().default("active"),
  title: text("title").notNull(),
  description: text("description"),
  metrics: jsonb("metrics"),
  entityType: text("entity_type"),
  entityId: varchar("entity_id"),
  platform: text("platform"),
  priorityScore: integer("priority_score").notNull().default(50),
  acknowledgedAt: timestamp("acknowledged_at"),
  acknowledgedBy: varchar("acknowledged_by"),
  resolvedAt: timestamp("resolved_at"),
  resolvedBy: varchar("resolved_by"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ===== v2.2 判断エンジン テーブル =====

// 在庫需要異常検知 - 日次在庫・販売データ
export const dailyInventoryData = pgTable("daily_inventory_data", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  productId: varchar("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  storeId: varchar("store_id").references(() => stores.id, { onDelete: "set null" }),
  date: timestamp("date").notNull(),
  quantitySold: integer("quantity_sold").notNull().default(0),
  quantityInStock: integer("quantity_in_stock").notNull().default(0),
  isInStock: boolean("is_in_stock").notNull().default(true),
  dayOfWeek: integer("day_of_week").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// MADキャッシュ - 事前計算済みMAD値
export const madCache = pgTable("mad_cache", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  productId: varchar("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  storeId: varchar("store_id").references(() => stores.id, { onDelete: "set null" }),
  metricType: text("metric_type").notNull(),
  date: timestamp("date").notNull(),
  madValue: decimal("mad_value", { precision: 12, scale: 6 }).notNull(),
  medianValue: decimal("median_value", { precision: 12, scale: 6 }).notNull(),
  sampleSize: integer("sample_size").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// エンジン設定 - テナント別パラメータ
export const engineConfig = pgTable("engine_config", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  paramKey: text("param_key").notNull(),
  paramValue: text("param_value").notNull(),
  description: text("description"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// INSIGHT結果
export const insightSeverities = ["info", "warning", "critical"] as const;
export type InsightSeverity = typeof insightSeverities[number];

export const insightStatuses = ["active", "acknowledged", "resolved", "suppressed"] as const;
export type InsightStatus = typeof insightStatuses[number];

export const insights = pgTable("insights", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  productId: varchar("product_id").references(() => products.id, { onDelete: "cascade" }),
  storeId: varchar("store_id").references(() => stores.id, { onDelete: "set null" }),
  ruleType: text("rule_type").notNull(),
  severity: text("severity").notNull().$type<InsightSeverity>().default("warning"),
  status: text("status").notNull().$type<InsightStatus>().default("active"),
  title: text("title").notNull(),
  description: text("description"),
  confidence: integer("confidence").notNull().default(100),
  robustZ: decimal("robust_z", { precision: 10, scale: 4 }),
  baselineAvg: decimal("baseline_avg", { precision: 12, scale: 4 }),
  currentValue: decimal("current_value", { precision: 12, scale: 4 }),
  evidence: jsonb("evidence"),
  metrics: jsonb("metrics"),
  acknowledgedAt: timestamp("acknowledged_at"),
  acknowledgedBy: varchar("acknowledged_by"),
  resolvedAt: timestamp("resolved_at"),
  resolvedBy: varchar("resolved_by"),
  suppressedUntil: timestamp("suppressed_until"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ===== サポートチケットシステム =====

export const ticketStatuses = ["open", "in_progress", "waiting_customer", "resolved", "closed"] as const;
export type TicketStatus = typeof ticketStatuses[number];

export const ticketPriorities = ["low", "normal", "high", "urgent"] as const;
export type TicketPriority = typeof ticketPriorities[number];

export const ticketCategories = ["general", "ec_integration", "analytics", "billing", "bug_report", "feature_request"] as const;
export type TicketCategory = typeof ticketCategories[number];

export const supportTickets = pgTable("support_tickets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  status: text("status").notNull().$type<TicketStatus>().default("open"),
  priority: text("priority").notNull().$type<TicketPriority>().default("normal"),
  category: text("category").notNull().$type<TicketCategory>().default("general"),
  relatedAlertId: varchar("related_alert_id"),
  relatedInsightId: varchar("related_insight_id"),
  assignedTo: varchar("assigned_to"),
  resolvedAt: timestamp("resolved_at"),
  closedAt: timestamp("closed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const ticketReplies = pgTable("ticket_replies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ticketId: varchar("ticket_id").notNull().references(() => supportTickets.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  message: text("message").notNull(),
  isStaffReply: boolean("is_staff_reply").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const ticketCredits = pgTable("ticket_credits", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  totalCredits: integer("total_credits").notNull().default(0),
  usedCredits: integer("used_credits").notNull().default(0),
  freeMonthlyCredits: integer("free_monthly_credits").notNull().default(3),
  lastResetAt: timestamp("last_reset_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Insert Schemas for support tickets
export const insertSupportTicketSchema = createInsertSchema(supportTickets).omit({ id: true, createdAt: true, updatedAt: true, status: true, resolvedAt: true, closedAt: true, assignedTo: true });
export const insertTicketReplySchema = createInsertSchema(ticketReplies).omit({ id: true, createdAt: true });
export const insertTicketCreditSchema = createInsertSchema(ticketCredits).omit({ id: true, lastResetAt: true, updatedAt: true });

// Support Ticket Types
export type SupportTicket = typeof supportTickets.$inferSelect;
export type InsertSupportTicket = z.infer<typeof insertSupportTicketSchema>;
export type TicketReply = typeof ticketReplies.$inferSelect;
export type InsertTicketReply = z.infer<typeof insertTicketReplySchema>;
export type TicketCredit = typeof ticketCredits.$inferSelect;
export type InsertTicketCredit = z.infer<typeof insertTicketCreditSchema>;

export type SupportTicketWithReplies = SupportTicket & {
  replies: TicketReply[];
  replyCount: number;
};

// Insert Schemas for new OS tables
export const insertInventorySnapshotSchema = createInsertSchema(inventorySnapshots).omit({ id: true, createdAt: true });
export const insertInventoryStockoutSchema = createInsertSchema(inventoryStockouts).omit({ id: true });
export const insertWebhookSubscriptionSchema = createInsertSchema(webhookSubscriptions).omit({ id: true, createdAt: true, updatedAt: true, lastDeliveredAt: true, failureCount: true });
export const insertWebhookDeliverySchema = createInsertSchema(webhookDeliveries).omit({ id: true, createdAt: true });
export const insertDependencyMetricsSchema = createInsertSchema(dependencyMetrics).omit({ id: true, createdAt: true });
export const insertAlertSchema = createInsertSchema(alerts).omit({ id: true, createdAt: true, acknowledgedAt: true, acknowledgedBy: true, resolvedAt: true, resolvedBy: true });

// v2.2 Insert Schemas
export const insertDailyInventoryDataSchema = createInsertSchema(dailyInventoryData).omit({ id: true, createdAt: true });
export const insertMadCacheSchema = createInsertSchema(madCache).omit({ id: true, createdAt: true });
export const insertEngineConfigSchema = createInsertSchema(engineConfig).omit({ id: true, updatedAt: true });
export const insertInsightSchema = createInsertSchema(insights).omit({ id: true, createdAt: true, acknowledgedAt: true, acknowledgedBy: true, resolvedAt: true, resolvedBy: true, suppressedUntil: true });

// v2.2 Types
export type DailyInventoryData = typeof dailyInventoryData.$inferSelect;
export type InsertDailyInventoryData = z.infer<typeof insertDailyInventoryDataSchema>;
export type MadCache = typeof madCache.$inferSelect;
export type InsertMadCache = z.infer<typeof insertMadCacheSchema>;
export type EngineConfig = typeof engineConfig.$inferSelect;
export type InsertEngineConfig = z.infer<typeof insertEngineConfigSchema>;
export type Insight = typeof insights.$inferSelect;
export type InsertInsight = z.infer<typeof insertInsightSchema>;

// Support Menus (admin-managed support products)
export const supportMenus = pgTable("support_menus", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description").notNull(),
  creditAmount: integer("credit_amount").notNull(),
  price: integer("price").notNull(),
  currency: text("currency").notNull().default("jpy"),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Support Purchases (purchase history)
export const supportPurchases = pgTable("support_purchases", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  menuId: varchar("menu_id").notNull().references(() => supportMenus.id),
  creditAmount: integer("credit_amount").notNull(),
  price: integer("price").notNull(),
  currency: text("currency").notNull().default("jpy"),
  status: text("status").notNull().$type<"pending" | "completed" | "failed" | "refunded">().default("pending"),
  stripeCheckoutSessionId: text("stripe_checkout_session_id"),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Insert Schemas for support menus
export const insertSupportMenuSchema = createInsertSchema(supportMenus).omit({ id: true, createdAt: true, updatedAt: true });
export const insertSupportPurchaseSchema = createInsertSchema(supportPurchases).omit({ id: true, createdAt: true, status: true, stripeCheckoutSessionId: true, stripePaymentIntentId: true });

// Support Menu Types
export type SupportMenu = typeof supportMenus.$inferSelect;
export type InsertSupportMenu = z.infer<typeof insertSupportMenuSchema>;
export type SupportPurchase = typeof supportPurchases.$inferSelect;
export type InsertSupportPurchase = z.infer<typeof insertSupportPurchaseSchema>;

// ===== OS基盤テーブル（Phase 1） =====

export const periodTypes = ["daily", "monthly"] as const;
export type PeriodType = typeof periodTypes[number];

export const osProfitSummaries = pgTable("os_profit_summaries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  periodType: text("period_type").notNull().$type<PeriodType>().default("daily"),
  periodDate: timestamp("period_date").notNull(),
  platform: text("platform").$type<PlatformType | null>(),
  totalRevenue: decimal("total_revenue", { precision: 14, scale: 2 }).notNull().default("0"),
  totalProfit: decimal("total_profit", { precision: 14, scale: 2 }).notNull().default("0"),
  totalCost: decimal("total_cost", { precision: 14, scale: 2 }).notNull().default("0"),
  platformFees: decimal("platform_fees", { precision: 14, scale: 2 }).notNull().default("0"),
  shippingCost: decimal("shipping_cost", { precision: 14, scale: 2 }).notNull().default("0"),
  orderCount: integer("order_count").notNull().default(0),
  profitMargin: decimal("profit_margin", { precision: 8, scale: 4 }).default("0"),
  isFinalized: boolean("is_finalized").notNull().default(false),
  calculatedAt: timestamp("calculated_at").notNull().defaultNow(),
});

export const insertOsProfitSummarySchema = createInsertSchema(osProfitSummaries).omit({ id: true, calculatedAt: true });

export type OsProfitSummary = typeof osProfitSummaries.$inferSelect;
export type InsertOsProfitSummary = z.infer<typeof insertOsProfitSummarySchema>;

// ===== OS Job管理テーブル（Phase 5 P3） =====

export const osJobStatuses = ["pending", "running", "completed", "failed"] as const;
export type OsJobStatus = typeof osJobStatuses[number];

export const osJobTypes = ["decision_engine", "insight_engine", "dependency_analysis", "profit_aggregation", "inventory_collection"] as const;
export type OsJobType = typeof osJobTypes[number];

export const osJobRuns = pgTable("os_job_runs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  jobType: text("job_type").notNull().$type<OsJobType>(),
  status: text("status").notNull().$type<OsJobStatus>().default("pending"),
  idempotencyKey: varchar("idempotency_key", { length: 255 }).notNull(),
  result: jsonb("result"),
  errorMessage: text("error_message"),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertOsJobRunSchema = createInsertSchema(osJobRuns).omit({ id: true, createdAt: true, startedAt: true, completedAt: true });

export type OsJobRun = typeof osJobRuns.$inferSelect;
export type InsertOsJobRun = z.infer<typeof insertOsJobRunSchema>;

// ===== OS統合参照レイヤー（Phase 5 P5） =====

export const osOpportunityEventStatuses = ["open", "acknowledged", "resolved", "dismissed"] as const;
export type OsOpportunityEventStatus = typeof osOpportunityEventStatuses[number];

export const osOpportunitySourceEngines = ["v1", "v2", "dependency", "custom"] as const;
export type OsOpportunitySourceEngine = typeof osOpportunitySourceEngines[number];

export const osOpportunityEvents = pgTable("os_opportunity_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  sourceEngine: text("source_engine").notNull().$type<OsOpportunitySourceEngine>(),
  sourceAlertId: varchar("source_alert_id").references(() => alerts.id, { onDelete: "set null" }),
  sourceInsightId: varchar("source_insight_id").references(() => insights.id, { onDelete: "set null" }),
  eventType: text("event_type").notNull(),
  severity: text("severity").notNull().default("warning"),
  title: text("title").notNull(),
  description: text("description"),
  estimatedImpact: jsonb("estimated_impact"),
  recommendedActions: jsonb("recommended_actions"),
  status: text("status").notNull().$type<OsOpportunityEventStatus>().default("open"),
  notifiedAt: timestamp("notified_at"),
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertOsOpportunityEventSchema = createInsertSchema(osOpportunityEvents).omit({ id: true, createdAt: true, notifiedAt: true, resolvedAt: true });

export type OsOpportunityEvent = typeof osOpportunityEvents.$inferSelect;
export type InsertOsOpportunityEvent = z.infer<typeof insertOsOpportunityEventSchema>;

// ===== EC判断OS テーブル =====

// 機会損失算出結果
export const osOpportunityLosses = pgTable("os_opportunity_losses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  calculatedDate: timestamp("calculated_date").notNull(),
  inventoryHoldingLoss: decimal("inventory_holding_loss", { precision: 14, scale: 2 }).notNull().default("0"),
  unprofitableSkuLoss: decimal("unprofitable_sku_loss", { precision: 14, scale: 2 }).notNull().default("0"),
  adWasteLoss: decimal("ad_waste_loss", { precision: 14, scale: 2 }).notNull().default("0"),
  dependencyRiskLoss: decimal("dependency_risk_loss", { precision: 14, scale: 2 }).notNull().default("0"),
  totalLoss: decimal("total_loss", { precision: 14, scale: 2 }).notNull().default("0"),
  details: jsonb("details").$type<{
    inventoryItems?: { productName: string; sku: string | null; holdingCost: number; daysHeld: number; stockValue: number }[];
    unprofitableSkus?: { productName: string; sku: string | null; revenue: number; cost: number; adCost: number; loss: number }[];
    adWasteItems?: { campaignName: string; platform: string; adCost: number; contributionProfit: number; waste: number }[];
    dependencyRisk?: { platform: string; dependencyRatio: number; estimatedRiskLoss: number }[];
  }>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertOsOpportunityLossSchema = createInsertSchema(osOpportunityLosses).omit({ id: true, createdAt: true });
export type OsOpportunityLoss = typeof osOpportunityLosses.$inferSelect;
export type InsertOsOpportunityLoss = z.infer<typeof insertOsOpportunityLossSchema>;

// キャッシュ健全度スコア
export const osCashHealthScores = pgTable("os_cash_health_scores", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  calculatedDate: timestamp("calculated_date").notNull(),
  overallScore: integer("overall_score").notNull().default(0),
  inventoryTiedUpDays: decimal("inventory_tied_up_days", { precision: 8, scale: 2 }).notNull().default("0"),
  inventoryTiedUpScore: integer("inventory_tied_up_score").notNull().default(0),
  grossProfitCashEstimate: decimal("gross_profit_cash_estimate", { precision: 14, scale: 2 }).notNull().default("0"),
  grossProfitScore: integer("gross_profit_score").notNull().default(0),
  adPrepaymentImpact: decimal("ad_prepayment_impact", { precision: 14, scale: 2 }).notNull().default("0"),
  adPrepaymentScore: integer("ad_prepayment_score").notNull().default(0),
  details: jsonb("details").$type<{
    inventoryValue?: number;
    monthlyRevenue?: number;
    monthlyProfit?: number;
    monthlyAdCost?: number;
    cashFlowEstimate?: number;
  }>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertOsCashHealthScoreSchema = createInsertSchema(osCashHealthScores).omit({ id: true, createdAt: true });
export type OsCashHealthScore = typeof osCashHealthScores.$inferSelect;
export type InsertOsCashHealthScore = z.infer<typeof insertOsCashHealthScoreSchema>;

// 判断アクション（実行管理）
export const osDecisionActionStatuses = ["pending", "executed", "measured", "cancelled"] as const;
export type OsDecisionActionStatus = typeof osDecisionActionStatuses[number];

export const osDecisionActionTypes = ["sku_stop", "customer_unprofitable", "ad_stop", "mall_dependency"] as const;
export type OsDecisionActionType = typeof osDecisionActionTypes[number];

export const osDecisionRecommendationLevels = ["strong", "moderate", "watch"] as const;
export type OsDecisionRecommendationLevel = typeof osDecisionRecommendationLevels[number];

export const osDecisionActions = pgTable("os_decision_actions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  actionType: text("action_type").notNull().$type<OsDecisionActionType>(),
  targetName: text("target_name").notNull(),
  targetId: varchar("target_id"),
  recommendation: text("recommendation").notNull().$type<OsDecisionRecommendationLevel>(),
  confidenceScore: integer("confidence_score").notNull().default(0),
  estimatedImprovement: decimal("estimated_improvement", { precision: 14, scale: 2 }).notNull().default("0"),
  status: text("status").notNull().$type<OsDecisionActionStatus>().default("pending"),
  executedAt: timestamp("executed_at"),
  executedBy: varchar("executed_by"),
  measurementDueAt: timestamp("measurement_due_at"),
  beforeMetrics: jsonb("before_metrics").$type<{
    revenue?: number;
    profit?: number;
    cost?: number;
    adCost?: number;
    margin?: number;
  }>(),
  afterMetrics: jsonb("after_metrics").$type<{
    revenue?: number;
    profit?: number;
    cost?: number;
    adCost?: number;
    margin?: number;
  }>(),
  accuracyScore: integer("accuracy_score"),
  details: jsonb("details").$type<{
    reason?: string;
    currentMetrics?: Record<string, number>;
    improvementBreakdown?: Record<string, number>;
  }>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertOsDecisionActionSchema = createInsertSchema(osDecisionActions).omit({ id: true, createdAt: true, updatedAt: true, executedAt: true, measurementDueAt: true, afterMetrics: true, accuracyScore: true });
export type OsDecisionAction = typeof osDecisionActions.$inferSelect;
export type InsertOsDecisionAction = z.infer<typeof insertOsDecisionActionSchema>;

// 悪化トレンド検知結果
export const osTrendDetections = pgTable("os_trend_detections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  metricType: text("metric_type").notNull(),
  currentValue: decimal("current_value", { precision: 14, scale: 4 }).notNull(),
  previousValue: decimal("previous_value", { precision: 14, scale: 4 }).notNull(),
  changeRate: decimal("change_rate", { precision: 8, scale: 4 }).notNull(),
  trendDirection: text("trend_direction").notNull().$type<"improving" | "stable" | "declining" | "critical">(),
  periodDays: integer("period_days").notNull().default(30),
  details: jsonb("details").$type<{
    dataPoints?: { date: string; value: number }[];
    regressionSlope?: number;
    description?: string;
  }>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertOsTrendDetectionSchema = createInsertSchema(osTrendDetections).omit({ id: true, createdAt: true });
export type OsTrendDetection = typeof osTrendDetections.$inferSelect;
export type InsertOsTrendDetection = z.infer<typeof insertOsTrendDetectionSchema>;

// 優先順位ランキング
export const osPriorityRankings = pgTable("os_priority_rankings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  calculatedDate: timestamp("calculated_date").notNull(),
  rankings: jsonb("rankings").notNull().$type<{
    rank: number;
    title: string;
    type: string;
    impactScore: number;
    urgencyScore: number;
    cashImpactScore: number;
    priorityScore: number;
    estimatedImprovement: number;
    description: string;
    actionType?: string;
    targetId?: string;
  }[]>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertOsPriorityRankingSchema = createInsertSchema(osPriorityRankings).omit({ id: true, createdAt: true });
export type OsPriorityRanking = typeof osPriorityRankings.$inferSelect;
export type InsertOsPriorityRanking = z.infer<typeof insertOsPriorityRankingSchema>;

export const osDecisionLogEventTypes = [
  "issue_viewed",
  "action_viewed",
  "action_clicked",
  "feedback_good",
  "feedback_bad",
  "upgrade_clicked",
  "pdf_generated",
] as const;

export const osDecisionLogEvents = pgTable("os_decision_log_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull(),
  eventType: text("event_type").notNull().$type<typeof osDecisionLogEventTypes[number]>(),
  targetType: text("target_type"),
  targetId: text("target_id"),
  metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertOsDecisionLogEventSchema = createInsertSchema(osDecisionLogEvents).omit({ id: true, createdAt: true });
export type OsDecisionLogEvent = typeof osDecisionLogEvents.$inferSelect;
export type InsertOsDecisionLogEvent = z.infer<typeof insertOsDecisionLogEventSchema>;

// 広告費テーブル（Standard+プラン機能）
export const adCosts = pgTable("ad_costs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  platform: text("platform").$type<PlatformType>(),
  campaignName: text("campaign_name").notNull(),
  costAmount: decimal("cost_amount", { precision: 14, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("JPY"),
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  note: text("note"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const adCostsRelations = relations(adCosts, ({ one }) => ({
  organization: one(organizations, {
    fields: [adCosts.organizationId],
    references: [organizations.id],
  }),
}));

export const insertAdCostSchema = createInsertSchema(adCosts).omit({ id: true, createdAt: true, updatedAt: true });
export type AdCost = typeof adCosts.$inferSelect;
export type InsertAdCost = z.infer<typeof insertAdCostSchema>;

// 月次レポートテーブル（Proプラン機能）
export const monthlyReports = pgTable("monthly_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  year: integer("year").notNull(),
  month: integer("month").notNull(),
  totalRevenue: decimal("total_revenue", { precision: 14, scale: 2 }).notNull().default("0"),
  totalProfit: decimal("total_profit", { precision: 14, scale: 2 }).notNull().default("0"),
  totalCost: decimal("total_cost", { precision: 14, scale: 2 }).notNull().default("0"),
  totalOrders: integer("total_orders").notNull().default(0),
  totalPlatformFees: decimal("total_platform_fees", { precision: 14, scale: 2 }).notNull().default("0"),
  totalShippingCost: decimal("total_shipping_cost", { precision: 14, scale: 2 }).notNull().default("0"),
  totalAdCost: decimal("total_ad_cost", { precision: 14, scale: 2 }).notNull().default("0"),
  avgOrderValue: decimal("avg_order_value", { precision: 14, scale: 2 }).default("0"),
  profitMargin: decimal("profit_margin", { precision: 8, scale: 4 }).default("0"),
  platformBreakdown: jsonb("platform_breakdown").$type<{ platform: string; revenue: number; profit: number; orders: number; adCost: number }[]>(),
  topProducts: jsonb("top_products").$type<{ productName: string; revenue: number; quantity: number }[]>(),
  previousMonthComparison: jsonb("previous_month_comparison").$type<{ revenueChange: number; profitChange: number; orderChange: number }>(),
  status: text("status").notNull().$type<"generating" | "completed" | "failed">().default("generating"),
  generatedAt: timestamp("generated_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const monthlyReportsRelations = relations(monthlyReports, ({ one }) => ({
  organization: one(organizations, {
    fields: [monthlyReports.organizationId],
    references: [organizations.id],
  }),
}));

export const insertMonthlyReportSchema = createInsertSchema(monthlyReports).omit({ id: true, createdAt: true });
export type MonthlyReport = typeof monthlyReports.$inferSelect;
export type InsertMonthlyReport = z.infer<typeof insertMonthlyReportSchema>;

// CommitRev連携設定テーブル（組織ごと）
export const commitrevConfigs = pgTable("commitrev_configs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  endpointUrl: text("endpoint_url").notNull(),
  tenantId: text("tenant_id").notNull(),
  hmacSecret: text("hmac_secret").notNull(),
  enabledEvents: text("enabled_events").array().notNull().default(sql`ARRAY['order.completed','order.refunded']`),
  upsellProductCode: text("upsell_product_code"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const commitrevConfigsRelations = relations(commitrevConfigs, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [commitrevConfigs.organizationId],
    references: [organizations.id],
  }),
  campaigns: many(commitrevCampaigns),
}));

export const insertCommitrevConfigSchema = createInsertSchema(commitrevConfigs).omit({ id: true, createdAt: true, updatedAt: true });
export type CommitrevConfig = typeof commitrevConfigs.$inferSelect;
export type InsertCommitrevConfig = z.infer<typeof insertCommitrevConfigSchema>;

// CommitRevキャンペーンテーブル（複数キャンペーン対応）
export const commitrevCampaigns = pgTable("commitrev_campaigns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  configId: varchar("config_id").notNull().references(() => commitrevConfigs.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  productCode: text("product_code").notNull(),
  enabledEvents: text("enabled_events").array().notNull().default(sql`ARRAY[]::text[]`),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const commitrevCampaignsRelations = relations(commitrevCampaigns, ({ one }) => ({
  config: one(commitrevConfigs, {
    fields: [commitrevCampaigns.configId],
    references: [commitrevConfigs.id],
  }),
}));

export const insertCommitrevCampaignSchema = createInsertSchema(commitrevCampaigns).omit({ id: true, createdAt: true, updatedAt: true });
export type CommitrevCampaign = typeof commitrevCampaigns.$inferSelect;
export type InsertCommitrevCampaign = z.infer<typeof insertCommitrevCampaignSchema>;

// CommitRevイベント送信ログテーブル
export const commitrevEventLogs = pgTable("commitrev_event_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  eventType: text("event_type").notNull(),
  endpoint: text("endpoint").notNull(),
  requestBody: jsonb("request_body"),
  responseStatus: integer("response_status"),
  responseBody: text("response_body"),
  status: text("status").notNull().$type<"success" | "failed" | "pending">().default("pending"),
  errorMessage: text("error_message"),
  retryCount: integer("retry_count").notNull().default(0),
  duration: integer("duration"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const commitrevEventLogsRelations = relations(commitrevEventLogs, ({ one }) => ({
  organization: one(organizations, {
    fields: [commitrevEventLogs.organizationId],
    references: [organizations.id],
  }),
}));

export const insertCommitrevEventLogSchema = createInsertSchema(commitrevEventLogs).omit({ id: true, createdAt: true });
export type CommitrevEventLog = typeof commitrevEventLogs.$inferSelect;
export type InsertCommitrevEventLog = z.infer<typeof insertCommitrevEventLogSchema>;

// 送り状連携 差出人設定テーブル
export const senderSettings = pgTable("sender_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  postalCode: text("postal_code").notNull(),
  address1: text("address1").notNull(),
  address2: text("address2"),
  isDefault: boolean("is_default").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const senderSettingsRelations = relations(senderSettings, ({ one }) => ({
  organization: one(organizations, {
    fields: [senderSettings.organizationId],
    references: [organizations.id],
  }),
}));

export const insertSenderSettingSchema = createInsertSchema(senderSettings).omit({ id: true, createdAt: true, updatedAt: true });
export type SenderSetting = typeof senderSettings.$inferSelect;
export type InsertSenderSetting = z.infer<typeof insertSenderSettingSchema>;

// 発注・仕入管理テーブル
export const suppliers = pgTable("suppliers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  contactName: text("contact_name"),
  email: text("email"),
  phone: text("phone"),
  address: text("address"),
  postalCode: text("postal_code"),
  leadTimeDays: integer("lead_time_days").default(7),
  minOrderAmount: decimal("min_order_amount", { precision: 12, scale: 2 }),
  note: text("note"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const suppliersRelations = relations(suppliers, ({ one }) => ({
  organization: one(organizations, {
    fields: [suppliers.organizationId],
    references: [organizations.id],
  }),
}));

export const purchaseOrders = pgTable("purchase_orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  supplierId: varchar("supplier_id").notNull().references(() => suppliers.id, { onDelete: "cascade" }),
  orderNumber: text("order_number").notNull(),
  status: text("status").notNull().$type<"draft" | "ordered" | "partial_received" | "received" | "cancelled">().default("draft"),
  totalAmount: decimal("total_amount", { precision: 14, scale: 2 }).notNull().default("0"),
  currency: text("currency").notNull().default("JPY"),
  orderedAt: timestamp("ordered_at"),
  expectedDeliveryAt: timestamp("expected_delivery_at"),
  receivedAt: timestamp("received_at"),
  note: text("note"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const purchaseOrdersRelations = relations(purchaseOrders, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [purchaseOrders.organizationId],
    references: [organizations.id],
  }),
  supplier: one(suppliers, {
    fields: [purchaseOrders.supplierId],
    references: [suppliers.id],
  }),
  items: many(purchaseOrderItems),
}));

export const purchaseOrderItems = pgTable("purchase_order_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  purchaseOrderId: varchar("purchase_order_id").notNull().references(() => purchaseOrders.id, { onDelete: "cascade" }),
  productId: varchar("product_id").references(() => products.id, { onDelete: "set null" }),
  productName: text("product_name").notNull(),
  sku: text("sku"),
  quantity: integer("quantity").notNull(),
  unitCost: decimal("unit_cost", { precision: 12, scale: 2 }).notNull(),
  receivedQuantity: integer("received_quantity").notNull().default(0),
});

export const purchaseOrderItemsRelations = relations(purchaseOrderItems, ({ one }) => ({
  purchaseOrder: one(purchaseOrders, {
    fields: [purchaseOrderItems.purchaseOrderId],
    references: [purchaseOrders.id],
  }),
  product: one(products, {
    fields: [purchaseOrderItems.productId],
    references: [products.id],
  }),
}));

export const insertSupplierSchema = createInsertSchema(suppliers).omit({ id: true, createdAt: true, updatedAt: true });
export const insertPurchaseOrderSchema = createInsertSchema(purchaseOrders).omit({ id: true, createdAt: true, updatedAt: true });
export const insertPurchaseOrderItemSchema = createInsertSchema(purchaseOrderItems).omit({ id: true });

export type Supplier = typeof suppliers.$inferSelect;
export type InsertSupplier = z.infer<typeof insertSupplierSchema>;
export type PurchaseOrder = typeof purchaseOrders.$inferSelect;
export type InsertPurchaseOrder = z.infer<typeof insertPurchaseOrderSchema>;
export type PurchaseOrderItem = typeof purchaseOrderItems.$inferSelect;
export type InsertPurchaseOrderItem = z.infer<typeof insertPurchaseOrderItemSchema>;

export type PurchaseOrderWithItems = PurchaseOrder & {
  supplier: Supplier;
  items: (PurchaseOrderItem & { product?: Product | null })[];
};

// SMTP/メール設定テーブル
export const smtpSettings = pgTable("smtp_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  host: text("host").notNull(),
  port: integer("port").notNull().default(587),
  secure: boolean("secure").notNull().default(false),
  username: text("username").notNull(),
  password: text("password").notNull(),
  fromEmail: text("from_email").notNull(),
  fromName: text("from_name").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const smtpSettingsRelations = relations(smtpSettings, ({ one }) => ({
  organization: one(organizations, {
    fields: [smtpSettings.organizationId],
    references: [organizations.id],
  }),
}));

export const emailLogs = pgTable("email_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  templateId: varchar("template_id"),
  orderId: varchar("order_id"),
  toEmail: text("to_email").notNull(),
  subject: text("subject").notNull(),
  status: text("status").notNull().$type<"sent" | "failed" | "pending">().default("pending"),
  errorMessage: text("error_message"),
  sentAt: timestamp("sent_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const emailLogsRelations = relations(emailLogs, ({ one }) => ({
  organization: one(organizations, {
    fields: [emailLogs.organizationId],
    references: [organizations.id],
  }),
}));

export const insertSmtpSettingSchema = createInsertSchema(smtpSettings).omit({ id: true, createdAt: true, updatedAt: true });
export const insertEmailLogSchema = createInsertSchema(emailLogs).omit({ id: true, createdAt: true });

export type SmtpSetting = typeof smtpSettings.$inferSelect;
export type InsertSmtpSetting = z.infer<typeof insertSmtpSettingSchema>;
export type EmailLog = typeof emailLogs.$inferSelect;
export type InsertEmailLog = z.infer<typeof insertEmailLogSchema>;

// 在庫振分ルールテーブル
export const inventoryAllocationRules = pgTable("inventory_allocation_rules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  productId: varchar("product_id").references(() => products.id, { onDelete: "cascade" }),
  storeId: varchar("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  allocationPercent: integer("allocation_percent").notNull().default(100),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const inventoryAllocationRulesRelations = relations(inventoryAllocationRules, ({ one }) => ({
  organization: one(organizations, {
    fields: [inventoryAllocationRules.organizationId],
    references: [organizations.id],
  }),
  product: one(products, {
    fields: [inventoryAllocationRules.productId],
    references: [products.id],
  }),
  store: one(stores, {
    fields: [inventoryAllocationRules.storeId],
    references: [stores.id],
  }),
}));

export const insertInventoryAllocationRuleSchema = createInsertSchema(inventoryAllocationRules).omit({ id: true, createdAt: true, updatedAt: true });
export type InventoryAllocationRule = typeof inventoryAllocationRules.$inferSelect;
export type InsertInventoryAllocationRule = z.infer<typeof insertInventoryAllocationRuleSchema>;

// Extended types for frontend
export type OrderWithItems = Order & {
  items: OrderItem[];
  shipment?: Shipment | null;
  store?: Store;
  customer?: Customer | null;
};

export type CustomerWithOrders = Customer & {
  orders: Order[];
};

export type StoreWithConnection = Store & {
  connection?: Connection | null;
};

// Extended types for admin pages
export type OrganizationWithMembers = Organization & {
  memberCount?: number;
  storeCount?: number;
};

export type UserWithMembership = {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
  memberships: (OrganizationMember & { organization: Organization })[];
};

export const inventorySyncSettings = pgTable("inventory_sync_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  storeId: varchar("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  pushEnabled: boolean("push_enabled").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const inventoryPushLogs = pgTable("inventory_push_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  storeId: varchar("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  productId: varchar("product_id").references(() => products.id, { onDelete: "set null" }),
  sku: text("sku"),
  previousQuantity: integer("previous_quantity"),
  newQuantity: integer("new_quantity").notNull(),
  status: text("status").notNull().$type<"success" | "failed" | "skipped">().default("success"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertInventorySyncSettingsSchema = createInsertSchema(inventorySyncSettings).omit({ id: true, createdAt: true, updatedAt: true });
export const insertInventoryPushLogSchema = createInsertSchema(inventoryPushLogs).omit({ id: true, createdAt: true });

export type InventorySyncSetting = typeof inventorySyncSettings.$inferSelect;
export type InsertInventorySyncSetting = z.infer<typeof insertInventorySyncSettingsSchema>;
export type InventoryPushLog = typeof inventoryPushLogs.$inferSelect;
export type InsertInventoryPushLog = z.infer<typeof insertInventoryPushLogSchema>;

export const productListingLogs = pgTable("product_listing_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  storeId: varchar("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  productId: varchar("product_id").references(() => products.id, { onDelete: "set null" }),
  productTitle: text("product_title").notNull(),
  sku: text("sku"),
  price: text("price"),
  externalProductId: text("external_product_id"),
  status: text("status").notNull().$type<"success" | "failed" | "unsupported">().default("success"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertProductListingLogSchema = createInsertSchema(productListingLogs).omit({ id: true, createdAt: true });
export type ProductListingLog = typeof productListingLogs.$inferSelect;
export type InsertProductListingLog = z.infer<typeof insertProductListingLogSchema>;

export const priceUpdateLogs = pgTable("price_update_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  storeId: varchar("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  productId: varchar("product_id").references(() => products.id, { onDelete: "set null" }),
  productTitle: text("product_title").notNull(),
  sku: text("sku"),
  previousPrice: text("previous_price"),
  newPrice: text("new_price").notNull(),
  status: text("status").notNull().$type<"success" | "failed" | "unsupported">().default("success"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertPriceUpdateLogSchema = createInsertSchema(priceUpdateLogs).omit({ id: true, createdAt: true });
export type PriceUpdateLog = typeof priceUpdateLogs.$inferSelect;
export type InsertPriceUpdateLog = z.infer<typeof insertPriceUpdateLogSchema>;

export const messageLogs = pgTable("message_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  storeId: varchar("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  orderId: varchar("order_id"),
  platform: text("platform").notNull(),
  storeName: text("store_name").notNull(),
  direction: text("direction").notNull().$type<"outbound" | "inbound">().default("outbound"),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  buyerEmail: text("buyer_email"),
  status: text("status").notNull().$type<"success" | "failed" | "unsupported">().default("success"),
  externalMessageId: text("external_message_id"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertMessageLogSchema = createInsertSchema(messageLogs).omit({ id: true, createdAt: true });
export type MessageLog = typeof messageLogs.$inferSelect;
export type InsertMessageLog = z.infer<typeof insertMessageLogSchema>;

export const reviewReplyLogs = pgTable("review_reply_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  storeId: varchar("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  platform: text("platform").notNull(),
  storeName: text("store_name").notNull(),
  reviewId: text("review_id").notNull(),
  reviewer: text("reviewer"),
  rating: integer("rating"),
  reviewBody: text("review_body"),
  replyBody: text("reply_body").notNull(),
  action: text("action").notNull().$type<"fetch" | "reply">().default("reply"),
  status: text("status").notNull().$type<"success" | "failed" | "unsupported">().default("success"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertReviewReplyLogSchema = createInsertSchema(reviewReplyLogs).omit({ id: true, createdAt: true });
export type ReviewReplyLog = typeof reviewReplyLogs.$inferSelect;
export type InsertReviewReplyLog = z.infer<typeof insertReviewReplyLogSchema>;

export const returnRefundLogs = pgTable("return_refund_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  storeId: varchar("store_id").notNull().references(() => stores.id, { onDelete: "cascade" }),
  platform: text("platform").notNull(),
  storeName: text("store_name").notNull(),
  orderId: text("order_id").notNull(),
  action: text("action").notNull().$type<"return" | "refund">(),
  amount: integer("amount"),
  currency: text("currency").default("JPY"),
  reason: text("reason"),
  returnId: text("return_id"),
  refundId: text("refund_id"),
  status: text("status").notNull().$type<"success" | "failed" | "unsupported">().default("success"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertReturnRefundLogSchema = createInsertSchema(returnRefundLogs).omit({ id: true, createdAt: true });
export type ReturnRefundLog = typeof returnRefundLogs.$inferSelect;
export type InsertReturnRefundLog = z.infer<typeof insertReturnRefundLogSchema>;

export const yupuriDriveConfigs = pgTable("yupuri_drive_configs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  googleRefreshToken: text("google_refresh_token"),
  googleAccessToken: text("google_access_token"),
  googleTokenExpiresAt: timestamp("google_token_expires_at"),
  rootFolderId: text("root_folder_id"),
  yupuriFolderId: text("yupuri_folder_id"),
  inboxFolderId: text("inbox_folder_id"),
  processingFolderId: text("processing_folder_id"),
  doneFolderId: text("done_folder_id"),
  errorFolderId: text("error_folder_id"),
  resultFolderId: text("result_folder_id"),
  logsFolderId: text("logs_folder_id"),
  isActive: boolean("is_active").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertYupuriDriveConfigSchema = createInsertSchema(yupuriDriveConfigs).omit({ id: true, createdAt: true, updatedAt: true });
export type YupuriDriveConfig = typeof yupuriDriveConfigs.$inferSelect;
export type InsertYupuriDriveConfig = z.infer<typeof insertYupuriDriveConfigSchema>;

export const yupuriBatchStatuses = ["created", "uploading", "uploaded", "processing", "done", "error"] as const;
export type YupuriBatchStatus = typeof yupuriBatchStatuses[number];

export const yupuriBatches = pgTable("yupuri_batches", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  carrierType: text("carrier_type").default("yupuri"),
  recordCount: integer("record_count").notNull().default(0),
  fileName: text("file_name").notNull(),
  status: text("status").notNull().$type<YupuriBatchStatus>().default("created"),
  driveFileId: text("drive_file_id"),
  createdBy: varchar("created_by"),
  errorMessage: text("error_message"),
  printedCount: integer("printed_count"),
  resultReceivedAt: timestamp("result_received_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertYupuriBatchSchema = createInsertSchema(yupuriBatches).omit({ id: true, createdAt: true, updatedAt: true });
export type YupuriBatch = typeof yupuriBatches.$inferSelect;
export type InsertYupuriBatch = z.infer<typeof insertYupuriBatchSchema>;

export const carrierTypes = ["yamato", "sagawa"] as const;
export type CarrierType = typeof carrierTypes[number];

export const carrierDriveFolders = pgTable("carrier_drive_folders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  carrierType: text("carrier_type").notNull().$type<CarrierType>(),
  rootFolderId: text("root_folder_id"),
  inboxFolderId: text("inbox_folder_id"),
  processingFolderId: text("processing_folder_id"),
  doneFolderId: text("done_folder_id"),
  errorFolderId: text("error_folder_id"),
  resultFolderId: text("result_folder_id"),
  logsFolderId: text("logs_folder_id"),
  isActive: boolean("is_active").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertCarrierDriveFolderSchema = createInsertSchema(carrierDriveFolders).omit({ id: true, createdAt: true, updatedAt: true });
export type CarrierDriveFolder = typeof carrierDriveFolders.$inferSelect;
export type InsertCarrierDriveFolder = z.infer<typeof insertCarrierDriveFolderSchema>;

// ========== アップセルモニター ==========

export const upsellTriggerCategories = ["growth", "issue", "usage"] as const;
export type UpsellTriggerCategory = typeof upsellTriggerCategories[number];

export const upsellTriggerTypes = [
  "mall_limit_80pct",
  "order_growth_150pct",
  "revenue_over_500k",
  "mall_add_failure",
  "unprocessed_orders_72h",
  "error_weekly_5plus",
  "login_frequency_drop",
  "single_mall_dominance",
  "inventory_sync_daily",
  "report_view_weekly_3plus",
  "csv_export_frequent",
  "score_threshold_alert",
] as const;
export type UpsellTriggerType = typeof upsellTriggerTypes[number];

export const upsellOfferTypes = [
  "plan_upgrade",
  "scale_consultation",
  "consul_menu",
  "plan_upsell",
  "operation_support",
  "technical_support",
  "churn_prevention",
  "mall_consul",
  "inventory_consul",
  "data_support",
  "api_automation",
] as const;
export type UpsellOfferType = typeof upsellOfferTypes[number];

export const upsellEvents = pgTable("upsell_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  userId: varchar("user_id"),
  triggerType: text("trigger_type").notNull().$type<UpsellTriggerType>(),
  triggerCategory: text("trigger_category").notNull().$type<UpsellTriggerCategory>(),
  score: decimal("score", { precision: 6, scale: 2 }),
  metadata: jsonb("metadata").$type<Record<string, any>>(),
  firedAt: timestamp("fired_at").notNull().defaultNow(),
});

export const insertUpsellEventSchema = createInsertSchema(upsellEvents).omit({ id: true, firedAt: true });
export type UpsellEvent = typeof upsellEvents.$inferSelect;
export type InsertUpsellEvent = z.infer<typeof insertUpsellEventSchema>;

export const upsellOffers = pgTable("upsell_offers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  userId: varchar("user_id"),
  offerType: text("offer_type").notNull().$type<UpsellOfferType>(),
  triggerType: text("trigger_type").notNull().$type<UpsellTriggerType>(),
  message: text("message").notNull(),
  ctaText: text("cta_text"),
  ctaUrl: text("cta_url"),
  score: decimal("score", { precision: 6, scale: 2 }),
  abVariant: text("ab_variant"),
  displayedAt: timestamp("displayed_at"),
  clickedAt: timestamp("clicked_at"),
  dismissedAt: timestamp("dismissed_at"),
  suppressUntil: timestamp("suppress_until"),
  followedUp: boolean("followed_up").notNull().default(false),
  followUpSentAt: timestamp("follow_up_sent_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertUpsellOfferSchema = createInsertSchema(upsellOffers).omit({ id: true, createdAt: true });
export type UpsellOffer = typeof upsellOffers.$inferSelect;
export type InsertUpsellOffer = z.infer<typeof insertUpsellOfferSchema>;

export const userMetrics = pgTable("user_metrics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  mallCount: integer("mall_count").notNull().default(0),
  orderCount: integer("order_count").notNull().default(0),
  prevOrderCount: integer("prev_order_count").notNull().default(0),
  errorCount: integer("error_count").notNull().default(0),
  loginDays: integer("login_days").notNull().default(0),
  prevLoginDays: integer("prev_login_days").notNull().default(0),
  revenueTotal: decimal("revenue_total", { precision: 14, scale: 2 }).notNull().default("0"),
  featureUsageCount: integer("feature_usage_count").notNull().default(0),
  csvExportCount: integer("csv_export_count").notNull().default(0),
  unprocessedOrderCount: integer("unprocessed_order_count").notNull().default(0),
  lastSyncAt: timestamp("last_sync_at"),
  calculatedAt: timestamp("calculated_at").notNull().defaultNow(),
});

export const insertUserMetricsSchema = createInsertSchema(userMetrics).omit({ id: true, calculatedAt: true });
export type UserMetrics = typeof userMetrics.$inferSelect;
export type InsertUserMetrics = z.infer<typeof insertUserMetricsSchema>;

export const upsellScores = pgTable("upsell_scores", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  growthScore: decimal("growth_score", { precision: 6, scale: 2 }).notNull().default("0"),
  issueScore: decimal("issue_score", { precision: 6, scale: 2 }).notNull().default("0"),
  usageScore: decimal("usage_score", { precision: 6, scale: 2 }).notNull().default("0"),
  totalScore: decimal("total_score", { precision: 6, scale: 2 }).notNull().default("0"),
  alertFired: boolean("alert_fired").notNull().default(false),
  calculatedAt: timestamp("calculated_at").notNull().defaultNow(),
});

export const insertUpsellScoreSchema = createInsertSchema(upsellScores).omit({ id: true, calculatedAt: true });
export type UpsellScore = typeof upsellScores.$inferSelect;
export type InsertUpsellScore = z.infer<typeof insertUpsellScoreSchema>;

// 倉庫タイプ
export const warehouseTypes = ["fba", "openlogi", "stockcrew", "other"] as const;
export type WarehouseType = typeof warehouseTypes[number];

// 倉庫出荷ステータス
export const warehouseShipmentStatuses = ["pending", "submitted", "processing", "shipped", "failed", "cancelled"] as const;
export type WarehouseShipmentStatus = typeof warehouseShipmentStatuses[number];

// 価格ルールタイプ
export const priceRuleTypes = ["fixed_add", "percentage", "match_lowest", "profit_margin"] as const;
export type PriceRuleType = typeof priceRuleTypes[number];

// 倉庫マスタテーブル
export const warehouses = pgTable("warehouses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: text("type").notNull().$type<WarehouseType>(),
  apiEndpoint: text("api_endpoint"),
  credentials: jsonb("credentials"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// 倉庫出荷指示テーブル
export const warehouseShipments = pgTable("warehouse_shipments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  warehouseId: varchar("warehouse_id").notNull().references(() => warehouses.id, { onDelete: "cascade" }),
  externalShipmentId: text("external_shipment_id"),
  status: text("status").notNull().$type<WarehouseShipmentStatus>().default("pending"),
  trackingNumber: text("tracking_number"),
  carrier: text("carrier"),
  submittedAt: timestamp("submitted_at"),
  shippedAt: timestamp("shipped_at"),
  errorMessage: text("error_message"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// 価格自動ルールテーブル
export const priceRules = pgTable("price_rules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  sourcePlatform: text("source_platform").notNull().$type<PlatformType>(),
  targetPlatform: text("target_platform").notNull().$type<PlatformType>(),
  ruleType: text("rule_type").notNull().$type<PriceRuleType>(),
  ruleValue: decimal("rule_value", { precision: 12, scale: 2 }).notNull(),
  minPrice: decimal("min_price", { precision: 12, scale: 2 }),
  maxPrice: decimal("max_price", { precision: 12, scale: 2 }),
  lastExecutedAt: timestamp("last_executed_at"),
  executionCount: integer("execution_count").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// 価格変更ログテーブル
export const priceRuleLogs = pgTable("price_rule_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  priceRuleId: varchar("price_rule_id").notNull().references(() => priceRules.id, { onDelete: "cascade" }),
  productId: varchar("product_id").references(() => products.id, { onDelete: "set null" }),
  productName: text("product_name"),
  oldPrice: decimal("old_price", { precision: 12, scale: 2 }).notNull(),
  newPrice: decimal("new_price", { precision: 12, scale: 2 }).notNull(),
  platform: text("platform").notNull(),
  executedAt: timestamp("executed_at").notNull().defaultNow(),
});

// 出品テンプレートテーブル
export const listingTemplates = pgTable("listing_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  targetPlatform: text("target_platform").$type<PlatformType>(),
  htmlTemplate: text("html_template").notNull(),
  variables: jsonb("variables").$type<string[]>().default([]),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Insert schemas
export const insertWarehouseSchema = createInsertSchema(warehouses).omit({ id: true, createdAt: true, updatedAt: true });
export const insertWarehouseShipmentSchema = createInsertSchema(warehouseShipments).omit({ id: true, createdAt: true, updatedAt: true });
export const insertPriceRuleSchema = createInsertSchema(priceRules).omit({ id: true, createdAt: true, updatedAt: true, executionCount: true, lastExecutedAt: true });
export const insertPriceRuleLogSchema = createInsertSchema(priceRuleLogs).omit({ id: true, executedAt: true });
export const insertListingTemplateSchema = createInsertSchema(listingTemplates).omit({ id: true, createdAt: true, updatedAt: true });

// Types
export type Warehouse = typeof warehouses.$inferSelect;
export type InsertWarehouse = z.infer<typeof insertWarehouseSchema>;
export type WarehouseShipment = typeof warehouseShipments.$inferSelect;
export type InsertWarehouseShipment = z.infer<typeof insertWarehouseShipmentSchema>;
export type PriceRule = typeof priceRules.$inferSelect;
export type InsertPriceRule = z.infer<typeof insertPriceRuleSchema>;
export type PriceRuleLog = typeof priceRuleLogs.$inferSelect;
export type InsertPriceRuleLog = z.infer<typeof insertPriceRuleLogSchema>;
export type ListingTemplate = typeof listingTemplates.$inferSelect;
export type InsertListingTemplate = z.infer<typeof insertListingTemplateSchema>;

// 機能アンロック管理テーブル
export const featureUnlocks = pgTable("feature_unlocks", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  featureKey: text("feature_key").notNull(),
  unlockedAt: timestamp("unlocked_at").notNull().defaultNow(),
  unlockedBy: text("unlocked_by").notNull().default("system"),
  adminUserId: integer("admin_user_id"),
}, (table) => [
  uniqueIndex("feature_unlocks_org_feature_idx").on(table.organizationId, table.featureKey),
]);

// アクティビティトラッキングテーブル
export const activityTracking = pgTable("activity_tracking", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  activityType: text("activity_type").notNull(),
  count: integer("count").notNull().default(1),
  firstOccurredAt: timestamp("first_occurred_at").notNull().defaultNow(),
  lastOccurredAt: timestamp("last_occurred_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("activity_tracking_org_type_idx").on(table.organizationId, table.activityType),
]);

// アプリ内通知テーブル
export const appNotifications = pgTable("app_notifications", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  userId: integer("user_id"),
  type: text("type").notNull().default("system"),
  title: text("title").notNull(),
  message: text("message").notNull(),
  metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertFeatureUnlockSchema = createInsertSchema(featureUnlocks).omit({ id: true, unlockedAt: true });
export const insertActivityTrackingSchema = createInsertSchema(activityTracking).omit({ id: true, firstOccurredAt: true, lastOccurredAt: true });
export const insertAppNotificationSchema = createInsertSchema(appNotifications).omit({ id: true, createdAt: true, isRead: true });

export type FeatureUnlock = typeof featureUnlocks.$inferSelect;
export type InsertFeatureUnlock = z.infer<typeof insertFeatureUnlockSchema>;
export type ActivityTracking = typeof activityTracking.$inferSelect;
export type InsertActivityTracking = z.infer<typeof insertActivityTrackingSchema>;
export type AppNotification = typeof appNotifications.$inferSelect;
export type InsertAppNotification = z.infer<typeof insertAppNotificationSchema>;

// Phase 3: 全体トリガーテーブル
export const globalTriggers = pgTable("global_triggers", {
  id: serial("id").primaryKey(),
  triggerKey: text("trigger_key").notNull().unique(),
  threshold: integer("threshold").notNull(),
  featureKeys: text("feature_keys").array().notNull(),
  triggeredAt: timestamp("triggered_at"),
  triggeredBy: text("triggered_by"),
  announcementSentAt: timestamp("announcement_sent_at"),
  nextTriggerAnnouncedAt: timestamp("next_trigger_announced_at"),
});

// Phase 3: 組織別Phase 3アンロック
export const orgPhase3Unlocks = pgTable("org_phase3_unlocks", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  featureKey: text("feature_key").notNull(),
  triggerKey: text("trigger_key").notNull(),
  unlockedAt: timestamp("unlocked_at").notNull().defaultNow(),
  unlockMethod: text("unlock_method").notNull().default("batch"),
});

export const insertGlobalTriggerSchema = createInsertSchema(globalTriggers).omit({ id: true });
export const insertOrgPhase3UnlockSchema = createInsertSchema(orgPhase3Unlocks).omit({ id: true, unlockedAt: true });

export type GlobalTrigger = typeof globalTriggers.$inferSelect;
export type InsertGlobalTrigger = z.infer<typeof insertGlobalTriggerSchema>;
export type OrgPhase3Unlock = typeof orgPhase3Unlocks.$inferSelect;
export type InsertOrgPhase3Unlock = z.infer<typeof insertOrgPhase3UnlockSchema>;

export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id"),
  action: varchar("action").notNull(),
  entityType: varchar("entity_type"),
  entityId: varchar("entity_id"),
  details: jsonb("details"),
  ipAddress: varchar("ip_address"),
  userAgent: varchar("user_agent"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const loginAttempts = pgTable("login_attempts", {
  email: varchar("email").primaryKey(),
  count: integer("count").notNull().default(0),
  lastAttempt: timestamp("last_attempt").notNull().defaultNow(),
  lockedUntil: timestamp("locked_until"),
});

export const systemBackups = pgTable("system_backups", {
  id: serial("id").primaryKey(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  createdBy: varchar("created_by"),
  sizeBytes: integer("size_bytes"),
  status: varchar("status").notNull().default("completed"),
  note: text("note"),
  filename: varchar("filename"),
});

export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({ id: true, createdAt: true });
export const insertSystemBackupSchema = createInsertSchema(systemBackups).omit({ id: true, createdAt: true });

export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type SystemBackup = typeof systemBackups.$inferSelect;
export type InsertSystemBackup = z.infer<typeof insertSystemBackupSchema>;

// ─── SNS連携テーブル ──────────────────────────────────────────

export const snsPlatforms = ["instagram", "facebook"] as const;
export type SnsPlatform = typeof snsPlatforms[number];

export const snsAccountStatuses = ["active", "error", "disconnected"] as const;
export type SnsAccountStatus = typeof snsAccountStatuses[number];

// SNSアカウント接続
export const snsAccounts = pgTable("sns_accounts", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  platform: text("platform").notNull(), // instagram / facebook
  accountId: varchar("account_id").notNull(),
  accountName: varchar("account_name").notNull(),
  accessToken: text("access_token"), // 暗号化保存
  tokenExpiresAt: timestamp("token_expires_at"),
  status: text("status").notNull().default("active"),
  lastSyncedAt: timestamp("last_synced_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// SNS投稿
export const snsPosts = pgTable("sns_posts", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  snsAccountId: integer("sns_account_id").notNull().references(() => snsAccounts.id, { onDelete: "cascade" }),
  externalPostId: varchar("external_post_id").notNull(),
  content: text("content"),
  mediaType: text("media_type"), // IMAGE / VIDEO / CAROUSEL_ALBUM
  mediaUrl: text("media_url"),
  thumbnailUrl: text("thumbnail_url"),
  permalink: text("permalink"),
  publishedAt: timestamp("published_at"),
  syncedAt: timestamp("synced_at").notNull().defaultNow(),
});

// SNS投稿メトリクス
export const snsPostMetrics = pgTable("sns_post_metrics", {
  id: serial("id").primaryKey(),
  snsPostId: integer("sns_post_id").notNull().references(() => snsPosts.id, { onDelete: "cascade" }),
  likeCount: integer("like_count").notNull().default(0),
  commentCount: integer("comment_count").notNull().default(0),
  shareCount: integer("share_count").notNull().default(0),
  savedCount: integer("saved_count").notNull().default(0),
  reachCount: integer("reach_count").notNull().default(0),
  impressionCount: integer("impression_count").notNull().default(0),
  clickCount: integer("click_count").notNull().default(0),
  recordedAt: timestamp("recorded_at").notNull().defaultNow(),
});

// 投稿とEC導線の紐付け（アトリビューションリンク）
export const attributionLinks = pgTable("attribution_links", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  snsPostId: integer("sns_post_id").references(() => snsPosts.id, { onDelete: "set null" }),
  trackingCode: varchar("tracking_code").notNull().unique(),
  landingUrl: text("landing_url").notNull(),
  description: text("description"),
  utmSource: varchar("utm_source"),
  utmMedium: varchar("utm_medium"),
  utmCampaign: varchar("utm_campaign"),
  clickCount: integer("click_count").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// SNS起点のコンバージョンイベント
export const conversionEvents = pgTable("conversion_events", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  attributionLinkId: integer("attribution_link_id").references(() => attributionLinks.id, { onDelete: "set null" }),
  eventType: text("event_type").notNull(), // click / visit / cart / purchase / repeat_purchase / conversion
  sourceService: text("source_service").notNull().default("escms"),
  sessionId: varchar("session_id"),
  customerId: varchar("customer_id").references(() => customers.id, { onDelete: "set null" }),
  orderId: varchar("order_id").references(() => orders.id, { onDelete: "set null" }),
  revenue: decimal("revenue", { precision: 12, scale: 2 }),
  currency: varchar("currency", { length: 3 }).notNull().default("JPY"),
  metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  occurredAt: timestamp("occurred_at").notNull().defaultNow(),
});

// SNS同期ジョブ
export const snsSyncJobs = pgTable("sns_sync_jobs", {
  id: serial("id").primaryKey(),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  snsAccountId: integer("sns_account_id").references(() => snsAccounts.id, { onDelete: "cascade" }),
  jobType: text("job_type").notNull(), // sync_posts / sync_metrics
  status: text("status").notNull().default("pending"), // pending / running / completed / failed
  startedAt: timestamp("started_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
  itemsProcessed: integer("items_processed").notNull().default(0),
  errorMessage: text("error_message"),
});

export const insertSnsAccountSchema = createInsertSchema(snsAccounts).omit({ id: true, createdAt: true, updatedAt: true });
export const insertSnsPostSchema = createInsertSchema(snsPosts).omit({ id: true, syncedAt: true });
export const insertSnsPostMetricSchema = createInsertSchema(snsPostMetrics).omit({ id: true, recordedAt: true });
export const insertAttributionLinkSchema = createInsertSchema(attributionLinks).omit({ id: true, createdAt: true, clickCount: true });
export const insertConversionEventSchema = createInsertSchema(conversionEvents).omit({ id: true, occurredAt: true });
export const insertSnsSyncJobSchema = createInsertSchema(snsSyncJobs).omit({ id: true, startedAt: true });

export type SnsAccount = typeof snsAccounts.$inferSelect;
export type InsertSnsAccount = z.infer<typeof insertSnsAccountSchema>;
export type SnsPost = typeof snsPosts.$inferSelect;
export type InsertSnsPost = z.infer<typeof insertSnsPostSchema>;
export type SnsPostMetric = typeof snsPostMetrics.$inferSelect;
export type InsertSnsPostMetric = z.infer<typeof insertSnsPostMetricSchema>;
export type AttributionLink = typeof attributionLinks.$inferSelect;
export type InsertAttributionLink = z.infer<typeof insertAttributionLinkSchema>;
export type ConversionEvent = typeof conversionEvents.$inferSelect;
export type InsertConversionEvent = z.infer<typeof insertConversionEventSchema>;
export type SnsSyncJob = typeof snsSyncJobs.$inferSelect;
export type InsertSnsSyncJob = z.infer<typeof insertSnsSyncJobSchema>;

// ============================================================
// AIO（AI最適化機能）テーブル
// ============================================================

// 商品診断結果ヘッダ
export const aioProductAudits = pgTable("aio_product_audits", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  productId: varchar("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("pending"), // pending | running | completed | failed
  overallScore: real("overall_score"),
  summary: text("summary"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
}, (t) => [
  index("idx_aio_audits_org_product").on(t.organizationId, t.productId),
  index("idx_aio_audits_org_status").on(t.organizationId, t.status),
]);

// 商品診断詳細（項目ごと）
export const aioProductAuditItems = pgTable("aio_product_audit_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  auditId: varchar("audit_id").notNull().references(() => aioProductAudits.id, { onDelete: "cascade" }),
  checkKey: text("check_key").notNull(), // name | brand | model_number | category | spec | usage | size | material | color | price | stock | shipping | return_policy | description
  checkLabel: text("check_label").notNull(),
  passed: boolean("passed").notNull().default(false),
  score: real("score").notNull().default(0),
  message: text("message"),
  recommendation: text("recommendation"),
  severity: text("severity").notNull().default("info"), // info | warning | critical
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  index("idx_aio_audit_items_org_audit").on(t.organizationId, t.auditId),
]);

// AIOヘルススコア履歴
export const aioHealthScores = pgTable("aio_health_scores", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  scopeType: text("scope_type").notNull(), // product | category | overall
  scopeId: varchar("scope_id"), // product_id or category name, null for overall
  scopeLabel: text("scope_label"),
  totalScore: real("total_score").notNull().default(0),
  attributeScore: real("attribute_score").notNull().default(0),
  faqScore: real("faq_score").notNull().default(0),
  descriptionScore: real("description_score").notNull().default(0),
  brandScore: real("brand_score").notNull().default(0),
  comparisonScore: real("comparison_score").notNull().default(0),
  priceStockScore: real("price_stock_score").notNull().default(0),
  shippingScore: real("shipping_score").notNull().default(0),
  reviewScore: real("review_score").notNull().default(0),
  hasCriticalDefect: boolean("has_critical_defect").notNull().default(false),
  criticalDefectNote: text("critical_defect_note"),
  recordedAt: timestamp("recorded_at").notNull().defaultNow(),
}, (t) => [
  index("idx_aio_health_scores_org_scope").on(t.organizationId, t.scopeType, t.scopeId),
  index("idx_aio_health_scores_org_recorded").on(t.organizationId, t.recordedAt),
]);

// FAQ候補（承認制）
export const aioFaqCandidates = pgTable("aio_faq_candidates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  productId: varchar("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  approvalStatus: text("approval_status").notNull().default("pending"), // pending | approved | rejected
  publishStatus: text("publish_status").notNull().default("unpublished"), // unpublished | published
  approvedBy: varchar("approved_by"),
  approvedAt: timestamp("approved_at"),
  publishedAt: timestamp("published_at"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [
  index("idx_aio_faqs_org_product").on(t.organizationId, t.productId),
  index("idx_aio_faqs_org_status").on(t.organizationId, t.approvalStatus),
]);

// 商品説明再構成候補（Pro・承認制）
export const aioDescriptionRewrites = pgTable("aio_description_rewrites", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  productId: varchar("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  originalDescription: text("original_description"),
  rewrittenDescription: text("rewritten_description").notNull(),
  targetUser: text("target_user"),
  usageScene: text("usage_scene"),
  comparisonPoints: text("comparison_points"),
  strengths: text("strengths"),
  cautions: text("cautions"),
  additionalInfo: text("additional_info"),
  diffSummary: text("diff_summary"),
  approvalStatus: text("approval_status").notNull().default("pending"), // pending | approved | rejected
  publishStatus: text("publish_status").notNull().default("unpublished"), // unpublished | published
  approvedBy: varchar("approved_by"),
  approvedAt: timestamp("approved_at"),
  publishedAt: timestamp("published_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [
  index("idx_aio_rewrites_org_product").on(t.organizationId, t.productId),
  index("idx_aio_rewrites_org_status").on(t.organizationId, t.approvalStatus),
]);

// 改善提案
export const aioImprovementSuggestions = pgTable("aio_improvement_suggestions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  productId: varchar("product_id").references(() => products.id, { onDelete: "set null" }),
  productName: text("product_name"),
  sourceAuditId: varchar("source_audit_id"),
  issueType: text("issue_type").notNull(), // missing_field | text_inconsistency | low_score | faq_missing | etc
  issueTitle: text("issue_title").notNull(),
  recommendation: text("recommendation").notNull(),
  priority: text("priority").notNull().default("medium"), // high | medium | low
  status: text("status").notNull().default("open"), // open | in_progress | resolved | ignored
  assigneeId: varchar("assignee_id"),
  dueDate: timestamp("due_date"),
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [
  index("idx_aio_suggestions_org_status").on(t.organizationId, t.status),
  index("idx_aio_suggestions_org_product").on(t.organizationId, t.productId),
  index("idx_aio_suggestions_org_priority").on(t.organizationId, t.priority),
]);

// AI流入判定ルール（Pro・管理画面からCRUD）
export const aioAiReferrerRules = pgTable("aio_ai_referrer_rules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  sourceName: text("source_name").notNull(), // e.g. "ChatGPT", "Perplexity"
  matchType: text("match_type").notNull(), // contains | prefix | suffix | exact | regex
  matchValue: text("match_value").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [
  index("idx_aio_referrer_rules_org_sort").on(t.organizationId, t.sortOrder),
]);

// AI流入日次集計（Pro）
export const aioAiTrafficDaily = pgTable("aio_ai_traffic_daily", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  date: text("date").notNull(), // YYYY-MM-DD
  sourceName: text("source_name").notNull(), // matched source or "unknown_ai"
  sessions: integer("sessions").notNull().default(0),
  conversions: integer("conversions").notNull().default(0),
  revenue: decimal("revenue", { precision: 12, scale: 2 }).notNull().default("0"),
  productId: varchar("product_id"),
  categoryName: text("category_name"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [
  index("idx_aio_traffic_org_date").on(t.organizationId, t.date),
  index("idx_aio_traffic_org_source").on(t.organizationId, t.sourceName),
]);

// 競合商品情報（Pro・手動入力専用）
export const aioCompetitorProducts = pgTable("aio_competitor_products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  competitorName: text("competitor_name").notNull(),
  productName: text("product_name").notNull(),
  productUrl: text("product_url"),
  specs: text("specs"),
  description: text("description"),
  faqSnapshot: text("faq_snapshot"),
  priceInfo: text("price_info"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [
  index("idx_aio_competitor_products_org").on(t.organizationId),
]);

// 競合比較結果（Pro）
export const aioCompetitorComparisons = pgTable("aio_competitor_comparisons", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  productId: varchar("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  competitorProductId: varchar("competitor_product_id").notNull().references(() => aioCompetitorProducts.id, { onDelete: "cascade" }),
  diffItems: jsonb("diff_items").notNull().default([]), // [{field, ours, theirs, gap, priority}]
  reinforceItems: jsonb("reinforce_items").notNull().default([]), // [{field, recommendation, priority}]
  summary: text("summary"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  index("idx_aio_comparisons_org_product").on(t.organizationId, t.productId),
]);

// 月次AIOレポート（Pro）
export const aioMonthlyReports = pgTable("aio_monthly_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  yearMonth: text("year_month").notNull(), // YYYY-MM
  reportBody: text("report_body"),
  aggregationJson: jsonb("aggregation_json").notNull().default({}),
  generatedAt: timestamp("generated_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [
  index("idx_aio_monthly_reports_org_month").on(t.organizationId, t.yearMonth),
]);

// 操作ログ（Lumiq Brain連携考慮）
export const aioActionLogs = pgTable("aio_action_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  eventType: text("event_type").notNull(), // run_audit | generate_faq | approve_faq | publish_faq | reject_faq | generate_rewrite | approve_rewrite | publish_rewrite | reject_rewrite | create_improvement_suggestion | update_improvement_suggestion | complete_improvement_suggestion | create_referrer_rule | update_referrer_rule | delete_referrer_rule | recalculate_health_score | recalculate_priority | generate_monthly_report
  entityId: varchar("entity_id"),
  entityType: text("entity_type"), // audit | faq | rewrite | suggestion | referrer_rule | health_score | report
  operatorId: varchar("operator_id").notNull(),
  operatedAt: timestamp("operated_at").notNull().defaultNow(),
  metadata: jsonb("metadata").default({}),
}, (t) => [
  index("idx_aio_action_logs_org_operated").on(t.organizationId, t.operatedAt),
  index("idx_aio_action_logs_org_event").on(t.organizationId, t.eventType),
]);

// Insert schemas
export const insertAioProductAuditSchema = createInsertSchema(aioProductAudits).omit({ id: true, createdAt: true, completedAt: true });
export const insertAioProductAuditItemSchema = createInsertSchema(aioProductAuditItems).omit({ id: true, createdAt: true });
export const insertAioHealthScoreSchema = createInsertSchema(aioHealthScores).omit({ id: true, recordedAt: true });
export const insertAioFaqCandidateSchema = createInsertSchema(aioFaqCandidates).omit({ id: true, createdAt: true, updatedAt: true, approvedAt: true, publishedAt: true });
export const insertAioDescriptionRewriteSchema = createInsertSchema(aioDescriptionRewrites).omit({ id: true, createdAt: true, updatedAt: true, approvedAt: true, publishedAt: true });
export const insertAioImprovementSuggestionSchema = createInsertSchema(aioImprovementSuggestions).omit({ id: true, createdAt: true, updatedAt: true, resolvedAt: true });
export const insertAioAiReferrerRuleSchema = createInsertSchema(aioAiReferrerRules).omit({ id: true, createdAt: true, updatedAt: true });
export const insertAioAiTrafficDailySchema = createInsertSchema(aioAiTrafficDaily).omit({ id: true, createdAt: true, updatedAt: true });
export const insertAioCompetitorProductSchema = createInsertSchema(aioCompetitorProducts).omit({ id: true, createdAt: true, updatedAt: true });
export const insertAioCompetitorComparisonSchema = createInsertSchema(aioCompetitorComparisons).omit({ id: true, createdAt: true });
export const insertAioMonthlyReportSchema = createInsertSchema(aioMonthlyReports).omit({ id: true, generatedAt: true, updatedAt: true });
export const insertAioActionLogSchema = createInsertSchema(aioActionLogs).omit({ id: true, operatedAt: true });

// Types
export type AioProductAudit = typeof aioProductAudits.$inferSelect;
export type InsertAioProductAudit = z.infer<typeof insertAioProductAuditSchema>;
export type AioProductAuditItem = typeof aioProductAuditItems.$inferSelect;
export type InsertAioProductAuditItem = z.infer<typeof insertAioProductAuditItemSchema>;
export type AioHealthScore = typeof aioHealthScores.$inferSelect;
export type InsertAioHealthScore = z.infer<typeof insertAioHealthScoreSchema>;
export type AioFaqCandidate = typeof aioFaqCandidates.$inferSelect;
export type InsertAioFaqCandidate = z.infer<typeof insertAioFaqCandidateSchema>;
export type AioDescriptionRewrite = typeof aioDescriptionRewrites.$inferSelect;
export type InsertAioDescriptionRewrite = z.infer<typeof insertAioDescriptionRewriteSchema>;
export type AioImprovementSuggestion = typeof aioImprovementSuggestions.$inferSelect;
export type InsertAioImprovementSuggestion = z.infer<typeof insertAioImprovementSuggestionSchema>;
export type AioAiReferrerRule = typeof aioAiReferrerRules.$inferSelect;
export type InsertAioAiReferrerRule = z.infer<typeof insertAioAiReferrerRuleSchema>;
export type AioAiTrafficDaily = typeof aioAiTrafficDaily.$inferSelect;
export type InsertAioAiTrafficDaily = z.infer<typeof insertAioAiTrafficDailySchema>;
export type AioCompetitorProduct = typeof aioCompetitorProducts.$inferSelect;
export type InsertAioCompetitorProduct = z.infer<typeof insertAioCompetitorProductSchema>;
export type AioCompetitorComparison = typeof aioCompetitorComparisons.$inferSelect;
export type InsertAioCompetitorComparison = z.infer<typeof insertAioCompetitorComparisonSchema>;
export type AioMonthlyReport = typeof aioMonthlyReports.$inferSelect;
export type InsertAioMonthlyReport = z.infer<typeof insertAioMonthlyReportSchema>;
export type AioActionLog = typeof aioActionLogs.$inferSelect;
export type InsertAioActionLog = z.infer<typeof insertAioActionLogSchema>;
