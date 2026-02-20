import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Settings2, Save, RotateCcw, Shield } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { PlanLimitsType, PlanDisplayInfoType, PlanType } from "@shared/schema";

interface PlanConfigData {
  limits: PlanLimitsType;
  displayInfo: PlanDisplayInfoType;
}

type AllPlanConfigs = Record<PlanType, PlanConfigData>;

const numericFields: { key: keyof PlanLimitsType; label: string; description: string }[] = [
  { key: "skuLimit", label: "SKU上限", description: "管理可能なSKU数の上限 (-1 = 無制限)" },
  { key: "mallLimit", label: "モール上限", description: "接続可能なモール数の上限 (-1 = 無制限)" },
  { key: "csvExportMonthly", label: "CSV月間エクスポート上限", description: "月間CSVエクスポート回数の上限 (-1 = 無制限)" },
  { key: "csvRowLimit", label: "CSV行数上限", description: "CSVエクスポート1回あたりの行数上限 (-1 = 無制限)" },
  { key: "historyDays", label: "履歴保持日数", description: "データ履歴の保持日数 (-1 = 無制限)" },
  { key: "savedReportsLimit", label: "保存レポート上限", description: "保存可能なレポート数の上限 (-1 = 無制限)" },
];

const featureFields: { key: keyof PlanLimitsType; label: string; category: string }[] = [
  { key: "simplifiedProfitAnalysis", label: "概算利益分析", category: "分析（簡易版）" },
  { key: "simplifiedLtv", label: "基本LTV分析", category: "分析（簡易版）" },
  { key: "simplifiedRoas", label: "簡易ROAS分析", category: "分析（簡易版）" },
  { key: "simplifiedDependency", label: "簡易依存度分析", category: "分析（簡易版）" },
  { key: "detailedProfitAnalysis", label: "詳細利益分析（SKU別）", category: "分析（詳細版）" },
  { key: "skuProfitRanking", label: "SKU別利益ランキング", category: "分析（詳細版）" },
  { key: "dailyProfitTrend", label: "日別利益推移", category: "分析（詳細版）" },
  { key: "segmentLtv", label: "セグメント別LTV", category: "分析（詳細版）" },
  { key: "channelProfitAnalysis", label: "チャネル別利益分析", category: "分析（詳細版）" },
  { key: "advancedRoas", label: "高精度ROAS分析", category: "分析（詳細版）" },
  { key: "anomalyCauseAnalysis", label: "異常原因分析", category: "分析（詳細版）" },
  { key: "cashFlowAnalysis", label: "キャッシュフロー分析", category: "分析（詳細版）" },
  { key: "adCostAllocation", label: "広告費配分", category: "コスト管理" },
  { key: "inventoryLossAllocation", label: "在庫ロス配分", category: "コスト管理" },
  { key: "autoFeeCalculation", label: "自動手数料計算", category: "コスト管理" },
  { key: "inventoryOptimization", label: "在庫最適化", category: "運用" },
  { key: "automationRules", label: "自動化ルール", category: "運用" },
  { key: "apiAccess", label: "公開APIアクセス", category: "連携" },
  { key: "externalBiIntegration", label: "外部BI連携", category: "連携" },
  { key: "adAutoLinking", label: "広告自動連携", category: "連携" },
  { key: "aiFeatures", label: "AI分析機能", category: "プロ限定" },
  { key: "autoReports", label: "自動レポート生成", category: "プロ限定" },
];

const planLabels: Record<PlanType, { label: string; color: string }> = {
  free: { label: "Free", color: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" },
  standard: { label: "Standard", color: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200" },
  pro: { label: "Pro", color: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200" },
};

function PlanEditor({ planType, config, onSave, onReset, isSaving }: {
  planType: PlanType;
  config: PlanConfigData;
  onSave: (limits: PlanLimitsType, displayInfo: PlanDisplayInfoType) => void;
  onReset: () => void;
  isSaving: boolean;
}) {
  const [limits, setLimits] = useState<PlanLimitsType>(config.limits);
  const [displayInfo, setDisplayInfo] = useState<PlanDisplayInfoType>(config.displayInfo);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    setLimits(config.limits);
    setDisplayInfo(config.displayInfo);
    setHasChanges(false);
  }, [config]);

  const updateNumeric = (key: keyof PlanLimitsType, value: string) => {
    const num = parseInt(value, 10);
    if (!isNaN(num)) {
      setLimits(prev => ({ ...prev, [key]: num }));
      setHasChanges(true);
    }
  };

  const updateBoolean = (key: keyof PlanLimitsType, value: boolean) => {
    setLimits(prev => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const updateDisplayInfo = (key: keyof PlanDisplayInfoType, value: string) => {
    setDisplayInfo(prev => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const categories = Array.from(new Set(featureFields.map(f => f.category)));

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">表示情報</CardTitle>
          <CardDescription>プランの表示名・価格・説明を設定</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label data-testid={`label-display-name-${planType}`}>表示名</Label>
              <Input
                value={displayInfo.name}
                onChange={e => updateDisplayInfo("name", e.target.value)}
                data-testid={`input-display-name-${planType}`}
              />
            </div>
            <div className="space-y-2">
              <Label data-testid={`label-price-${planType}`}>価格表示</Label>
              <Input
                value={displayInfo.price}
                onChange={e => updateDisplayInfo("price", e.target.value)}
                data-testid={`input-price-${planType}`}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label data-testid={`label-description-${planType}`}>説明</Label>
            <Input
              value={displayInfo.description}
              onChange={e => updateDisplayInfo("description", e.target.value)}
              data-testid={`input-description-${planType}`}
            />
          </div>
          <div className="space-y-2">
            <Label data-testid={`label-tagline-${planType}`}>タグライン</Label>
            <Input
              value={displayInfo.tagline}
              onChange={e => updateDisplayInfo("tagline", e.target.value)}
              data-testid={`input-tagline-${planType}`}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">数値制限</CardTitle>
          <CardDescription>SKU数やCSV上限などの数値制限を設定（-1 = 無制限）</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {numericFields.map(field => (
              <div key={field.key} className="space-y-1">
                <Label className="text-sm" data-testid={`label-${field.key}-${planType}`}>{field.label}</Label>
                <Input
                  type="number"
                  value={limits[field.key] as number}
                  onChange={e => updateNumeric(field.key, e.target.value)}
                  data-testid={`input-${field.key}-${planType}`}
                />
                <p className="text-xs text-muted-foreground">{field.description}</p>
              </div>
            ))}
            <div className="space-y-1">
              <Label className="text-sm" data-testid={`label-historyGranularity-${planType}`}>履歴粒度</Label>
              <Select
                value={limits.historyGranularity}
                onValueChange={(v) => {
                  setLimits(prev => ({ ...prev, historyGranularity: v as "daily" | "monthly" }));
                  setHasChanges(true);
                }}
              >
                <SelectTrigger data-testid={`select-historyGranularity-${planType}`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">日次 (daily)</SelectItem>
                  <SelectItem value="monthly">月次 (monthly)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">機能フラグ</CardTitle>
          <CardDescription>各機能のON/OFFを切り替え</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {categories.map(category => (
            <div key={category}>
              <h4 className="text-sm font-medium text-muted-foreground mb-3">{category}</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {featureFields.filter(f => f.category === category).map(field => (
                  <div key={field.key} className="flex items-center justify-between p-2 rounded-md border">
                    <Label className="text-sm cursor-pointer" data-testid={`label-feature-${field.key}-${planType}`}>{field.label}</Label>
                    <Switch
                      checked={limits[field.key] as boolean}
                      onCheckedChange={v => updateBoolean(field.key, v)}
                      data-testid={`switch-${field.key}-${planType}`}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex gap-3 justify-end">
        <Button
          variant="outline"
          onClick={onReset}
          data-testid={`button-reset-${planType}`}
        >
          <RotateCcw className="h-4 w-4 mr-2" />
          デフォルトに戻す
        </Button>
        <Button
          onClick={() => onSave(limits, displayInfo)}
          disabled={!hasChanges || isSaving}
          data-testid={`button-save-${planType}`}
        >
          <Save className="h-4 w-4 mr-2" />
          {isSaving ? "保存中..." : "変更を保存"}
        </Button>
      </div>
    </div>
  );
}

export default function PlanConfig() {
  const { toast } = useToast();

  const { data, isLoading } = useQuery<AllPlanConfigs>({
    queryKey: ["/api/plan-config"],
  });

  const saveMutation = useMutation({
    mutationFn: async ({ planType, limits, displayInfo }: { planType: PlanType; limits: PlanLimitsType; displayInfo: PlanDisplayInfoType }) => {
      await apiRequest("PUT", `/api/plan-config/${planType}`, { limits, displayInfo });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/plan-config"] });
      queryClient.invalidateQueries({ queryKey: ["/api/plan"] });
      toast({ title: "保存完了", description: "プラン設定を更新しました" });
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message || "プラン設定の更新に失敗しました", variant: "destructive" });
    },
  });

  const resetMutation = useMutation({
    mutationFn: async (planType: PlanType) => {
      await apiRequest("POST", `/api/plan-config/${planType}/reset`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/plan-config"] });
      queryClient.invalidateQueries({ queryKey: ["/api/plan"] });
      toast({ title: "リセット完了", description: "デフォルト設定に戻しました" });
    },
    onError: (error: Error) => {
      toast({ title: "エラー", description: error.message || "リセットに失敗しました", variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Shield className="h-6 w-6 text-primary" />
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">プラン設定管理</h1>
          <p className="text-sm text-muted-foreground">各プランの機能制限・SKU上限・表示情報を管理画面から変更できます</p>
        </div>
      </div>

      <Tabs defaultValue="free" data-testid="tabs-plan-config">
        <TabsList className="grid w-full grid-cols-3">
          {(["free", "standard", "pro"] as PlanType[]).map(pt => (
            <TabsTrigger key={pt} value={pt} data-testid={`tab-${pt}`}>
              <Badge variant="outline" className={`mr-2 ${planLabels[pt].color}`}>{planLabels[pt].label}</Badge>
              {data?.[pt]?.displayInfo.name || pt}
            </TabsTrigger>
          ))}
        </TabsList>

        {(["free", "standard", "pro"] as PlanType[]).map(pt => (
          <TabsContent key={pt} value={pt}>
            {data?.[pt] && (
              <PlanEditor
                planType={pt}
                config={data[pt]}
                onSave={(limits, displayInfo) => saveMutation.mutate({ planType: pt, limits, displayInfo })}
                onReset={() => resetMutation.mutate(pt)}
                isSaving={saveMutation.isPending}
              />
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
