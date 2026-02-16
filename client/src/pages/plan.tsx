import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { usePlan } from "@/hooks/use-plan";
import { planDisplayInfo } from "@shared/schema";
import {
  Crown, Loader2,
  Package, ShoppingBag, FileDown, Clock,
} from "lucide-react";

export default function Plan() {
  const { planType, limits, usage, isLoading } = usePlan();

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
