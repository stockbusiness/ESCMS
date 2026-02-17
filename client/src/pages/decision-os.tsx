import { useState, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { usePlan } from "@/hooks/use-plan";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useDecisionLog } from "@/hooks/use-decision-log";
import {
  Brain,
  Loader2,
  TrendingDown,
  TrendingUp,
  AlertTriangle,
  CircleDollarSign,
  Activity,
  OctagonX,
  ChevronDown,
  ChevronRight,
  Play,
  X,
  Clock,
  History,
  Target,
  ArrowDown,
  ArrowUp,
  Minus,
  Sparkles,
  MessageSquareText,
  FlaskConical,
  FileDown,
  ThumbsUp,
  ThumbsDown,
  ExternalLink,
} from "lucide-react";

interface OpportunityLoss {
  id: string;
  organizationId: string;
  calculatedDate: string;
  inventoryHoldingLoss: string;
  unprofitableSkuLoss: string;
  adWasteLoss: string;
  dependencyRiskLoss: string;
  totalLoss: string;
  details: {
    inventoryItems?: { productName: string; sku: string; holdingCost: string; daysHeld: number; stockValue: string }[];
    unprofitableSkus?: { productName: string; sku: string; revenue: string; cost: string; adCost: string; loss: string }[];
    adWasteItems?: { campaignName: string; platform: string; adCost: string; contributionProfit: string; waste: string }[];
    dependencyRisk?: { platform: string; dependencyRatio: string; estimatedRiskLoss: string }[];
  };
}

interface CashHealth {
  id: string;
  organizationId: string;
  calculatedDate: string;
  overallScore: number;
  inventoryTiedUpDays: string;
  inventoryTiedUpScore: number;
  grossProfitCashEstimate: string;
  grossProfitScore: number;
  adPrepaymentImpact: string;
  adPrepaymentScore: number;
  details: {
    inventoryValue: string;
    monthlyRevenue: string;
    monthlyProfit: string;
    monthlyAdCost: string;
    cashFlowEstimate: string;
  };
}

interface PullbackDecision {
  id: string;
  organizationId: string;
  actionType: "sku_stop" | "customer_unprofitable" | "ad_stop" | "mall_dependency";
  targetName: string;
  recommendation: "strong" | "moderate" | "watch";
  confidenceScore: number;
  estimatedImprovement: string;
  status: "pending" | "executed" | "measured" | "cancelled";
  executedAt?: string;
  measurementDueAt?: string;
  beforeMetrics?: Record<string, unknown>;
  afterMetrics?: Record<string, unknown>;
  accuracyScore?: number;
  details: { reason: string; currentMetrics: Record<string, unknown> };
}

interface TrendDetection {
  id: string;
  metricType: "profit_margin" | "inventory_turnover" | "dependency_hhi";
  currentValue: string;
  previousValue: string;
  changeRate: string;
  trendDirection: "improving" | "stable" | "declining" | "critical";
  details: { description: string; dataPoints?: unknown[] };
}

interface PriorityRanking {
  rank: number;
  title: string;
  type: string;
  impactScore: number;
  urgencyScore: number;
  cashImpactScore: number;
  priorityScore: number;
  estimatedImprovement: string;
  description: string;
  actionType?: string;
  targetId?: string;
}

interface PriorityRankings {
  id: string;
  calculatedDate: string;
  rankings: PriorityRanking[];
}

interface DecisionOsData {
  opportunityLoss: OpportunityLoss;
  cashHealth: CashHealth;
  pullbackDecisions: PullbackDecision[];
  trendDetections: TrendDetection[];
  priorityRankings: PriorityRankings;
}

interface ActionHistoryItem {
  id: string;
  actionType: string;
  targetName: string;
  status: string;
  executedAt?: string;
  accuracyScore?: number;
  recommendation: string;
}

interface ExplanationFactor {
  label: string;
  value: string;
  impact: "positive" | "negative" | "neutral";
}

interface ExplanationBlock {
  title: string;
  summary: string;
  factors: ExplanationFactor[];
  recommendation?: string;
}

interface DecisionExplanations {
  opportunityLoss: ExplanationBlock;
  cashHealth: ExplanationBlock;
  pullbackDecisions: ExplanationBlock[];
  trendSummary: ExplanationBlock;
  prioritySummary: ExplanationBlock;
}

interface SimulationResult {
  deltaCF: number;
  deltaGrossProfit: number;
  deltaScore: number;
  recommendation: "strong" | "moderate" | "watch";
  projectedDays: number;
  narrative: string;
}

function formatJPY(value: string | number): string {
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(num)) return "¥0";
  return `¥${num.toLocaleString("ja-JP")}`;
}

function getScoreColor(score: number): string {
  if (score > 70) return "text-green-600 dark:text-green-400";
  if (score >= 40) return "text-yellow-600 dark:text-yellow-400";
  return "text-red-600 dark:text-red-400";
}

function getRecommendationBadge(rec: "strong" | "moderate" | "watch") {
  switch (rec) {
    case "strong":
      return <Badge variant="destructive" data-testid="badge-recommendation-strong">Strong</Badge>;
    case "moderate":
      return <Badge variant="default" className="bg-yellow-500 text-white" data-testid="badge-recommendation-moderate">Moderate</Badge>;
    case "watch":
      return <Badge variant="default" className="bg-blue-500 text-white" data-testid="badge-recommendation-watch">Watch</Badge>;
  }
}

function getStatusBadge(status: string) {
  switch (status) {
    case "pending":
      return <Badge variant="secondary" data-testid="badge-status-pending">保留中</Badge>;
    case "executed":
      return <Badge variant="default" className="bg-green-600 text-white" data-testid="badge-status-executed">実行済</Badge>;
    case "measured":
      return <Badge variant="default" className="bg-purple-600 text-white" data-testid="badge-status-measured">測定済</Badge>;
    case "cancelled":
      return <Badge variant="outline" data-testid="badge-status-cancelled">キャンセル</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
}

function getTrendIcon(direction: string) {
  switch (direction) {
    case "improving":
      return <ArrowUp className="w-5 h-5 text-green-600 dark:text-green-400" />;
    case "stable":
      return <Minus className="w-5 h-5 text-muted-foreground" />;
    case "declining":
      return <ArrowDown className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />;
    case "critical":
      return <ArrowDown className="w-5 h-5 text-red-600 dark:text-red-400" />;
    default:
      return <Minus className="w-5 h-5 text-muted-foreground" />;
  }
}

function getTrendLabel(direction: string) {
  switch (direction) {
    case "improving": return "改善中";
    case "stable": return "安定";
    case "declining": return "悪化";
    case "critical": return "危険";
    default: return direction;
  }
}

function getMetricLabel(metricType: string) {
  switch (metricType) {
    case "profit_margin": return "利益率";
    case "inventory_turnover": return "在庫回転率";
    case "dependency_hhi": return "依存度HHI";
    default: return metricType;
  }
}

function ExplanationPanel({ block, defaultOpen }: { block: ExplanationBlock; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen ?? false);
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger asChild>
        <div className="flex items-center gap-2 cursor-pointer py-2 group" data-testid={`explanation-trigger-${block.title}`}>
          <MessageSquareText className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">判断理由を見る</span>
          {open ? <ChevronDown className="w-3 h-3 text-muted-foreground" /> : <ChevronRight className="w-3 h-3 text-muted-foreground" />}
        </div>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="rounded-md border p-4 mt-1 space-y-3 bg-muted/30" data-testid={`explanation-content-${block.title}`}>
          <p className="text-sm">{block.summary}</p>
          <div className="space-y-1.5">
            {block.factors.map((f, i) => (
              <div key={i} className="flex items-start gap-2 text-sm">
                <span className={`mt-0.5 w-2 h-2 rounded-full shrink-0 ${
                  f.impact === "positive" ? "bg-green-500" :
                  f.impact === "negative" ? "bg-red-500" : "bg-yellow-500"
                }`} />
                <div className="flex flex-wrap gap-1">
                  <span className="text-muted-foreground">{f.label}:</span>
                  <span className="font-medium">{f.value}</span>
                </div>
              </div>
            ))}
          </div>
          {block.recommendation && (
            <div className="text-sm text-muted-foreground border-t pt-2 mt-2">
              {block.recommendation}
            </div>
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

function SimulationPanel() {
  const [skuRate, setSkuRate] = useState(0);
  const [adRate, setAdRate] = useState(0);
  const [priceRate, setPriceRate] = useState(0);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const { toast } = useToast();

  const handleRun = async () => {
    if (skuRate === 0 && adRate === 0 && priceRate === 0) {
      toast({ title: "入力エラー", description: "少なくとも1つの値を設定してください", variant: "destructive" });
      return;
    }
    setIsRunning(true);
    try {
      const res = await apiRequest("POST", "/api/os/v1/decision-os/simulate", {
        skuReductionRate: skuRate / 100,
        adReductionRate: adRate / 100,
        priceIncreaseRate: priceRate / 100,
      });
      const data = await res.json();
      setResult(data);
    } catch (error: any) {
      toast({ title: "シミュレーション失敗", description: error.message, variant: "destructive" });
    } finally {
      setIsRunning(false);
    }
  };

  const handleReset = () => {
    setSkuRate(0);
    setAdRate(0);
    setPriceRate(0);
    setResult(null);
  };

  return (
    <div className="space-y-6" data-testid="simulation-panel">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FlaskConical className="w-5 h-5" />
            シナリオ入力
          </CardTitle>
          <CardDescription>
            3つの変数を設定して90日後の影響をシミュレーションします（各0〜50%）
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium" data-testid="label-sku-rate">SKU削減率</label>
                <span className="text-sm text-muted-foreground" data-testid="text-sku-rate-value">{skuRate}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="50"
                value={skuRate}
                onChange={(e) => setSkuRate(Number(e.target.value))}
                className="w-full accent-primary"
                data-testid="input-sku-rate"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium" data-testid="label-ad-rate">広告削減率</label>
                <span className="text-sm text-muted-foreground" data-testid="text-ad-rate-value">{adRate}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="50"
                value={adRate}
                onChange={(e) => setAdRate(Number(e.target.value))}
                className="w-full accent-primary"
                data-testid="input-ad-rate"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium" data-testid="label-price-rate">値上げ率</label>
                <span className="text-sm text-muted-foreground" data-testid="text-price-rate-value">{priceRate}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="50"
                value={priceRate}
                onChange={(e) => setPriceRate(Number(e.target.value))}
                className="w-full accent-primary"
                data-testid="input-price-rate"
              />
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button onClick={handleRun} disabled={isRunning} data-testid="button-run-simulation">
              {isRunning ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Play className="w-4 h-4 mr-1" />}
              実行
            </Button>
            <Button variant="outline" onClick={handleReset} data-testid="button-reset-simulation">
              リセット
            </Button>
          </div>
        </CardContent>
      </Card>

      {result && (
        <Card data-testid="simulation-result">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Target className="w-4 h-4" />
              {result.projectedDays}日後のシミュレーション結果
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1" data-testid="result-delta-cf">
                <p className="text-xs text-muted-foreground">ΔCF（キャッシュフロー差分）</p>
                <p className={`text-lg font-bold ${result.deltaCF >= 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
                  {result.deltaCF >= 0 ? "+" : ""}{formatJPY(result.deltaCF)}
                </p>
              </div>
              <div className="space-y-1" data-testid="result-delta-gross-profit">
                <p className="text-xs text-muted-foreground">Δ粗利</p>
                <p className={`text-lg font-bold ${result.deltaGrossProfit >= 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
                  {result.deltaGrossProfit >= 0 ? "+" : ""}{formatJPY(result.deltaGrossProfit)}
                </p>
              </div>
              <div className="space-y-1" data-testid="result-delta-score">
                <p className="text-xs text-muted-foreground">ΔScore（健全度差分）</p>
                <p className={`text-lg font-bold ${result.deltaScore >= 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
                  {result.deltaScore >= 0 ? "+" : ""}{result.deltaScore}点
                </p>
              </div>
              <div className="space-y-1" data-testid="result-recommendation">
                <p className="text-xs text-muted-foreground">推奨度</p>
                <div className="mt-0.5">
                  {getRecommendationBadge(result.recommendation)}
                </div>
              </div>
            </div>
            <p className="text-sm text-muted-foreground" data-testid="text-simulation-narrative">{result.narrative}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function DecisionOs() {
  const { isPro, planType, isLoading: planLoading } = usePlan();
  const { toast } = useToast();
  const { logEvent } = useDecisionLog();
  const [, navigate] = useLocation();
  const [expandedLoss, setExpandedLoss] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const pdfContentRef = useRef<HTMLDivElement>(null);

  const { data, isLoading } = useQuery<DecisionOsData>({
    queryKey: ["/api/os/v1/decision-os/latest"],
    enabled: isPro,
    retry: false,
  });

  const { data: explanationData } = useQuery<{ explanations: DecisionExplanations | null }>({
    queryKey: ["/api/os/v1/decision-os/explanations"],
    enabled: isPro && !!data,
    retry: false,
  });

  const { data: actionHistory, isLoading: historyLoading } = useQuery<ActionHistoryItem[]>({
    queryKey: ["/api/os/v1/decision-os/actions/history"],
    enabled: isPro && historyOpen,
    retry: false,
  });

  const explanations = explanationData?.explanations;

  const runMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/os/v1/decision-os/run");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/os/v1/decision-os/latest"] });
      queryClient.invalidateQueries({ queryKey: ["/api/os/v1/decision-os/explanations"] });
      toast({ title: "分析が完了しました" });
    },
    onError: (error: Error) => {
      toast({ title: "分析に失敗しました", description: error.message, variant: "destructive" });
    },
  });

  const executeMutation = useMutation({
    mutationFn: async (id: string) => {
      logEvent("action_clicked", { targetType: "pullback_decision", targetId: id, metadata: { action: "execute" } });
      const res = await apiRequest("POST", `/api/os/v1/decision-os/actions/${id}/execute`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/os/v1/decision-os/latest"] });
      queryClient.invalidateQueries({ queryKey: ["/api/os/v1/decision-os/actions/history"] });
      toast({ title: "アクションを実行しました" });
    },
    onError: (error: Error) => {
      toast({ title: "実行に失敗しました", description: error.message, variant: "destructive" });
    },
  });

  const measureMutation = useMutation({
    mutationFn: async (id: string) => {
      logEvent("action_clicked", { targetType: "pullback_decision", targetId: id, metadata: { action: "measure" } });
      const res = await apiRequest("POST", `/api/os/v1/decision-os/actions/${id}/measure`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/os/v1/decision-os/latest"] });
      queryClient.invalidateQueries({ queryKey: ["/api/os/v1/decision-os/actions/history"] });
      toast({ title: "30日後測定を実行しました" });
    },
    onError: (error: Error) => {
      toast({ title: "測定に失敗しました", description: error.message, variant: "destructive" });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      logEvent("action_clicked", { targetType: "pullback_decision", targetId: id, metadata: { action: "cancel" } });
      const res = await apiRequest("POST", `/api/os/v1/decision-os/actions/${id}/cancel`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/os/v1/decision-os/latest"] });
      queryClient.invalidateQueries({ queryKey: ["/api/os/v1/decision-os/actions/history"] });
      toast({ title: "アクションをキャンセルしました" });
    },
    onError: (error: Error) => {
      toast({ title: "キャンセルに失敗しました", description: error.message, variant: "destructive" });
    },
  });

  const handlePdfDownload = useCallback(async () => {
    if (!pdfContentRef.current || !data) return;
    setIsGeneratingPdf(true);
    try {
      const html2canvas = (await import("html2canvas")).default;
      const { jsPDF } = await import("jspdf");

      pdfContentRef.current.style.display = "block";

      await new Promise((resolve) => setTimeout(resolve, 100));

      const canvas = await html2canvas(pdfContentRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        width: 794,
      });

      pdfContentRef.current.style.display = "none";

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = pdfWidth - 20;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 10;

      pdf.addImage(imgData, "PNG", 10, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight - 20;

      while (heightLeft > 0) {
        pdf.addPage();
        position = 10 - (imgHeight - heightLeft);
        pdf.addImage(imgData, "PNG", 10, position, imgWidth, imgHeight);
        heightLeft -= pdfHeight - 20;
      }

      const dateStr = new Date().toLocaleDateString("ja-JP").replace(/\//g, "");
      pdf.save(`DecisionOS_会議レポート_${dateStr}.pdf`);
      logEvent("pdf_generated");
      toast({ title: "PDFをダウンロードしました" });
    } catch (error: any) {
      toast({ title: "PDF生成に失敗しました", description: error.message, variant: "destructive" });
    } finally {
      setIsGeneratingPdf(false);
      if (pdfContentRef.current) {
        pdfContentRef.current.style.display = "none";
      }
    }
  }, [data, logEvent, toast]);

  if (planLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  if (!isPro) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-3 flex-wrap">
          <Brain className="h-6 w-6" />
          <h1 className="text-2xl font-bold" data-testid="text-page-title">経営判断OS</h1>
          <Badge variant="secondary">Pro</Badge>
        </div>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 gap-4">
            <Brain className="h-12 w-12 text-muted-foreground" />
            <p className="text-lg font-medium" data-testid="text-upsell-message">経営判断OSはProプランの機能です</p>
            <p className="text-sm text-muted-foreground text-center max-w-md">
              機会損失の可視化、キャッシュ健全度スコア、止めるべきアクション提案、悪化トレンド検知、改善優先順位をご利用いただけます。
            </p>
            <Button
              onClick={() => {
                logEvent("upgrade_clicked", { targetType: "decision_os", metadata: { from: "upsell_page" } });
                navigate("/plan");
              }}
              data-testid="button-upgrade-pro"
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Proプランを確認する
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const opportunityLoss = data?.opportunityLoss;
  const cashHealth = data?.cashHealth;
  const pullbackDecisions = data?.pullbackDecisions || [];
  const trendDetections = data?.trendDetections || [];
  const priorityRankings = data?.priorityRankings;

  const pendingActions = pullbackDecisions.filter((d) => d.status === "pending");
  const decliningTrends = trendDetections.filter((t) => t.trendDirection === "declining" || t.trendDirection === "critical");

  const hasData = !!data;

  const toggleLossDetail = (key: string) => {
    const isOpening = expandedLoss !== key;
    setExpandedLoss(isOpening ? key : null);
    if (isOpening) {
      logEvent("issue_viewed", { targetType: "opportunity_loss", targetId: key });
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 flex-wrap">
          <Brain className="h-6 w-6" />
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-page-title">経営判断OS</h1>
            <p className="text-sm text-muted-foreground">データに基づく経営判断支援ダッシュボード</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {hasData && (
            <Button
              variant="outline"
              onClick={handlePdfDownload}
              disabled={isGeneratingPdf}
              data-testid="button-download-pdf"
            >
              {isGeneratingPdf ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  PDF生成中...
                </>
              ) : (
                <>
                  <FileDown className="w-4 h-4 mr-2" />
                  会議用PDF
                </>
              )}
            </Button>
          )}
          <Button
            onClick={() => runMutation.mutate()}
            disabled={runMutation.isPending}
            data-testid="button-run-decision-os"
          >
            {runMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                分析中...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                分析実行
              </>
            )}
          </Button>
        </div>
      </div>

      {!hasData && !isLoading && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 gap-4">
            <Brain className="h-12 w-12 text-muted-foreground" />
            <p className="text-lg font-medium" data-testid="text-no-data">まだ分析が実行されていません</p>
            <p className="text-sm text-muted-foreground text-center max-w-md">
              「分析実行」ボタンを押して、経営判断に必要なデータ分析を開始してください。
            </p>
            <Button
              onClick={() => runMutation.mutate()}
              disabled={runMutation.isPending}
              data-testid="button-run-decision-os-empty"
            >
              {runMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  分析中...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  分析実行
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-4" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-32" />
                <Skeleton className="h-3 w-48 mt-2" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {hasData && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">機会損失合計</CardTitle>
                <CircleDollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-destructive" data-testid="text-total-loss">
                  {formatJPY(opportunityLoss?.totalLoss || "0")}
                </div>
                <div className="text-xs text-muted-foreground mt-1 space-y-0.5">
                  <p>在庫: {formatJPY(opportunityLoss?.inventoryHoldingLoss || "0")}</p>
                  <p>不採算: {formatJPY(opportunityLoss?.unprofitableSkuLoss || "0")}</p>
                  <p>広告: {formatJPY(opportunityLoss?.adWasteLoss || "0")}</p>
                  <p>依存: {formatJPY(opportunityLoss?.dependencyRiskLoss || "0")}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">キャッシュ健全度</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className={`text-4xl font-bold ${getScoreColor(cashHealth?.overallScore ?? 0)}`} data-testid="text-cash-health-score">
                  {cashHealth?.overallScore ?? 0}
                </div>
                <p className="text-xs text-muted-foreground mt-1">/ 100</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">止めるべきアクション</CardTitle>
                <OctagonX className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-pending-actions-count">
                  {pendingActions.length}
                </div>
                <p className="text-xs text-muted-foreground mt-1">件の保留中アクション</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">悪化トレンド</CardTitle>
                <TrendingDown className="h-4 w-4 text-destructive" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-declining-trends-count">
                  {decliningTrends.length}
                </div>
                <p className="text-xs text-muted-foreground mt-1">件の悪化・危険トレンド</p>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="opportunity-loss" data-testid="tabs-decision-os" onValueChange={(tab) => {
            logEvent("issue_viewed", { targetType: "tab", targetId: tab });
          }}>
            <TabsList className="flex-wrap" data-testid="tabs-list">
              <TabsTrigger value="opportunity-loss" data-testid="tab-opportunity-loss">機会損失</TabsTrigger>
              <TabsTrigger value="cash-health" data-testid="tab-cash-health">キャッシュ健全度</TabsTrigger>
              <TabsTrigger value="pullback" data-testid="tab-pullback">止めるTOP5</TabsTrigger>
              <TabsTrigger value="trends" data-testid="tab-trends">悪化トレンド</TabsTrigger>
              <TabsTrigger value="priority" data-testid="tab-priority">改善優先順位 TOP10</TabsTrigger>
              <TabsTrigger value="simulation" data-testid="tab-simulation">シミュレーション</TabsTrigger>
            </TabsList>

            <TabsContent value="opportunity-loss" className="mt-4 space-y-4">
              {explanations?.opportunityLoss && (
                <ExplanationPanel block={explanations.opportunityLoss} />
              )}
              {[
                { key: "inventory", label: "在庫滞留損失", amount: opportunityLoss?.inventoryHoldingLoss || "0", items: opportunityLoss?.details?.inventoryItems },
                { key: "unprofitable", label: "不採算SKU損失", amount: opportunityLoss?.unprofitableSkuLoss || "0", items: opportunityLoss?.details?.unprofitableSkus },
                { key: "adwaste", label: "広告無駄消化", amount: opportunityLoss?.adWasteLoss || "0", items: opportunityLoss?.details?.adWasteItems },
                { key: "dependency", label: "依存リスク損失", amount: opportunityLoss?.dependencyRiskLoss || "0", items: opportunityLoss?.details?.dependencyRisk },
              ].map((section) => (
                <Card key={section.key} data-testid={`card-loss-${section.key}`}>
                  <CardHeader
                    className="flex flex-row items-center justify-between gap-2 space-y-0 cursor-pointer"
                    onClick={() => toggleLossDetail(section.key)}
                  >
                    <div>
                      <CardTitle className="text-base">{section.label}</CardTitle>
                      <CardDescription className="text-lg font-semibold text-destructive">
                        {formatJPY(section.amount)}
                      </CardDescription>
                    </div>
                    {expandedLoss === section.key ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    )}
                  </CardHeader>
                  {expandedLoss === section.key && section.items && section.items.length > 0 && (
                    <CardContent>
                      <div className="rounded-md border">
                        <Table data-testid={`table-loss-${section.key}`}>
                          <TableHeader>
                            <TableRow>
                              {section.key === "inventory" && (
                                <>
                                  <TableHead>商品名</TableHead>
                                  <TableHead>SKU</TableHead>
                                  <TableHead className="text-right">保管コスト</TableHead>
                                  <TableHead className="text-right">滞留日数</TableHead>
                                  <TableHead className="text-right">在庫金額</TableHead>
                                </>
                              )}
                              {section.key === "unprofitable" && (
                                <>
                                  <TableHead>商品名</TableHead>
                                  <TableHead>SKU</TableHead>
                                  <TableHead className="text-right">売上</TableHead>
                                  <TableHead className="text-right">原価</TableHead>
                                  <TableHead className="text-right">広告費</TableHead>
                                  <TableHead className="text-right">損失</TableHead>
                                </>
                              )}
                              {section.key === "adwaste" && (
                                <>
                                  <TableHead>キャンペーン</TableHead>
                                  <TableHead>プラットフォーム</TableHead>
                                  <TableHead className="text-right">広告費</TableHead>
                                  <TableHead className="text-right">貢献利益</TableHead>
                                  <TableHead className="text-right">無駄</TableHead>
                                </>
                              )}
                              {section.key === "dependency" && (
                                <>
                                  <TableHead>プラットフォーム</TableHead>
                                  <TableHead className="text-right">依存比率</TableHead>
                                  <TableHead className="text-right">推定リスク損失</TableHead>
                                </>
                              )}
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {section.key === "inventory" && (section.items as OpportunityLoss["details"]["inventoryItems"])?.map((item, idx) => (
                              <TableRow key={idx} data-testid={`row-inventory-${idx}`}>
                                <TableCell className="font-medium">{item.productName}</TableCell>
                                <TableCell className="text-muted-foreground">{item.sku}</TableCell>
                                <TableCell className="text-right">{formatJPY(item.holdingCost)}</TableCell>
                                <TableCell className="text-right">{item.daysHeld}日</TableCell>
                                <TableCell className="text-right">{formatJPY(item.stockValue)}</TableCell>
                              </TableRow>
                            ))}
                            {section.key === "unprofitable" && (section.items as OpportunityLoss["details"]["unprofitableSkus"])?.map((item, idx) => (
                              <TableRow key={idx} data-testid={`row-unprofitable-${idx}`}>
                                <TableCell className="font-medium">{item.productName}</TableCell>
                                <TableCell className="text-muted-foreground">{item.sku}</TableCell>
                                <TableCell className="text-right">{formatJPY(item.revenue)}</TableCell>
                                <TableCell className="text-right">{formatJPY(item.cost)}</TableCell>
                                <TableCell className="text-right">{formatJPY(item.adCost)}</TableCell>
                                <TableCell className="text-right text-destructive">{formatJPY(item.loss)}</TableCell>
                              </TableRow>
                            ))}
                            {section.key === "adwaste" && (section.items as OpportunityLoss["details"]["adWasteItems"])?.map((item, idx) => (
                              <TableRow key={idx} data-testid={`row-adwaste-${idx}`}>
                                <TableCell className="font-medium">{item.campaignName}</TableCell>
                                <TableCell className="text-muted-foreground">{item.platform}</TableCell>
                                <TableCell className="text-right">{formatJPY(item.adCost)}</TableCell>
                                <TableCell className="text-right">{formatJPY(item.contributionProfit)}</TableCell>
                                <TableCell className="text-right text-destructive">{formatJPY(item.waste)}</TableCell>
                              </TableRow>
                            ))}
                            {section.key === "dependency" && (section.items as OpportunityLoss["details"]["dependencyRisk"])?.map((item, idx) => (
                              <TableRow key={idx} data-testid={`row-dependency-${idx}`}>
                                <TableCell className="font-medium">{item.platform}</TableCell>
                                <TableCell className="text-right">{item.dependencyRatio}%</TableCell>
                                <TableCell className="text-right text-destructive">{formatJPY(item.estimatedRiskLoss)}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </CardContent>
                  )}
                </Card>
              ))}
            </TabsContent>

            <TabsContent value="cash-health" className="mt-4 space-y-4">
              {explanations?.cashHealth && (
                <ExplanationPanel block={explanations.cashHealth} />
              )}
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-8 gap-2">
                  <p className="text-sm text-muted-foreground">総合スコア</p>
                  <div className={`text-6xl font-bold ${getScoreColor(cashHealth?.overallScore ?? 0)}`} data-testid="text-cash-health-overall">
                    {cashHealth?.overallScore ?? 0}
                  </div>
                  <p className="text-sm text-muted-foreground">/ 100</p>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card data-testid="card-inventory-tied">
                  <CardHeader className="space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">在庫拘束</CardTitle>
                    <CardDescription>拘束日数: {cashHealth?.inventoryTiedUpDays ?? "-"}日</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-2xl font-bold" data-testid="text-inventory-score">{cashHealth?.inventoryTiedUpScore ?? 0}</span>
                      <span className="text-xs text-muted-foreground">/ 100</span>
                    </div>
                    <Progress value={cashHealth?.inventoryTiedUpScore ?? 0} className="h-2" data-testid="progress-inventory-score" />
                  </CardContent>
                </Card>

                <Card data-testid="card-gross-profit">
                  <CardHeader className="space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">粗利キャッシュ</CardTitle>
                    <CardDescription>推定: {formatJPY(cashHealth?.grossProfitCashEstimate || "0")}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-2xl font-bold" data-testid="text-gross-profit-score">{cashHealth?.grossProfitScore ?? 0}</span>
                      <span className="text-xs text-muted-foreground">/ 100</span>
                    </div>
                    <Progress value={cashHealth?.grossProfitScore ?? 0} className="h-2" data-testid="progress-gross-profit-score" />
                  </CardContent>
                </Card>

                <Card data-testid="card-ad-impact">
                  <CardHeader className="space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">広告影響</CardTitle>
                    <CardDescription>先払い影響: {formatJPY(cashHealth?.adPrepaymentImpact || "0")}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-2xl font-bold" data-testid="text-ad-score">{cashHealth?.adPrepaymentScore ?? 0}</span>
                      <span className="text-xs text-muted-foreground">/ 100</span>
                    </div>
                    <Progress value={cashHealth?.adPrepaymentScore ?? 0} className="h-2" data-testid="progress-ad-score" />
                  </CardContent>
                </Card>
              </div>

              {cashHealth?.details && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">詳細データ</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">在庫金額</p>
                        <p className="font-medium" data-testid="text-detail-inventory-value">{formatJPY(cashHealth.details.inventoryValue)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">月間売上</p>
                        <p className="font-medium" data-testid="text-detail-monthly-revenue">{formatJPY(cashHealth.details.monthlyRevenue)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">月間利益</p>
                        <p className="font-medium" data-testid="text-detail-monthly-profit">{formatJPY(cashHealth.details.monthlyProfit)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">月間広告費</p>
                        <p className="font-medium" data-testid="text-detail-monthly-ad-cost">{formatJPY(cashHealth.details.monthlyAdCost)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">キャッシュフロー推定</p>
                        <p className="font-medium" data-testid="text-detail-cash-flow">{formatJPY(cashHealth.details.cashFlowEstimate)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="pullback" className="mt-4 space-y-4">
              {pullbackDecisions.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center text-muted-foreground" data-testid="text-no-pullback">
                    提案されたアクションはありません
                  </CardContent>
                </Card>
              ) : (
                pullbackDecisions.slice(0, 5).map((decision) => (
                  <Card key={decision.id} data-testid={`card-pullback-${decision.id}`}>
                    <CardHeader className="space-y-0 pb-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          {getRecommendationBadge(decision.recommendation)}
                          <CardTitle className="text-base" data-testid={`text-target-${decision.id}`}>{decision.targetName}</CardTitle>
                        </div>
                        {getStatusBadge(decision.status)}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="text-sm text-muted-foreground" data-testid={`text-reason-${decision.id}`}>{decision.details.reason}</p>

                      <div className="flex flex-wrap items-center gap-4 text-sm">
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground">確信度:</span>
                          <div className="flex items-center gap-2 min-w-[120px]">
                            <Progress value={decision.confidenceScore} className="h-2 flex-1" data-testid={`progress-confidence-${decision.id}`} />
                            <span className="text-xs font-medium">{decision.confidenceScore}%</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground">改善見込:</span>
                          <span className="font-medium" data-testid={`text-improvement-${decision.id}`}>{formatJPY(decision.estimatedImprovement)}</span>
                        </div>
                      </div>

                      {decision.status === "measured" && decision.beforeMetrics && decision.afterMetrics && (
                        <div className="rounded-md border p-3 space-y-2">
                          <p className="text-sm font-medium">測定結果</p>
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <p className="text-muted-foreground">実行前</p>
                              <pre className="text-xs bg-muted p-2 rounded-md mt-1" data-testid={`text-before-metrics-${decision.id}`}>
                                {JSON.stringify(decision.beforeMetrics, null, 2)}
                              </pre>
                            </div>
                            <div>
                              <p className="text-muted-foreground">実行後</p>
                              <pre className="text-xs bg-muted p-2 rounded-md mt-1" data-testid={`text-after-metrics-${decision.id}`}>
                                {JSON.stringify(decision.afterMetrics, null, 2)}
                              </pre>
                            </div>
                          </div>
                          {decision.accuracyScore !== undefined && (
                            <p className="text-sm">
                              精度スコア: <span className="font-medium" data-testid={`text-accuracy-${decision.id}`}>{decision.accuracyScore}%</span>
                            </p>
                          )}
                        </div>
                      )}

                      {explanations?.pullbackDecisions?.[pullbackDecisions.slice(0, 5).indexOf(decision)] && (
                        <ExplanationPanel block={explanations.pullbackDecisions[pullbackDecisions.slice(0, 5).indexOf(decision)]} />
                      )}

                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          {decision.status === "pending" && (
                            <>
                              <Button
                                size="sm"
                                onClick={() => executeMutation.mutate(decision.id)}
                                disabled={executeMutation.isPending}
                                data-testid={`button-execute-${decision.id}`}
                              >
                                <Target className="w-3 h-3 mr-1" />
                                実行
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => cancelMutation.mutate(decision.id)}
                                disabled={cancelMutation.isPending}
                                data-testid={`button-cancel-${decision.id}`}
                              >
                                <X className="w-3 h-3 mr-1" />
                                キャンセル
                              </Button>
                            </>
                          )}
                          {decision.status === "executed" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => measureMutation.mutate(decision.id)}
                              disabled={measureMutation.isPending}
                              data-testid={`button-measure-${decision.id}`}
                            >
                              <Clock className="w-3 h-3 mr-1" />
                              30日後測定
                            </Button>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => {
                              logEvent("feedback_good", { targetType: "pullback_decision", targetId: decision.id });
                              toast({ title: "フィードバックありがとうございます" });
                            }}
                            data-testid={`button-feedback-good-${decision.id}`}
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => {
                              logEvent("feedback_bad", { targetType: "pullback_decision", targetId: decision.id });
                              toast({ title: "フィードバックありがとうございます" });
                            }}
                            data-testid={`button-feedback-bad-${decision.id}`}
                          >
                            <ThumbsDown className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>

                    </CardContent>
                  </Card>
                ))
              )}
            </TabsContent>

            <TabsContent value="trends" className="mt-4 space-y-4">
              {explanations?.trendSummary && (
                <ExplanationPanel block={explanations.trendSummary} />
              )}
              {trendDetections.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center text-muted-foreground" data-testid="text-no-trends">
                    検出されたトレンドはありません
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {trendDetections.map((trend) => (
                    <Card key={trend.id} data-testid={`card-trend-${trend.id}`}>
                      <CardHeader className="space-y-0 pb-2">
                        <div className="flex items-center justify-between gap-2">
                          <CardTitle className="text-sm font-medium">{getMetricLabel(trend.metricType)}</CardTitle>
                          <div className="flex items-center gap-1">
                            {getTrendIcon(trend.trendDirection)}
                            <span className="text-xs">{getTrendLabel(trend.trendDirection)}</span>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <div className="flex items-end gap-3">
                          <div>
                            <p className="text-xs text-muted-foreground">現在</p>
                            <p className="text-xl font-bold" data-testid={`text-current-value-${trend.id}`}>{trend.currentValue}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">前回</p>
                            <p className="text-sm text-muted-foreground" data-testid={`text-previous-value-${trend.id}`}>{trend.previousValue}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-sm font-medium" data-testid={`text-change-rate-${trend.id}`}>
                            {parseFloat(trend.changeRate) > 0 ? "+" : ""}{trend.changeRate}%
                          </span>
                        </div>
                        {trend.details?.description && (
                          <p className="text-xs text-muted-foreground" data-testid={`text-trend-description-${trend.id}`}>{trend.details.description}</p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="priority" className="mt-4 space-y-4">
              {explanations?.prioritySummary && (
                <ExplanationPanel block={explanations.prioritySummary} />
              )}
              {!priorityRankings || priorityRankings.rankings.length === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center text-muted-foreground" data-testid="text-no-priority">
                    優先順位データがありません
                  </CardContent>
                </Card>
              ) : (
                <div className="rounded-md border">
                  <Table data-testid="table-priority-rankings">
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">順位</TableHead>
                        <TableHead>タイトル</TableHead>
                        <TableHead className="w-32">優先スコア</TableHead>
                        <TableHead className="text-right">影響度</TableHead>
                        <TableHead className="text-right">緊急度</TableHead>
                        <TableHead className="text-right">CF影響</TableHead>
                        <TableHead className="text-right">改善見込</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {priorityRankings.rankings.slice(0, 10).map((item) => (
                        <TableRow key={item.rank} data-testid={`row-priority-${item.rank}`}>
                          <TableCell>
                            <span className="text-lg font-bold text-muted-foreground" data-testid={`text-rank-${item.rank}`}>{item.rank}</span>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium" data-testid={`text-priority-title-${item.rank}`}>{item.title}</p>
                              <p className="text-xs text-muted-foreground">{item.description}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Progress value={item.priorityScore} className="h-2 flex-1" data-testid={`progress-priority-${item.rank}`} />
                              <span className="text-xs font-medium w-8 text-right">{item.priorityScore}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right" data-testid={`text-impact-${item.rank}`}>{item.impactScore}</TableCell>
                          <TableCell className="text-right" data-testid={`text-urgency-${item.rank}`}>{item.urgencyScore}</TableCell>
                          <TableCell className="text-right" data-testid={`text-cash-impact-${item.rank}`}>{item.cashImpactScore}</TableCell>
                          <TableCell className="text-right font-medium" data-testid={`text-estimated-improvement-${item.rank}`}>{formatJPY(item.estimatedImprovement)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>

            <TabsContent value="simulation" className="mt-4">
              <SimulationPanel />
            </TabsContent>
          </Tabs>

          <Collapsible open={historyOpen} onOpenChange={setHistoryOpen}>
            <CollapsibleTrigger asChild>
              <Button variant="outline" className="w-full" data-testid="button-toggle-history">
                <History className="w-4 h-4 mr-2" />
                アクション履歴
                {historyOpen ? <ChevronDown className="w-4 h-4 ml-2" /> : <ChevronRight className="w-4 h-4 ml-2" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-4">
              {historyLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : !actionHistory || actionHistory.length === 0 ? (
                <Card>
                  <CardContent className="py-8 text-center text-muted-foreground" data-testid="text-no-history">
                    アクション履歴はありません
                  </CardContent>
                </Card>
              ) : (
                <div className="rounded-md border">
                  <Table data-testid="table-action-history">
                    <TableHeader>
                      <TableRow>
                        <TableHead>対象</TableHead>
                        <TableHead>タイプ</TableHead>
                        <TableHead>推奨度</TableHead>
                        <TableHead>ステータス</TableHead>
                        <TableHead>実行日</TableHead>
                        <TableHead className="text-right">精度スコア</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {actionHistory.map((item) => (
                        <TableRow key={item.id} data-testid={`row-history-${item.id}`}>
                          <TableCell className="font-medium">{item.targetName}</TableCell>
                          <TableCell className="text-muted-foreground">{item.actionType}</TableCell>
                          <TableCell>{getRecommendationBadge(item.recommendation as "strong" | "moderate" | "watch")}</TableCell>
                          <TableCell>{getStatusBadge(item.status)}</TableCell>
                          <TableCell className="text-muted-foreground">
                            {item.executedAt ? new Date(item.executedAt).toLocaleDateString("ja-JP") : "-"}
                          </TableCell>
                          <TableCell className="text-right">
                            {item.accuracyScore !== undefined && item.accuracyScore !== null ? `${item.accuracyScore}%` : "-"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CollapsibleContent>
          </Collapsible>
        </>
      )}

      {hasData && (
        <div
          ref={pdfContentRef}
          style={{ display: "none", position: "absolute", left: "-9999px", top: 0, width: "794px" }}
        >
          <div style={{ padding: "32px", fontFamily: "sans-serif", color: "#1a1a1a", backgroundColor: "#ffffff" }}>
            <div style={{ borderBottom: "2px solid #333", paddingBottom: "16px", marginBottom: "24px" }}>
              <h1 style={{ fontSize: "24px", fontWeight: "bold", margin: 0 }}>経営判断OS レポート</h1>
              <p style={{ fontSize: "13px", color: "#666", margin: "4px 0 0" }}>
                出力日: {new Date().toLocaleDateString("ja-JP")} {new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "24px" }}>
              <div style={{ border: "1px solid #ddd", borderRadius: "6px", padding: "16px" }}>
                <p style={{ fontSize: "12px", color: "#666", margin: "0 0 4px" }}>機会損失合計</p>
                <p style={{ fontSize: "22px", fontWeight: "bold", color: "#dc2626", margin: 0 }}>
                  {formatJPY(opportunityLoss?.totalLoss || "0")}
                </p>
                <div style={{ fontSize: "11px", color: "#888", marginTop: "8px", lineHeight: "1.6" }}>
                  <p style={{ margin: 0 }}>在庫滞留: {formatJPY(opportunityLoss?.inventoryHoldingLoss || "0")}</p>
                  <p style={{ margin: 0 }}>不採算SKU: {formatJPY(opportunityLoss?.unprofitableSkuLoss || "0")}</p>
                  <p style={{ margin: 0 }}>広告無駄: {formatJPY(opportunityLoss?.adWasteLoss || "0")}</p>
                  <p style={{ margin: 0 }}>依存リスク: {formatJPY(opportunityLoss?.dependencyRiskLoss || "0")}</p>
                </div>
              </div>
              <div style={{ border: "1px solid #ddd", borderRadius: "6px", padding: "16px" }}>
                <p style={{ fontSize: "12px", color: "#666", margin: "0 0 4px" }}>キャッシュ健全度</p>
                <p style={{
                  fontSize: "36px", fontWeight: "bold", margin: 0,
                  color: (cashHealth?.overallScore ?? 0) > 70 ? "#16a34a" : (cashHealth?.overallScore ?? 0) >= 40 ? "#ca8a04" : "#dc2626",
                }}>
                  {cashHealth?.overallScore ?? 0}
                  <span style={{ fontSize: "14px", color: "#888", fontWeight: "normal" }}> / 100</span>
                </p>
                {cashHealth?.details && (
                  <div style={{ fontSize: "11px", color: "#888", marginTop: "8px", lineHeight: "1.6" }}>
                    <p style={{ margin: 0 }}>月間売上: {formatJPY(cashHealth.details.monthlyRevenue)}</p>
                    <p style={{ margin: 0 }}>月間利益: {formatJPY(cashHealth.details.monthlyProfit)}</p>
                    <p style={{ margin: 0 }}>月間広告費: {formatJPY(cashHealth.details.monthlyAdCost)}</p>
                  </div>
                )}
              </div>
            </div>

            {pullbackDecisions.length > 0 && (
              <div style={{ marginBottom: "24px" }}>
                <h2 style={{ fontSize: "16px", fontWeight: "bold", marginBottom: "12px", borderBottom: "1px solid #eee", paddingBottom: "8px" }}>
                  止めるべきアクション TOP5
                </h2>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                  <thead>
                    <tr style={{ borderBottom: "2px solid #ddd" }}>
                      <th style={{ textAlign: "left", padding: "8px 4px", fontWeight: "600" }}>対象</th>
                      <th style={{ textAlign: "left", padding: "8px 4px", fontWeight: "600" }}>推奨度</th>
                      <th style={{ textAlign: "right", padding: "8px 4px", fontWeight: "600" }}>確信度</th>
                      <th style={{ textAlign: "right", padding: "8px 4px", fontWeight: "600" }}>改善見込</th>
                      <th style={{ textAlign: "left", padding: "8px 4px", fontWeight: "600" }}>理由</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pullbackDecisions.slice(0, 5).map((d) => (
                      <tr key={d.id} style={{ borderBottom: "1px solid #eee" }}>
                        <td style={{ padding: "8px 4px", fontWeight: "500" }}>{d.targetName}</td>
                        <td style={{ padding: "8px 4px" }}>
                          <span style={{
                            display: "inline-block", padding: "2px 8px", borderRadius: "4px", fontSize: "11px", fontWeight: "600",
                            backgroundColor: d.recommendation === "strong" ? "#fecaca" : d.recommendation === "moderate" ? "#fef08a" : "#bfdbfe",
                            color: d.recommendation === "strong" ? "#991b1b" : d.recommendation === "moderate" ? "#854d0e" : "#1e40af",
                          }}>
                            {d.recommendation === "strong" ? "強く推奨" : d.recommendation === "moderate" ? "推奨" : "経過観察"}
                          </span>
                        </td>
                        <td style={{ padding: "8px 4px", textAlign: "right" }}>{d.confidenceScore}%</td>
                        <td style={{ padding: "8px 4px", textAlign: "right", fontWeight: "500" }}>{formatJPY(d.estimatedImprovement)}</td>
                        <td style={{ padding: "8px 4px", fontSize: "11px", color: "#666", maxWidth: "200px" }}>{d.details.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {trendDetections.length > 0 && (
              <div style={{ marginBottom: "24px" }}>
                <h2 style={{ fontSize: "16px", fontWeight: "bold", marginBottom: "12px", borderBottom: "1px solid #eee", paddingBottom: "8px" }}>
                  トレンド分析
                </h2>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                  <thead>
                    <tr style={{ borderBottom: "2px solid #ddd" }}>
                      <th style={{ textAlign: "left", padding: "8px 4px", fontWeight: "600" }}>指標</th>
                      <th style={{ textAlign: "left", padding: "8px 4px", fontWeight: "600" }}>方向</th>
                      <th style={{ textAlign: "right", padding: "8px 4px", fontWeight: "600" }}>現在値</th>
                      <th style={{ textAlign: "right", padding: "8px 4px", fontWeight: "600" }}>前回値</th>
                      <th style={{ textAlign: "right", padding: "8px 4px", fontWeight: "600" }}>変化率</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trendDetections.map((t) => (
                      <tr key={t.id} style={{ borderBottom: "1px solid #eee" }}>
                        <td style={{ padding: "8px 4px", fontWeight: "500" }}>{getMetricLabel(t.metricType)}</td>
                        <td style={{ padding: "8px 4px" }}>
                          <span style={{
                            color: t.trendDirection === "improving" ? "#16a34a" :
                              t.trendDirection === "stable" ? "#666" :
                                t.trendDirection === "critical" ? "#dc2626" : "#ca8a04",
                          }}>
                            {getTrendLabel(t.trendDirection)}
                          </span>
                        </td>
                        <td style={{ padding: "8px 4px", textAlign: "right" }}>{parseFloat(t.currentValue).toFixed(2)}</td>
                        <td style={{ padding: "8px 4px", textAlign: "right" }}>{parseFloat(t.previousValue).toFixed(2)}</td>
                        <td style={{ padding: "8px 4px", textAlign: "right", fontWeight: "500" }}>
                          {parseFloat(t.changeRate) >= 0 ? "+" : ""}{parseFloat(t.changeRate).toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {priorityRankings && priorityRankings.rankings.length > 0 && (
              <div style={{ marginBottom: "24px" }}>
                <h2 style={{ fontSize: "16px", fontWeight: "bold", marginBottom: "12px", borderBottom: "1px solid #eee", paddingBottom: "8px" }}>
                  改善優先順位 TOP10
                </h2>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                  <thead>
                    <tr style={{ borderBottom: "2px solid #ddd" }}>
                      <th style={{ textAlign: "center", padding: "8px 4px", fontWeight: "600", width: "40px" }}>#</th>
                      <th style={{ textAlign: "left", padding: "8px 4px", fontWeight: "600" }}>タイトル</th>
                      <th style={{ textAlign: "right", padding: "8px 4px", fontWeight: "600" }}>優先スコア</th>
                      <th style={{ textAlign: "right", padding: "8px 4px", fontWeight: "600" }}>影響度</th>
                      <th style={{ textAlign: "right", padding: "8px 4px", fontWeight: "600" }}>緊急度</th>
                      <th style={{ textAlign: "right", padding: "8px 4px", fontWeight: "600" }}>改善見込</th>
                    </tr>
                  </thead>
                  <tbody>
                    {priorityRankings.rankings.slice(0, 10).map((r) => (
                      <tr key={r.rank} style={{ borderBottom: "1px solid #eee" }}>
                        <td style={{ padding: "8px 4px", textAlign: "center", fontWeight: "bold", color: "#888" }}>{r.rank}</td>
                        <td style={{ padding: "8px 4px" }}>
                          <div style={{ fontWeight: "500" }}>{r.title}</div>
                          <div style={{ fontSize: "10px", color: "#888" }}>{r.description}</div>
                        </td>
                        <td style={{ padding: "8px 4px", textAlign: "right", fontWeight: "600" }}>{r.priorityScore}</td>
                        <td style={{ padding: "8px 4px", textAlign: "right" }}>{r.impactScore}</td>
                        <td style={{ padding: "8px 4px", textAlign: "right" }}>{r.urgencyScore}</td>
                        <td style={{ padding: "8px 4px", textAlign: "right", fontWeight: "500" }}>{formatJPY(r.estimatedImprovement)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div style={{ borderTop: "1px solid #ddd", paddingTop: "12px", marginTop: "24px" }}>
              <p style={{ fontSize: "10px", color: "#999", margin: 0 }}>
                ESCMS 経営判断OS | 本レポートは自動生成されたものです。データは出力時点の最新分析結果に基づいています。
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
