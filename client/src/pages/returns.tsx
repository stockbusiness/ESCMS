import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Store,
  CheckCircle,
  XCircle,
  AlertTriangle,
  RotateCcw,
  RefreshCw,
  Undo2,
  DollarSign,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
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

interface StoreInfo {
  id: string;
  name: string;
  platform: string;
  isActive: boolean;
}

interface ReturnRefundLog {
  id: string;
  organizationId: string;
  storeId: string;
  platform: string;
  storeName: string;
  orderId: string;
  action: string;
  amount: number | null;
  currency: string | null;
  reason: string | null;
  returnId: string | null;
  refundId: string | null;
  status: string;
  errorMessage: string | null;
  createdAt: string;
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

const SUPPORTED_RETURN_PLATFORMS = new Set([
  "amazon_jp", "amazon_us", "shopify", "rakuten", "base", "qoo10", "ebay", "etsy",
]);

export default function Returns() {
  const [activeTab, setActiveTab] = useState("form");
  const [actionType, setActionType] = useState<"return" | "refund">("return");
  const [orderId, setOrderId] = useState("");
  const [reason, setReason] = useState("");
  const [amount, setAmount] = useState("");
  const [selectedStoreIds, setSelectedStoreIds] = useState<string[]>([]);
  const [storeDialogOpen, setStoreDialogOpen] = useState(false);
  const [lastResults, setLastResults] = useState<any[]>([]);
  const { toast } = useToast();

  const { data: stores, isLoading: storesLoading } = useQuery<StoreInfo[]>({
    queryKey: ["/api/stores"],
  });

  const {
    data: logs,
    isLoading: logsLoading,
    refetch: refetchLogs,
  } = useQuery<ReturnRefundLog[]>({
    queryKey: ["/api/returns/logs"],
    enabled: activeTab === "logs",
  });

  const activeStores = stores?.filter((s) => s.isActive) ?? [];
  const supportedStores = activeStores.filter((s) => SUPPORTED_RETURN_PLATFORMS.has(s.platform));
  const unsupportedStores = activeStores.filter((s) => !SUPPORTED_RETURN_PLATFORMS.has(s.platform));

  const returnMutation = useMutation({
    mutationFn: async (params: any) => {
      const endpoint = params.action === "return" ? "/api/returns/return" : "/api/returns/refund";
      const res = await apiRequest("POST", endpoint, params.body);
      return res.json();
    },
    onSuccess: (data) => {
      setLastResults(data);
      queryClient.invalidateQueries({ queryKey: ["/api/returns/logs"] });
      setStoreDialogOpen(false);
      setSelectedStoreIds([]);
      setOrderId("");
      setReason("");
      setAmount("");
      const successCount = data.filter((r: any) => r.status === "success").length;
      const failedCount = data.filter((r: any) => r.status === "failed").length;
      const unsupportedCount = data.filter((r: any) => r.status === "unsupported").length;
      toast({
        title: `${actionType === "return" ? "返品" : "返金"}処理が完了しました`,
        description: `成功: ${successCount}件、失敗: ${failedCount}件、未対応: ${unsupportedCount}件`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "処理エラー",
        description: error.message || "処理に失敗しました",
        variant: "destructive",
      });
    },
  });

  const handleToggleStore = (storeId: string) => {
    const store = activeStores.find(s => s.id === storeId);
    if (store && !SUPPORTED_RETURN_PLATFORMS.has(store.platform)) return;
    setSelectedStoreIds((prev) =>
      prev.includes(storeId) ? prev.filter((id) => id !== storeId) : [...prev, storeId]
    );
  };

  const handleToggleAll = () => {
    if (selectedStoreIds.length === supportedStores.length) {
      setSelectedStoreIds([]);
    } else {
      setSelectedStoreIds(supportedStores.map((s) => s.id));
    }
  };

  const handleOpenStoreDialog = () => {
    if (!orderId.trim()) {
      toast({ title: "注文IDを入力してください", variant: "destructive" });
      return;
    }
    if (actionType === "refund" && amount && (isNaN(parseFloat(amount)) || parseFloat(amount) <= 0)) {
      toast({ title: "金額は0より大きい数値を入力してください", variant: "destructive" });
      return;
    }
    setSelectedStoreIds([]);
    setStoreDialogOpen(true);
  };

  const handleSubmit = () => {
    if (selectedStoreIds.length === 0) return;

    const body: any = {
      storeIds: selectedStoreIds,
      orderId: orderId.trim(),
      reason: reason.trim() || undefined,
    };

    if (actionType === "refund" && amount) {
      body.amount = parseFloat(amount);
      body.currency = "JPY";
    }

    returnMutation.mutate({ action: actionType, body });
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
      case "unsupported":
        return (
          <Badge variant="secondary" data-testid={`badge-status-${status}`}>
            <AlertTriangle className="mr-1 h-3 w-3" />
            未対応
          </Badge>
        );
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getActionBadge = (action: string) => {
    if (action === "return") {
      return (
        <Badge variant="outline" data-testid={`badge-action-${action}`}>
          <Undo2 className="mr-1 h-3 w-3" />
          返品
        </Badge>
      );
    }
    return (
      <Badge variant="outline" data-testid={`badge-action-${action}`}>
        <DollarSign className="mr-1 h-3 w-3" />
        返金
      </Badge>
    );
  };

  const allSelected = supportedStores.length > 0 && selectedStoreIds.length === supportedStores.length;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-page-title">
          返品・返金管理
        </h1>
        <p className="text-muted-foreground" data-testid="text-page-description">
          各ECプラットフォームの返品・返金処理を一元管理できます
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} data-testid="tabs-returns">
        <TabsList>
          <TabsTrigger value="form" data-testid="tab-form">
            <RotateCcw className="mr-2 h-4 w-4" />
            返品・返金処理
          </TabsTrigger>
          <TabsTrigger value="logs" data-testid="tab-logs">
            <RefreshCw className="mr-2 h-4 w-4" />
            処理ログ
          </TabsTrigger>
        </TabsList>

        <TabsContent value="form" className="mt-6 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">処理内容の入力</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Button
                  variant={actionType === "return" ? "default" : "outline"}
                  onClick={() => setActionType("return")}
                  data-testid="button-action-return"
                >
                  <Undo2 className="mr-2 h-4 w-4" />
                  返品処理
                </Button>
                <Button
                  variant={actionType === "refund" ? "default" : "outline"}
                  onClick={() => setActionType("refund")}
                  data-testid="button-action-refund"
                >
                  <DollarSign className="mr-2 h-4 w-4" />
                  返金処理
                </Button>
              </div>

              <div className="space-y-2">
                <Label htmlFor="order-id">注文ID *</Label>
                <Input
                  id="order-id"
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  placeholder="注文IDを入力してください"
                  data-testid="input-order-id"
                />
              </div>

              {actionType === "refund" && (
                <div className="space-y-2">
                  <Label htmlFor="amount">返金額（JPY）</Label>
                  <Input
                    id="amount"
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="全額返金の場合は空欄"
                    data-testid="input-amount"
                  />
                  <p className="text-xs text-muted-foreground">空欄の場合は全額返金として処理されます</p>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="reason">理由</Label>
                <Textarea
                  id="reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="返品・返金の理由を入力してください"
                  rows={3}
                  data-testid="input-reason"
                />
              </div>

              <Button
                onClick={handleOpenStoreDialog}
                disabled={!orderId.trim()}
                data-testid="button-select-stores"
              >
                <Store className="mr-2 h-4 w-4" />
                送信先店舗を選択
              </Button>
            </CardContent>
          </Card>

          {lastResults.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">処理結果</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {lastResults.map((result: any, idx: number) => (
                    <div key={`${result.storeId}-${idx}`} className="flex items-center justify-between rounded-md border p-3">
                      <div>
                        <p className="text-sm font-medium">{result.storeName}</p>
                        <p className="text-xs text-muted-foreground">
                          {platformNames[result.platform] || result.platform}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {getStatusBadge(result.status)}
                        {result.error && (
                          <span className="text-xs text-muted-foreground max-w-[250px] truncate">
                            {result.error}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="logs" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-lg">処理ログ</CardTitle>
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
                        <TableHead>種別</TableHead>
                        <TableHead>注文ID</TableHead>
                        <TableHead>金額</TableHead>
                        <TableHead>理由</TableHead>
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
                            <div>
                              <p className="text-sm font-medium">{log.storeName}</p>
                              <p className="text-xs text-muted-foreground">
                                {platformNames[log.platform] || log.platform}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell data-testid={`text-log-action-${log.id}`}>
                            {getActionBadge(log.action)}
                          </TableCell>
                          <TableCell className="text-sm font-mono" data-testid={`text-log-order-${log.id}`}>
                            {log.orderId}
                          </TableCell>
                          <TableCell className="text-sm" data-testid={`text-log-amount-${log.id}`}>
                            {log.amount ? `¥${log.amount.toLocaleString()}` : "-"}
                          </TableCell>
                          <TableCell className="max-w-[150px] truncate text-sm" data-testid={`text-log-reason-${log.id}`}>
                            {log.reason || "-"}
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
                  <RotateCcw className="h-12 w-12 text-muted-foreground/30 mb-4" />
                  <p className="text-muted-foreground">処理ログがありません</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={storeDialogOpen} onOpenChange={setStoreDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle data-testid="text-store-dialog-title">
              {actionType === "return" ? "返品" : "返金"}先店舗の選択
            </DialogTitle>
            <DialogDescription>
              処理対象の店舗を選択してください（注文ID: {orderId}）
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="flex items-center gap-2 mb-2">
              <Checkbox
                id="select-all-stores"
                checked={allSelected}
                onCheckedChange={handleToggleAll}
                data-testid="checkbox-select-all"
              />
              <label htmlFor="select-all-stores" className="text-sm font-medium cursor-pointer">
                {allSelected ? "すべて解除" : "すべて選択"}
              </label>
            </div>

            <div className="space-y-3 max-h-[300px] overflow-y-auto">
              {storesLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : activeStores.length > 0 ? (
                <>
                  {supportedStores.map((store) => (
                    <div
                      key={store.id}
                      className="flex items-center gap-3 rounded-md border p-3"
                      data-testid={`store-option-${store.id}`}
                    >
                      <Checkbox
                        id={`store-${store.id}`}
                        checked={selectedStoreIds.includes(store.id)}
                        onCheckedChange={() => handleToggleStore(store.id)}
                        data-testid={`checkbox-store-${store.id}`}
                      />
                      <label htmlFor={`store-${store.id}`} className="flex flex-1 items-center gap-2 cursor-pointer">
                        <Store className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">{store.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {platformNames[store.platform] || store.platform}
                          </p>
                        </div>
                      </label>
                    </div>
                  ))}
                  {unsupportedStores.map((store) => (
                    <div
                      key={store.id}
                      className="flex items-center gap-3 rounded-md border p-3 opacity-50"
                      data-testid={`store-option-unsupported-${store.id}`}
                    >
                      <Checkbox
                        id={`store-${store.id}`}
                        checked={false}
                        disabled
                        data-testid={`checkbox-store-${store.id}`}
                      />
                      <div className="flex flex-1 items-center gap-2">
                        <Store className="h-4 w-4 text-muted-foreground" />
                        <div className="flex-1">
                          <p className="text-sm font-medium">{store.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {platformNames[store.platform] || store.platform}
                          </p>
                        </div>
                        <Badge variant="secondary" className="text-[10px] shrink-0">
                          <AlertTriangle className="mr-1 h-3 w-3" />
                          返品・返金API未対応
                        </Badge>
                      </div>
                    </div>
                  ))}
                </>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">
                  有効な店舗がありません
                </p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setStoreDialogOpen(false)} data-testid="button-cancel">
              キャンセル
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={selectedStoreIds.length === 0 || returnMutation.isPending}
              data-testid="button-submit"
            >
              {returnMutation.isPending ? (
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              ) : actionType === "return" ? (
                <Undo2 className="mr-2 h-4 w-4" />
              ) : (
                <DollarSign className="mr-2 h-4 w-4" />
              )}
              {actionType === "return" ? "返品処理を実行" : "返金処理を実行"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
