import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { usePlan } from "@/hooks/use-plan";
import { planDisplayInfo } from "@shared/schema";
import {
  Crown, Loader2, Check, Lock,
  Database, BarChart3, Brain,
} from "lucide-react";

const freeFeatures = [
  "全ECモール接続（無制限）",
  "データ保存・履歴参照（無制限）",
  "CSVエクスポート（無制限）",
  "売上推移・粗利推移",
  "SKU別売上・粗利分析",
  "チャネル別売上・比較",
  "広告ROAS表示・広告費管理",
  "在庫回転率・滞留在庫表示",
  "商品ランキング・月次/前年比較",
  "基本アラート（閾値ベース）",
];

const standardFeatures = [
  "廃盤候補自動抽出",
  "SKU削減シミュレーション",
  "広告停止候補抽出・継続判断",
  "在庫×広告の横断分析",
  "キャッシュフロー分析",
  "仕入削減提案",
  "自動処理ルール",
];

const proFeatures = [
  "やめるべきSKU・広告の提示",
  "撤退判断レポート生成",
  "判断理由ロジック可視化",
  "意思決定スコアリング",
  "AI予測・分析",
  "自動レポート・API連携",
  "経営判断OS（6エンジン）",
];

export default function Plan() {
  const { planType, isLoading } = usePlan();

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
        <p className="text-muted-foreground mt-1">EC統合は無料、経営判断は有料</p>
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
          <p className="text-muted-foreground">{planDisplayInfo[planType].description}</p>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card data-testid="card-plan-free">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5 text-blue-500" />
              <span>フリー</span>
              <Badge variant="secondary">¥0</Badge>
            </CardTitle>
            <p className="text-xs font-medium text-primary">事実を把握する</p>
            <p className="text-sm text-muted-foreground">データ接続・可視化・事実提示</p>
          </CardHeader>
          <CardContent className="space-y-2">
            {freeFeatures.map((f) => (
              <div key={f} className="flex items-center gap-2 text-sm">
                <Check className="h-3.5 w-3.5 text-green-500 shrink-0" />
                <span>{f}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card data-testid="card-plan-standard">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-amber-500" />
              <span>スタンダード</span>
              <Badge variant="secondary">¥9,800/月</Badge>
            </CardTitle>
            <p className="text-xs font-medium text-primary">判断を支援する</p>
            <p className="text-sm text-muted-foreground">SKU最適化・横断判断・CF分析</p>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-xs text-muted-foreground mb-1">フリーの全機能に加えて：</p>
            {standardFeatures.map((f) => (
              <div key={f} className="flex items-center gap-2 text-sm">
                {planType === "free" ? (
                  <Lock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                ) : (
                  <Check className="h-3.5 w-3.5 text-green-500 shrink-0" />
                )}
                <span>{f}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card data-testid="card-plan-pro">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-purple-500" />
              <span>プロ</span>
              <Badge variant="secondary">¥29,800/月</Badge>
            </CardTitle>
            <p className="text-xs font-medium text-primary">経営を自動化する</p>
            <p className="text-sm text-muted-foreground">経営判断レイヤー・AI・自動化</p>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-xs text-muted-foreground mb-1">スタンダードの全機能に加えて：</p>
            {proFeatures.map((f) => (
              <div key={f} className="flex items-center gap-2 text-sm">
                {planType === "pro" ? (
                  <Check className="h-3.5 w-3.5 text-green-500 shrink-0" />
                ) : (
                  <Lock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                )}
                <span>{f}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
