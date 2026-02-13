import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { usePlan } from "@/hooks/use-plan";
import { useUserRole } from "@/hooks/use-user-role";
import { useToast } from "@/hooks/use-toast";
import { planLimits, planDisplayInfo, type PlanType } from "@shared/schema";
import {
  Crown, Zap, Check, X, ArrowUp, Loader2,
  Package, ShoppingBag, FileDown, Clock,
} from "lucide-react";

type PlanFeatureItem = {
  key: string;
  label: string;
  type: "number" | "boolean";
};

const planFeatureList: PlanFeatureItem[] = [
  { key: "skuLimit", label: "SKU管理数", type: "number" },
  { key: "mallLimit", label: "モール接続数", type: "number" },
  { key: "csvExportMonthly", label: "CSV出力（月間回数）", type: "number" },
  { key: "csvRowLimit", label: "CSV行数上限", type: "number" },
  { key: "historyDays", label: "データ履歴", type: "number" },
  { key: "detailedProfitAnalysis", label: "詳細利益分析", type: "boolean" },
  { key: "skuProfitRanking", label: "SKU別利益ランキング", type: "boolean" },
  { key: "dailyProfitTrend", label: "日次利益推移", type: "boolean" },
  { key: "adCostAllocation", label: "広告費按分", type: "boolean" },
  { key: "autoFeeCalculation", label: "手数料自動計算", type: "boolean" },
  { key: "automationRules", label: "自動化ルール", type: "boolean" },
  { key: "apiAccess", label: "公開API連携", type: "boolean" },
  { key: "aiFeatures", label: "AI予測", type: "boolean" },
  { key: "autoReports", label: "自動レポート", type: "boolean" },
  { key: "inventoryOptimization", label: "在庫最適化", type: "boolean" },
];

function formatFeatureValue(feature: PlanFeatureItem, value: number | boolean): string {
  if (feature.type === "boolean") {
    return value ? "利用可能" : "制限あり";
  }
  const numVal = value as number;
  if (numVal === -1) return "無制限";
  if (feature.key === "mallLimit") return `${numVal}モール`;
  if (feature.key === "csvExportMonthly") return `月${numVal}回`;
  if (feature.key === "csvRowLimit") return `${numVal}行`;
  if (feature.key === "historyDays") return `${numVal}日`;
  return `${numVal}件`;
}

export default function Plan() {
  const { planType, limits, usage, isLoading, upgradePlan, isUpgrading } = usePlan();
  const { isOrgAdmin } = useUserRole();
  const { toast } = useToast();

  const handleUpgrade = async (newPlan: PlanType) => {
    try {
      await upgradePlan(newPlan);
      toast({ title: "プラン変更完了", description: `${planDisplayInfo[newPlan].name}プランに変更しました` });
    } catch (error: any) {
      toast({ title: "エラー", description: error.message || "プラン変更に失敗しました", variant: "destructive" });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-page-title">プラン管理</h1>
        <p className="text-muted-foreground mt-1">現在のプランと利用状況を確認できます</p>
      </div>

      <Card data-testid="card-current-plan">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 flex-wrap">
            <Crown className="h-5 w-5 text-amber-500" />
            現在のプラン
            <Badge variant={planType === "free" ? "secondary" : "default"} data-testid="badge-plan-type">
              {planDisplayInfo[planType].name}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground mb-4">{planDisplayInfo[planType].description}</p>

          {usage && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <UsageCard
                icon={<Package className="h-4 w-4" />}
                label="SKU登録数"
                current={usage.currentSkuCount}
                limit={limits.skuLimit}
                testId="usage-sku"
              />
              <UsageCard
                icon={<ShoppingBag className="h-4 w-4" />}
                label="モール接続数"
                current={usage.currentMallCount}
                limit={limits.mallLimit}
                testId="usage-mall"
              />
              <UsageCard
                icon={<FileDown className="h-4 w-4" />}
                label="CSV出力（今月）"
                current={usage.csvExportCount}
                limit={limits.csvExportMonthly}
                testId="usage-csv"
              />
              <UsageCard
                icon={<Clock className="h-4 w-4" />}
                label="データ履歴"
                current={null}
                limit={limits.historyDays}
                testId="usage-history"
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Separator />

      <div>
        <h2 className="text-lg font-semibold mb-4">プラン比較</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {(["free", "standard", "pro"] as PlanType[]).map((plan) => {
            const info = planDisplayInfo[plan];
            const isCurrentPlan = plan === planType;
            const planLimit = planLimits[plan];

            return (
              <Card
                key={plan}
                className={isCurrentPlan ? "border-primary" : ""}
                data-testid={`card-plan-compare-${plan}`}
              >
                <CardHeader>
                  <CardTitle className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      {plan === "pro" ? (
                        <Zap className="h-5 w-5 text-purple-500" />
                      ) : plan === "standard" ? (
                        <Crown className="h-5 w-5 text-amber-500" />
                      ) : null}
                      <span>{info.name}</span>
                    </div>
                    {isCurrentPlan && (
                      <Badge variant="secondary">現在のプラン</Badge>
                    )}
                  </CardTitle>
                  <div className="text-2xl font-bold">{info.price}</div>
                  <p className="text-xs font-medium text-primary mt-1">{info.tagline}</p>
                  <p className="text-sm text-muted-foreground">{info.description}</p>
                </CardHeader>
                <CardContent className="space-y-3">
                  {planFeatureList.map((feature) => {
                    const value = planLimit[feature.key as keyof typeof planLimit];
                    const isAvailable = typeof value === "boolean" ? value : value !== 0;
                    return (
                      <div key={feature.key} className="flex items-center justify-between gap-2 text-sm">
                        <div className="flex items-center gap-2">
                          {isAvailable ? (
                            <Check className="h-3.5 w-3.5 text-green-500 shrink-0" />
                          ) : (
                            <X className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                          )}
                          <span className={!isAvailable ? "text-muted-foreground" : ""}>
                            {feature.label}
                          </span>
                        </div>
                        <span className="text-muted-foreground text-xs">
                          {formatFeatureValue(feature, value as number | boolean)}
                        </span>
                      </div>
                    );
                  })}

                  <Separator className="my-3" />

                  {isCurrentPlan ? (
                    <Button variant="outline" className="w-full" disabled data-testid={`button-plan-current-${plan}`}>
                      現在のプラン
                    </Button>
                  ) : isOrgAdmin ? (
                    <Button
                      className="w-full"
                      variant={plan === "pro" ? "default" : "outline"}
                      onClick={() => handleUpgrade(plan)}
                      disabled={isUpgrading}
                      data-testid={`button-plan-upgrade-${plan}`}
                    >
                      {isUpgrading ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-1" />
                      ) : (
                        <ArrowUp className="h-4 w-4 mr-1" />
                      )}
                      {plan === "free" ? "ダウングレード" : "アップグレード"}
                    </Button>
                  ) : (
                    <p className="text-xs text-muted-foreground text-center">
                      プランの変更は管理者のみ可能です
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function UsageCard({ icon, label, current, limit, testId }: {
  icon: React.ReactNode;
  label: string;
  current: number | null;
  limit: number;
  testId: string;
}) {
  const isUnlimited = limit === -1;
  const percent = current !== null && !isUnlimited ? Math.min(Math.round((current / limit) * 100), 100) : 0;
  const isNearLimit = percent >= 80;
  const isAtLimit = percent >= 100;

  return (
    <Card data-testid={testId}>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-2">
          {icon}
          <span className="text-sm font-medium">{label}</span>
        </div>
        {current !== null ? (
          <>
            <div className="text-lg font-bold" data-testid={`${testId}-value`}>
              {current}
              <span className="text-sm font-normal text-muted-foreground">
                {" / "}{isUnlimited ? "無制限" : limit}
              </span>
            </div>
            {!isUnlimited && (
              <Progress
                value={percent}
                className={`mt-2 h-2 ${isAtLimit ? "[&>div]:bg-destructive" : isNearLimit ? "[&>div]:bg-amber-500" : ""}`}
                data-testid={`${testId}-progress`}
              />
            )}
          </>
        ) : (
          <div className="text-lg font-bold" data-testid={`${testId}-value`}>
            {isUnlimited ? "無制限" : `${limit}日`}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
