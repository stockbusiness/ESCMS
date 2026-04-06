import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Loader2,
  Settings,
  Send,
  CheckCircle,
  XCircle,
  Clock,
  Eye,
  EyeOff,
  Trash2,
  Zap,
  ExternalLink,
  RotateCcw,
  Plus,
  X,
} from "lucide-react";

const COMMITREV_ENDPOINT = "https://commitrev.com/v1/webhooks/escms";

const upsellEntrySchema = z.object({
  planType: z.string().min(1, "プランを選択してください"),
  productCode: z.string().min(1, "プロダクトコードを入力してください"),
});

const configSchema = z.object({
  endpointUrl: z.string().url("有効なURLを入力してください").min(1, "エンドポイントURLは必須です"),
  tenantId: z.string().min(1, "テナントIDは必須です"),
  hmacSecret: z.string(),
  isActive: z.boolean(),
  enabledEvents: z.array(z.string()),
  upsellProductCodes: z.array(upsellEntrySchema),
});

type ConfigFormValues = z.infer<typeof configSchema>;

interface CommitrevConfig {
  configured: boolean;
  endpointUrl?: string;
  tenantId?: string;
  isActive?: boolean;
  hasHmacSecret?: boolean;
  enabledEvents?: string[];
  upsellProductCode?: string;
  updatedAt?: string;
}

interface CommitrevEventLog {
  id: string;
  eventType: string;
  endpoint: string;
  requestBody: any;
  responseStatus: number | null;
  responseBody: string | null;
  status: "success" | "failed" | "pending";
  errorMessage: string | null;
  retryCount?: number;
  duration: number | null;
  createdAt: string;
}

const availableEvents = [
  { value: "order.completed", label: "注文完了 (order.completed)" },
  { value: "order.refunded", label: "返金処理 (order.refunded)" },
  { value: "plan_conversion", label: "プランアップグレード (plan_conversion)" },
  { value: "lead_created", label: "資料請求受付 (lead_created)" },
  { value: "contract_signed", label: "成約 (contract_signed)" },
  { value: "activation", label: "初回ストア接続・アクティベーション (activation)" },
];

export default function CommitRevSettings() {
  const { toast } = useToast();
  const [showSecret, setShowSecret] = useState(false);
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [logStatusFilter, setLogStatusFilter] = useState<string>("all");

  const { data: config, isLoading: configLoading } = useQuery<CommitrevConfig>({
    queryKey: ["/api/commitrev/config"],
  });

  const { data: logs, isLoading: logsLoading } = useQuery<CommitrevEventLog[]>({
    queryKey: ["/api/commitrev/logs"],
  });

  const parseUpsellCodes = (raw?: string): { planType: string; productCode: string }[] => {
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    } catch {}
    return raw ? [{ planType: "", productCode: raw }] : [];
  };

  const form = useForm<ConfigFormValues>({
    resolver: zodResolver(configSchema),
    defaultValues: {
      endpointUrl: COMMITREV_ENDPOINT,
      tenantId: "",
      hmacSecret: "",
      isActive: true,
      enabledEvents: ["order.completed", "order.refunded"],
      upsellProductCodes: [],
    },
    values: config?.configured
      ? {
          endpointUrl: config.endpointUrl || COMMITREV_ENDPOINT,
          tenantId: config.tenantId || "",
          hmacSecret: "",
          isActive: config.isActive ?? true,
          enabledEvents: config.enabledEvents || ["order.completed", "order.refunded"],
          upsellProductCodes: parseUpsellCodes(config.upsellProductCode),
        }
      : undefined,
  });

  const { fields: upsellFields, append: appendUpsell, remove: removeUpsell } = useFieldArray({
    control: form.control,
    name: "upsellProductCodes",
  });

  const watchedEvents = form.watch("enabledEvents");
  const isPlanConversionEnabled = watchedEvents?.includes("plan_conversion");

  const saveMutation = useMutation({
    mutationFn: async (data: ConfigFormValues) => {
      const response = await apiRequest("PUT", "/api/commitrev/config", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/commitrev/config"] });
      toast({ title: "保存完了", description: "CommitRev連携設定を保存しました" });
    },
    onError: (error: any) => {
      toast({ title: "保存エラー", description: error?.message || "設定の保存に失敗しました", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("DELETE", "/api/commitrev/config");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/commitrev/config"] });
      form.reset({ tenantId: "", hmacSecret: "", isActive: true, enabledEvents: ["order.completed", "order.refunded"], upsellProductCodes: [] });
      toast({ title: "削除完了", description: "CommitRev連携設定を削除しました" });
    },
    onError: (error: any) => {
      toast({ title: "削除エラー", description: error?.message || "設定の削除に失敗しました", variant: "destructive" });
    },
  });

  const testWebhookMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/commitrev/test-webhook");
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/commitrev/logs"] });
      if (data.success) {
        toast({ title: "テスト送信成功", description: "CommitRevへのWebhookテスト送信が成功しました" });
      } else {
        toast({ title: "テスト送信失敗", description: data.error || "CommitRevへのWebhookテスト送信に失敗しました", variant: "destructive" });
      }
    },
    onError: (error: any) => {
      toast({ title: "テストエラー", description: error?.message || "Webhookテスト送信に失敗しました", variant: "destructive" });
    },
  });

  const retryMutation = useMutation({
    mutationFn: async (logId: string) => {
      const response = await apiRequest("POST", `/api/commitrev/retry/${logId}`);
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/commitrev/logs"] });
      if (data.success) {
        toast({ title: "再送成功", description: "Webhookの再送が成功しました" });
      } else {
        toast({ title: "再送失敗", description: data.error || "Webhookの再送に失敗しました", variant: "destructive" });
      }
    },
    onError: (error: any) => {
      toast({ title: "再送エラー", description: error?.message || "Webhookの再送に失敗しました", variant: "destructive" });
    },
  });

  const onSubmit = (data: ConfigFormValues) => {
    const upsellProductCode = data.upsellProductCodes.length > 0
      ? JSON.stringify(data.upsellProductCodes)
      : "";
    const payload: any = {
      endpointUrl: data.endpointUrl,
      tenantId: data.tenantId,
      isActive: data.isActive,
      enabledEvents: data.enabledEvents,
      upsellProductCode,
    };
    if (data.hmacSecret) {
      payload.hmacSecret = data.hmacSecret;
    }
    saveMutation.mutate(payload);
  };

  const filteredLogs = logs?.filter((log) => {
    if (logStatusFilter === "all") return true;
    return log.status === logStatusFilter;
  });

  if (configLoading) {
    return (
      <div className="flex items-center justify-center h-64" data-testid="commitrev-loading">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6" data-testid="commitrev-settings-page">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Zap className="h-6 w-6 text-muted-foreground" />
          <h1 className="text-2xl font-bold" data-testid="text-page-title">CommitRev連携</h1>
        </div>
        {config?.configured && (
          <Badge variant={config.isActive ? "default" : "secondary"} data-testid="badge-connection-status">
            {config.isActive ? "有効" : "無効"}
          </Badge>
        )}
      </div>
      <p className="text-sm text-muted-foreground">
        CommitRevパートナー紹介トラッキングシステムとの連携設定を管理します。
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card data-testid="card-config">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              接続設定
            </CardTitle>
            <CardDescription>
              テナントID、HMAC秘密鍵を設定します
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="endpointUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>エンドポイントURL</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="https://xxx.commitrev.com/v1/webhooks/escms"
                          data-testid="input-endpoint-url"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>ConnectRev管理画面の「Webhook送信URL」をコピーして貼り付け</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="tenantId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>テナントID</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="12345"
                          data-testid="input-tenant-id"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>CommitRev管理画面で確認できるテナントID</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="hmacSecret"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-center gap-2">
                        <FormLabel>HMAC秘密鍵</FormLabel>
                        {config?.hasHmacSecret && (
                          <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">
                            設定済み
                          </span>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <FormControl>
                          <Input
                            type={showSecret ? "text" : "password"}
                            placeholder={config?.hasHmacSecret ? "変更する場合は新しいキーを入力" : "HMAC秘密鍵を入力"}
                            data-testid="input-hmac-secret"
                            {...field}
                          />
                        </FormControl>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => setShowSecret(!showSecret)}
                          data-testid="button-toggle-secret"
                          disabled={!field.value}
                        >
                          {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                      <FormDescription>CommitRev APIキー管理画面から取得</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between gap-2 rounded-md border p-3">
                      <div>
                        <FormLabel className="cursor-pointer">連携を有効にする</FormLabel>
                        <FormDescription>無効にすると、イベント送信が停止されます</FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-is-active"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="enabledEvents"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>送信対象イベント</FormLabel>
                      <FormDescription>CommitRevに自動送信するイベントを選択します</FormDescription>
                      <div className="space-y-2 mt-2">
                        {availableEvents.map((event) => (
                          <div key={event.value} className="flex items-center gap-2">
                            <Checkbox
                              id={`event-${event.value}`}
                              checked={field.value?.includes(event.value)}
                              onCheckedChange={(checked) => {
                                const current = field.value || [];
                                if (checked) {
                                  field.onChange([...current, event.value]);
                                } else {
                                  field.onChange(current.filter((v: string) => v !== event.value));
                                }
                              }}
                              data-testid={`checkbox-event-${event.value}`}
                            />
                            <label htmlFor={`event-${event.value}`} className="text-sm cursor-pointer">
                              {event.label}
                            </label>
                          </div>
                        ))}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {isPlanConversionEnabled && (
                  <div className="rounded-md border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/20 p-3 space-y-3">
                    <div>
                      <p className="text-sm font-medium text-amber-700 dark:text-amber-400 mb-0.5">アップセル用プロダクトコード</p>
                      <p className="text-xs text-muted-foreground">
                        CommitRevのプランごとのプロダクトコードを設定します。プランアップグレード時に対応するコードで <code className="bg-muted px-1 py-0.5 rounded">plan_conversion</code> イベントが送信されます。
                      </p>
                    </div>
                    <div className="space-y-2">
                      {upsellFields.map((field, index) => (
                        <div key={field.id} className="flex items-start gap-2">
                          <FormField
                            control={form.control}
                            name={`upsellProductCodes.${index}.planType`}
                            render={({ field: f }) => (
                              <FormItem className="w-36 shrink-0">
                                <Select value={f.value} onValueChange={f.onChange}>
                                  <FormControl>
                                    <SelectTrigger data-testid={`select-upsell-plan-${index}`} className="h-8 text-xs">
                                      <SelectValue placeholder="プラン" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="standard">Standard</SelectItem>
                                    <SelectItem value="pro">Pro</SelectItem>
                                  </SelectContent>
                                </Select>
                                <FormMessage className="text-[10px]" />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`upsellProductCodes.${index}.productCode`}
                            render={({ field: f }) => (
                              <FormItem className="flex-1">
                                <FormControl>
                                  <Input
                                    placeholder="例: standard"
                                    className="h-8 text-xs"
                                    data-testid={`input-upsell-product-code-${index}`}
                                    {...f}
                                  />
                                </FormControl>
                                <FormMessage className="text-[10px]" />
                              </FormItem>
                            )}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                            onClick={() => removeUpsell(index)}
                            data-testid={`button-remove-upsell-${index}`}
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/30"
                      onClick={() => appendUpsell({ planType: "", productCode: "" })}
                      data-testid="button-add-upsell"
                    >
                      <Plus className="h-3 w-3 mr-1" />
                      プランを追加
                    </Button>
                  </div>
                )}

                <div className="flex items-center gap-2 flex-wrap pt-2">
                  <Button type="submit" disabled={saveMutation.isPending} data-testid="button-save-config">
                    {saveMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    保存
                  </Button>
                  {config?.configured && (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={testWebhookMutation.isPending}
                        onClick={() => testWebhookMutation.mutate()}
                        data-testid="button-test-webhook"
                      >
                        {testWebhookMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        <Send className="mr-2 h-4 w-4" />
                        Webhookテスト送信
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        disabled={deleteMutation.isPending}
                        onClick={() => {
                          if (confirm("CommitRev連携設定を削除しますか？")) {
                            deleteMutation.mutate();
                          }
                        }}
                        data-testid="button-delete-config"
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        削除
                      </Button>
                    </>
                  )}
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>

        <Card data-testid="card-guide">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ExternalLink className="h-5 w-5" />
              設定ガイド
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <div>
              <p className="font-medium text-foreground mb-1">1. CommitRevにログイン</p>
              <p>CommitRevのテナント管理画面にアクセスします</p>
            </div>
            <Separator />
            <div>
              <p className="font-medium text-foreground mb-1">2. APIキーを確認</p>
              <p>サイドバーの「APIキー管理」からHMAC秘密鍵をコピーします</p>
            </div>
            <Separator />
            <div>
              <p className="font-medium text-foreground mb-1">3. テナントIDを確認</p>
              <p>ダッシュボードまたはURL内のテナントIDを確認します</p>
            </div>
            <Separator />
            <div>
              <p className="font-medium text-foreground mb-1">4. 送信対象イベントを選択</p>
              <p>CommitRevに自動送信するイベントを選択します。plan_conversionを有効にするとアップセル連携が使えます</p>
            </div>
            <Separator />
            <div>
              <p className="font-medium text-foreground mb-1">5. アップセル連携（オプション）</p>
              <p>plan_conversionを選択すると「アップセル用プロダクトコード」入力欄が表示されます。CommitRevのプロダクトコードを入力してください</p>
            </div>
            <Separator />
            <div>
              <p className="font-medium text-foreground mb-1">6. Webhookテスト送信</p>
              <p>設定保存後、「Webhookテスト送信」ボタンでダミーデータを使って通信を確認します</p>
            </div>
            <Separator />
            <div>
              <p className="font-medium text-foreground mb-1">対応イベント</p>
              <div className="flex flex-wrap gap-1 mt-1">
                <Badge variant="outline">order.completed</Badge>
                <Badge variant="outline">order.refunded</Badge>
                <Badge variant="outline" className="border-amber-400 text-amber-700 dark:text-amber-400">plan_conversion</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card data-testid="card-logs">
        <CardHeader>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                送信ログ
              </CardTitle>
              <CardDescription className="mt-1">CommitRevへのイベント送信履歴</CardDescription>
            </div>
            <Select value={logStatusFilter} onValueChange={setLogStatusFilter}>
              <SelectTrigger className="w-[140px]" data-testid="select-log-status-filter">
                <SelectValue placeholder="フィルタ" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全件</SelectItem>
                <SelectItem value="success">成功</SelectItem>
                <SelectItem value="failed">失敗</SelectItem>
                <SelectItem value="pending">処理中</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {logsLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : !filteredLogs || filteredLogs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground" data-testid="text-no-logs">
              {logStatusFilter === "all" ? "送信ログはまだありません" : `${logStatusFilter === "success" ? "成功" : logStatusFilter === "failed" ? "失敗" : "処理中"}のログはありません`}
            </div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ステータス</TableHead>
                    <TableHead>イベント種別</TableHead>
                    <TableHead>エンドポイント</TableHead>
                    <TableHead>レスポンス</TableHead>
                    <TableHead>リトライ</TableHead>
                    <TableHead>時間</TableHead>
                    <TableHead>日時</TableHead>
                    <TableHead>操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map((log) => (
                    <TableRow
                      key={log.id}
                      className="cursor-pointer hover-elevate"
                      onClick={() => setExpandedLogId(expandedLogId === log.id ? null : log.id)}
                      data-testid={`row-log-${log.id}`}
                    >
                      <TableCell>
                        {log.status === "success" ? (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        ) : log.status === "failed" ? (
                          <XCircle className="h-4 w-4 text-red-500" />
                        ) : (
                          <Clock className="h-4 w-4 text-yellow-500" />
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{log.eventType}</Badge>
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate text-xs text-muted-foreground">
                        {log.endpoint}
                      </TableCell>
                      <TableCell>
                        {log.responseStatus ? (
                          <Badge variant={log.responseStatus < 400 ? "default" : "destructive"}>
                            {log.responseStatus}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {log.retryCount != null ? log.retryCount : 0}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {log.duration ? `${log.duration}ms` : "-"}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString("ja-JP")}
                      </TableCell>
                      <TableCell>
                        {log.status === "failed" && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={retryMutation.isPending}
                            onClick={(e) => {
                              e.stopPropagation();
                              retryMutation.mutate(log.id);
                            }}
                            data-testid={`button-retry-${log.id}`}
                          >
                            {retryMutation.isPending ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <RotateCcw className="h-3 w-3" />
                            )}
                            <span className="ml-1">再送</span>
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
