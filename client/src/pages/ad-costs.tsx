import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { usePlan } from "@/hooks/use-plan";
import { platformTypes, type AdCost } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UpsellDialog } from "@/components/upsell-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Pencil, Trash2, DollarSign, TrendingUp, Loader2 } from "lucide-react";

const platformLabels: Record<string, string> = {
  amazon_jp: "Amazon JP",
  amazon_us: "Amazon US",
  shopify: "Shopify",
  wix: "Wix",
  rakuten: "楽天",
  yahoo_shopping: "Yahoo!ショッピング",
  au_pay: "au PAY",
  mercari_shops: "メルカリShops",
  base: "BASE",
  stores_jp: "STORES",
  color_me: "カラーミー",
  makeshop: "MakeShop",
  futureshop: "futureshop",
  qoo10: "Qoo10",
  ebay: "eBay",
  etsy: "Etsy",
};

const formSchema = z.object({
  campaignName: z.string().min(1, "キャンペーン名を入力してください"),
  platform: z.string().optional(),
  costAmount: z.string().min(1, "金額を入力してください"),
  currency: z.string().default("JPY"),
  periodStart: z.string().min(1, "開始日を入力してください"),
  periodEnd: z.string().min(1, "終了日を入力してください"),
  note: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

function formatCurrency(amount: string | number): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  return new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" }).format(num);
}

function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString("ja-JP");
}

export default function AdCosts() {
  const { toast } = useToast();
  const { isFree, planType } = usePlan();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCost, setEditingCost] = useState<AdCost | null>(null);
  const [upsellOpen, setUpsellOpen] = useState(false);
  const [filterPlatform, setFilterPlatform] = useState<string>("");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");

  const queryParams = new URLSearchParams();
  if (filterPlatform && filterPlatform !== "all") queryParams.set("platform", filterPlatform);
  if (filterDateFrom) queryParams.set("dateFrom", filterDateFrom);
  if (filterDateTo) queryParams.set("dateTo", filterDateTo);
  const queryString = queryParams.toString();

  const { data: adCosts, isLoading } = useQuery<AdCost[]>({
    queryKey: ["/api/analytics/ad-costs", queryString],
    enabled: !isFree,
  });

  const { data: summary } = useQuery<{ totalAdCost: number; platformBreakdown: { platform: string; total: number }[] }>({
    queryKey: ["/api/analytics/ad-cost-summary", queryString],
    enabled: !isFree,
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      campaignName: "",
      platform: "",
      costAmount: "",
      currency: "JPY",
      periodStart: "",
      periodEnd: "",
      note: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: FormValues) => {
      const payload = {
        ...data,
        platform: data.platform || null,
        periodStart: new Date(data.periodStart).toISOString(),
        periodEnd: new Date(data.periodEnd).toISOString(),
        note: data.note || null,
      };
      await apiRequest("POST", "/api/analytics/ad-costs", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/ad-costs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/ad-cost-summary"] });
      toast({ title: "広告費を登録しました" });
      closeDialog();
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: FormValues }) => {
      const payload = {
        ...data,
        platform: data.platform || null,
        periodStart: new Date(data.periodStart).toISOString(),
        periodEnd: new Date(data.periodEnd).toISOString(),
        note: data.note || null,
      };
      await apiRequest("PATCH", `/api/analytics/ad-costs/${id}`, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/ad-costs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/ad-cost-summary"] });
      toast({ title: "広告費を更新しました" });
      closeDialog();
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/analytics/ad-costs/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/ad-costs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/ad-cost-summary"] });
      toast({ title: "広告費を削除しました" });
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message, variant: "destructive" });
    },
  });

  function closeDialog() {
    setDialogOpen(false);
    setEditingCost(null);
    form.reset({ campaignName: "", platform: "", costAmount: "", currency: "JPY", periodStart: "", periodEnd: "", note: "" });
  }

  function openCreateDialog() {
    if (isFree) {
      setUpsellOpen(true);
      return;
    }
    setEditingCost(null);
    form.reset({ campaignName: "", platform: "", costAmount: "", currency: "JPY", periodStart: "", periodEnd: "", note: "" });
    setDialogOpen(true);
  }

  function openEditDialog(cost: AdCost) {
    setEditingCost(cost);
    form.reset({
      campaignName: cost.campaignName,
      platform: cost.platform || "",
      costAmount: cost.costAmount,
      currency: cost.currency,
      periodStart: new Date(cost.periodStart).toISOString().split("T")[0],
      periodEnd: new Date(cost.periodEnd).toISOString().split("T")[0],
      note: cost.note || "",
    });
    setDialogOpen(true);
  }

  function onSubmit(data: FormValues) {
    if (editingCost) {
      updateMutation.mutate({ id: editingCost.id, data });
    } else {
      createMutation.mutate(data);
    }
  }

  if (isFree) {
    return (
      <div className="p-6 space-y-6">
        <h1 className="text-2xl font-bold" data-testid="text-page-title">広告費管理</h1>
        <Card>
          <CardContent className="p-6 text-center space-y-4">
            <DollarSign className="h-12 w-12 mx-auto text-muted-foreground" />
            <h2 className="text-lg font-medium" data-testid="text-upsell-heading">広告費管理はStandard以上のプランで利用できます</h2>
            <p className="text-sm text-muted-foreground">
              広告費をキャンペーン単位で管理し、利益計算に反映できます。プラットフォーム別の広告費分析も可能です。
            </p>
            <Button onClick={() => setUpsellOpen(true)} data-testid="button-upgrade-plan">
              プランをアップグレード
            </Button>
          </CardContent>
        </Card>
        <UpsellDialog
          open={upsellOpen}
          onOpenChange={setUpsellOpen}
          triggerType="feature_lock"
          currentPlan={planType}
          featureName="広告費管理"
        />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <h1 className="text-2xl font-bold" data-testid="text-page-title">広告費管理</h1>
        <Button onClick={openCreateDialog} data-testid="button-add-ad-cost">
          <Plus className="h-4 w-4 mr-1" />
          広告費を追加
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">広告費合計</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {summary ? (
              <div className="text-2xl font-bold" data-testid="text-total-ad-cost">
                {formatCurrency(summary.totalAdCost)}
              </div>
            ) : (
              <Skeleton className="h-8 w-32" />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">プラットフォーム別</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {summary ? (
              <div className="flex flex-wrap gap-2" data-testid="platform-breakdown">
                {summary.platformBreakdown.length > 0 ? (
                  summary.platformBreakdown.map((item) => (
                    <Badge key={item.platform} variant="secondary">
                      {platformLabels[item.platform] || item.platform}: {formatCurrency(item.total)}
                    </Badge>
                  ))
                ) : (
                  <span className="text-sm text-muted-foreground">データなし</span>
                )}
              </div>
            ) : (
              <Skeleton className="h-6 w-48" />
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">フィルター</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 items-end">
            <div className="space-y-1">
              <label className="text-sm text-muted-foreground">プラットフォーム</label>
              <Select value={filterPlatform} onValueChange={setFilterPlatform}>
                <SelectTrigger className="w-[180px]" data-testid="select-filter-platform">
                  <SelectValue placeholder="すべて" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">すべて</SelectItem>
                  {platformTypes.map((p) => (
                    <SelectItem key={p} value={p}>{platformLabels[p] || p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-sm text-muted-foreground">開始日</label>
              <Input
                type="date"
                value={filterDateFrom}
                onChange={(e) => setFilterDateFrom(e.target.value)}
                data-testid="input-filter-date-from"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm text-muted-foreground">終了日</label>
              <Input
                type="date"
                value={filterDateTo}
                onChange={(e) => setFilterDateTo(e.target.value)}
                data-testid="input-filter-date-to"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>キャンペーン名</TableHead>
                  <TableHead>プラットフォーム</TableHead>
                  <TableHead className="text-right">金額</TableHead>
                  <TableHead>期間</TableHead>
                  <TableHead>メモ</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {adCosts && adCosts.length > 0 ? (
                  adCosts.map((cost) => (
                    <TableRow key={cost.id} data-testid={`row-ad-cost-${cost.id}`}>
                      <TableCell className="font-medium" data-testid={`text-campaign-${cost.id}`}>{cost.campaignName}</TableCell>
                      <TableCell>
                        {cost.platform ? (
                          <Badge variant="outline" data-testid={`badge-platform-${cost.id}`}>
                            {platformLabels[cost.platform] || cost.platform}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-sm">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right" data-testid={`text-amount-${cost.id}`}>
                        {formatCurrency(cost.costAmount)}
                      </TableCell>
                      <TableCell data-testid={`text-period-${cost.id}`}>
                        {formatDate(cost.periodStart)} ~ {formatDate(cost.periodEnd)}
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate" data-testid={`text-note-${cost.id}`}>
                        {cost.note || "-"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => openEditDialog(cost)}
                            data-testid={`button-edit-${cost.id}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => {
                              if (window.confirm("この広告費を削除しますか？")) {
                                deleteMutation.mutate(cost.id);
                              }
                            }}
                            data-testid={`button-delete-${cost.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground" data-testid="text-empty-state">
                      広告費データがありません。「広告費を追加」ボタンから登録してください。
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) closeDialog(); else setDialogOpen(true); }}>
        <DialogContent className="max-w-lg" data-testid="dialog-ad-cost-form">
          <DialogHeader>
            <DialogTitle data-testid="text-dialog-title">
              {editingCost ? "広告費を編集" : "広告費を追加"}
            </DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="campaignName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>キャンペーン名</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="例：楽天スーパーSALE広告" data-testid="input-campaign-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="platform"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>プラットフォーム</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-platform">
                          <SelectValue placeholder="選択してください" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {platformTypes.map((p) => (
                          <SelectItem key={p} value={p}>{platformLabels[p] || p}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="costAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>金額（円）</FormLabel>
                    <FormControl>
                      <Input {...field} type="number" step="0.01" placeholder="50000" data-testid="input-cost-amount" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="periodStart"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>開始日</FormLabel>
                      <FormControl>
                        <Input {...field} type="date" data-testid="input-period-start" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="periodEnd"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>終了日</FormLabel>
                      <FormControl>
                        <Input {...field} type="date" data-testid="input-period-end" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="note"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>メモ</FormLabel>
                    <FormControl>
                      <Textarea {...field} placeholder="メモ（任意）" data-testid="input-note" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={closeDialog} data-testid="button-cancel">
                  キャンセル
                </Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-submit">
                  {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                  {editingCost ? "更新" : "登録"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <UpsellDialog
        open={upsellOpen}
        onOpenChange={setUpsellOpen}
        triggerType="feature_lock"
        currentPlan={planType}
        featureName="広告費管理"
      />
    </div>
  );
}
