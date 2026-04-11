import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Link } from "wouter";
import { Bot, ClipboardCheck, HelpCircle, TrendingUp, Lightbulb, ArrowRight, Lock, Activity, FileText, BarChart3, Target, AlertTriangle, Play, RefreshCw } from "lucide-react";
import { usePlan } from "@/hooks/use-plan";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { ja } from "date-fns/locale";

interface AioDashboardData {
  plan: string;
  overallScore: number | null;
  productScores: any[];
  auditCount: number;
  pendingFaqCount: number;
  openSuggestions: number;
  lastAuditAt: string | null;
}

function ScoreGauge({ score }: { score: number | null }) {
  const s = score ?? 0;
  const color = s >= 80 ? "text-green-600" : s >= 60 ? "text-yellow-600" : s >= 40 ? "text-orange-500" : "text-red-600";
  const barColor = s >= 80 ? "bg-green-500" : s >= 60 ? "bg-yellow-500" : s >= 40 ? "bg-orange-500" : "bg-red-500";
  return (
    <div className="flex flex-col items-center gap-2">
      <div className={`text-5xl font-bold ${color}`}>{score !== null ? Math.round(s) : "—"}</div>
      <div className="text-sm text-muted-foreground">/ 100点</div>
      <div className="w-full bg-muted rounded-full h-2 mt-1">
        <div className={`h-2 rounded-full transition-all ${barColor}`} style={{ width: `${s}%` }} />
      </div>
    </div>
  );
}

interface BatchStatus {
  totalProducts: number;
  auditedProducts: number;
  lastRunAt: string | null;
}

export default function AioDashboard() {
  const { isPaid, isPro, isFree } = usePlan();
  const { toast } = useToast();

  const { data, isLoading } = useQuery<AioDashboardData>({
    queryKey: ["/api/admin/aio/dashboard"],
  });

  const { data: batchStatus, refetch: refetchBatch } = useQuery<BatchStatus>({
    queryKey: ["/api/admin/aio/batch/status"],
    enabled: isPaid,
  });

  const batchMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/admin/aio/batch/audit-all", {}),
    onSuccess: (res: any) => {
      toast({ title: "一括診断を開始しました", description: res.message });
      setTimeout(() => refetchBatch(), 3000);
    },
    onError: () => toast({ title: "一括診断の開始に失敗しました", variant: "destructive" }),
  });

  const stdFeatures = [
    { icon: ClipboardCheck, label: "商品データ整備チェック", description: "不足・欠損・表記ゆれを自動検知", href: "/aio/audits" },
    { icon: HelpCircle, label: "FAQ自動補完", description: "商品情報からFAQ候補をAI生成", href: "/aio/faqs" },
    { icon: Activity, label: "AIOヘルススコア", description: "商品・カテゴリ・全体のスコア化", href: "/aio/health" },
    { icon: Lightbulb, label: "改善提案一覧", description: "優先度・担当者・期限で管理", href: "/aio/suggestions" },
  ];
  const proFeatures = [
    { icon: TrendingUp, label: "AI流入計測", description: "AI経由アクセスのCV・売上寄与", href: "/aio/traffic" },
    { icon: FileText, label: "商品説明再構成", description: "AIが比較・推薦しやすい構造へ", href: "/aio/rewrites" },
    { icon: BarChart3, label: "競合比較分析", description: "競合商品との差分・補強提案", href: "/aio/competitors" },
  ];

  if (isLoading) return <AioDashboardSkeleton />;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Bot className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-semibold">AIO</h1>
            <Badge variant="secondary" className="text-xs">AI最適化</Badge>
            {isPro && <Badge className="text-xs bg-amber-500 hover:bg-amber-500">Pro</Badge>}
            {isPaid && !isPro && <Badge variant="outline" className="text-xs">Standard</Badge>}
            {isFree && <Badge variant="outline" className="text-xs text-muted-foreground">Free</Badge>}
          </div>
          <p className="text-muted-foreground text-sm">商品情報をAIに理解されやすい状態へ整備し、AI経由の発見性を向上させます</p>
        </div>
      </div>

      {/* 一括バッチ実行カード */}
      {isPaid && (
        <Card className="border-blue-200 dark:border-blue-800">
          <CardHeader className="flex flex-row items-center justify-between gap-2 flex-wrap pb-3">
            <div>
              <CardTitle className="text-sm flex items-center gap-2">
                <RefreshCw className="h-4 w-4 text-blue-500" />
                全商品一括診断
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                全商品のAIO診断・スコアを一括更新します
              </CardDescription>
            </div>
            <div className="flex items-center gap-3">
              {batchStatus && (
                <div className="text-xs text-muted-foreground text-right">
                  <p>{batchStatus.auditedProducts}/{batchStatus.totalProducts}件診断済み</p>
                  {batchStatus.lastRunAt && (
                    <p>{formatDistanceToNow(new Date(batchStatus.lastRunAt), { locale: ja, addSuffix: true })}</p>
                  )}
                </div>
              )}
              <Button
                size="sm"
                onClick={() => batchMutation.mutate()}
                disabled={batchMutation.isPending}
                data-testid="button-aio-batch-run"
              >
                {batchMutation.isPending ? <RefreshCw className="h-4 w-4 mr-1 animate-spin" /> : <Play className="h-4 w-4 mr-1" />}
                一括実行
              </Button>
            </div>
          </CardHeader>
          {batchStatus && batchStatus.totalProducts > 0 && (
            <CardContent className="pb-3">
              <Progress value={(batchStatus.auditedProducts / batchStatus.totalProducts) * 100} className="h-1.5" />
            </CardContent>
          )}
        </Card>
      )}

      {/* スコア概要 */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="md:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">全体AIOスコア</CardTitle>
          </CardHeader>
          <CardContent>
            {isFree ? (
              <div className="flex flex-col items-center gap-2">
                <div className="text-5xl font-bold text-muted-foreground blur-sm select-none">72</div>
                <div className="text-sm text-muted-foreground">/ 100点</div>
                <div className="w-full bg-muted rounded-full h-2 mt-1">
                  <div className="h-2 rounded-full bg-muted-foreground/30 w-3/4" />
                </div>
                <p className="text-xs text-muted-foreground text-center mt-1">Standardプランでスコア詳細を確認</p>
              </div>
            ) : (
              <ScoreGauge score={data?.overallScore ?? null} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm">診断済み商品数</CardTitle>
            <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isFree ? "—" : (data?.auditCount ?? 0)}</div>
            <p className="text-xs text-muted-foreground">
              {data?.lastAuditAt ? `最終実行: ${formatDistanceToNow(new Date(data.lastAuditAt), { locale: ja, addSuffix: true })}` : "未実行"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm">FAQ承認待ち</CardTitle>
            <HelpCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isFree ? "—" : (data?.pendingFaqCount ?? 0)}</div>
            <p className="text-xs text-muted-foreground">承認・公開が必要なFAQ</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm">未対応の改善提案</CardTitle>
            <Lightbulb className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${(data?.openSuggestions ?? 0) > 0 ? "text-orange-600" : ""}`}>
              {isFree ? "—" : (data?.openSuggestions ?? 0)}
            </div>
            <p className="text-xs text-muted-foreground">優先度の高い改善項目</p>
          </CardContent>
        </Card>
      </div>

      {/* Freeユーザー向けアップグレード誘導 */}
      {isFree && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-primary/10">
                <Bot className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-base">Standardプランで詳細を確認</h3>
                <p className="text-sm text-muted-foreground mt-0.5">
                  商品データ整備チェック・FAQ自動補完・AIOヘルススコア・改善提案一覧をご利用いただけます。
                </p>
              </div>
              <Link href="/settings?tab=plan">
                <Button data-testid="button-aio-upgrade">
                  プランをアップグレード
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 商品別スコア上位/下位 */}
      {isPaid && data?.productScores && data.productScores.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Target className="h-4 w-4" />
              商品別AIOスコア（直近診断）
            </CardTitle>
            <CardDescription>スコアの低い商品を優先的に改善しましょう</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.productScores.slice(0, 8).map((ps) => {
                const s = ps.totalScore ?? 0;
                const color = s >= 80 ? "bg-green-500" : s >= 60 ? "bg-yellow-500" : s >= 40 ? "bg-orange-500" : "bg-red-500";
                const textColor = s >= 80 ? "text-green-600" : s >= 60 ? "text-yellow-600" : s >= 40 ? "text-orange-500" : "text-red-600";
                return (
                  <div key={ps.id} className="flex items-center gap-3" data-testid={`row-aio-product-${ps.id}`}>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium truncate">{ps.scopeLabel ?? ps.scopeId}</span>
                        <span className={`text-sm font-bold ${textColor} ml-2 shrink-0`}>{Math.round(s)}点</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-1.5">
                        <div className={`h-1.5 rounded-full ${color}`} style={{ width: `${s}%` }} />
                      </div>
                    </div>
                    {ps.hasCriticalDefect && <AlertTriangle className="h-4 w-4 text-red-500 shrink-0" />}
                  </div>
                );
              })}
            </div>
            <Link href="/aio/health">
              <Button variant="outline" size="sm" className="mt-4 w-full" data-testid="link-aio-all-scores">
                すべてのスコアを確認
                <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Standardメニュー */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <h2 className="text-base font-semibold">Standard機能</h2>
          <Badge variant="outline" className="text-xs">Standard+</Badge>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stdFeatures.map((f) => (
            isPaid ? (
              <Link key={f.href} href={f.href}>
                <Card className="hover-elevate active-elevate-2 cursor-pointer h-full" data-testid={`card-aio-${f.href.split("/").pop()}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10">
                        <f.icon className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{f.label}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{f.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ) : (
              <Card key={f.href} className="opacity-60 cursor-not-allowed h-full" data-testid={`card-aio-locked-${f.href.split("/").pop()}`}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted">
                      <Lock className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{f.label}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{f.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          ))}
        </div>
      </div>

      {/* Pro機能 */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <h2 className="text-base font-semibold">Pro機能</h2>
          <Badge className="text-xs bg-amber-500 hover:bg-amber-500">Pro</Badge>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {proFeatures.map((f) => (
            isPro ? (
              <Link key={f.href} href={f.href}>
                <Card className="hover-elevate active-elevate-2 cursor-pointer h-full" data-testid={`card-aio-pro-${f.href.split("/").pop()}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-amber-50 dark:bg-amber-950">
                        <f.icon className="h-4 w-4 text-amber-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{f.label}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{f.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ) : (
              <Card key={f.href} className="opacity-60 cursor-not-allowed h-full" data-testid={`card-aio-pro-locked-${f.href.split("/").pop()}`}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted">
                      <Lock className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{f.label}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{f.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          ))}
        </div>
      </div>
    </div>
  );
}

function AioDashboardSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div><Skeleton className="h-8 w-40" /><Skeleton className="h-4 w-64 mt-2" /></div>
      <div className="grid gap-4 md:grid-cols-4">
        {[...Array(4)].map((_, i) => <Card key={i}><CardContent className="p-6"><Skeleton className="h-16 w-full" /></CardContent></Card>)}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => <Card key={i}><CardContent className="p-4"><Skeleton className="h-16 w-full" /></CardContent></Card>)}
      </div>
    </div>
  );
}
