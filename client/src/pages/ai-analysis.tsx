import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { UpsellDialog } from "@/components/upsell-dialog";
import { usePlan } from "@/hooks/use-plan";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Brain, Sparkles, TrendingUp, Target, BarChart3, ShoppingBag, Loader2, AlertCircle, Copy, CheckCircle2 } from "lucide-react";

type AnalysisType = "sales_trend" | "profit_optimization" | "platform_strategy" | "product_recommendation" | "general";

interface AiAnalysisResult {
  analysis: string;
  analysisType: string;
  generatedAt: string;
  dataSnapshot: Record<string, any>;
}

const analysisTypes: { value: AnalysisType; label: string; description: string; icon: typeof TrendingUp }[] = [
  { value: "general", label: "総合分析", description: "売上・利益・リスクを総合的に分析", icon: BarChart3 },
  { value: "sales_trend", label: "売上トレンド分析", description: "売上推移と成長率、季節性の分析", icon: TrendingUp },
  { value: "profit_optimization", label: "利益最適化分析", description: "粗利率とコスト構造の改善提案", icon: Target },
  { value: "platform_strategy", label: "プラットフォーム戦略", description: "チャネル別の貢献度と依存度分析", icon: Sparkles },
  { value: "product_recommendation", label: "商品戦略分析", description: "売れ筋・在庫最適化の分析", icon: ShoppingBag },
];

export default function AiAnalysis() {
  const { planType, isLoading: planLoading } = usePlan();
  const { toast } = useToast();
  const [analysisType, setAnalysisType] = useState<AnalysisType>("general");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [customPrompt, setCustomPrompt] = useState("");
  const [result, setResult] = useState<AiAnalysisResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [showUpsell, setShowUpsell] = useState(false);

  const isPro = planType === "pro";

  const { data: aiStatus, isLoading: statusLoading } = useQuery<{
    available: boolean;
    isPro: boolean;
    hasApiKey: boolean;
  }>({
    queryKey: ["/api/analytics/ai-analysis/status"],
  });

  const analysisMutation = useMutation({
    mutationFn: async (data: { analysisType: AnalysisType; dateFrom?: string; dateTo?: string; customPrompt?: string }) => {
      const res = await apiRequest("POST", "/api/analytics/ai-analysis", data);
      return res.json() as Promise<AiAnalysisResult>;
    },
    onSuccess: (data) => {
      setResult(data);
      toast({ title: "分析が完了しました" });
    },
    onError: (error: Error) => {
      toast({
        title: "分析に失敗しました",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAnalyze = () => {
    const data: any = { analysisType };
    if (dateFrom) data.dateFrom = dateFrom;
    if (dateTo) data.dateTo = dateTo;
    if (customPrompt.trim()) data.customPrompt = customPrompt.trim();
    analysisMutation.mutate(data);
  };

  const handleCopy = () => {
    if (result?.analysis) {
      navigator.clipboard.writeText(result.analysis);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (planLoading || statusLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-[200px] w-full" />
      </div>
    );
  }

  if (!isPro) {
    return (
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-ai-analysis-title">AI分析・予測</h1>
          <p className="text-muted-foreground">AIによる売上・利益の高度な分析と予測</p>
        </div>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 gap-4">
            <Brain className="w-16 h-16 text-muted-foreground" />
            <p className="text-lg font-medium">AI分析・予測機能はProプラン限定です</p>
            <p className="text-muted-foreground text-center max-w-md">
              OpenAI GPTを活用した高度な売上分析、利益最適化提案、プラットフォーム戦略、商品レコメンデーションをご利用いただけます。
            </p>
            <Button onClick={() => setShowUpsell(true)} data-testid="button-upgrade-pro">
              <Sparkles className="w-4 h-4 mr-2" />
              Proプランにアップグレード
            </Button>
            <UpsellDialog
              open={showUpsell}
              onOpenChange={setShowUpsell}
              triggerType="feature_lock"
              currentPlan={planType}
              featureName="AI分析・予測"
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-ai-analysis-title">AI分析・予測</h1>
          <p className="text-muted-foreground">OpenAI GPTによる高度な売上分析と予測</p>
        </div>
        <Badge variant="default" data-testid="badge-pro-plan">
          <Sparkles className="w-3 h-3 mr-1" />
          Pro
        </Badge>
      </div>

      {!aiStatus?.hasApiKey && (
        <Card className="border-yellow-500/50">
          <CardContent className="flex items-start gap-3 py-4">
            <AlertCircle className="w-5 h-5 text-yellow-500 mt-0.5 shrink-0" />
            <div>
              <p className="font-medium">OpenAI APIキーが未設定です</p>
              <p className="text-sm text-muted-foreground">
                システム管理者が管理画面の「設定」タブからOpenAI APIキーを設定する必要があります。
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">分析設定</CardTitle>
              <CardDescription>分析タイプと期間を選択してください</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>分析タイプ</Label>
                <Select value={analysisType} onValueChange={(v) => setAnalysisType(v as AnalysisType)}>
                  <SelectTrigger data-testid="select-analysis-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {analysisTypes.map((t) => (
                      <SelectItem key={t.value} value={t.value} data-testid={`option-analysis-${t.value}`}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {analysisTypes.find(t => t.value === analysisType)?.description}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">開始日</Label>
                  <Input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    data-testid="input-date-from"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">終了日</Label>
                  <Input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    data-testid="input-date-to"
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">未指定の場合は直近30日間のデータを分析します</p>

              <div className="space-y-2">
                <Label>追加の質問（任意）</Label>
                <Textarea
                  placeholder="特定の分析観点やフォーカスしたいポイントがあれば入力してください"
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  className="resize-none"
                  rows={3}
                  data-testid="input-custom-prompt"
                />
              </div>

              <Button
                className="w-full"
                onClick={handleAnalyze}
                disabled={analysisMutation.isPending || !aiStatus?.hasApiKey}
                data-testid="button-run-analysis"
              >
                {analysisMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    分析中...
                  </>
                ) : (
                  <>
                    <Brain className="w-4 h-4 mr-2" />
                    分析を実行
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">分析タイプガイド</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {analysisTypes.map((t) => {
                const Icon = t.icon;
                return (
                  <div
                    key={t.value}
                    className="flex items-start gap-2 text-sm cursor-pointer hover-elevate rounded-md p-2"
                    onClick={() => setAnalysisType(t.value)}
                    data-testid={`guide-${t.value}`}
                  >
                    <Icon className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" />
                    <div>
                      <p className="font-medium">{t.label}</p>
                      <p className="text-xs text-muted-foreground">{t.description}</p>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          {analysisMutation.isPending && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16 gap-4">
                <Loader2 className="w-12 h-12 animate-spin text-muted-foreground" />
                <p className="text-lg font-medium">AIが分析中です...</p>
                <p className="text-sm text-muted-foreground">データを収集・分析しています。少々お待ちください。</p>
              </CardContent>
            </Card>
          )}

          {!analysisMutation.isPending && result && (
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Sparkles className="w-5 h-5" />
                    分析結果
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" data-testid="badge-analysis-type">
                      {analysisTypes.find(t => t.value === result.analysisType)?.label || result.analysisType}
                    </Badge>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleCopy}
                      data-testid="button-copy-result"
                    >
                      {copied ? <CheckCircle2 className="w-4 h-4 mr-1" /> : <Copy className="w-4 h-4 mr-1" />}
                      {copied ? "コピー済み" : "コピー"}
                    </Button>
                  </div>
                </div>
                <CardDescription>
                  {new Date(result.generatedAt).toLocaleString("ja-JP")} に生成
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div
                  className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap"
                  data-testid="text-analysis-result"
                >
                  {result.analysis}
                </div>
              </CardContent>
            </Card>
          )}

          {!analysisMutation.isPending && !result && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16 gap-4">
                <Brain className="w-16 h-16 text-muted-foreground" />
                <p className="text-lg font-medium">分析を開始しましょう</p>
                <p className="text-sm text-muted-foreground text-center max-w-md">
                  左側のパネルから分析タイプと期間を選択して「分析を実行」ボタンを押してください。
                  AIがEC受注データを分析し、具体的な洞察とアクション提案を生成します。
                </p>
              </CardContent>
            </Card>
          )}

          {result?.dataSnapshot && (
            <Card className="mt-4">
              <CardHeader>
                <CardTitle className="text-sm">分析に使用されたデータ概要</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">分析期間</p>
                    <p className="font-medium" data-testid="text-analysis-period">
                      {result.dataSnapshot.period?.from} 〜 {result.dataSnapshot.period?.to}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">ストア数</p>
                    <p className="font-medium" data-testid="text-store-count">{result.dataSnapshot.storeCount}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">プラットフォーム</p>
                    <p className="font-medium" data-testid="text-platforms">
                      {result.dataSnapshot.platforms?.join(", ") || "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">注文数</p>
                    <p className="font-medium" data-testid="text-order-count">
                      {result.dataSnapshot.orderSummary?.orderCount || 0}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
