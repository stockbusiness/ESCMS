import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { usePlan } from "@/hooks/use-plan";
import { Check, Loader2 } from "lucide-react";

const includedFeatures = [
  "全ECモール接続（無制限）",
  "受注・在庫・出荷の一元管理",
  "データ保存・履歴参照（無制限）",
  "CSVエクスポート（無制限）",
  "売上・粗利の分析・可視化",
  "チャネル別比較・商品ランキング",
  "広告費管理・ROAS表示",
  "在庫回転率・滞留在庫表示",
];

export default function Plan() {
  const { isLoading } = usePlan();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-page-title">プラン管理</h1>
        <p className="text-muted-foreground mt-1">ご利用中のプランをご確認いただけます</p>
      </div>

      <Card data-testid="card-current-plan">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 flex-wrap">
            無料でご利用いただけます
            <Badge variant="secondary" data-testid="badge-plan-type">Free</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            すべての基本機能を無料・無制限でお使いいただけます。
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {includedFeatures.map((f) => (
              <div key={f} className="flex items-center gap-2 text-sm" data-testid="text-included-feature">
                <Check className="h-3.5 w-3.5 text-green-500 shrink-0" />
                <span>{f}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
