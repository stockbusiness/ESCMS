import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/lib/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";
import Landing from "@/pages/landing";
import Company from "@/pages/company";
import Privacy from "@/pages/privacy";
import Terms from "@/pages/terms";
import Dashboard from "@/pages/dashboard";
import Orders from "@/pages/orders";
import OrderDetail from "@/pages/order-detail";
import Connections from "@/pages/connections";
import Shipments from "@/pages/shipments";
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
import ApiKeys from "@/pages/api-keys";
import ApiDocs from "@/pages/api-docs";
import Manual from "@/pages/manual";
import Contact from "@/pages/contact";
import Brochure from "@/pages/brochure";
import Alerts from "@/pages/alerts";
import DependencyAnalysis from "@/pages/dependency-analysis";
import Webhooks from "@/pages/webhooks";
import Insights from "@/pages/insights";
import EngineConfig from "@/pages/engine-config";
import Support from "@/pages/support";
import SupportTicketDetail from "@/pages/support-ticket-detail";
import AdminTickets from "@/pages/admin-tickets";
import AdminSupportMenus from "@/pages/admin-support-menus";
import CustomerMerge from "@/pages/customer-merge";
import Members from "@/pages/members";
import ResetPassword from "@/pages/reset-password";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/orders" component={Orders} />
      <Route path="/orders/:id" component={OrderDetail} />
      <Route path="/customers" component={Customers} />
      <Route path="/customers/merge" component={CustomerMerge} />
      <Route path="/customers/:id" component={CustomerDetail} />
      <Route path="/connections" component={Connections} />
      <Route path="/shipments" component={Shipments} />
      <Route path="/logs" component={SyncLogs} />
      <Route path="/admin" component={Admin} />
      <Route path="/products" component={Products} />
      <Route path="/sku-mappings" component={SkuMappings} />
      <Route path="/plugin-settings" component={PluginSettings} />
      <Route path="/automation-rules" component={AutomationRules} />
      <Route path="/email-templates" component={EmailTemplates} />
      <Route path="/analytics" component={Analytics} />
      <Route path="/api-keys" component={ApiKeys} />
      <Route path="/api-docs" component={ApiDocs} />
      <Route path="/settings" component={Settings} />
      <Route path="/alerts" component={Alerts} />
      <Route path="/dependency-analysis" component={DependencyAnalysis} />
      <Route path="/webhooks" component={Webhooks} />
      <Route path="/insights" component={Insights} />
      <Route path="/engine-config" component={EngineConfig} />
      <Route path="/members" component={Members} />
      <Route path="/support" component={Support} />
      <Route path="/support/tickets/:id" component={SupportTicketDetail} />
      <Route path="/admin/tickets" component={AdminTickets} />
      <Route path="/admin/support-menus" component={AdminSupportMenus} />
      <Route component={NotFound} />
    </Switch>
  );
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
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <ThemeToggle />
          </header>
          <main className="flex-1 overflow-auto">
            <Router />
          </main>
        </div>
      </div>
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
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="oms-theme">
        <TooltipProvider>
          <AppContent />
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
