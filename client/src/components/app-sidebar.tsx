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
  Key,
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
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useUserRole } from "@/hooks/use-user-role";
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
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";

import type { StaffPageKey } from "@shared/schema";

const mainMenuItems: { title: string; url: string; icon: any; pluginId: string | null; adminOnly: boolean; staffPageKey: StaffPageKey | null }[] = [
  { title: "ダッシュボード", url: "/", icon: LayoutDashboard, pluginId: null, adminOnly: false, staffPageKey: "dashboard" },
  { title: "受注一覧", url: "/orders", icon: ShoppingCart, pluginId: null, adminOnly: false, staffPageKey: "orders" },
  { title: "出荷管理", url: "/shipments", icon: Truck, pluginId: null, adminOnly: false, staffPageKey: "shipments" },
  { title: "顧客管理", url: "/customers", icon: Users, pluginId: null, adminOnly: false, staffPageKey: "customers" },
  { title: "名寄せ管理", url: "/customers/merge", icon: Merge, pluginId: null, adminOnly: false, staffPageKey: "customer_merge" },
  { title: "在庫・商品管理", url: "/products", icon: Package, pluginId: null, adminOnly: false, staffPageKey: "products" },
  { title: "SKUマッピング", url: "/sku-mappings", icon: Link2, pluginId: null, adminOnly: false, staffPageKey: "sku_mappings" },
  { title: "発注・仕入管理", url: "/purchase-orders", icon: ClipboardList, pluginId: null, adminOnly: false, staffPageKey: "purchase_orders" },
  { title: "売上分析", url: "/analytics", icon: BarChart3, pluginId: null, adminOnly: false, staffPageKey: "analytics" },
  { title: "広告費管理", url: "/ad-costs", icon: Megaphone, pluginId: null, adminOnly: false, staffPageKey: "analytics" },
  { title: "依存度分析", url: "/dependency-analysis", icon: GitBranch, pluginId: null, adminOnly: false, staffPageKey: "dependency_analysis" },
  { title: "月次レポート", url: "/reports", icon: FileBarChart, pluginId: null, adminOnly: false, staffPageKey: "analytics" },
  { title: "アラート", url: "/alerts", icon: Bell, pluginId: null, adminOnly: false, staffPageKey: "alerts" },
  { title: "INSIGHT", url: "/insights", icon: Brain, pluginId: null, adminOnly: false, staffPageKey: "insights" },
  { title: "在庫最適化", url: "/inventory-optimization", icon: PackageSearch, pluginId: null, adminOnly: true, staffPageKey: null },
  { title: "経営判断OS", url: "/decision-os", icon: ShieldAlert, pluginId: null, adminOnly: true, staffPageKey: null },
  { title: "AI分析・予測", url: "/ai-analysis", icon: Sparkles, pluginId: null, adminOnly: true, staffPageKey: null },
  { title: "自動処理ルール", url: "/automation-rules", icon: Zap, pluginId: null, adminOnly: true, staffPageKey: null },
  { title: "メール通知", url: "/email-templates", icon: Mail, pluginId: null, adminOnly: true, staffPageKey: null },
  { title: "Webhook管理", url: "/webhooks", icon: Webhook, pluginId: null, adminOnly: true, staffPageKey: null },
  { title: "サポート", url: "/support", icon: HeadphonesIcon, pluginId: null, adminOnly: false, staffPageKey: "support" },
];

const settingsMenuItems: { title: string; url: string; icon: any; pluginId: string | null; adminOnly: boolean; staffPageKey: StaffPageKey | null }[] = [
  { title: "EC接続設定", url: "/connections", icon: Link2, pluginId: null, adminOnly: false, staffPageKey: "settings" },
  { title: "同期ログ", url: "/logs", icon: History, pluginId: null, adminOnly: false, staffPageKey: "sync_logs" },
  { title: "メンバー管理", url: "/members", icon: UserCog, pluginId: null, adminOnly: true, staffPageKey: null },
  { title: "プラグイン設定", url: "/plugin-settings", icon: Puzzle, pluginId: null, adminOnly: true, staffPageKey: null },
  { title: "APIキー管理", url: "/api-keys", icon: Key, pluginId: null, adminOnly: true, staffPageKey: null },
  { title: "APIドキュメント", url: "/api-docs", icon: BookOpen, pluginId: null, adminOnly: false, staffPageKey: "api_docs" },
  { title: "CommitRev連携", url: "/commitrev", icon: Zap, pluginId: null, adminOnly: false, staffPageKey: "settings" },
  { title: "判断エンジン設定", url: "/engine-config", icon: Settings2, pluginId: null, adminOnly: true, staffPageKey: null },
  { title: "プラン管理", url: "/plan", icon: CreditCard, pluginId: null, adminOnly: false, staffPageKey: "settings" },
  { title: "アカウント設定", url: "/settings", icon: Settings, pluginId: null, adminOnly: false, staffPageKey: "settings" },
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

export function AppSidebar() {
  const [location] = useLocation();
  const { user, logout, isLoggingOut } = useAuth();
  const { role, isOrgAdmin, isSystemAdmin, isStaff, hasPageAccess } = useUserRole();

  const { data: pluginsData } = useQuery<{ plugins: string[] }>({
    queryKey: ["/api/user/plugins"],
    enabled: !!user,
    staleTime: 30 * 1000,
  });

  const activePlugins = pluginsData?.plugins || [];

  const visibleMainItems = mainMenuItems.filter(item => {
    if (item.pluginId !== null && !activePlugins.includes(item.pluginId)) return false;
    if (item.adminOnly && !isOrgAdmin) return false;
    if (isStaff && item.staffPageKey && !hasPageAccess(item.staffPageKey)) return false;
    return true;
  });

  const visibleSettingsItems = settingsMenuItems.filter(item => {
    if (item.pluginId !== null && !activePlugins.includes(item.pluginId)) return false;
    if (item.adminOnly && !isOrgAdmin) return false;
    if (isStaff && item.staffPageKey && !hasPageAccess(item.staffPageKey)) return false;
    return true;
  });

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary">
            <ShoppingCart className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-base font-semibold leading-tight">ESCMS</h1>
            <p className="text-xs text-muted-foreground">EC受注一元管理</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>メインメニュー</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {visibleMainItems.map((item) => (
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
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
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
              {isSystemAdmin && (
                <>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      isActive={location === "/admin"}
                      data-testid="nav-admin"
                    >
                      <Link href="/admin">
                        <Shield className="h-4 w-4" />
                        <span>管理者</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      isActive={location === "/admin/tickets"}
                      data-testid="nav-admin-tickets"
                    >
                      <Link href="/admin/tickets">
                        <Ticket className="h-4 w-4" />
                        <span>チケット管理</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      isActive={location === "/admin/support-menus"}
                      data-testid="nav-admin-support-menus"
                    >
                      <Link href="/admin/support-menus">
                        <CreditCard className="h-4 w-4" />
                        <span>サポートメニュー</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-4">
        <div className="flex flex-col gap-3">
          {user && (
            <div className="flex items-center gap-2 text-sm">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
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
            </div>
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
