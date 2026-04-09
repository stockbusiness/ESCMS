import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DollarSign, Plus, Edit, Trash2, Play, ToggleLeft, History } from "lucide-react";
import { usePlan } from "@/hooks/use-plan";
import type { PriceRule, PriceRuleLog, PlatformType } from "@shared/schema";

const ruleTypeLabels: Record<string, string> = {
  fixed_add: "固定加算",
  percentage: "パーセント加算",
  match_lowest: "最安値合わせ",
  profit_margin: "利益率基準",
};

const platformLabels: Record<string, string> = {
  amazon_jp: "Amazon JP",
  amazon_us: "Amazon US",
  shopify: "Shopify",
  wix: "Wix",
  rakuten: "楽天市場",
  yahoo_shopping: "Yahoo!ショッピング",
  au_pay: "au PAY マーケット",
  mercari_shops: "メルカリShops",
  base: "BASE",
  stores_jp: "STORES",
  color_me: "カラーミーショップ",
  makeshop: "MakeShop",
  futureshop: "futureshop",
  qoo10: "Qoo10",
  ebay: "eBay",
  etsy: "Etsy",
};

interface RuleFormData {
  name: string;
  sourcePlatform: string;
  targetPlatform: string;
  ruleType: string;
  ruleValue: string;
  minPrice: string;
  maxPrice: string;
}

const emptyFormData: RuleFormData = {
  name: "",
  sourcePlatform: "amazon_jp",
  targetPlatform: "rakuten",
  ruleType: "fixed_add",
  ruleValue: "",
  minPrice: "",
  maxPrice: "",
};

export default function PriceRules() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [logDialogOpen, setLogDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<PriceRule | null>(null);
  const [selectedRuleId, setSelectedRuleId] = useState<string | null>(null);
  const [formData, setFormData] = useState<RuleFormData>(emptyFormData);
  const { toast } = useToast();
  const { isPaid, isLoading: planLoading } = usePlan();

  const { data: rules, isLoading } = useQuery<PriceRule[]>({
    queryKey: ["/api/price-rules"],
  });

  const { data: logs, isLoading: logsLoading } = useQuery<PriceRuleLog[]>({
    queryKey: ["/api/price-rules", selectedRuleId, "logs"],
    queryFn: async () => {
      const res = await fetch(`/api/price-rules/${selectedRuleId}/logs`);
      if (!res.ok) throw new Error("Failed to fetch logs");
      return res.json();
    },
    enabled: !!selectedRuleId && logDialogOpen,
  });

  const createMutation = useMutation({
    mutationFn: async (data: RuleFormData) => {
      await apiRequest("POST", "/api/price-rules", {
        name: data.name,
        sourcePlatform: data.sourcePlatform,
        targetPlatform: data.targetPlatform,
        ruleType: data.ruleType,
        ruleValue: data.ruleValue,
        minPrice: data.minPrice || null,
        maxPrice: data.maxPrice || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/price-rules"] });
      toast({ title: "価格ルールを作成しました" });
      setDialogOpen(false);
      setFormData(emptyFormData);
    },
    onError: () => {
      toast({ title: "エラー", description: "価格ルールの作成に失敗しました", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: RuleFormData }) => {
      await apiRequest("PUT", `/api/price-rules/${id}`, {
        name: data.name,
        sourcePlatform: data.sourcePlatform,
        targetPlatform: data.targetPlatform,
        ruleType: data.ruleType,
        ruleValue: data.ruleValue,
        minPrice: data.minPrice || null,
        maxPrice: data.maxPrice || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/price-rules"] });
      toast({ title: "価格ルールを更新しました" });
      setDialogOpen(false);
      setEditingRule(null);
      setFormData(emptyFormData);
    },
    onError: () => {
      toast({ title: "エラー", description: "価格ルールの更新に失敗しました", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/price-rules/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/price-rules"] });
      toast({ title: "価格ルールを削除しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "価格ルールの削除に失敗しました", variant: "destructive" });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("PATCH", `/api/price-rules/${id}/toggle`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/price-rules"] });
    },
    onError: () => {
      toast({ title: "エラー", description: "ルールの切替に失敗しました", variant: "destructive" });
    },
  });

  const executeMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/price-rules/${id}/execute`);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/price-rules"] });
      toast({ title: "価格ルールを実行しました", description: `${data?.count ?? 0}件の価格を更新しました` });
    },
    onError: () => {
      toast({ title: "エラー", description: "価格ルールの実行に失敗しました", variant: "destructive" });
    },
  });

  const handleAddClick = () => {
    setEditingRule(null);
    setFormData(emptyFormData);
    setDialogOpen(true);
  };

  const handleEditClick = (rule: PriceRule) => {
    setEditingRule(rule);
    setFormData({
      name: rule.name,
      sourcePlatform: rule.sourcePlatform,
      targetPlatform: rule.targetPlatform,
      ruleType: rule.ruleType,
      ruleValue: rule.ruleValue,
      minPrice: rule.minPrice ?? "",
      maxPrice: rule.maxPrice ?? "",
    });
    setDialogOpen(true);
  };

  const handleViewLogs = (ruleId: string) => {
    setSelectedRuleId(ruleId);
    setLogDialogOpen(true);
  };

  const handleSubmit = () => {
    if (!formData.name.trim() || !formData.ruleValue.trim()) return;
    if (editingRule) {
      updateMutation.mutate({ id: editingRule.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const formatRuleValue = (rule: PriceRule) => {
    switch (rule.ruleType) {
      case "fixed_add":
        return `+¥${Number(rule.ruleValue).toLocaleString()}`;
      case "percentage":
        return `+${rule.ruleValue}%`;
      case "profit_margin":
        return `利益率 ${rule.ruleValue}%`;
      case "match_lowest":
        return "最安値追従";
      default:
        return rule.ruleValue;
    }
  };

  if (!planLoading && !isPaid) {
    return (
      <div className="p-6 space-y-6" data-testid="price-rules-upsell">
        <h1 className="text-2xl font-semibold flex items-center gap-2"><DollarSign className="h-6 w-6" />価格自動ルール</h1>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 gap-4">
            <DollarSign className="h-12 w-12 text-muted-foreground" />
            <p className="text-lg font-medium">この機能はStandardプラン以上でご利用いただけます</p>
            <p className="text-sm text-muted-foreground text-center">価格の自動調整ルール設定はStandard / Proプランの機能です。</p>
            <p className="text-sm text-muted-foreground">プランのアップグレードについては担当者にお問い合わせください。</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-3">
          <Skeleton className="h-6 w-6" />
          <Skeleton className="h-8 w-48" />
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <DollarSign className="h-6 w-6 text-muted-foreground" />
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">
            価格自動ルール
          </h1>
        </div>
        <Button onClick={handleAddClick} data-testid="button-add-rule">
          <Plus className="mr-2 h-4 w-4" />
          ルール追加
        </Button>
      </div>

      {!rules || rules.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <DollarSign className="h-16 w-16 text-muted-foreground/30 mb-4" />
            <h3 className="text-lg font-medium" data-testid="text-empty-state">
              価格自動ルールがありません
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              「ルール追加」ボタンからルールを作成してください
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {rules.map((rule) => (
            <Card key={rule.id} data-testid={`card-rule-${rule.id}`}>
              <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 pb-3">
                <div className="flex-1 min-w-0 space-y-1">
                  <CardTitle className="text-base" data-testid={`text-rule-name-${rule.id}`}>
                    {rule.name}
                  </CardTitle>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Switch
                    checked={rule.isActive}
                    onCheckedChange={() => toggleMutation.mutate(rule.id)}
                    data-testid={`switch-rule-active-${rule.id}`}
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleEditClick(rule)}
                    data-testid={`button-edit-rule-${rule.id}`}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleViewLogs(rule.id)}
                    data-testid={`button-logs-rule-${rule.id}`}
                  >
                    <History className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => deleteMutation.mutate(rule.id)}
                    disabled={deleteMutation.isPending}
                    data-testid={`button-delete-rule-${rule.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge data-testid={`badge-rule-type-${rule.id}`}>
                    {ruleTypeLabels[rule.ruleType] || rule.ruleType}
                  </Badge>
                  {rule.isActive ? (
                    <Badge
                      className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                      data-testid={`badge-status-${rule.id}`}
                    >
                      有効
                    </Badge>
                  ) : (
                    <Badge variant="secondary" data-testid={`badge-status-${rule.id}`}>
                      無効
                    </Badge>
                  )}
                  <Badge variant="outline" data-testid={`badge-value-${rule.id}`}>
                    {formatRuleValue(rule)}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                  <span data-testid={`text-source-${rule.id}`}>
                    参照: {platformLabels[rule.sourcePlatform] || rule.sourcePlatform}
                  </span>
                  <span data-testid={`text-target-${rule.id}`}>
                    適用先: {platformLabels[rule.targetPlatform] || rule.targetPlatform}
                  </span>
                </div>

                {(rule.minPrice || rule.maxPrice) && (
                  <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                    {rule.minPrice && (
                      <span data-testid={`text-min-price-${rule.id}`}>
                        下限: ¥{Number(rule.minPrice).toLocaleString()}
                      </span>
                    )}
                    {rule.maxPrice && (
                      <span data-testid={`text-max-price-${rule.id}`}>
                        上限: ¥{Number(rule.maxPrice).toLocaleString()}
                      </span>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between gap-4 pt-1">
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1" data-testid={`text-execution-count-${rule.id}`}>
                      <Play className="h-3 w-3" />
                      実行回数: {rule.executionCount}
                    </span>
                    {rule.lastExecutedAt && (
                      <span data-testid={`text-last-executed-${rule.id}`}>
                        最終実行: {new Date(rule.lastExecutedAt).toLocaleString("ja-JP")}
                      </span>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => executeMutation.mutate(rule.id)}
                    disabled={executeMutation.isPending || !rule.isActive}
                    data-testid={`button-execute-rule-${rule.id}`}
                  >
                    <Play className="mr-1 h-3 w-3" />
                    手動実行
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle data-testid="text-dialog-title">
              {editingRule ? "ルール編集" : "ルール追加"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="rule-name">ルール名 *</Label>
              <Input
                id="rule-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="ルール名を入力"
                data-testid="input-rule-name"
              />
            </div>

            <div className="space-y-2">
              <Label>ルール種別</Label>
              <Select
                value={formData.ruleType}
                onValueChange={(val) => setFormData({ ...formData, ruleType: val })}
              >
                <SelectTrigger data-testid="select-rule-type">
                  <SelectValue placeholder="ルール種別を選択" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fixed_add">固定加算</SelectItem>
                  <SelectItem value="percentage">パーセント加算</SelectItem>
                  <SelectItem value="match_lowest">最安値合わせ</SelectItem>
                  <SelectItem value="profit_margin">利益率基準</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="rule-value">
                {formData.ruleType === "fixed_add" ? "加算額 (円) *" :
                 formData.ruleType === "percentage" ? "加算率 (%) *" :
                 formData.ruleType === "profit_margin" ? "目標利益率 (%) *" :
                 "ルール値 *"}
              </Label>
              <Input
                id="rule-value"
                type="number"
                value={formData.ruleValue}
                onChange={(e) => setFormData({ ...formData, ruleValue: e.target.value })}
                placeholder={
                  formData.ruleType === "fixed_add" ? "例: 500" :
                  formData.ruleType === "percentage" ? "例: 10" :
                  formData.ruleType === "profit_margin" ? "例: 30" :
                  "0"
                }
                data-testid="input-rule-value"
              />
            </div>

            <div className="space-y-2">
              <Label>参照プラットフォーム</Label>
              <Select
                value={formData.sourcePlatform}
                onValueChange={(val) => setFormData({ ...formData, sourcePlatform: val })}
              >
                <SelectTrigger data-testid="select-source-platform">
                  <SelectValue placeholder="参照元を選択" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(platformLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>適用先プラットフォーム</Label>
              <Select
                value={formData.targetPlatform}
                onValueChange={(val) => setFormData({ ...formData, targetPlatform: val })}
              >
                <SelectTrigger data-testid="select-target-platform">
                  <SelectValue placeholder="適用先を選択" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(platformLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="min-price">下限価格 (円)</Label>
                <Input
                  id="min-price"
                  type="number"
                  value={formData.minPrice}
                  onChange={(e) => setFormData({ ...formData, minPrice: e.target.value })}
                  placeholder="例: 100"
                  data-testid="input-min-price"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="max-price">上限価格 (円)</Label>
                <Input
                  id="max-price"
                  type="number"
                  value={formData.maxPrice}
                  onChange={(e) => setFormData({ ...formData, maxPrice: e.target.value })}
                  placeholder="例: 100000"
                  data-testid="input-max-price"
                />
              </div>
            </div>

            <Button
              onClick={handleSubmit}
              disabled={createMutation.isPending || updateMutation.isPending || !formData.name.trim() || !formData.ruleValue.trim()}
              className="w-full"
              data-testid="button-submit-rule"
            >
              {createMutation.isPending || updateMutation.isPending
                ? "保存中..."
                : editingRule
                  ? "更新"
                  : "作成"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={logDialogOpen} onOpenChange={setLogDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle data-testid="text-log-dialog-title">
              価格変更ログ
            </DialogTitle>
          </DialogHeader>
          {logsLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : !logs || logs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8" data-testid="text-no-logs">
              実行ログがありません
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>商品名</TableHead>
                  <TableHead>プラットフォーム</TableHead>
                  <TableHead className="text-right">変更前</TableHead>
                  <TableHead className="text-right">変更後</TableHead>
                  <TableHead>実行日時</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log.id} data-testid={`row-log-${log.id}`}>
                    <TableCell className="font-medium" data-testid={`text-log-product-${log.id}`}>
                      {log.productName || "-"}
                    </TableCell>
                    <TableCell data-testid={`text-log-platform-${log.id}`}>
                      {platformLabels[log.platform] || log.platform}
                    </TableCell>
                    <TableCell className="text-right" data-testid={`text-log-old-price-${log.id}`}>
                      ¥{Number(log.oldPrice).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right" data-testid={`text-log-new-price-${log.id}`}>
                      ¥{Number(log.newPrice).toLocaleString()}
                    </TableCell>
                    <TableCell data-testid={`text-log-date-${log.id}`}>
                      {new Date(log.executedAt).toLocaleString("ja-JP")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
