import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePlan } from "@/hooks/use-plan";
import { useAuth } from "@/hooks/use-auth";
import { useUserRole } from "@/hooks/use-user-role";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import {
  Check, Loader2, Star, Crown, Infinity, CreditCard, AlertCircle,
  Calendar, CheckCircle2, XCircle, RefreshCw, ExternalLink,
} from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const freeFeatures = [
  "全ECモール接続（16プラットフォーム・無制限）",
  "マルチデータ同期（注文・商品・顧客・在庫・出荷）",
  "受注・出荷・在庫の一元管理（SKU 500まで）",
  "データ保存・履歴参照（無制限）",
  "CSVエクスポート・CSV取込（無制限）",
  "売上トレンド・注文推移・在庫推移・チャネル別売上比率",
  "概算利益表示・基本LTV・簡易ROAS（簡易版）",
  "INSIGHT（簡易異常検知・事実表示）",
  "在庫履歴・回転率（表示のみ）",
  "顧客管理・名寄せ",
  "送り状連携（ヤマト・佐川・日本郵便）",
  "発注・仕入管理",
  "公開API・APIキー管理",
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
  "依存度分析（HHI集中度・チャネル依存リスク）",
  "アラートシステム（利益率低下・売上急減・欠品リスク）",
  "自動処理ルール（ノーコード・受注自動化）",
  "価格自動ルール（4種類：固定・割合・最安値・利益率）",
  "メール自動配信・テンプレート管理",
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

interface BillingInfo {
  planType: string;
  stripeSubscriptionId: string | null;
  stripeSubscriptionStatus: string | null;
  stripePlanType: string | null;
  stripeCurrentPeriodEnd: string | null;
  hasStripeCustomer: boolean;
}

export default function Plan() {
  const { planType, isLoading } = usePlan();
  const { user } = useAuth();
  const { isOrgAdmin } = useUserRole();
  const { toast } = useToast();
  const [location] = useLocation();
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);

  const { data: billing, isLoading: billingLoading } = useQuery<BillingInfo>({
    queryKey: ["/api/plan/billing"],
    enabled: isOrgAdmin,
  });

  const checkoutMutation = useMutation({
    mutationFn: async (targetPlan: "standard" | "pro") => {
      const res = await apiRequest("POST", "/api/plan/checkout", { planType: targetPlan });
      return res.json() as Promise<{ url: string; sessionId: string }>;
    },
    onSuccess: (data) => {
      window.location.href = data.url;
    },
    onError: (error: any) => {
      toast({ title: "エラー", description: error.message || "チェックアウトの開始に失敗しました", variant: "destructive" });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/plan/cancel-subscription", {});
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "解約受付済み", description: "現在の契約期間終了後にFreeプランへ移行します" });
      queryClient.invalidateQueries({ queryKey: ["/api/plan/billing"] });
      queryClient.invalidateQueries({ queryKey: ["/api/plan"] });
      setCancelDialogOpen(false);
    },
    onError: (error: any) => {
      toast({ title: "エラー", description: error.message || "解約処理に失敗しました", variant: "destructive" });
    },
  });

  const billingPortalMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/plan/billing-portal", {
        returnUrl: window.location.href,
      });
      return res.json() as Promise<{ url: string }>;
    },
    onSuccess: (data) => {
      window.location.href = data.url;
    },
    onError: (error: any) => {
      toast({ title: "エラー", description: error.message || "ビリングポータルのオープンに失敗しました", variant: "destructive" });
    },
  });

  if (isLoading || billingLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const searchParams = new URLSearchParams(location.split("?")[1] || "");
  const upgraded = searchParams.get("upgraded") === "1";
  const cancelled = searchParams.get("cancelled") === "1";

  const statusColor = {
    active: "text-green-600",
    past_due: "text-yellow-600",
    cancelled: "text-red-600",
  }[billing?.stripeSubscriptionStatus || ""] || "text-muted-foreground";

  const statusLabel = {
    active: "有効",
    past_due: "支払い遅延",
    cancelled: "解約済み",
  }[billing?.stripeSubscriptionStatus || ""] || "-";

  const isPaid = planType === "standard" || planType === "pro";

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-page-title">プラン管理</h1>
        <p className="text-muted-foreground mt-1">「EC統合は無料、経営判断は有料」</p>
      </div>

      {upgraded && (
        <div className="flex items-center gap-3 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg p-4" data-testid="alert-upgrade-success">
          <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
          <p className="text-sm text-green-700 dark:text-green-300 font-medium">プランのアップグレードが完了しました。新機能をご利用いただけます。</p>
        </div>
      )}
      {cancelled && (
        <div className="flex items-center gap-3 bg-yellow-50 dark:bg-yellow-950 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
          <AlertCircle className="h-5 w-5 text-yellow-600 shrink-0" />
          <p className="text-sm text-yellow-700 dark:text-yellow-300">アップグレードをキャンセルしました。</p>
        </div>
      )}

      {/* 現在のプラン・請求情報 */}
      <Card data-testid="card-current-plan">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 flex-wrap">
            {planType === "free" && <Infinity className="h-5 w-5 text-primary" />}
            {planType === "standard" && <Star className="h-5 w-5 text-blue-500" />}
            {planType === "pro" && <Crown className="h-5 w-5 text-amber-500" />}
            現在のプラン
            <Badge
              variant={isPaid ? "default" : "secondary"}
              className={isPaid ? "bg-blue-600" : ""}
              data-testid="badge-plan-type"
            >
              {planType === "free" ? "Free" : planType === "standard" ? "Standard" : "Pro"}
            </Badge>
          </CardTitle>
          <CardDescription>
            {planType === "free" && "すべての基本機能を無料・無制限でお使いいただけます"}
            {planType === "standard" && "詳細分析・SKU横断最適化・キャッシュフロー分析が使えます (¥9,800/月)"}
            {planType === "pro" && "経営判断OS・AI分析・シミュレーション・自動レポートが使えます (¥29,800/月)"}
          </CardDescription>
        </CardHeader>
        {isPaid && billing && isOrgAdmin && (
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground text-xs">サブスクリプション状態</p>
                <p className={`font-medium mt-0.5 ${statusColor}`} data-testid="text-subscription-status">{statusLabel}</p>
              </div>
              {billing.stripeCurrentPeriodEnd && (
                <div>
                  <p className="text-muted-foreground text-xs">次回更新日</p>
                  <p className="font-medium mt-0.5 flex items-center gap-1" data-testid="text-period-end">
                    <Calendar className="h-3.5 w-3.5" />
                    {new Date(billing.stripeCurrentPeriodEnd).toLocaleDateString("ja-JP")}
                  </p>
                </div>
              )}
              <div>
                <p className="text-muted-foreground text-xs">お支払い</p>
                <p className="font-medium mt-0.5 flex items-center gap-1">
                  <CreditCard className="h-3.5 w-3.5" />
                  {planType === "standard" ? "¥9,800/月" : "¥29,800/月"}
                </p>
              </div>
            </div>
            {billing.stripeSubscriptionId && billing.stripeSubscriptionStatus === "active" && (
              <div className="pt-2 border-t flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs"
                  onClick={() => billingPortalMutation.mutate()}
                  disabled={billingPortalMutation.isPending}
                  data-testid="button-billing-portal"
                >
                  {billingPortalMutation.isPending
                    ? <><Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />処理中...</>
                    : <><CreditCard className="h-3.5 w-3.5 mr-1" />お支払い管理<ExternalLink className="h-3 w-3 ml-1" /></>
                  }
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950 text-xs"
                  onClick={() => setCancelDialogOpen(true)}
                  data-testid="button-cancel-subscription"
                >
                  <XCircle className="h-3.5 w-3.5 mr-1" />
                  サブスクリプションを解約
                </Button>
              </div>
            )}
            {billing.stripeSubscriptionStatus === "past_due" && (
              <div className="flex items-center gap-2 bg-yellow-50 dark:bg-yellow-950 border border-yellow-200 dark:border-yellow-800 rounded p-3 text-sm">
                <AlertCircle className="h-4 w-4 text-yellow-600 shrink-0" />
                <p className="text-yellow-700 dark:text-yellow-300">お支払いが遅延しています。クレジットカードをご確認ください。</p>
              </div>
            )}
          </CardContent>
        )}
        {planType === "free" && (
          <CardContent>
            <div className="grid gap-2 sm:grid-cols-2">
              {freeFeatures.map((f) => (
                <div key={f} className="flex items-center gap-2 text-sm" data-testid="text-included-feature">
                  <Check className="h-3.5 w-3.5 text-green-500 shrink-0" />
                  <span>{f}</span>
                </div>
              ))}
            </div>
          </CardContent>
        )}
      </Card>

      {/* プラン選択カード */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Standard */}
        <Card
          className={planType === "standard" ? "ring-2 ring-blue-500" : ""}
          data-testid="card-standard-plan"
        >
          <CardHeader>
            <CardTitle className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Star className="h-5 w-5 text-blue-500" />
                Standard
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold">¥9,800</p>
                <p className="text-xs text-muted-foreground font-normal">/月（税別）</p>
              </div>
            </CardTitle>
            <CardDescription>詳細分析・原因解明・SKU横断最適化・キャッシュフロー分析を追加。中規模EC向け。</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              {standardFeatures.map((f) => (
                <div key={f} className="flex items-center gap-2 text-sm" data-testid="text-standard-feature">
                  <Check className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                  <span>{f}</span>
                </div>
              ))}
            </div>
            {isOrgAdmin && planType !== "standard" && planType !== "pro" && (
              <Button
                className="w-full bg-blue-600 hover:bg-blue-700"
                onClick={() => checkoutMutation.mutate("standard")}
                disabled={checkoutMutation.isPending}
                data-testid="button-upgrade-standard"
              >
                {checkoutMutation.isPending ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" />処理中...</>
                ) : (
                  <><CreditCard className="h-4 w-4 mr-2" />Standardにアップグレード</>
                )}
              </Button>
            )}
            {isOrgAdmin && planType === "pro" && (
              <Button variant="outline" className="w-full" disabled data-testid="button-standard-current-higher">
                現在より上位のプランをご利用中
              </Button>
            )}
            {isOrgAdmin && planType === "standard" && (
              <Badge variant="default" className="w-full justify-center py-2 bg-blue-600" data-testid="badge-current-plan-standard">
                <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> 現在のプラン
              </Badge>
            )}
            {!isOrgAdmin && (
              <Badge variant="outline" className="w-full justify-center py-2" data-testid="badge-admin-only">
                アップグレードはorg_adminが操作してください
              </Badge>
            )}
          </CardContent>
        </Card>

        {/* Pro */}
        <Card
          className={planType === "pro" ? "ring-2 ring-amber-500" : ""}
          data-testid="card-pro-plan"
        >
          <CardHeader>
            <CardTitle className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Crown className="h-5 w-5 text-amber-500" />
                Pro
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold">¥29,800</p>
                <p className="text-xs text-muted-foreground font-normal">/月（税別）</p>
              </div>
            </CardTitle>
            <CardDescription>経営判断OS・AI分析・シミュレーションで経営判断を支援。</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              {proFeatures.map((f) => (
                <div key={f} className="flex items-center gap-2 text-sm" data-testid="text-pro-feature">
                  <Check className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                  <span>{f}</span>
                </div>
              ))}
            </div>
            {isOrgAdmin && planType !== "pro" && (
              <Button
                className="w-full bg-amber-500 hover:bg-amber-600 text-white"
                onClick={() => checkoutMutation.mutate("pro")}
                disabled={checkoutMutation.isPending}
                data-testid="button-upgrade-pro"
              >
                {checkoutMutation.isPending ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" />処理中...</>
                ) : (
                  <><Crown className="h-4 w-4 mr-2" />Proにアップグレード</>
                )}
              </Button>
            )}
            {isOrgAdmin && planType === "pro" && (
              <Badge variant="default" className="w-full justify-center py-2 bg-amber-500" data-testid="badge-current-plan-pro">
                <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> 現在のプラン
              </Badge>
            )}
            {!isOrgAdmin && (
              <Badge variant="outline" className="w-full justify-center py-2" data-testid="badge-admin-only-pro">
                アップグレードはorg_adminが操作してください
              </Badge>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 注意事項 */}
      <Card className="bg-muted/30">
        <CardContent className="pt-4 pb-4">
          <p className="text-xs text-muted-foreground leading-relaxed">
            ※ アップグレード後すぐに上位機能をご利用いただけます。
            解約した場合、現在の契約期間終了後にFreeプランへ移行します。
            料金はすべて税別です。Stripeによる安全な決済処理を使用しています。
            ご不明な点は管理者またはサポートまでお問い合わせください。
          </p>
        </CardContent>
      </Card>

      {/* 解約確認ダイアログ */}
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>サブスクリプションを解約しますか？</AlertDialogTitle>
            <AlertDialogDescription>
              解約すると、現在の契約期間終了後にFreeプランへ自動的に移行します。
              上位機能（詳細分析、AI、シミュレーション等）はご利用いただけなくなります。
              この操作は取り消せませんが、再度アップグレードすることは可能です。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-dialog-close">キャンセル</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => cancelMutation.mutate()}
              disabled={cancelMutation.isPending}
              className="bg-red-600 hover:bg-red-700"
              data-testid="button-confirm-cancel"
            >
              {cancelMutation.isPending ? (
                <><RefreshCw className="h-4 w-4 mr-2 animate-spin" />処理中...</>
              ) : (
                "解約する"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
