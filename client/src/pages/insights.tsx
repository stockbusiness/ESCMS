import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Brain, AlertTriangle, AlertCircle, Info, Play, Database, Check, Eye, BellOff, HeadphonesIcon, Lock } from "lucide-react";
import { Link } from "wouter";
import { ManualHelpButton } from "@/components/manual-help-button";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { usePlan } from "@/hooks/use-plan";

interface Insight {
  id: string;
  organizationId: string;
  productId: string | null;
  storeId: string | null;
  ruleType: string;
  severity: "info" | "warning" | "critical";
  status: "active" | "acknowledged" | "resolved" | "suppressed";
  title: string;
  description: string | null;
  confidence: number;
  robustZ: string | null;
  baselineAvg: string | null;
  currentValue: string | null;
  evidence: any;
  metrics: any;
  createdAt: string;
}

interface InsightStats {
  active: number;
  warning: number;
  critical: number;
  suppressed: number;
  avgConfidence: number;
}

const ruleTypeLabels: Record<string, string> = {
  demand_anomaly: "需要異常",
  stockout_risk: "欠品リスク",
};

function SeverityBadge({ severity }: { severity: string }) {
  switch (severity) {
    case "critical":
      return <Badge variant="destructive" data-testid={`badge-severity-${severity}`}><AlertCircle className="h-3 w-3 mr-1" />重大</Badge>;
    case "warning":
      return <Badge className="bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border-yellow-500/30" data-testid={`badge-severity-${severity}`}><AlertTriangle className="h-3 w-3 mr-1" />警告</Badge>;
    default:
      return <Badge variant="outline" data-testid={`badge-severity-${severity}`}><Info className="h-3 w-3 mr-1" />情報</Badge>;
  }
}

function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case "acknowledged":
      return <Badge variant="secondary" data-testid={`badge-status-${status}`}>確認済</Badge>;
    case "resolved":
      return <Badge variant="outline" data-testid={`badge-status-${status}`}>解決済</Badge>;
    case "suppressed":
      return <Badge variant="secondary" data-testid={`badge-status-${status}`}><BellOff className="h-3 w-3 mr-1" />抑制中</Badge>;
    default:
      return <Badge data-testid={`badge-status-${status}`}>アクティブ</Badge>;
  }
}

export default function Insights() {
  const [severity, setSeverity] = useState("all");
  const [status, setStatus] = useState("all");
  const [ruleType, setRuleType] = useState("all");
  const { toast } = useToast();
  const { isFree, isPaid } = usePlan();

  const queryParams = new URLSearchParams();
  if (severity !== "all") queryParams.set("severity", severity);
  if (status !== "all") queryParams.set("status", status);
  if (ruleType !== "all") queryParams.set("ruleType", ruleType);

  const insightsUrl = `/api/os/v1/insights?${queryParams.toString()}`;
  const { data: insights, isLoading: isInsightsLoading } = useQuery<Insight[]>({
    queryKey: ["/api/os/v1/insights", severity, status, ruleType],
    queryFn: async () => {
      const res = await apiRequest("GET", insightsUrl);
      return res.json();
    },
  });

  const { data: stats, isLoading: isStatsLoading } = useQuery<InsightStats>({
    queryKey: ["/api/os/v1/insights/stats"],
  });

  const runDetection = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/os/v1/insights/run-detection");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/os/v1/insights"] });
      queryClient.invalidateQueries({ queryKey: ["/api/os/v1/insights/stats"] });
      toast({ title: "検出完了", description: "INSIGHTエンジンの検出が完了しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "検出実行に失敗しました", variant: "destructive" });
    },
  });

  const collectData = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/os/v1/insights/collect-data");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "収集完了", description: "データ収集が完了しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "データ収集に失敗しました", variant: "destructive" });
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, newStatus }: { id: string; newStatus: string }) => {
      await apiRequest("PATCH", `/api/os/v1/insights/${id}/status`, { status: newStatus });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/os/v1/insights"] });
      queryClient.invalidateQueries({ queryKey: ["/api/os/v1/insights/stats"] });
      toast({ title: "更新完了", description: "ステータスを更新しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "ステータス更新に失敗しました", variant: "destructive" });
    },
  });

  const suppressInsight = useMutation({
    mutationFn: async ({ id, hours }: { id: string; hours: number }) => {
      await apiRequest("POST", `/api/os/v1/insights/${id}/suppress`, { hours });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/os/v1/insights"] });
      queryClient.invalidateQueries({ queryKey: ["/api/os/v1/insights/stats"] });
      toast({ title: "抑制完了", description: "インサイトを抑制しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "抑制に失敗しました", variant: "destructive" });
    },
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2" data-testid="text-insights-title">
            <Brain className="h-6 w-6" />
            INSIGHT管理
          </h1>
          <p className="text-muted-foreground">判断エンジンv2.2からのインサイト一覧</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {isPaid && (
            <>
              <Button
                variant="outline"
                onClick={() => collectData.mutate()}
                disabled={collectData.isPending}
                data-testid="button-collect-data"
              >
                <Database className="h-4 w-4 mr-2" />
                {collectData.isPending ? "収集中..." : "データ収集"}
              </Button>
              <Button
                onClick={() => runDetection.mutate()}
                disabled={runDetection.isPending}
                data-testid="button-run-detection"
              >
                <Play className="h-4 w-4 mr-2" />
                {runDetection.isPending ? "検出中..." : "検出実行"}
              </Button>
            </>
          )}
          <ManualHelpButton sectionId="insights" />
        </div>
      </div>

      {isFree && (
        <Card className="border-amber-500/40 bg-amber-500/5" data-testid="banner-insight-upgrade">
          <CardContent className="pt-4 pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <Lock className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
                  確信度・詳細分析・操作機能はStandardプランで利用できます
                </p>
                <p className="text-xs text-amber-700/80 dark:text-amber-400/80 mt-0.5">
                  今表示されているのは「異常を検知した」という事実のみです。原因・対策・詳細分析はStandard以上にアップグレードすると確認できます。
                </p>
              </div>
              <Button size="sm" variant="outline" className="border-amber-500/50 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10 shrink-0" asChild>
                <Link href="/plan" data-testid="link-upgrade-from-insight">プランを見る</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-5">
        {isStatsLoading ? (
          [...Array(isFree ? 4 : 5)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2"><Skeleton className="h-4 w-20" /></CardHeader>
              <CardContent><Skeleton className="h-8 w-16" /></CardContent>
            </Card>
          ))
        ) : (
          <>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">アクティブ</CardTitle>
                <Brain className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-stats-active">{stats?.active ?? 0}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">警告</CardTitle>
                <AlertTriangle className="h-4 w-4 text-yellow-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-stats-warning">{stats?.warning ?? 0}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">重大</CardTitle>
                <AlertCircle className="h-4 w-4 text-destructive" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-stats-critical">{stats?.critical ?? 0}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">抑制中</CardTitle>
                <BellOff className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-stats-suppressed">{stats?.suppressed ?? 0}</div>
              </CardContent>
            </Card>
            {isPaid && (
              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">平均確信度</CardTitle>
                  <Info className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="text-stats-confidence">
                    {stats?.avgConfidence != null ? `${Math.round(stats.avgConfidence)}%` : "---"}
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end flex-wrap">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-muted-foreground">重要度</label>
              <Select value={severity} onValueChange={setSeverity}>
                <SelectTrigger data-testid="select-severity" className="w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" data-testid="option-severity-all">すべて</SelectItem>
                  <SelectItem value="info" data-testid="option-severity-info">情報</SelectItem>
                  <SelectItem value="warning" data-testid="option-severity-warning">警告</SelectItem>
                  <SelectItem value="critical" data-testid="option-severity-critical">重大</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-muted-foreground">ステータス</label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger data-testid="select-status" className="w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" data-testid="option-status-all">すべて</SelectItem>
                  <SelectItem value="active" data-testid="option-status-active">アクティブ</SelectItem>
                  <SelectItem value="acknowledged" data-testid="option-status-acknowledged">確認済</SelectItem>
                  <SelectItem value="resolved" data-testid="option-status-resolved">解決済</SelectItem>
                  <SelectItem value="suppressed" data-testid="option-status-suppressed">抑制中</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-muted-foreground">ルールタイプ</label>
              <Select value={ruleType} onValueChange={setRuleType}>
                <SelectTrigger data-testid="select-rule-type" className="w-[200px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" data-testid="option-rule-type-all">すべて</SelectItem>
                  <SelectItem value="demand_anomaly" data-testid="option-rule-type-demand">需要異常</SelectItem>
                  <SelectItem value="stockout_risk" data-testid="option-rule-type-stockout">欠品リスク</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          {isInsightsLoading ? (
            <Skeleton className="h-[300px] w-full" />
          ) : insights && insights.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>重要度</TableHead>
                    <TableHead>タイトル</TableHead>
                    <TableHead>ルールタイプ</TableHead>
                    {isPaid && <TableHead>確信度</TableHead>}
                    {isPaid && <TableHead className="text-right">robust_z</TableHead>}
                    <TableHead>ステータス</TableHead>
                    <TableHead>作成日</TableHead>
                    <TableHead>アクション</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {insights.map((insight) => (
                    <TableRow key={insight.id} data-testid={`row-insight-${insight.id}`}>
                      <TableCell><SeverityBadge severity={insight.severity} /></TableCell>
                      <TableCell className="font-medium">{insight.title}</TableCell>
                      <TableCell className="text-muted-foreground">{ruleTypeLabels[insight.ruleType] || insight.ruleType}</TableCell>
                      {isPaid && (
                        <TableCell>
                          <div className="flex items-center gap-2" data-testid={`text-confidence-${insight.id}`}>
                            <div className="w-20 h-2 rounded-full bg-muted overflow-hidden">
                              <div
                                className="h-full bg-primary rounded-full"
                                style={{ width: `${Math.round(insight.confidence)}%` }}
                              />
                            </div>
                            <span className="text-sm text-muted-foreground">{Math.round(insight.confidence)}%</span>
                          </div>
                        </TableCell>
                      )}
                      {isPaid && (
                        <TableCell className="text-right">
                          {insight.robustZ != null ? Number(insight.robustZ).toFixed(2) : "---"}
                        </TableCell>
                      )}
                      <TableCell><StatusBadge status={insight.status} /></TableCell>
                      <TableCell className="text-muted-foreground">
                        {new Date(insight.createdAt).toLocaleDateString("ja-JP")}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {isPaid && insight.status === "active" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateStatus.mutate({ id: insight.id, newStatus: "acknowledged" })}
                              disabled={updateStatus.isPending}
                              data-testid={`button-acknowledge-${insight.id}`}
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              確認
                            </Button>
                          )}
                          {isPaid && (insight.status === "active" || insight.status === "acknowledged") && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateStatus.mutate({ id: insight.id, newStatus: "resolved" })}
                              disabled={updateStatus.isPending}
                              data-testid={`button-resolve-${insight.id}`}
                            >
                              <Check className="h-3 w-3 mr-1" />
                              解決
                            </Button>
                          )}
                          {isPaid && insight.status !== "suppressed" && insight.status !== "resolved" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => suppressInsight.mutate({ id: insight.id, hours: 24 })}
                              disabled={suppressInsight.isPending}
                              data-testid={`button-suppress-${insight.id}`}
                            >
                              <BellOff className="h-3 w-3 mr-1" />
                              抑制
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            asChild
                            data-testid={`button-consult-${insight.id}`}
                          >
                            <Link href={`/support?insightId=${insight.id}&title=${encodeURIComponent(insight.title)}`}>
                              <HeadphonesIcon className="h-3 w-3 mr-1" />
                              相談
                            </Link>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Brain className="h-12 w-12 text-muted-foreground/50 mb-3" />
              <p className="text-sm text-muted-foreground">インサイトはありません</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
