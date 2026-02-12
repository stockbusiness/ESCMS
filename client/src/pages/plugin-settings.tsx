import { useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Puzzle, Loader2, CreditCard, ExternalLink } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { PluginWithStatus } from "@shared/schema";

const categoryLabels: Record<string, string> = {
  core: "基本機能",
  ec_integration: "EC連携",
  operations: "運用管理",
  analytics: "分析",
  automation: "自動化",
};

export default function PluginSettings() {
  const { toast } = useToast();

  const { data: orgs } = useQuery<{ id: string; organizationId: string; organization: { id: string } }[]>({
    queryKey: ["/api/user/organizations"],
  });

  const orgId = orgs?.[0]?.organizationId;

  const { data: plugins, isLoading } = useQuery<PluginWithStatus[]>({
    queryKey: ["/api/organizations", orgId, "plugins"],
    enabled: !!orgId,
  });

  const { data: stripeConfig } = useQuery<{ publishableKey: string | null; configured: boolean }>({
    queryKey: ["/api/stripe/config"],
  });

  const urlParams = new URLSearchParams(window.location.search);
  const paymentSuccess = urlParams.get("success") === "true";
  const paymentCancelled = urlParams.get("cancelled") === "true";
  const paymentPluginId = urlParams.get("plugin");

  useEffect(() => {
    if (paymentSuccess && paymentPluginId) {
      toast({ title: "決済完了", description: "プラグインが有効化されました" });
      queryClient.invalidateQueries({ queryKey: ["/api/organizations", orgId, "plugins"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/plugins"] });
      window.history.replaceState({}, "", "/plugin-settings");
    }
    if (paymentCancelled) {
      toast({ title: "決済キャンセル", description: "決済がキャンセルされました", variant: "destructive" });
      window.history.replaceState({}, "", "/plugin-settings");
    }
  }, [paymentSuccess, paymentCancelled, paymentPluginId]);

  const toggleMutation = useMutation({
    mutationFn: async ({ pluginId, enable }: { pluginId: string; enable: boolean }) => {
      const action = enable ? "enable" : "disable";
      await apiRequest("POST", `/api/organizations/${orgId}/plugins/${pluginId}/${action}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/organizations", orgId, "plugins"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/plugins"] });
    },
    onError: (error: Error) => {
      toast({
        title: "エラー",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const checkoutMutation = useMutation({
    mutationFn: async ({ pluginId }: { pluginId: string }) => {
      const res = await apiRequest("POST", `/api/organizations/${orgId}/plugins/${pluginId}/checkout`);
      return res.json();
    },
    onSuccess: (data) => {
      if (data.free) {
        queryClient.invalidateQueries({ queryKey: ["/api/organizations", orgId, "plugins"] });
        queryClient.invalidateQueries({ queryKey: ["/api/user/plugins"] });
        toast({ title: "プラグインを有効化しました" });
      } else if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      }
    },
    onError: (error: Error) => {
      toast({
        title: "エラー",
        description: error.message || "決済セッションの作成に失敗しました",
        variant: "destructive",
      });
    },
  });

  if (isLoading || !plugins) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const activePlugins = plugins.filter(p => p.isEnabled);
  const monthlyCost = activePlugins.reduce((sum, p) => sum + p.monthlyPrice, 0);

  const grouped = plugins.reduce<Record<string, PluginWithStatus[]>>((acc, plugin) => {
    const cat = plugin.category;
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(plugin);
    return acc;
  }, {});

  const categoryOrder = ["core", "ec_integration", "operations", "analytics", "automation"];
  const sortedCategories = categoryOrder.filter(c => grouped[c]);

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3">
        <Puzzle className="h-6 w-6" />
        <h1 className="text-2xl font-bold" data-testid="text-page-title">プラグイン設定</h1>
      </div>

      {!stripeConfig?.configured && (
        <Alert>
          <CreditCard className="h-4 w-4" />
          <AlertDescription>
            Stripe決済が未設定のため、有料プラグインの購入ができません。管理者にStripe APIキーの設定を依頼してください。
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap gap-4">
        <Card className="flex-1 min-w-[200px]">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">有効なプラグイン</p>
            <p className="text-2xl font-bold" data-testid="text-active-count">{activePlugins.length}</p>
          </CardContent>
        </Card>
        <Card className="flex-1 min-w-[200px]">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">月額費用（税別）</p>
            <p className="text-2xl font-bold" data-testid="text-monthly-cost">¥{monthlyCost.toLocaleString()}</p>
          </CardContent>
        </Card>
      </div>

      {sortedCategories.map(category => (
        <div key={category} className="space-y-3">
          <h2 className="text-lg font-semibold" data-testid={`text-category-${category}`}>
            {categoryLabels[category] || category}
          </h2>
          <div className="grid gap-3">
            {grouped[category].map(plugin => (
              <Card key={plugin.id} data-testid={`plugin-card-${plugin.id}`}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between gap-4 flex-wrap">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium" data-testid={`text-plugin-name-${plugin.id}`}>
                          {plugin.name}
                        </span>
                        {plugin.isCore && (
                          <Badge variant="secondary" data-testid={`badge-core-${plugin.id}`}>基本</Badge>
                        )}
                        <span className="text-sm text-muted-foreground" data-testid={`text-plugin-price-${plugin.id}`}>
                          {plugin.monthlyPrice === 0 ? "無料" : `¥${plugin.monthlyPrice.toLocaleString()}/月`}
                        </span>
                        {plugin.subscriptionStatus === "active" && (
                          <Badge variant="default" className="gap-1" data-testid={`badge-subscription-${plugin.id}`}>
                            <CreditCard className="w-3 h-3" />
                            サブスクリプション有効
                          </Badge>
                        )}
                        {plugin.subscriptionStatus === "pending" && (
                          <Badge variant="secondary" data-testid={`badge-pending-${plugin.id}`}>
                            決済待ち
                          </Badge>
                        )}
                        {plugin.subscriptionStatus === "past_due" && (
                          <Badge variant="destructive" data-testid={`badge-past-due-${plugin.id}`}>
                            支払い遅延
                          </Badge>
                        )}
                      </div>
                      {plugin.description && (
                        <p className="text-sm text-muted-foreground mt-1" data-testid={`text-plugin-desc-${plugin.id}`}>
                          {plugin.description}
                        </p>
                      )}
                    </div>
                    <div className="shrink-0">
                      {plugin.isCore ? (
                        <Switch
                          checked={true}
                          disabled
                          data-testid={`switch-plugin-${plugin.id}`}
                        />
                      ) : (
                        <Switch
                          checked={!!plugin.isEnabled}
                          disabled={toggleMutation.isPending || checkoutMutation.isPending || (!plugin.isEnabled && plugin.monthlyPrice > 0 && !stripeConfig?.configured)}
                          onCheckedChange={(checked) => {
                            if (checked && plugin.monthlyPrice > 0) {
                              checkoutMutation.mutate({ pluginId: plugin.id });
                            } else {
                              toggleMutation.mutate({ pluginId: plugin.id, enable: checked });
                            }
                          }}
                          data-testid={`switch-plugin-${plugin.id}`}
                        />
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
