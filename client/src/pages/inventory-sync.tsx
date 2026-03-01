import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  RefreshCw,
  ArrowUpDown,
  Store,
  CheckCircle,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient, sendUpsellEvent } from "@/lib/queryClient";
import { formatJapaneseDate } from "@/lib/format";

const platformNames: Record<string, string> = {
  amazon_jp: "Amazon JP",
  amazon_us: "Amazon US",
  shopify: "Shopify",
  wix: "WIX",
  rakuten: "楽天市場",
  yahoo_shopping: "Yahoo!ショッピング",
  base: "BASE",
  color_me: "カラーミーショップ",
  qoo10: "Qoo10",
  ebay: "eBay",
  etsy: "Etsy",
  makeshop: "MakeShop",
  au_pay: "au PAY マーケット",
  mercari_shops: "メルカリShops",
  stores_jp: "STORES",
  futureshop: "futureshop",
};

interface SyncSetting {
  id: string;
  organizationId: string;
  storeId: string;
  pushEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

interface StoreInfo {
  id: string;
  name: string;
  platform: string;
  isActive: boolean;
  connection: unknown;
}

interface SyncLog {
  id: string;
  organizationId: string;
  storeId: string;
  productId: string;
  sku: string;
  previousQuantity: number;
  newQuantity: number;
  status: string;
  errorMessage: string | null;
  createdAt: string;
}

function SettingsSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((i) => (
        <Card key={i}>
          <CardContent className="flex items-center justify-between gap-4 p-4">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-md" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>
            <Skeleton className="h-6 w-11 rounded-full" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function LogsSkeleton() {
  return (
    <div className="space-y-2">
      {[1, 2, 3, 4, 5].map((i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}

export default function InventorySync() {
  const [activeTab, setActiveTab] = useState("settings");
  const { toast } = useToast();

  const { data: settings, isLoading: settingsLoading } = useQuery<SyncSetting[]>({
    queryKey: ["/api/inventory-sync/settings"],
  });

  const { data: stores, isLoading: storesLoading } = useQuery<StoreInfo[]>({
    queryKey: ["/api/stores"],
  });

  const { data: logs, isLoading: logsLoading, refetch: refetchLogs } = useQuery<SyncLog[]>({
    queryKey: ["/api/inventory-sync/logs", "?limit=50"],
    enabled: activeTab === "logs",
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ storeId, pushEnabled }: { storeId: string; pushEnabled: boolean }) => {
      const res = await apiRequest("PUT", "/api/inventory-sync/settings", { storeId, pushEnabled });
      return res.json();
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/inventory-sync/settings"] });
      const store = stores?.find((s) => s.id === variables.storeId);
      if (variables.pushEnabled) {
        sendUpsellEvent("inventory_sync_daily", "usage", { storeId: variables.storeId, storeName: store?.name });
      }
      toast({
        title: variables.pushEnabled ? "プッシュ同期を有効にしました" : "プッシュ同期を無効にしました",
        description: store ? `${store.name} (${platformNames[store.platform] || store.platform})` : undefined,
      });
    },
    onError: () => {
      toast({
        title: "エラー",
        description: "設定の更新に失敗しました",
        variant: "destructive",
      });
    },
  });

  const getSettingForStore = (storeId: string): boolean => {
    const setting = settings?.find((s) => s.storeId === storeId);
    return setting?.pushEnabled ?? false;
  };

  const getStoreName = (storeId: string): string => {
    const store = stores?.find((s) => s.id === storeId);
    return store?.name ?? storeId;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "success":
        return (
          <Badge data-testid={`badge-status-${status}`}>
            <CheckCircle className="mr-1 h-3 w-3" />
            成功
          </Badge>
        );
      case "failed":
        return (
          <Badge variant="destructive" data-testid={`badge-status-${status}`}>
            <XCircle className="mr-1 h-3 w-3" />
            失敗
          </Badge>
        );
      case "skipped":
        return (
          <Badge variant="secondary" data-testid={`badge-status-${status}`}>
            <AlertTriangle className="mr-1 h-3 w-3" />
            スキップ
          </Badge>
        );
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-page-title">在庫プッシュ同期</h1>
        <p className="text-muted-foreground" data-testid="text-page-description">
          ESCMSの在庫変更を各ECモールに自動で反映します
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} data-testid="tabs-inventory-sync">
        <TabsList>
          <TabsTrigger value="settings" data-testid="tab-settings">
            <Store className="mr-2 h-4 w-4" />
            在庫同期設定
          </TabsTrigger>
          <TabsTrigger value="logs" data-testid="tab-logs">
            <ArrowUpDown className="mr-2 h-4 w-4" />
            同期ログ
          </TabsTrigger>
        </TabsList>

        <TabsContent value="settings" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">店舗別プッシュ同期設定</CardTitle>
            </CardHeader>
            <CardContent>
              {settingsLoading || storesLoading ? (
                <SettingsSkeleton />
              ) : stores && stores.length > 0 ? (
                <div className="space-y-4">
                  {stores.map((store) => (
                    <div
                      key={store.id}
                      className="flex items-center justify-between gap-4 rounded-md border p-4"
                      data-testid={`setting-row-${store.id}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-md bg-muted">
                          <Store className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="font-medium" data-testid={`text-store-name-${store.id}`}>
                            {store.name}
                          </p>
                          <p className="text-sm text-muted-foreground" data-testid={`text-store-platform-${store.id}`}>
                            {platformNames[store.platform] || store.platform}
                          </p>
                        </div>
                      </div>
                      <Switch
                        checked={getSettingForStore(store.id)}
                        onCheckedChange={(checked) =>
                          toggleMutation.mutate({ storeId: store.id, pushEnabled: checked })
                        }
                        disabled={toggleMutation.isPending}
                        data-testid={`switch-push-${store.id}`}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Store className="h-12 w-12 text-muted-foreground/30 mb-4" />
                  <p className="text-muted-foreground">店舗が登録されていません</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-lg">同期ログ</CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetchLogs()}
                disabled={logsLoading}
                data-testid="button-refresh-logs"
              >
                <RefreshCw className={`mr-2 h-4 w-4 ${logsLoading ? "animate-spin" : ""}`} />
                更新
              </Button>
            </CardHeader>
            <CardContent>
              {logsLoading ? (
                <LogsSkeleton />
              ) : logs && logs.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>日時</TableHead>
                        <TableHead>店舗</TableHead>
                        <TableHead>SKU</TableHead>
                        <TableHead className="text-right">変更前</TableHead>
                        <TableHead className="text-right">変更後</TableHead>
                        <TableHead>ステータス</TableHead>
                        <TableHead>エラー</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {logs.map((log) => (
                        <TableRow key={log.id} data-testid={`log-row-${log.id}`}>
                          <TableCell className="whitespace-nowrap text-sm" data-testid={`text-log-date-${log.id}`}>
                            {formatJapaneseDate(log.createdAt)}
                          </TableCell>
                          <TableCell data-testid={`text-log-store-${log.id}`}>
                            {getStoreName(log.storeId)}
                          </TableCell>
                          <TableCell className="font-mono text-sm" data-testid={`text-log-sku-${log.id}`}>
                            {log.sku}
                          </TableCell>
                          <TableCell className="text-right" data-testid={`text-log-prev-qty-${log.id}`}>
                            {log.previousQuantity}
                          </TableCell>
                          <TableCell className="text-right" data-testid={`text-log-new-qty-${log.id}`}>
                            {log.newQuantity}
                          </TableCell>
                          <TableCell data-testid={`text-log-status-${log.id}`}>
                            {getStatusBadge(log.status)}
                          </TableCell>
                          <TableCell className="max-w-[200px] truncate text-sm text-muted-foreground" data-testid={`text-log-error-${log.id}`}>
                            {log.errorMessage || "-"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <ArrowUpDown className="h-12 w-12 text-muted-foreground/30 mb-4" />
                  <p className="text-muted-foreground">同期ログがありません</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
