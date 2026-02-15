import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { UpsellDialog } from "@/components/upsell-dialog";
import { usePlan } from "@/hooks/use-plan";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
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
  ArrowRight,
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
  actionType: string;
  targetName: string;
  before: { opportunityLoss: number; cashHealthScore: number; monthlyProfit: number };
  after: { opportunityLoss: number; cashHealthScore: number; monthlyProfit: number };
  delta: { opportunityLoss: number; cashHealthScore: number; monthlyProfit: number };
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

function SimulationCard({ decision, onSimulate, simulationResult, isSimulating }: {
  decision: PullbackDecision;
  onSimulate: (d: PullbackDecision) => void;
  simulationResult?: SimulationResult | null;
  isSimulating: boolean;
}) {
  if (!simulationResult) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={() => onSimulate(decision)}
        disabled={isSimulating}
        data-testid={`button-simulate-${decision.id}`}
      >
        {isSimulating ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <FlaskConical className="w-3 h-3 mr-1" />}
        シミュレーション
      </Button>
    );
  }

  const r = simulationResult;
  return (
    <div className="rounded-md border p-4 mt-2 space-y-3" data-testid={`simulation-result-${decision.id}`}>
      <div className="flex items-center gap-2">
        <FlaskConical className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm font-medium">
          {r.projectedDays}日後のシミュレーション結果
        </span>
      </div>
      <div className="grid grid-cols-3 gap-3 text-sm">
        <div>
          <p className="text-muted-foreground text-xs">機会損失</p>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="text-muted-foreground">{formatJPY(r.before.opportunityLoss)}</span>
            <ArrowRight className="w-3 h-3 text-muted-foreground" />
            <span className="font-medium">{formatJPY(r.after.opportunityLoss)}</span>
          </div>
          {r.delta.opportunityLoss !== 0 && (
            <span className={`text-xs ${r.delta.opportunityLoss < 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
              {r.delta.opportunityLoss < 0 ? "" : "+"}{formatJPY(r.delta.opportunityLoss)}
            </span>
          )}
        </div>
        <div>
          <p className="text-muted-foreground text-xs">キャッシュ健全度</p>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="text-muted-foreground">{r.before.cashHealthScore}点</span>
            <ArrowRight className="w-3 h-3 text-muted-foreground" />
            <span className="font-medium">{r.after.cashHealthScore}点</span>
          </div>
          {r.delta.cashHealthScore !== 0 && (
            <span className={`text-xs ${r.delta.cashHealthScore > 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
              {r.delta.cashHealthScore > 0 ? "+" : ""}{r.delta.cashHealthScore}点
            </span>
          )}
        </div>
        <div>
          <p className="text-muted-foreground text-xs">月次利益</p>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="text-muted-foreground">{formatJPY(r.before.monthlyProfit)}</span>
            <ArrowRight className="w-3 h-3 text-muted-foreground" />
            <span className="font-medium">{formatJPY(r.after.monthlyProfit)}</span>
          </div>
          {r.delta.monthlyProfit !== 0 && (
            <span className={`text-xs ${r.delta.monthlyProfit > 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
              {r.delta.monthlyProfit > 0 ? "+" : ""}{formatJPY(r.delta.monthlyProfit)}
            </span>
          )}
        </div>
      </div>
      <p className="text-sm text-muted-foreground">{r.narrative}</p>
    </div>
  );
}

export default function DecisionOs() {
  const { isPro, planType, isLoading: planLoading } = usePlan();
  const { toast } = useToast();
  const [showUpsell, setShowUpsell] = useState(false);
  const [expandedLoss, setExpandedLoss] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [simResults, setSimResults] = useState<Record<string, SimulationResult>>({});
  const [simulatingId, setSimulatingId] = useState<string | null>(null);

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
      setSimResults({});
      toast({ title: "分析が完了しました" });
    },
    onError: (error: Error) => {
      toast({ title: "分析に失敗しました", description: error.message, variant: "destructive" });
    },
  });

  const executeMutation = useMutation({
    mutationFn: async (id: string) => {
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

  const handleSimulate = async (decision: PullbackDecision) => {
    setSimulatingId(decision.id);
    try {
      const res = await apiRequest("POST", "/api/os/v1/decision-os/simulate", {
        actionType: decision.actionType,
        targetId: (decision as any).targetId || undefined,
        targetName: decision.targetName,
      });
      const result = await res.json();
      setSimResults((prev) => ({ ...prev, [decision.id]: result }));
    } catch (error: any) {
      toast({ title: "シミュレーション失敗", description: error.message, variant: "destructive" });
    } finally {
      setSimulatingId(null);
    }
  };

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
            <p className="text-lg font-medium" data-testid="text-upsell-message">経営判断OSはProプランで利用できます</p>
            <p className="text-sm text-muted-foreground text-center max-w-md">
              機会損失の可視化、キャッシュ健全度スコア、止めるべきアクション提案、悪化トレンド検知、改善優先順位をご利用いただけます。
            </p>
            <Button onClick={() => setShowUpsell(true)} data-testid="button-upgrade-prompt">
              <Sparkles className="w-4 h-4 mr-2" />
              プランをアップグレード
            </Button>
          </CardContent>
        </Card>
        <UpsellDialog
          open={showUpsell}
          onOpenChange={setShowUpsell}
          triggerType="feature_lock"
          currentPlan={planType}
          featureName="経営判断OS"
        />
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
    setExpandedLoss(expandedLoss === key ? null : key);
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

          <Tabs defaultValue="opportunity-loss" data-testid="tabs-decision-os">
            <TabsList className="flex-wrap" data-testid="tabs-list">
              <TabsTrigger value="opportunity-loss" data-testid="tab-opportunity-loss">機会損失</TabsTrigger>
              <TabsTrigger value="cash-health" data-testid="tab-cash-health">キャッシュ健全度</TabsTrigger>
              <TabsTrigger value="pullback" data-testid="tab-pullback">止めるTOP5</TabsTrigger>
              <TabsTrigger value="trends" data-testid="tab-trends">悪化トレンド</TabsTrigger>
              <TabsTrigger value="priority" data-testid="tab-priority">改善優先順位 TOP10</TabsTrigger>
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
                        {decision.status === "pending" && !simResults[decision.id] && (
                          <SimulationCard
                            decision={decision}
                            onSimulate={handleSimulate}
                            simulationResult={null}
                            isSimulating={simulatingId === decision.id}
                          />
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

                      {simResults[decision.id] && (
                        <SimulationCard
                          decision={decision}
                          onSimulate={handleSimulate}
                          simulationResult={simResults[decision.id]}
                          isSimulating={false}
                        />
                      )}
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
    </div>
  );
}
