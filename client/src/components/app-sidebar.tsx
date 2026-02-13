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
  Ticket,
  CreditCard,
  Merge,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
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

const mainMenuItems = [
  { title: "ダッシュボード", url: "/", icon: LayoutDashboard, pluginId: null },
  { title: "受注一覧", url: "/orders", icon: ShoppingCart, pluginId: null },
  { title: "出荷管理", url: "/shipments", icon: Truck, pluginId: "shipment_management" },
  { title: "顧客管理", url: "/customers", icon: Users, pluginId: "customer_management" },
  { title: "名寄せ管理", url: "/customers/merge", icon: Merge, pluginId: null },
  { title: "在庫・商品管理", url: "/products", icon: Package, pluginId: "inventory_management" },
  { title: "SKUマッピング", url: "/sku-mappings", icon: Link2, pluginId: "inventory_management" },
  { title: "自動処理ルール", url: "/automation-rules", icon: Zap, pluginId: "automation_rules" },
  { title: "メール通知", url: "/email-templates", icon: Mail, pluginId: "email_automation" },
  { title: "売上分析", url: "/analytics", icon: BarChart3, pluginId: "advanced_analytics" },
  { title: "アラート", url: "/alerts", icon: Bell, pluginId: null },
  { title: "依存度分析", url: "/dependency-analysis", icon: GitBranch, pluginId: "advanced_analytics" },
  { title: "Webhook管理", url: "/webhooks", icon: Webhook, pluginId: null },
  { title: "INSIGHT", url: "/insights", icon: Brain, pluginId: null },
  { title: "サポート", url: "/support", icon: HeadphonesIcon, pluginId: null },
];

const settingsMenuItems = [
  { title: "EC接続設定", url: "/connections", icon: Link2, pluginId: null },
  { title: "同期ログ", url: "/logs", icon: History, pluginId: "sync_logs" },
  { title: "プラグイン設定", url: "/plugin-settings", icon: Puzzle, pluginId: null },
  { title: "APIキー管理", url: "/api-keys", icon: Key, pluginId: null },
  { title: "APIドキュメント", url: "/api-docs", icon: BookOpen, pluginId: null },
  { title: "判断エンジン設定", url: "/engine-config", icon: Settings2, pluginId: null },
  { title: "アカウント設定", url: "/settings", icon: Settings, pluginId: null },
];

export function AppSidebar() {
  const [location] = useLocation();
  const { user, logout, isLoggingOut } = useAuth();

  const { data: isAdminData } = useQuery<{ isSystemAdmin: boolean }>({
    queryKey: ["/api/user/is-admin"],
    enabled: !!user,
    staleTime: 30 * 1000,
    retry: 1,
    queryFn: async () => {
      const res = await fetch("/api/user/is-admin", {
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 401) {
          return { isSystemAdmin: false };
        }
        throw new Error("Failed to check admin status");
      }
      return res.json();
    },
  });

  const { data: pluginsData } = useQuery<{ plugins: string[] }>({
    queryKey: ["/api/user/plugins"],
    enabled: !!user,
    staleTime: 30 * 1000,
  });

  const activePlugins = pluginsData?.plugins || [];

  const visibleMainItems = mainMenuItems.filter(
    item => item.pluginId === null || activePlugins.includes(item.pluginId)
  );

  const visibleSettingsItems = settingsMenuItems.filter(
    item => item.pluginId === null || activePlugins.includes(item.pluginId)
  );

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
              {isAdminData?.isSystemAdmin && (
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
                <p className="truncate font-medium text-sm">
                  {user.lastName} {user.firstName}
                </p>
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
