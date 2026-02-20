import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { usePlan } from "@/hooks/use-plan";
import { Check, Loader2, Star, Crown, Infinity } from "lucide-react";

const freeFeatures = [
  "全ECモール接続（16プラットフォーム・無制限）",
  "マルチデータ同期（注文・商品・顧客・在庫・出荷）",
  "受注・出荷・在庫の一元管理（SKU 500まで）",
  "データ保存・履歴参照（無制限）",
  "CSVエクスポート・CSV取込（無制限）",
  "売上トレンド・注文推移・在庫推移・チャネル別売上比率",
  "概算利益表示・基本LTV・簡易ROAS（簡易版）",
  "簡易異常検知（INSIGHT）・閾値ベースアラート",
  "依存度分析（簡易表示）",
  "在庫履歴・回転率（表示のみ）",
  "顧客管理・名寄せ",
  "自動化ルール（ノーコード・基本）",
  "送り状連携（ヤマト・佐川・日本郵便）",
  "発注・仕入管理",
  "メール自動配信・テンプレート管理",
  "公開API・APIキー管理・Webhook通知",
  "メンバー管理（4段階ロール）・マルチテナント",
  "サポートチケット・マニュアル・FAQ",
];

const standardFeatures = [
  "Freeの全機能 + SKU 3,000まで",
  "詳細利益分析（SKU別・チャネル別）",
  "正確なLTV分析（顧客セグメント別）",
  "高精度ROAS分析（深掘り）",
  "広告費管理・広告効果レポート（高度）",
  "SKU横断最適化・ABC分析・在庫最適化",
  "在庫ロス分析・消化率・最適在庫提案",
  "異常原因の分解分析・トレンド異常解析",
  "キャッシュフロー分析（基礎）",
  "改善優先度ランキング",
];

const proFeatures = [
  "Standardの全機能 + SKU無制限",
  "経営判断OS（6つのエンジン）",
  "AI分析（GPT-4o搭載）・改善施策自動提案",
  "シミュレーション（売上・在庫・広告投資・利益予測）",
  "月次自動レポート生成・会議用PDF出力",
  "KPI自動要約・経営ダッシュボード",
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
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-page-title">プラン管理</h1>
        <p className="text-muted-foreground mt-1">「EC統合は無料、経営判断は有料」 - ご利用中のプランと上位プランの機能をご確認いただけます</p>
      </div>

      <Card data-testid="card-current-plan">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 flex-wrap">
            <Infinity className="h-5 w-5 text-primary" />
            現在のプラン
            <Badge variant="secondary" data-testid="badge-plan-type">Free</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            すべての基本機能を無料・無制限でお使いいただけます。データ接続・可視化・事実提示に制限はありません。
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {freeFeatures.map((f) => (
              <div key={f} className="flex items-center gap-2 text-sm" data-testid="text-included-feature">
                <Check className="h-3.5 w-3.5 text-green-500 shrink-0" />
                <span>{f}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-4">
        <Card data-testid="card-standard-plan">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 flex-wrap">
              <Star className="h-5 w-5 text-primary" />
              Standard
              <Badge variant="outline" data-testid="badge-standard-plan">お問い合わせ</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              詳細分析・原因解明・SKU横断最適化・キャッシュフロー分析を追加。中規模EC向け。
            </p>
            <div className="space-y-2">
              {standardFeatures.map((f) => (
                <div key={f} className="flex items-center gap-2 text-sm" data-testid="text-standard-feature">
                  <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>{f}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-pro-plan">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 flex-wrap">
              <Crown className="h-5 w-5 text-primary" />
              Pro
              <Badge variant="outline" data-testid="badge-pro-plan">お問い合わせ</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              経営判断OS・AI分析・シミュレーションで経営判断を支援。
            </p>
            <div className="space-y-2">
              {proFeatures.map((f) => (
                <div key={f} className="flex items-center gap-2 text-sm" data-testid="text-pro-feature">
                  <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>{f}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
