import { useMemo } from "react";
import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/lib/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { useAuth } from "@/hooks/use-auth";
import { useUserRole } from "@/hooks/use-user-role";
import { BrandContext, createBrandConfig, useBrand } from "@/hooks/use-brand";
import { Loader2, Activity, ShoppingCart } from "lucide-react";
import type { StaffPageKey } from "@shared/schema";
import { UpsellNotification } from "@/components/upsell-notification";
import { FeatureGate } from "@/components/feature-gate";

import Landing from "@/pages/landing";
import Company from "@/pages/company";
import Privacy from "@/pages/privacy";
import Terms from "@/pages/terms";
import Tokusho from "@/pages/tokusho";
import Dashboard from "@/pages/dashboard";
import Orders from "@/pages/orders";
import OrderDetail from "@/pages/order-detail";
import Connections from "@/pages/connections";
import Shipments from "@/pages/shipments";
import PurchaseOrders from "@/pages/purchase-orders";
import SyncLogs from "@/pages/sync-logs";
import Admin from "@/pages/admin";
import Customers from "@/pages/customers";
import CustomerDetail from "@/pages/customer-detail";
import Settings from "@/pages/settings";
import AuthPage from "@/pages/auth";
import PluginSettings from "@/pages/plugin-settings";
import Products from "@/pages/products";
import SkuMappings from "@/pages/sku-mappings";
import AutomationRules from "@/pages/automation-rules";
import EmailTemplates from "@/pages/email-templates";
import Analytics from "@/pages/analytics";
import Manual from "@/pages/manual";
import Contact from "@/pages/contact";
import Brochure from "@/pages/brochure";
import Alerts from "@/pages/alerts";
import DependencyAnalysis from "@/pages/dependency-analysis";
import Webhooks from "@/pages/webhooks";
import Insights from "@/pages/insights";
import EngineConfig from "@/pages/engine-config";
import PlanConfig from "@/pages/plan-config";
import Support from "@/pages/support";
import SupportTicketDetail from "@/pages/support-ticket-detail";
import AdminTickets from "@/pages/admin-tickets";
import AdminSupportMenus from "@/pages/admin-support-menus";
import CustomerMerge from "@/pages/customer-merge";
import Members from "@/pages/members";
import ResetPassword from "@/pages/reset-password";
import Plan from "@/pages/plan";
import AdCosts from "@/pages/ad-costs";
import InventoryOptimization from "@/pages/inventory-optimization";
import Reports from "@/pages/reports";
import AiAnalysis from "@/pages/ai-analysis";
import DecisionOs from "@/pages/decision-os";
import OsManual from "@/pages/os-manual";
import CommitRevSettings from "@/pages/commitrev-settings";
import InventorySync from "@/pages/inventory-sync";
import ProductListing from "@/pages/product-listing";
import PriceUpdate from "@/pages/price-update";
import Messages from "@/pages/messages";
import ReviewsPage from "@/pages/reviews";
import ReturnsPage from "@/pages/returns";
import YupuriSettings from "@/pages/yupuri-settings";
import Warehouses from "@/pages/warehouses";
import PriceRulesPage from "@/pages/price-rules";
import ListingTemplates from "@/pages/listing-templates";
import Apply from "@/pages/apply";
import ColorMeApp from "@/pages/colorme-app";
import ColorMeComplete from "@/pages/colorme-complete";
import NotFound from "@/pages/not-found";

function AccessDenied() {
  return (
    <div className="flex flex-col items-center justify-center h-64 gap-4" data-testid="access-denied">
      <p className="text-lg font-medium text-muted-foreground">このページへのアクセス権限がありません</p>
      <p className="text-sm text-muted-foreground">管理者にお問い合わせください</p>
    </div>
  );
}

function StaffGuard({ pageKey, children }: { pageKey: StaffPageKey; children: React.ReactNode }) {
  const { isStaff, hasPageAccess, isLoading } = useUserRole();
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (isStaff && !hasPageAccess(pageKey)) {
    return <AccessDenied />;
  }
  return <>{children}</>;
}

function AdminOnlyGuard({ children }: { children: React.ReactNode }) {
  const { isOrgAdmin, isLoading } = useUserRole();
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!isOrgAdmin) {
    return <AccessDenied />;
  }
  return <>{children}</>;
}

function SystemAdminGuard({ children }: { children: React.ReactNode }) {
  const { isSystemAdmin, isLoading } = useUserRole();
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!isSystemAdmin) {
    return <AccessDenied />;
  }
  return <>{children}</>;
}

function Router() {
  return (
    <Switch>
      <Route path="/">{() => <StaffGuard pageKey="dashboard"><Dashboard /></StaffGuard>}</Route>
      <Route path="/orders">{() => <StaffGuard pageKey="orders"><Orders /></StaffGuard>}</Route>
      <Route path="/orders/:id">{() => <StaffGuard pageKey="orders"><OrderDetail /></StaffGuard>}</Route>
      <Route path="/customers">{() => <StaffGuard pageKey="customers"><FeatureGate featureKey="customers"><Customers /></FeatureGate></StaffGuard>}</Route>
      <Route path="/customers/merge">{() => <StaffGuard pageKey="customer_merge"><FeatureGate featureKey="customers"><CustomerMerge /></FeatureGate></StaffGuard>}</Route>
      <Route path="/customers/:id">{() => <StaffGuard pageKey="customers"><FeatureGate featureKey="customers"><CustomerDetail /></FeatureGate></StaffGuard>}</Route>
      <Route path="/connections">{() => <StaffGuard pageKey="connections"><Connections /></StaffGuard>}</Route>
      <Route path="/shipments">{() => <StaffGuard pageKey="shipments"><Shipments /></StaffGuard>}</Route>
      <Route path="/purchase-orders">{() => <StaffGuard pageKey="purchase_orders"><PurchaseOrders /></StaffGuard>}</Route>
      <Route path="/logs">{() => <StaffGuard pageKey="sync_logs"><SyncLogs /></StaffGuard>}</Route>
      <Route path="/admin/users">{() => <SystemAdminGuard><Admin section="users" /></SystemAdminGuard>}</Route>
      <Route path="/admin/plugins">{() => <SystemAdminGuard><Admin section="plugins" /></SystemAdminGuard>}</Route>
      <Route path="/admin/settings">{() => <SystemAdminGuard><Admin section="settings" /></SystemAdminGuard>}</Route>
      <Route path="/admin/api-settings">{() => <SystemAdminGuard><Admin section="api-settings" /></SystemAdminGuard>}</Route>
      <Route path="/admin/mail-notification">{() => <SystemAdminGuard><Admin section="mail-notification" /></SystemAdminGuard>}</Route>
      <Route path="/admin/integrations">{() => <SystemAdminGuard><Admin section="integrations" /></SystemAdminGuard>}</Route>
      <Route path="/admin/inquiries">{() => <SystemAdminGuard><Admin section="inquiries" /></SystemAdminGuard>}</Route>
      <Route path="/admin/applications">{() => <SystemAdminGuard><Admin section="applications" /></SystemAdminGuard>}</Route>
      <Route path="/admin/tenant-analysis">{() => <SystemAdminGuard><Admin section="tenant-analysis" /></SystemAdminGuard>}</Route>
      <Route path="/admin/upsell-monitor">{() => <SystemAdminGuard><Admin section="upsell-monitor" /></SystemAdminGuard>}</Route>
      <Route path="/admin/global-triggers">{() => <SystemAdminGuard><Admin section="global-triggers" /></SystemAdminGuard>}</Route>
      <Route path="/admin/security">{() => <SystemAdminGuard><Admin section="security" /></SystemAdminGuard>}</Route>
      <Route path="/admin">{() => <SystemAdminGuard><Admin section="organizations" /></SystemAdminGuard>}</Route>
      <Route path="/products">{() => <StaffGuard pageKey="products"><Products /></StaffGuard>}</Route>
      <Route path="/sku-mappings">{() => <StaffGuard pageKey="sku_mappings"><FeatureGate featureKey="sku_mappings"><SkuMappings /></FeatureGate></StaffGuard>}</Route>
      <Route path="/plugin-settings">{() => <AdminOnlyGuard><PluginSettings /></AdminOnlyGuard>}</Route>
      <Route path="/automation-rules">{() => <StaffGuard pageKey="automation_rules"><AutomationRules /></StaffGuard>}</Route>
      <Route path="/email-templates">{() => <StaffGuard pageKey="email_templates"><FeatureGate featureKey="email_automation"><EmailTemplates /></FeatureGate></StaffGuard>}</Route>
      <Route path="/analytics">{() => <StaffGuard pageKey="analytics"><FeatureGate featureKey="analytics"><Analytics /></FeatureGate></StaffGuard>}</Route>
      <Route path="/ad-costs">{() => <StaffGuard pageKey="analytics"><FeatureGate featureKey="analytics"><AdCosts /></FeatureGate></StaffGuard>}</Route>
      <Route path="/reports">{() => <StaffGuard pageKey="analytics"><FeatureGate featureKey="reports"><Reports /></FeatureGate></StaffGuard>}</Route>
      <Route path="/settings">{() => <StaffGuard pageKey="settings"><Settings /></StaffGuard>}</Route>
      <Route path="/alerts">{() => <StaffGuard pageKey="alerts"><FeatureGate featureKey="alerts"><Alerts /></FeatureGate></StaffGuard>}</Route>
      <Route path="/dependency-analysis">{() => <StaffGuard pageKey="dependency_analysis"><DependencyAnalysis /></StaffGuard>}</Route>
      <Route path="/webhooks">{() => <StaffGuard pageKey="settings"><Webhooks /></StaffGuard>}</Route>
      <Route path="/insights">{() => <StaffGuard pageKey="insights"><Insights /></StaffGuard>}</Route>
      <Route path="/engine-config">{() => <AdminOnlyGuard><EngineConfig /></AdminOnlyGuard>}</Route>
      <Route path="/plan-config">{() => <AdminOnlyGuard><PlanConfig /></AdminOnlyGuard>}</Route>
      <Route path="/inventory-optimization">{() => <StaffGuard pageKey="inventory_optimization"><InventoryOptimization /></StaffGuard>}</Route>
      <Route path="/ai-analysis">{() => <StaffGuard pageKey="analytics"><AiAnalysis /></StaffGuard>}</Route>
      <Route path="/decision-os">{() => <StaffGuard pageKey="analytics"><DecisionOs /></StaffGuard>}</Route>
      <Route path="/members">{() => <AdminOnlyGuard><Members /></AdminOnlyGuard>}</Route>
      <Route path="/os-manual">{() => <AdminOnlyGuard><OsManual /></AdminOnlyGuard>}</Route>
      <Route path="/commitrev">{() => <StaffGuard pageKey="settings"><CommitRevSettings /></StaffGuard>}</Route>
      <Route path="/inventory-sync">{() => <StaffGuard pageKey="products"><InventorySync /></StaffGuard>}</Route>
      <Route path="/product-listing">{() => <StaffGuard pageKey="orders"><ProductListing /></StaffGuard>}</Route>
      <Route path="/price-update">{() => <StaffGuard pageKey="orders"><PriceUpdate /></StaffGuard>}</Route>
      <Route path="/messages">{() => <StaffGuard pageKey="orders"><Messages /></StaffGuard>}</Route>
      <Route path="/reviews">{() => <StaffGuard pageKey="orders"><ReviewsPage /></StaffGuard>}</Route>
      <Route path="/returns">{() => <StaffGuard pageKey="orders"><ReturnsPage /></StaffGuard>}</Route>
      <Route path="/yupuri-settings">{() => <StaffGuard pageKey="shipments"><FeatureGate featureKey="carrier"><YupuriSettings /></FeatureGate></StaffGuard>}</Route>
      <Route path="/warehouses">{() => <StaffGuard pageKey="warehouses"><Warehouses /></StaffGuard>}</Route>
      <Route path="/price-rules">{() => <StaffGuard pageKey="price_rules"><PriceRulesPage /></StaffGuard>}</Route>
      <Route path="/listing-templates">{() => <StaffGuard pageKey="listing_templates"><ListingTemplates /></StaffGuard>}</Route>
      <Route path="/plan" component={Plan} />
      <Route path="/support">{() => <StaffGuard pageKey="support"><Support /></StaffGuard>}</Route>
      <Route path="/support/tickets/:id">{() => <StaffGuard pageKey="support"><SupportTicketDetail /></StaffGuard>}</Route>
      <Route path="/admin/tickets">{() => <SystemAdminGuard><AdminTickets /></SystemAdminGuard>}</Route>
      <Route path="/admin/support-menus">{() => <SystemAdminGuard><AdminSupportMenus /></SystemAdminGuard>}</Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function HeaderBrandIndicator() {
  const { mode, isOsPage } = useBrand();
  const [location] = useLocation();

  if (mode !== "both") return null;

  const onOsPage = isOsPage(location);

  if (onOsPage) {
    return (
      <div className="flex items-center gap-2">
        <div className="flex h-6 w-6 items-center justify-center rounded" style={{ background: "hsl(var(--os-primary))" }}>
          <Activity className="h-3.5 w-3.5" style={{ color: "hsl(var(--os-primary-foreground))" }} />
        </div>
        <span className="text-sm font-medium" data-testid="text-header-brand">EC判断OS</span>
      </div>
    );
  }

  return null;
}

function AuthenticatedLayout() {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex flex-col flex-1 overflow-hidden">
          <header className="flex items-center justify-between gap-4 border-b px-4 h-14 shrink-0">
            <div className="flex items-center gap-3">
              <SidebarTrigger data-testid="button-sidebar-toggle" />
              <HeaderBrandIndicator />
            </div>
            <ThemeToggle />
          </header>
          <main className="flex-1 overflow-auto">
            <Router />
          </main>
        </div>
      </div>
      <UpsellNotification />
    </SidebarProvider>
  );
}

function AppContent() {
  const { isLoading, isAuthenticated } = useAuth();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <Switch>
      <Route path="/">
        {isAuthenticated ? <AuthenticatedLayout /> : <Landing />}
      </Route>
      <Route path="/manual" component={Manual} />
      <Route path="/contact" component={Contact} />
      <Route path="/brochure" component={Brochure} />
      <Route path="/company" component={Company} />
      <Route path="/privacy" component={Privacy} />
      <Route path="/terms" component={Terms} />
      <Route path="/tokusho" component={Tokusho} />
      <Route path="/apply" component={Apply} />
      <Route path="/apps/colorme" component={ColorMeApp} />
      <Route path="/apps/colorme/complete" component={ColorMeComplete} />
      <Route path="/auth">
        {isAuthenticated ? <Redirect to="/" /> : <AuthPage />}
      </Route>
      <Route path="/reset-password" component={ResetPassword} />
      <Route>
        {isAuthenticated ? <AuthenticatedLayout /> : <Redirect to="/auth" />}
      </Route>
    </Switch>
  );
}

function App() {
  const brandConfig = useMemo(() => createBrandConfig(), []);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="oms-theme">
        <BrandContext.Provider value={brandConfig}>
          <TooltipProvider>
            <AppContent />
            <Toaster />
          </TooltipProvider>
        </BrandContext.Provider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
