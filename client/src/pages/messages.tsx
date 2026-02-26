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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Store,
  CheckCircle,
  XCircle,
  AlertTriangle,
  MessageSquare,
  Send,
  RefreshCw,
  Mail,
  ArrowUpRight,
  ArrowDownLeft,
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

interface MessageLog {
  id: string;
  organizationId: string;
  storeId: string;
  orderId: string | null;
  platform: string;
  storeName: string;
  direction: string;
  subject: string;
  body: string;
  buyerEmail: string | null;
  status: string;
  externalMessageId: string | null;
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

const SUPPORTED_MESSAGE_PLATFORMS = new Set([
  "shopify", "rakuten", "base", "qoo10", "ebay", "etsy", "makeshop",
]);

export default function Messages() {
  const [activeTab, setActiveTab] = useState("compose");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedStoreIds, setSelectedStoreIds] = useState<string[]>([]);
  const [orderId, setOrderId] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [viewLog, setViewLog] = useState<MessageLog | null>(null);
  const { toast } = useToast();

  const { data: stores, isLoading: storesLoading } = useQuery<StoreInfo[]>({
    queryKey: ["/api/stores"],
  });

  const {
    data: logs,
    isLoading: logsLoading,
    refetch: refetchLogs,
  } = useQuery<MessageLog[]>({
    queryKey: ["/api/messages/logs"],
    enabled: activeTab === "logs",
  });

  const activeStores = stores?.filter((s) => s.isActive) ?? [];
  const supportedStores = activeStores.filter((s) => SUPPORTED_MESSAGE_PLATFORMS.has(s.platform));
  const unsupportedStores = activeStores.filter((s) => !SUPPORTED_MESSAGE_PLATFORMS.has(s.platform));

  const sendMutation = useMutation({
    mutationFn: async (params: {
      orderId: string;
      subject: string;
      body: string;
      buyerEmail?: string;
      storeIds: string[];
    }) => {
      const res = await apiRequest("POST", "/api/messages/send", params);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages/logs"] });
      setDialogOpen(false);
      resetForm();
      const sent = data?.sentCount || 0;
      const failed = data?.failedCount || 0;
      const unsupported = data?.unsupportedCount || 0;
      toast({
        title: "メッセージ送信処理が完了しました",
        description: `成功: ${sent}件、失敗: ${failed}件、未対応: ${unsupported}件`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "送信エラー",
        description: error.message || "メッセージの送信に失敗しました",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setOrderId("");
    setSubject("");
    setBody("");
    setBuyerEmail("");
    setSelectedStoreIds([]);
  };

  const handleToggleStore = (storeId: string) => {
    const store = activeStores.find(s => s.id === storeId);
    if (store && !SUPPORTED_MESSAGE_PLATFORMS.has(store.platform)) return;
    setSelectedStoreIds((prev) =>
      prev.includes(storeId)
        ? prev.filter((id) => id !== storeId)
        : [...prev, storeId]
    );
  };

  const handleToggleAll = () => {
    if (selectedStoreIds.length === supportedStores.length) {
      setSelectedStoreIds([]);
    } else {
      setSelectedStoreIds(supportedStores.map((s) => s.id));
    }
  };

  const handleOpenSendDialog = () => {
    if (!orderId.trim()) {
      toast({ title: "入力エラー", description: "注文IDを入力してください", variant: "destructive" });
      return;
    }
    if (!subject.trim()) {
      toast({ title: "入力エラー", description: "件名を入力してください", variant: "destructive" });
      return;
    }
    if (!body.trim()) {
      toast({ title: "入力エラー", description: "本文を入力してください", variant: "destructive" });
      return;
    }
    setDialogOpen(true);
  };

  const handleSubmitSend = () => {
    if (selectedStoreIds.length === 0) return;
    sendMutation.mutate({
      orderId: orderId.trim(),
      subject: subject.trim(),
      body: body.trim(),
      buyerEmail: buyerEmail.trim() || undefined,
      storeIds: selectedStoreIds,
    });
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

  const getDirectionBadge = (direction: string) => {
    if (direction === "outbound") {
      return (
        <Badge variant="outline" data-testid={`badge-direction-${direction}`}>
          <ArrowUpRight className="mr-1 h-3 w-3" />
          送信
        </Badge>
      );
    }
    return (
      <Badge variant="outline" data-testid={`badge-direction-${direction}`}>
        <ArrowDownLeft className="mr-1 h-3 w-3" />
        受信
      </Badge>
    );
  };

  const allSelected = supportedStores.length > 0 && selectedStoreIds.length === supportedStores.length;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-page-title">
          メッセージ統合
        </h1>
        <p className="text-muted-foreground" data-testid="text-page-description">
          各ECプラットフォームの購入者へメッセージを一括送信します
        </p>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        data-testid="tabs-messages"
      >
        <TabsList>
          <TabsTrigger value="compose" data-testid="tab-compose">
            <Send className="mr-2 h-4 w-4" />
            メッセージ作成
          </TabsTrigger>
          <TabsTrigger value="logs" data-testid="tab-logs">
            <Mail className="mr-2 h-4 w-4" />
            送信ログ
          </TabsTrigger>
        </TabsList>

        <TabsContent value="compose" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">メッセージ作成</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 max-w-2xl">
                <div className="space-y-2">
                  <Label htmlFor="order-id">注文ID *</Label>
                  <Input
                    id="order-id"
                    value={orderId}
                    onChange={(e) => setOrderId(e.target.value)}
                    placeholder="注文IDを入力"
                    data-testid="input-order-id"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="buyer-email">購入者メール（任意）</Label>
                  <Input
                    id="buyer-email"
                    type="email"
                    value={buyerEmail}
                    onChange={(e) => setBuyerEmail(e.target.value)}
                    placeholder="buyer@example.com"
                    data-testid="input-buyer-email"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="subject">件名 *</Label>
                  <Input
                    id="subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="メッセージの件名"
                    data-testid="input-subject"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="body">本文 *</Label>
                  <Textarea
                    id="body"
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="メッセージ本文を入力してください"
                    rows={6}
                    data-testid="input-body"
                  />
                </div>

                <Button
                  onClick={handleOpenSendDialog}
                  disabled={!orderId.trim() || !subject.trim() || !body.trim()}
                  data-testid="button-open-send-dialog"
                >
                  <Send className="mr-2 h-4 w-4" />
                  送信先を選択
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-lg">送信ログ</CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetchLogs()}
                disabled={logsLoading}
                data-testid="button-refresh-logs"
              >
                <RefreshCw
                  className={`mr-2 h-4 w-4 ${logsLoading ? "animate-spin" : ""}`}
                />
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
                        <TableHead>方向</TableHead>
                        <TableHead>店舗</TableHead>
                        <TableHead>注文ID</TableHead>
                        <TableHead>件名</TableHead>
                        <TableHead>ステータス</TableHead>
                        <TableHead>詳細</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {logs.map((log) => (
                        <TableRow key={log.id} data-testid={`log-row-${log.id}`}>
                          <TableCell
                            className="whitespace-nowrap text-sm"
                            data-testid={`text-log-date-${log.id}`}
                          >
                            {formatJapaneseDate(log.createdAt)}
                          </TableCell>
                          <TableCell data-testid={`text-log-direction-${log.id}`}>
                            {getDirectionBadge(log.direction)}
                          </TableCell>
                          <TableCell data-testid={`text-log-store-${log.id}`}>
                            <div>
                              <p className="text-sm font-medium">{log.storeName}</p>
                              <p className="text-xs text-muted-foreground">
                                {platformNames[log.platform] || log.platform}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell
                            className="font-mono text-sm"
                            data-testid={`text-log-order-${log.id}`}
                          >
                            {log.orderId || "-"}
                          </TableCell>
                          <TableCell
                            className="max-w-[200px] truncate"
                            data-testid={`text-log-subject-${log.id}`}
                          >
                            {log.subject}
                          </TableCell>
                          <TableCell data-testid={`text-log-status-${log.id}`}>
                            {getStatusBadge(log.status)}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setViewLog(log)}
                              data-testid={`button-view-log-${log.id}`}
                            >
                              <MessageSquare className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Mail className="h-12 w-12 text-muted-foreground/30 mb-4" />
                  <p className="text-muted-foreground">送信ログがありません</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle data-testid="text-dialog-title">
              送信先店舗を選択
            </DialogTitle>
            <DialogDescription data-testid="text-dialog-description">
              メッセージを送信する店舗を選択してください
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="rounded-md border p-3 bg-muted/50">
              <p className="text-sm"><span className="font-medium">注文ID:</span> {orderId}</p>
              <p className="text-sm"><span className="font-medium">件名:</span> {subject}</p>
              <p className="text-sm text-muted-foreground line-clamp-2">
                {body}
              </p>
            </div>

            <div className="space-y-2">
              <Label>送信先店舗</Label>
              <div className="flex items-center gap-2 mb-2">
                <Checkbox
                  id="select-all-stores"
                  checked={allSelected}
                  onCheckedChange={handleToggleAll}
                  data-testid="checkbox-select-all"
                />
                <label
                  htmlFor="select-all-stores"
                  className="text-sm font-medium cursor-pointer"
                >
                  {allSelected ? "すべて解除" : "すべて選択"}
                </label>
              </div>

              <div className="space-y-3 max-h-[250px] overflow-y-auto">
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
                        <label
                          htmlFor={`store-${store.id}`}
                          className="flex flex-1 items-center gap-2 cursor-pointer"
                        >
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
                            メッセージAPI未対応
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
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              data-testid="button-cancel-send"
            >
              キャンセル
            </Button>
            <Button
              onClick={handleSubmitSend}
              disabled={selectedStoreIds.length === 0 || sendMutation.isPending}
              data-testid="button-submit-send"
            >
              {sendMutation.isPending ? (
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-2 h-4 w-4" />
              )}
              送信する
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewLog} onOpenChange={() => setViewLog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle data-testid="text-view-dialog-title">
              メッセージ詳細
            </DialogTitle>
          </DialogHeader>
          {viewLog && (
            <div className="space-y-3 py-2">
              <div className="flex items-center gap-2">
                {getDirectionBadge(viewLog.direction)}
                {getStatusBadge(viewLog.status)}
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="font-medium">店舗:</span> {viewLog.storeName}
                </div>
                <div>
                  <span className="font-medium">プラットフォーム:</span>{" "}
                  {platformNames[viewLog.platform] || viewLog.platform}
                </div>
                <div>
                  <span className="font-medium">注文ID:</span> {viewLog.orderId || "-"}
                </div>
                <div>
                  <span className="font-medium">日時:</span>{" "}
                  {formatJapaneseDate(viewLog.createdAt)}
                </div>
                {viewLog.buyerEmail && (
                  <div className="col-span-2">
                    <span className="font-medium">購入者メール:</span> {viewLog.buyerEmail}
                  </div>
                )}
              </div>
              <div>
                <p className="font-medium text-sm mb-1">件名</p>
                <p className="text-sm bg-muted rounded-md p-2" data-testid="text-view-subject">
                  {viewLog.subject}
                </p>
              </div>
              <div>
                <p className="font-medium text-sm mb-1">本文</p>
                <p className="text-sm bg-muted rounded-md p-3 whitespace-pre-wrap" data-testid="text-view-body">
                  {viewLog.body}
                </p>
              </div>
              {viewLog.errorMessage && (
                <div>
                  <p className="font-medium text-sm mb-1 text-destructive">エラー</p>
                  <p className="text-sm bg-destructive/10 rounded-md p-2 text-destructive">
                    {viewLog.errorMessage}
                  </p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
