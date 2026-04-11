import { lazy, Suspense, useMemo } from "react";
import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/lib/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { EmailVerificationBanner } from "@/components/email-verification-banner";
import { OnboardingWizard } from "@/components/onboarding-wizard";
import { useAuth } from "@/hooks/use-auth";
import { useUserRole } from "@/hooks/use-user-role";
import { BrandContext, createBrandConfig, useBrand } from "@/hooks/use-brand";
import { Loader2, Activity, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { StaffPageKey } from "@shared/schema";
import { UpsellNotification } from "@/components/upsell-notification";
import { FeatureGate } from "@/components/feature-gate";
import { CommandPalette, openCommandPalette } from "@/components/command-palette";

const Landing = lazy(() => import("@/pages/landing"));
const Company = lazy(() => import("@/pages/company"));
const Privacy = lazy(() => import("@/pages/privacy"));
const Terms = lazy(() => import("@/pages/terms"));
const Tokusho = lazy(() => import("@/pages/tokusho"));
const Dashboard = lazy(() => import("@/pages/dashboard"));
const Orders = lazy(() => import("@/pages/orders"));
const OrderDetail = lazy(() => import("@/pages/order-detail"));
const Connections = lazy(() => import("@/pages/connections"));
const Shipments = lazy(() => import("@/pages/shipments"));
const PurchaseOrders = lazy(() => import("@/pages/purchase-orders"));
const SyncLogs = lazy(() => import("@/pages/sync-logs"));
const Admin = lazy(() => import("@/pages/admin"));
const Customers = lazy(() => import("@/pages/customers"));
const CustomerDetail = lazy(() => import("@/pages/customer-detail"));
const Settings = lazy(() => import("@/pages/settings"));
const AuthPage = lazy(() => import("@/pages/auth"));
const PluginSettings = lazy(() => import("@/pages/plugin-settings"));
const Products = lazy(() => import("@/pages/products"));
const SkuMappings = lazy(() => import("@/pages/sku-mappings"));
const AutomationRules = lazy(() => import("@/pages/automation-rules"));
const EmailTemplates = lazy(() => import("@/pages/email-templates"));
const Analytics = lazy(() => import("@/pages/analytics"));
const Manual = lazy(() => import("@/pages/manual"));
const Contact = lazy(() => import("@/pages/contact"));
const Affiliate = lazy(() => import("@/pages/affiliate"));
const AffiliateTerms = lazy(() => import("@/pages/affiliate-terms"));
const AffiliateTier2 = lazy(() => import("@/pages/affiliate-tier2"));
const Brochure = lazy(() => import("@/pages/brochure"));
const FeaturesGuide = lazy(() => import("@/pages/features-guide"));
const MangaEc01 = lazy(() => import("@/pages/manga-ec-01"));
const MangaHub = lazy(() => import("@/pages/manga"));
const MangaHubPage = lazy(() => import("@/pages/manga-hub"));
const MangaJitsuwa = lazy(() => import("@/pages/manga-jitsuwa"));
const MangaPlatform = lazy(() => import("@/pages/manga-platform"));
const MangaSeason = lazy(() => import("@/pages/manga-season"));
const MangaNewbie = lazy(() => import("@/pages/manga-newbie"));
const MangaTerms = lazy(() => import("@/pages/manga-terms"));
const MangaLaw = lazy(() => import("@/pages/manga-law"));
const Alerts = lazy(() => import("@/pages/alerts"));
const DependencyAnalysis = lazy(() => import("@/pages/dependency-analysis"));
const Webhooks = lazy(() => import("@/pages/webhooks"));
const Insights = lazy(() => import("@/pages/insights"));
const EngineConfig = lazy(() => import("@/pages/engine-config"));
const PlanConfig = lazy(() => import("@/pages/plan-config"));
const Support = lazy(() => import("@/pages/support"));
const SupportTicketDetail = lazy(() => import("@/pages/support-ticket-detail"));
const AdminTickets = lazy(() => import("@/pages/admin-tickets"));
const AdminSupportMenus = lazy(() => import("@/pages/admin-support-menus"));
const CustomerMerge = lazy(() => import("@/pages/customer-merge"));
const Members = lazy(() => import("@/pages/members"));
const ResetPassword = lazy(() => import("@/pages/reset-password"));
const Plan = lazy(() => import("@/pages/plan"));
const AdCosts = lazy(() => import("@/pages/ad-costs"));
const InventoryOptimization = lazy(() => import("@/pages/inventory-optimization"));
const Reports = lazy(() => import("@/pages/reports"));
const AiAnalysis = lazy(() => import("@/pages/ai-analysis"));
const DecisionOs = lazy(() => import("@/pages/decision-os"));
const OsManual = lazy(() => import("@/pages/os-manual"));
const CommitRevSettings = lazy(() => import("@/pages/commitrev-settings"));
const SnsSettings = lazy(() => import("@/pages/sns-settings"));
const SnsDashboard = lazy(() => import("@/pages/sns-dashboard"));
const AioDashboard = lazy(() => import("@/pages/aio-dashboard"));
const AioAudits = lazy(() => import("@/pages/aio-audits"));
const AioFaqs = lazy(() => import("@/pages/aio-faqs"));
const AioHealth = lazy(() => import("@/pages/aio-health"));
const AioSuggestions = lazy(() => import("@/pages/aio-suggestions"));
const AioTraffic = lazy(() => import("@/pages/aio-traffic"));
const AioRewrites = lazy(() => import("@/pages/aio-rewrites"));
const AioCompetitors = lazy(() => import("@/pages/aio-competitors"));
const InventorySync = lazy(() => import("@/pages/inventory-sync"));
const ProductListing = lazy(() => import("@/pages/product-listing"));
const PriceUpdate = lazy(() => import("@/pages/price-update"));
const Messages = lazy(() => import("@/pages/messages"));
const ReviewsPage = lazy(() => import("@/pages/reviews"));
const ReturnsPage = lazy(() => import("@/pages/returns"));
const YupuriSettings = lazy(() => import("@/pages/yupuri-settings"));
const Warehouses = lazy(() => import("@/pages/warehouses"));
const PriceRulesPage = lazy(() => import("@/pages/price-rules"));
const ListingTemplates = lazy(() => import("@/pages/listing-templates"));
const Apply = lazy(() => import("@/pages/apply"));
const ColorMeApp = lazy(() => import("@/pages/colorme-app"));
const ColorMeComplete = lazy(() => import("@/pages/colorme-complete"));
const ApiKeys = lazy(() => import("@/pages/api-keys"));
const ApiDocs = lazy(() => import("@/pages/api-docs"));
const Register = lazy(() => import("@/pages/register"));
const VerifyEmailSent = lazy(() => import("@/pages/verify-email-sent"));
const VerifyEmail = lazy(() => import("@/pages/verify-email"));
const NotFound = lazy(() => import("@/pages/not-found"));

function PageLoader() {
  return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="h-7 w-7 animate-spin text-muted-foreground" />
    </div>
  );
}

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
  if (isLoading) return <PageLoader />;
  if (isStaff && !hasPageAccess(pageKey)) return <AccessDenied />;
  return <>{children}</>;
}

function AdminOnlyGuard({ children }: { children: React.ReactNode }) {
  const { isOrgAdmin, isLoading } = useUserRole();
  if (isLoading) return <PageLoader />;
  if (!isOrgAdmin) return <AccessDenied />;
  return <>{children}</>;
}

function SystemAdminGuard({ children }: { children: React.ReactNode }) {
  const { isSystemAdmin, isLoading } = useUserRole();
  if (isLoading) return <PageLoader />;
  if (!isSystemAdmin) return <AccessDenied />;
  return <>{children}</>;
}

function Router() {
  return (
    <Suspense fallback={<PageLoader />}>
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
        <Route path="/sns/settings">{() => <StaffGuard pageKey="settings"><SnsSettings /></StaffGuard>}</Route>
        <Route path="/sns/dashboard">{() => <StaffGuard pageKey="analytics"><SnsDashboard /></StaffGuard>}</Route>
        <Route path="/aio">{() => <StaffGuard pageKey="analytics"><AioDashboard /></StaffGuard>}</Route>
        <Route path="/aio/audits">{() => <StaffGuard pageKey="analytics"><AioAudits /></StaffGuard>}</Route>
        <Route path="/aio/faqs">{() => <StaffGuard pageKey="analytics"><AioFaqs /></StaffGuard>}</Route>
        <Route path="/aio/health">{() => <StaffGuard pageKey="analytics"><AioHealth /></StaffGuard>}</Route>
        <Route path="/aio/suggestions">{() => <StaffGuard pageKey="analytics"><AioSuggestions /></StaffGuard>}</Route>
        <Route path="/aio/traffic">{() => <StaffGuard pageKey="analytics"><AioTraffic /></StaffGuard>}</Route>
        <Route path="/aio/rewrites">{() => <StaffGuard pageKey="analytics"><AioRewrites /></StaffGuard>}</Route>
        <Route path="/aio/competitors">{() => <StaffGuard pageKey="analytics"><AioCompetitors /></StaffGuard>}</Route>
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
        <Route path="/api-keys">{() => <AdminOnlyGuard><ApiKeys /></AdminOnlyGuard>}</Route>
        <Route path="/api-docs" component={ApiDocs} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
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
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="hidden sm:flex items-center gap-2 text-muted-foreground h-8 px-3"
                onClick={openCommandPalette}
                data-testid="button-open-search"
              >
                <Search className="h-3.5 w-3.5" />
                <span className="text-xs">検索</span>
                <kbd className="ml-1 hidden sm:inline-flex items-center gap-0.5 rounded border bg-muted px-1 text-[10px] font-mono text-muted-foreground">⌘K</kbd>
              </Button>
              <ThemeToggle />
            </div>
          </header>
          <EmailVerificationBanner />
          <main className="flex-1 overflow-auto">
            <Router />
          </main>
        </div>
      </div>
      <UpsellNotification />
      <OnboardingWizard />
      <CommandPalette />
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
    <Suspense fallback={<div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}>
      <Switch>
        <Route path="/manual" component={Manual} />
        <Route path="/contact" component={Contact} />
        <Route path="/partner" component={Affiliate} />
        <Route path="/partner-terms" component={AffiliateTerms} />
        <Route path="/partner-tier2" component={AffiliateTier2} />
        <Route path="/affiliate">{() => <Redirect to="/partner" />}</Route>
        <Route path="/affiliate-terms">{() => <Redirect to="/partner-terms" />}</Route>
        <Route path="/affiliate-tier2">{() => <Redirect to="/partner-tier2" />}</Route>
        <Route path="/brochure" component={Brochure} />
        <Route path="/features" component={FeaturesGuide} />
        <Route path="/manga/jitsuwa/:id" component={MangaJitsuwa} />
        <Route path="/manga/jitsuwa"><Redirect to="/manga/jitsuwa/1" /></Route>
        <Route path="/manga/platform/:id" component={MangaPlatform} />
        <Route path="/manga/platform"><Redirect to="/manga/platform/1" /></Route>
        <Route path="/manga/season/:id" component={MangaSeason} />
        <Route path="/manga/season"><Redirect to="/manga/season/1" /></Route>
        <Route path="/manga/newbie/:id" component={MangaNewbie} />
        <Route path="/manga/newbie"><Redirect to="/manga/newbie/1" /></Route>
        <Route path="/manga/terms/:id" component={MangaTerms} />
        <Route path="/manga/terms"><Redirect to="/manga/terms/1" /></Route>
        <Route path="/manga/law/:id" component={MangaLaw} />
        <Route path="/manga/law"><Redirect to="/manga/law/1" /></Route>
        <Route path="/manga/:id" component={MangaHub} />
        <Route path="/manga" component={MangaHubPage} />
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
        <Route path="/register">
          {isAuthenticated ? <Redirect to="/" /> : <Register />}
        </Route>
        <Route path="/verify-email-sent" component={VerifyEmailSent} />
        <Route path="/verify-email" component={VerifyEmail} />
        <Route path="/reset-password" component={ResetPassword} />
        <Route path="/">
          {isAuthenticated ? <AuthenticatedLayout /> : <Landing />}
        </Route>
        <Route>
          {isAuthenticated ? <AuthenticatedLayout /> : <Redirect to="/auth" />}
        </Route>
      </Switch>
    </Suspense>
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
