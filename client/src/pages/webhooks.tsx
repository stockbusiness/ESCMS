import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Webhook, Plus, Trash2, Pencil, RefreshCw } from "lucide-react";
import { ManualHelpButton } from "@/components/manual-help-button";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface WebhookSubscription {
  id: number;
  name: string;
  targetUrl: string;
  events: string[];
  active: boolean;
  failureCount: number;
  createdAt: string;
}

interface WebhookDelivery {
  id: number;
  event: string;
  status: string;
  statusCode: number | null;
  attemptCount: number;
  createdAt: string;
}

const ALL_EVENTS = [
  { value: "alert.created", label: "アラート作成" },
  { value: "alert.escalated", label: "アラートエスカレーション" },
  { value: "alert.resolved", label: "アラート解決" },
  { value: "order.created", label: "受注作成" },
  { value: "inventory.low_stock", label: "在庫少" },
  { value: "inventory.stockout", label: "欠品" },
];

export default function Webhooks() {
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);
  const [selectedWebhookId, setSelectedWebhookId] = useState<number | null>(null);
  const { toast } = useToast();

  const { data: webhooks, isLoading } = useQuery<WebhookSubscription[]>({
    queryKey: ["/api/webhooks"],
  });

  const { data: deliveries, isLoading: isDeliveriesLoading } = useQuery<WebhookDelivery[]>({
    queryKey: ["/api/webhooks", selectedWebhookId, "deliveries"],
    queryFn: async () => {
      if (!selectedWebhookId) return [];
      const res = await fetch(`/api/webhooks/${selectedWebhookId}/deliveries`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch deliveries");
      return res.json();
    },
    enabled: !!selectedWebhookId,
  });

  const createWebhook = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/webhooks", { name, targetUrl, events: selectedEvents });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/webhooks"] });
      toast({ title: "作成完了", description: "Webhookを作成しました" });
      resetForm();
      setCreateOpen(false);
    },
    onError: () => {
      toast({ title: "エラー", description: "Webhookの作成に失敗しました", variant: "destructive" });
    },
  });

  const deleteWebhook = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/webhooks/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/webhooks"] });
      if (selectedWebhookId) setSelectedWebhookId(null);
      toast({ title: "削除完了", description: "Webhookを削除しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "Webhookの削除に失敗しました", variant: "destructive" });
    },
  });

  const retryDelivery = useMutation({
    mutationFn: async (deliveryId: string) => {
      return await apiRequest("POST", `/api/webhooks/deliveries/${deliveryId}/retry`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/webhooks", selectedWebhookId, "deliveries"] });
      toast({ title: "再試行完了", description: "Webhookを再送しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "再試行に失敗しました", variant: "destructive" });
    },
  });

  const toggleActive = useMutation({
    mutationFn: async ({ id, active }: { id: number; active: boolean }) => {
      await apiRequest("PATCH", `/api/webhooks/${id}`, { active });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/webhooks"] });
      toast({ title: "更新完了", description: "ステータスを更新しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "更新に失敗しました", variant: "destructive" });
    },
  });

  function resetForm() {
    setName("");
    setTargetUrl("");
    setSelectedEvents([]);
  }

  function toggleEvent(event: string) {
    setSelectedEvents((prev) =>
      prev.includes(event) ? prev.filter((e) => e !== event) : [...prev, event]
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2" data-testid="text-webhooks-title">
            <Webhook className="h-6 w-6" />
            Webhook管理
          </h1>
          <p className="text-muted-foreground">Webhook通知の設定と配信履歴</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={createOpen} onOpenChange={(open) => { setCreateOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-webhook">
                <Plus className="h-4 w-4 mr-2" />
                新規作成
              </Button>
            </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Webhook新規作成</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="webhook-name">名前</Label>
                <Input
                  id="webhook-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Webhook名を入力"
                  data-testid="input-webhook-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="webhook-url">URL</Label>
                <Input
                  id="webhook-url"
                  type="url"
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  placeholder="https://example.com/webhook"
                  data-testid="input-webhook-url"
                />
              </div>
              <div className="space-y-2">
                <Label>イベント</Label>
                <div className="space-y-2">
                  {ALL_EVENTS.map((event) => (
                    <div key={event.value} className="flex items-center gap-2">
                      <Checkbox
                        id={`event-${event.value}`}
                        checked={selectedEvents.includes(event.value)}
                        onCheckedChange={() => toggleEvent(event.value)}
                        data-testid={`checkbox-event-${event.value}`}
                      />
                      <label htmlFor={`event-${event.value}`} className="text-sm cursor-pointer">
                        {event.label}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button
                onClick={() => createWebhook.mutate()}
                disabled={!name || !targetUrl || selectedEvents.length === 0 || createWebhook.isPending}
                data-testid="button-submit-webhook"
              >
                {createWebhook.isPending ? "作成中..." : "作成"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <ManualHelpButton sectionId="webhooks" />
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          {isLoading ? (
            <Skeleton className="h-[300px] w-full" />
          ) : webhooks && webhooks.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>名前</TableHead>
                    <TableHead>URL</TableHead>
                    <TableHead>イベント</TableHead>
                    <TableHead>ステータス</TableHead>
                    <TableHead className="text-right">失敗回数</TableHead>
                    <TableHead>アクション</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {webhooks.map((webhook) => (
                    <TableRow
                      key={webhook.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedWebhookId(selectedWebhookId === webhook.id ? null : webhook.id)}
                      data-testid={`row-webhook-${webhook.id}`}
                    >
                      <TableCell className="font-medium">{webhook.name}</TableCell>
                      <TableCell className="text-muted-foreground max-w-[200px] truncate">{webhook.targetUrl}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {webhook.events.map((event) => (
                            <Badge key={event} variant="outline" className="text-xs no-default-hover-elevate no-default-active-elevate">
                              {event}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={webhook.active ? "default" : "secondary"}
                          className="cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleActive.mutate({ id: webhook.id, active: !webhook.active });
                          }}
                          data-testid={`badge-status-${webhook.id}`}
                        >
                          {webhook.active ? "有効" : "無効"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">{webhook.failureCount}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteWebhook.mutate(webhook.id);
                            }}
                            disabled={deleteWebhook.isPending}
                            data-testid={`button-delete-${webhook.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Webhook className="h-12 w-12 text-muted-foreground/50 mb-3" />
              <p className="text-sm text-muted-foreground">Webhookはまだ登録されていません</p>
            </div>
          )}
        </CardContent>
      </Card>

      {selectedWebhookId && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">配信履歴</CardTitle>
          </CardHeader>
          <CardContent>
            {isDeliveriesLoading ? (
              <Skeleton className="h-[200px] w-full" />
            ) : deliveries && deliveries.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>イベント</TableHead>
                      <TableHead>ステータス</TableHead>
                      <TableHead className="text-right">ステータスコード</TableHead>
                      <TableHead className="text-right">試行回数</TableHead>
                      <TableHead>作成日</TableHead>
                      <TableHead>アクション</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {deliveries.map((delivery) => (
                      <TableRow key={delivery.id} data-testid={`row-delivery-${delivery.id}`}>
                        <TableCell className="font-medium">{delivery.event}</TableCell>
                        <TableCell>
                          <Badge variant={delivery.status === "success" ? "default" : delivery.status === "failed" ? "destructive" : "secondary"}>
                            {delivery.status === "success" ? "成功" : delivery.status === "failed" ? "失敗" : "保留中"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">{delivery.statusCode ?? "-"}</TableCell>
                        <TableCell className="text-right">{delivery.attemptCount}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {new Date(delivery.createdAt).toLocaleDateString("ja-JP")}
                        </TableCell>
                        <TableCell>
                          {delivery.status === "failed" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => retryDelivery.mutate(String(delivery.id))}
                              disabled={retryDelivery.isPending}
                              data-testid={`button-retry-delivery-${delivery.id}`}
                            >
                              <RefreshCw className="h-3 w-3 mr-1" />
                              再試行
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <p className="text-sm text-muted-foreground">配信履歴はありません</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
