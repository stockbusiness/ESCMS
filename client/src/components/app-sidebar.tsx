import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  ShoppingCart,
  Truck,
  Users,
  Link2,
  History,
  Settings,
  Shield,
  LogOut,
  Puzzle,
  Package,
  Zap,
  Mail,
  BarChart3,
  BookOpen,
  Bell,
  GitBranch,
  Webhook,
  Brain,
  Settings2,
  HeadphonesIcon,
  Megaphone,
  FileBarChart,
  Ticket,
  CreditCard,
  Merge,
  UserCog,
  PackageSearch,
  Sparkles,
  ShieldAlert,
  ClipboardList,
  Activity,
  ArrowUpDown,
  Upload,
  DollarSign,
  MessageSquare,
  Star,
  RotateCcw,
  Printer,
  ChevronRight,
  Building2,
  FileText,
  TrendingUp,
  Target,
  Share2,
  Key,
  BookMarked,
  Bot,
  ClipboardCheck,
  HelpCircle,
  Lightbulb,
  BarChart,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useUserRole } from "@/hooks/use-user-role";
import { useBrand } from "@/hooks/use-brand";
import { Badge } from "@/components/ui/badge";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";

import type { StaffPageKey } from "@shared/schema";
import { NotificationBell } from "@/components/notification-bell";
import { useFeatureUnlocks } from "@/hooks/use-feature-unlocks";
import { usePlan } from "@/hooks/use-plan";

interface MenuItem {
  title: string;
  url: string;
  icon: any;
  pluginId: string | null;
  adminOnly: boolean;
  staffPageKey: StaffPageKey | null;
  featureKey?: string;
  systemAdminOnly?: boolean;
  planRequired?: "standard" | "pro";
}

interface MenuCategory {
  label: string;
  icon: any;
  items: MenuItem[];
  standalone?: boolean;
}

const escmsCategories: MenuCategory[] = [
  {
    label: "ダッシュボード",
    icon: LayoutDashboard,
    standalone: true,
    items: [
      { title: "ダッシュボード", url: "/", icon: LayoutDashboard, pluginId: null, adminOnly: false, staffPageKey: "dashboard" },
    ],
  },
  {
    label: "受注・出荷",
    icon: ShoppingCart,
    items: [
      { title: "受注一覧", url: "/orders", icon: ShoppingCart, pluginId: null, adminOnly: false, staffPageKey: "orders" },
      { title: "出荷管理", url: "/shipments", icon: Truck, pluginId: null, adminOnly: false, staffPageKey: "shipments" },
      { title: "倉庫連携", url: "/warehouses", icon: Building2, pluginId: null, adminOnly: false, staffPageKey: "warehouses" },
    ],
  },
  {
    label: "顧客・商品",
    icon: Users,
    items: [
      { title: "顧客管理", url: "/customers", icon: Users, pluginId: null, adminOnly: false, staffPageKey: "customers", featureKey: "customers" },
      { title: "名寄せ管理", url: "/customers/merge", icon: Merge, pluginId: null, adminOnly: false, staffPageKey: "customer_merge", featureKey: "customers" },
      { title: "在庫・商品管理", url: "/products", icon: Package, pluginId: null, adminOnly: false, staffPageKey: "products" },
      { title: "SKUマッピング", url: "/sku-mappings", icon: Link2, pluginId: null, adminOnly: false, staffPageKey: "sku_mappings", featureKey: "sku_mappings" },
      { title: "発注・仕入管理", url: "/purchase-orders", icon: ClipboardList, pluginId: null, adminOnly: false, staffPageKey: "purchase_orders" },
    ],
  },
  {
    label: "EC連携",
    icon: Upload,
    items: [
      { title: "マルチ出品", url: "/product-listing", icon: Upload, pluginId: null, adminOnly: false, staffPageKey: "orders" },
      { title: "一括価格更新", url: "/price-update", icon: DollarSign, pluginId: null, adminOnly: false, staffPageKey: "orders" },
      { title: "メッセージ統合", url: "/messages", icon: MessageSquare, pluginId: null, adminOnly: false, staffPageKey: "orders" },
      { title: "レビュー管理", url: "/reviews", icon: Star, pluginId: null, adminOnly: false, staffPageKey: "orders" },
      { title: "返品・返金管理", url: "/returns", icon: RotateCcw, pluginId: null, adminOnly: false, staffPageKey: "orders" },
      { title: "出品テンプレート", url: "/listing-templates", icon: FileText, pluginId: null, adminOnly: false, staffPageKey: "listing_templates" },
    ],
  },
  {
    label: "分析・レポート",
    icon: BarChart3,
    items: [
      { title: "売上分析", url: "/analytics", icon: BarChart3, pluginId: null, adminOnly: false, staffPageKey: "analytics", featureKey: "analytics" },
      { title: "広告費管理", url: "/ad-costs", icon: Megaphone, pluginId: null, adminOnly: false, staffPageKey: "analytics", featureKey: "analytics", planRequired: "standard" },
      { title: "SNSダッシュボード", url: "/sns/dashboard", icon: Share2, pluginId: null, adminOnly: false, staffPageKey: "analytics" },
      { title: "依存度分析", url: "/dependency-analysis", icon: GitBranch, pluginId: null, adminOnly: false, staffPageKey: "dependency_analysis", planRequired: "standard" },
      { title: "月次レポート", url: "/reports", icon: FileBarChart, pluginId: null, adminOnly: false, staffPageKey: "analytics", featureKey: "reports", planRequired: "pro" },
      { title: "アラート", url: "/alerts", icon: Bell, pluginId: null, adminOnly: false, staffPageKey: "alerts", featureKey: "alerts", planRequired: "standard" },
      { title: "INSIGHT", url: "/insights", icon: Brain, pluginId: null, adminOnly: false, staffPageKey: "insights" },
    ],
  },
  {
    label: "AIO（AI最適化）",
    icon: Bot,
    items: [
      { title: "AIOダッシュボード", url: "/aio", icon: Bot, pluginId: null, adminOnly: false, staffPageKey: "analytics" },
      { title: "商品データ整備チェック", url: "/aio/audits", icon: ClipboardCheck, pluginId: null, adminOnly: false, staffPageKey: "analytics", planRequired: "standard" },
      { title: "FAQ自動補完", url: "/aio/faqs", icon: HelpCircle, pluginId: null, adminOnly: false, staffPageKey: "analytics", planRequired: "standard" },
      { title: "AIOヘルススコア", url: "/aio/health", icon: Activity, pluginId: null, adminOnly: false, staffPageKey: "analytics", planRequired: "standard" },
      { title: "改善提案", url: "/aio/suggestions", icon: Lightbulb, pluginId: null, adminOnly: false, staffPageKey: "analytics", planRequired: "standard" },
      { title: "AI流入計測", url: "/aio/traffic", icon: TrendingUp, pluginId: null, adminOnly: false, staffPageKey: "analytics", planRequired: "pro" },
      { title: "商品説明再構成", url: "/aio/rewrites", icon: FileText, pluginId: null, adminOnly: false, staffPageKey: "analytics", planRequired: "pro" },
      { title: "競合比較分析", url: "/aio/competitors", icon: BarChart, pluginId: null, adminOnly: false, staffPageKey: "analytics", planRequired: "pro" },
    ],
  },
  {
    label: "自動化",
    icon: Zap,
    items: [
      { title: "自動処理ルール", url: "/automation-rules", icon: Zap, pluginId: null, adminOnly: false, staffPageKey: "orders", planRequired: "standard" },
      { title: "価格自動ルール", url: "/price-rules", icon: DollarSign, pluginId: null, adminOnly: false, staffPageKey: "price_rules", planRequired: "standard" },
      { title: "メール通知", url: "/email-templates", icon: Mail, pluginId: null, adminOnly: false, staffPageKey: "settings", featureKey: "email_automation", planRequired: "standard" },
      { title: "Webhook管理", url: "/webhooks", icon: Webhook, pluginId: null, adminOnly: false, staffPageKey: "settings", systemAdminOnly: true },
    ],
  },
  {
    label: "サポート",
    icon: HeadphonesIcon,
    items: [
      { title: "サポート", url: "/support", icon: HeadphonesIcon, pluginId: null, adminOnly: false, staffPageKey: "support" },
      { title: "マニュアル", url: "/manual", icon: BookOpen, pluginId: null, adminOnly: false, staffPageKey: "support" },
      { title: "機能ガイド", url: "/features", icon: FileText, pluginId: null, adminOnly: false, staffPageKey: "support" },
    ],
  },
];

const osMenuItems: MenuItem[] = [
  { title: "経営判断ダッシュボード", url: "/decision-os", icon: ShieldAlert, pluginId: null, adminOnly: true, staffPageKey: null },
  { title: "AI分析・予測", url: "/ai-analysis", icon: Sparkles, pluginId: null, adminOnly: true, staffPageKey: null },
  { title: "在庫最適化", url: "/inventory-optimization", icon: PackageSearch, pluginId: null, adminOnly: true, staffPageKey: null },
  { title: "エンジン設定", url: "/engine-config", icon: Settings2, pluginId: null, adminOnly: true, staffPageKey: null, systemAdminOnly: true },
  { title: "コンサルマニュアル", url: "/os-manual", icon: BookOpen, pluginId: null, adminOnly: true, staffPageKey: null },
];

const settingsMenuItems: MenuItem[] = [
  { title: "EC接続設定", url: "/connections", icon: Link2, pluginId: null, adminOnly: false, staffPageKey: "settings" },
  { title: "在庫プッシュ同期", url: "/inventory-sync", icon: ArrowUpDown, pluginId: null, adminOnly: false, staffPageKey: "products" },
  { title: "同期ログ", url: "/logs", icon: History, pluginId: null, adminOnly: false, staffPageKey: "sync_logs" },
  { title: "メンバー管理", url: "/members", icon: UserCog, pluginId: null, adminOnly: true, staffPageKey: null },
  { title: "プラグイン設定", url: "/plugin-settings", icon: Puzzle, pluginId: null, adminOnly: true, staffPageKey: null },
  { title: "CommitRev連携", url: "/commitrev", icon: Zap, pluginId: null, adminOnly: true, staffPageKey: null },
  { title: "SNS連携設定", url: "/sns/settings", icon: Share2, pluginId: null, adminOnly: false, staffPageKey: "settings" },
  { title: "プラン管理", url: "/plan", icon: CreditCard, pluginId: null, adminOnly: false, staffPageKey: "settings" },
  { title: "送り状自動化", url: "/yupuri-settings", icon: Printer, pluginId: null, adminOnly: false, staffPageKey: "shipments", featureKey: "carrier" },
  { title: "公開APIキー管理", url: "/api-keys", icon: Key, pluginId: null, adminOnly: true, staffPageKey: null },
  { title: "APIドキュメント", url: "/api-docs", icon: BookMarked, pluginId: null, adminOnly: false, staffPageKey: "settings", systemAdminOnly: true },
  { title: "アカウント設定", url: "/settings", icon: Settings, pluginId: null, adminOnly: false, staffPageKey: "settings" },
];

const adminCategories: MenuCategory[] = [
  {
    label: "テナント管理",
    icon: Building2,
    items: [
      { title: "テナント一覧", url: "/admin", icon: Building2, pluginId: null, adminOnly: false, staffPageKey: null },
      { title: "ユーザー管理", url: "/admin/users", icon: Users, pluginId: null, adminOnly: false, staffPageKey: null },
      { title: "申込管理", url: "/admin/applications", icon: FileText, pluginId: null, adminOnly: false, staffPageKey: null },
    ],
  },
  {
    label: "運用設定",
    icon: Settings,
    items: [
      { title: "プラン設定管理", url: "/plan-config", icon: Shield, pluginId: null, adminOnly: false, staffPageKey: null },
      { title: "基本設定", url: "/admin/settings", icon: Settings2, pluginId: null, adminOnly: false, staffPageKey: null },
      { title: "APIキー設定", url: "/admin/api-settings", icon: CreditCard, pluginId: null, adminOnly: false, staffPageKey: null },
      { title: "メール・通知設定", url: "/admin/mail-notification", icon: Mail, pluginId: null, adminOnly: false, staffPageKey: null },
      { title: "外部連携・Webhook", url: "/admin/integrations", icon: Webhook, pluginId: null, adminOnly: false, staffPageKey: null },
      { title: "メール設定", url: "/email-templates", icon: Mail, pluginId: null, adminOnly: false, staffPageKey: null },
      { title: "送り状自動化", url: "/yupuri-settings", icon: Printer, pluginId: null, adminOnly: false, staffPageKey: null },
      { title: "CommitRev連携", url: "/commitrev", icon: Zap, pluginId: null, adminOnly: false, staffPageKey: null },
    ],
  },
  {
    label: "分析",
    icon: TrendingUp,
    items: [
      { title: "テナント分析", url: "/admin/tenant-analysis", icon: BarChart3, pluginId: null, adminOnly: false, staffPageKey: null },
      { title: "アップセルモニター", url: "/admin/upsell-monitor", icon: Zap, pluginId: null, adminOnly: false, staffPageKey: null },
      { title: "全体トリガー", url: "/admin/global-triggers", icon: Target, pluginId: null, adminOnly: false, staffPageKey: null },
      { title: "セキュリティ", url: "/admin/security", icon: Shield, pluginId: null, adminOnly: false, staffPageKey: null },
    ],
  },
  {
    label: "サポート",
    icon: HeadphonesIcon,
    items: [
      { title: "問い合わせ", url: "/admin/inquiries", icon: MessageSquare, pluginId: null, adminOnly: false, staffPageKey: null },
      { title: "チケット管理", url: "/admin/tickets", icon: Ticket, pluginId: null, adminOnly: false, staffPageKey: null },
      { title: "サポートメニュー", url: "/admin/support-menus", icon: CreditCard, pluginId: null, adminOnly: false, staffPageKey: null },
    ],
  },
];

function getRoleBadge(role: string) {
  switch (role) {
    case "system_admin":
      return <Badge variant="destructive" className="text-[10px] px-1.5 py-0">SysAdmin</Badge>;
    case "org_admin":
      return <Badge variant="default" className="text-[10px] px-1.5 py-0">管理者</Badge>;
    case "staff":
      return <Badge variant="outline" className="text-[10px] px-1.5 py-0">スタッフ</Badge>;
    default:
      return <Badge variant="secondary" className="text-[10px] px-1.5 py-0">メンバー</Badge>;
  }
}

function filterItems(items: MenuItem[], activePlugins: string[], isOrgAdmin: boolean, isStaff: boolean, hasPageAccess: (key: StaffPageKey) => boolean, isFeatureUnlocked?: (key: string) => boolean, isSystemAdmin?: boolean, effectivePlan?: string) {
  return items.filter(item => {
    if (item.pluginId !== null && !activePlugins.includes(item.pluginId)) return false;
    if (item.systemAdminOnly && !isSystemAdmin) return false;
    if (item.adminOnly && !isOrgAdmin) return false;
    if (isStaff && item.staffPageKey && !hasPageAccess(item.staffPageKey)) return false;
    if (item.featureKey && isFeatureUnlocked && !isFeatureUnlocked(item.featureKey)) return false;
    if (item.planRequired === "standard" && effectivePlan === "free") return false;
    if (item.planRequired === "pro" && effectivePlan !== "pro") return false;
    return true;
  });
}

function categoryContainsLocation(category: MenuCategory, location: string) {
  return category.items.some(item => item.url === location);
}

function renderCategories(categories: MenuCategory[], location: string) {
  return categories.map((category) => {
    if (category.standalone) {
      const item = category.items[0];
      return (
        <SidebarMenuItem key={item.title}>
          <SidebarMenuButton
            asChild
            isActive={location === item.url}
            data-testid={`nav-${item.url.replace("/", "") || "dashboard"}`}
          >
            <Link href={item.url}>
              <item.icon className="h-4 w-4" />
              <span>{item.title}</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      );
    }

    const isOpen = categoryContainsLocation(category, location);

    return (
      <Collapsible
        key={category.label}
        defaultOpen={isOpen}
        className="group/collapsible"
      >
        <SidebarMenuItem>
          <CollapsibleTrigger asChild>
            <SidebarMenuButton
              data-testid={`nav-category-${category.label}`}
            >
              <category.icon className="h-4 w-4" />
              <span>{category.label}</span>
              <ChevronRight className="ml-auto h-4 w-4 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
            </SidebarMenuButton>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <SidebarMenuSub>
              {category.items.map((item) => (
                <SidebarMenuSubItem key={item.title}>
                  <SidebarMenuSubButton
                    asChild
                    isActive={location === item.url}
                    data-testid={`nav-${item.url.replace(/^\//, "").replace(/\//g, "-") || "dashboard"}`}
                  >
                    <Link href={item.url}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              ))}
            </SidebarMenuSub>
          </CollapsibleContent>
        </SidebarMenuItem>
      </Collapsible>
    );
  });
}

export function AppSidebar() {
  const [location] = useLocation();
  const { user, logout, isLoggingOut } = useAuth();
  const { role, isOrgAdmin, isSystemAdmin, isStaff, hasPageAccess } = useUserRole();
  const { mode } = useBrand();
  const { isUnlocked } = useFeatureUnlocks();
  const { planType: orgPlanType } = usePlan();

  const { data: pluginsData } = useQuery<{ plugins: string[] }>({
    queryKey: ["/api/user/plugins"],
    enabled: !!user,
    staleTime: 30 * 1000,
  });

  const activePlugins = pluginsData?.plugins || [];

  const showEscms = mode === "escms" || mode === "both";
  const showOs = mode === "os" || mode === "both";

  const featureCheck = isSystemAdmin ? undefined : isUnlocked;
  const effectivePlan = isSystemAdmin ? "pro" : orgPlanType;

  const visibleOsItems = showOs ? filterItems(osMenuItems, activePlugins, isOrgAdmin, isStaff, hasPageAccess, featureCheck, isSystemAdmin, effectivePlan) : [];
  const visibleSettingsItems = filterItems(settingsMenuItems, activePlugins, isOrgAdmin, isStaff, hasPageAccess, featureCheck, isSystemAdmin, effectivePlan);

  const visibleCategories = showEscms
    ? escmsCategories
        .map(cat => ({
          ...cat,
          items: filterItems(cat.items, activePlugins, isOrgAdmin, isStaff, hasPageAccess, featureCheck, isSystemAdmin, effectivePlan),
        }))
        .filter(cat => cat.items.length > 0)
    : [];

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        {isSystemAdmin ? (
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-destructive">
              <Shield className="h-5 w-5 text-destructive-foreground" />
            </div>
            <div>
              <h1 className="text-base font-semibold leading-tight" data-testid="text-brand-name">ESCMS Admin</h1>
              <p className="text-xs text-muted-foreground">システム管理</p>
            </div>
          </div>
        ) : mode === "os" ? (
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md" style={{ background: "hsl(var(--os-primary))" }}>
              <Activity className="h-5 w-5" style={{ color: "hsl(var(--os-primary-foreground))" }} />
            </div>
            <div>
              <h1 className="text-base font-semibold leading-tight" data-testid="text-brand-name">EC判断OS</h1>
              <p className="text-xs text-muted-foreground">経営判断エンジン</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <img src="/escms-logo.png" alt="ESCMS" className="h-9 w-auto" data-testid="img-brand-logo" />
            <div className="flex-1">
              <h1 className="text-base font-semibold leading-tight" data-testid="text-brand-name">ESCMS</h1>
              <p className="text-[10px] text-muted-foreground tracking-wide">Ecommerce Strategic Control Management System</p>
            </div>
          </div>
        )}
      </SidebarHeader>
      {!isSystemAdmin && user && (
        <div className="px-4 pb-2 flex justify-end">
          <NotificationBell />
        </div>
      )}
      <SidebarContent>
        {isSystemAdmin ? (
          <>
            {adminCategories.map((category) => (
              <SidebarGroup key={category.label}>
                <SidebarGroupLabel>{category.label}</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {category.items.map((item) => (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                          asChild
                          isActive={location === item.url}
                          data-testid={`nav-${item.url.replace(/^\//, "").replace(/\//g, "-") || "admin"}`}
                        >
                          <Link href={item.url}>
                            <item.icon className="h-4 w-4" />
                            <span>{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            ))}
          </>
        ) : (
          <>
            {visibleCategories.length > 0 && (
              <SidebarGroup>
                {mode === "both" && (
                  <SidebarGroupLabel>
                    <div className="flex items-center gap-1.5">
                      <div className="flex h-4 w-4 items-center justify-center rounded bg-primary">
                        <ShoppingCart className="h-2.5 w-2.5 text-primary-foreground" />
                      </div>
                      <span>ESCMS</span>
                    </div>
                  </SidebarGroupLabel>
                )}
                {mode !== "both" && <SidebarGroupLabel>メインメニュー</SidebarGroupLabel>}
                <SidebarGroupContent>
                  <SidebarMenu>
                    {renderCategories(visibleCategories, location)}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            )}

            {visibleOsItems.length > 0 && (
              <SidebarGroup>
                <SidebarGroupLabel>
                  <div className="flex items-center gap-1.5">
                    <div className="flex h-4 w-4 items-center justify-center rounded" style={{ background: "hsl(var(--os-primary))" }}>
                      <Activity className="h-2.5 w-2.5" style={{ color: "hsl(var(--os-primary-foreground))" }} />
                    </div>
                    <span>{mode === "os" ? "メインメニュー" : "EC判断OS"}</span>
                    {mode === "both" && <Badge variant="outline" className="text-[9px] px-1 py-0 ml-1">Pro</Badge>}
                  </div>
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {visibleOsItems.map((item) => (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                          asChild
                          isActive={location === item.url}
                          data-testid={`nav-${item.url.replace("/", "")}`}
                        >
                          <Link href={item.url}>
                            <item.icon className="h-4 w-4" />
                            <span>{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            )}

            <SidebarGroup>
              <SidebarGroupLabel>設定</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {visibleSettingsItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        isActive={location === item.url}
                        data-testid={`nav-${item.url.replace("/", "")}`}
                      >
                        <Link href={item.url}>
                          <item.icon className="h-4 w-4" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </>
        )}
      </SidebarContent>
      <SidebarFooter className="p-4">
        <div className="flex flex-col gap-3">
          {user && (
            <Link href="/settings">
              <div className="flex items-center gap-2 text-sm rounded-md px-1 py-1 hover:bg-muted transition-colors cursor-pointer" data-testid="link-user-settings">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted shrink-0">
                  <span className="text-xs font-medium">
                    {user.lastName?.charAt(0) || user.email?.charAt(0)?.toUpperCase()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="truncate font-medium text-sm">
                      {user.lastName} {user.firstName}
                    </p>
                    {getRoleBadge(role)}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {user.email}
                  </p>
                </div>
                <Settings className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              </div>
            </Link>
          )}
          <button
            onClick={() => logout()}
            disabled={isLoggingOut}
            className="flex items-center gap-2 w-full px-3 py-2 text-sm rounded-md hover-elevate active-elevate-2 text-muted-foreground hover:text-foreground transition-colors"
            data-testid="button-logout"
          >
            <LogOut className="h-4 w-4" />
            <span>{isLoggingOut ? "ログアウト中..." : "ログアウト"}</span>
          </button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
