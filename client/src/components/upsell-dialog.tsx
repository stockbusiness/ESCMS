import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Check, Crown, Zap, ArrowRight } from "lucide-react";
import { planLimits, planDisplayInfo, type PlanType } from "@shared/schema";
import { useLocation } from "wouter";

interface UpsellDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  triggerType: "csv_limit" | "csv_row_limit" | "sku_limit" | "mall_limit" | "history_limit" | "feature_lock";
  currentPlan?: PlanType;
  currentValue?: number;
  limitValue?: number;
  featureName?: string;
}

const triggerMessages: Record<string, { title: string; description: string }> = {
  csv_limit: {
    title: "CSV出力の上限に達しました",
    description: "無料プランでは月1回・最大1,000行のCSV出力が可能です。無制限にCSV出力するにはアップグレードしてください。",
  },
  csv_row_limit: {
    title: "CSV行数が上限を超えています",
    description: "無料プランではCSV出力は最大1,000行までです。すべてのデータを出力するにはアップグレードしてください。",
  },
  sku_limit: {
    title: "SKU登録数の上限に達しました",
    description: "無料プランでは最大500 SKUまで管理できます。無制限にSKUを管理するにはアップグレードしてください。",
  },
  mall_limit: {
    title: "モール接続数の上限に達しました",
    description: "無料プランでは最大2モールまで接続できます。無制限にモールを接続するにはアップグレードしてください。",
  },
  history_limit: {
    title: "データ履歴の制限",
    description: "無料プランでは過去90日分（月次粒度のみ）のデータが閲覧可能です。日次推移や長期履歴を確認するにはアップグレードしてください。",
  },
  feature_lock: {
    title: "この機能はアップグレードが必要です",
    description: "この機能は有料プランでご利用いただけます。",
  },
};

const planFeatures: Record<PlanType, string[]> = {
  free: [
    "モール横断売上表示",
    "SKU売上表示（利益情報なし）",
    "概算粗利（固定率ベース）",
    "90日間・月次粒度のデータ",
    "月1回・最大1,000行のCSV出力",
  ],
  standard: [
    "SKU別利益ランキング",
    "日次利益推移",
    "広告費按分・在庫ロス按分",
    "手数料自動計算",
    "詳細フィルタリング",
    "1年間・日次粒度の履歴",
    "CSV出力無制限",
    "自動化ルール",
  ],
  pro: [
    "スタンダードの全機能",
    "AI予測・需要予測",
    "公開REST API連携",
    "外部BIツール接続",
    "広告費自動連携",
    "在庫最適化提案",
    "無制限のデータ履歴",
    "自動レポート生成",
  ],
};

export function UpsellDialog({
  open,
  onOpenChange,
  triggerType,
  currentPlan = "free",
  currentValue,
  limitValue,
  featureName,
}: UpsellDialogProps) {
  const [, setLocation] = useLocation();
  const message = triggerMessages[triggerType];
  const description = featureName
    ? `「${featureName}」は有料プランでご利用いただけます。`
    : message?.description || "";

  const recommendedPlan: PlanType = currentPlan === "free" ? "standard" : "pro";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" data-testid="upsell-dialog">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2" data-testid="text-upsell-title">
            <Crown className="h-5 w-5 text-amber-500" />
            {message?.title || "アップグレードが必要です"}
          </DialogTitle>
          <DialogDescription data-testid="text-upsell-description">
            {description}
            {currentValue !== undefined && limitValue !== undefined && (
              <span className="block mt-1 text-sm">
                現在の使用量: {currentValue} / {limitValue === -1 ? "無制限" : limitValue}
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 mt-2">
          {(["standard", "pro"] as PlanType[]).filter(p => {
            if (currentPlan === "free") return true;
            if (currentPlan === "standard") return p === "pro";
            return false;
          }).map((plan) => (
            <Card
              key={plan}
              className={plan === recommendedPlan ? "border-primary" : ""}
              data-testid={`card-plan-${plan}`}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
                  <div className="flex items-center gap-2">
                    {plan === "pro" ? (
                      <Zap className="h-4 w-4 text-purple-500" />
                    ) : (
                      <Crown className="h-4 w-4 text-amber-500" />
                    )}
                    <span className="font-medium">{planDisplayInfo[plan].name}</span>
                    <span className="text-sm text-muted-foreground">{planDisplayInfo[plan].price}</span>
                  </div>
                  {plan === recommendedPlan && (
                    <Badge variant="secondary">おすすめ</Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  {planDisplayInfo[plan].description}
                </p>
                <ul className="space-y-1.5">
                  {planFeatures[plan].map((feature) => (
                    <li key={feature} className="flex items-center gap-2 text-sm">
                      <Check className="h-3.5 w-3.5 text-green-500 shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>

        <DialogFooter className="flex-col gap-2 sm:flex-row">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            data-testid="button-upsell-close"
          >
            閉じる
          </Button>
          <Button
            onClick={() => {
              onOpenChange(false);
              setLocation("/plan");
            }}
            data-testid="button-upsell-upgrade"
          >
            <ArrowRight className="h-4 w-4 mr-1" />
            プランを確認する
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
