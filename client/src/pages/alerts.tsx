import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Bell, AlertTriangle, AlertCircle, Info, Play, Check, Eye, HeadphonesIcon } from "lucide-react";
import { Link } from "wouter";
import { ManualHelpButton } from "@/components/manual-help-button";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface Alert {
  id: number;
  severity: "info" | "warning" | "critical";
  title: string;
  type: string;
  status: "active" | "acknowledged" | "resolved";
  priorityScore: number;
  createdAt: string;
}

interface AlertStats {
  active: number;
  warning: number;
  critical: number;
}

const alertTypeLabels: Record<string, string> = {
  profit_margin_decline: "利益率低下",
  revenue_sudden_decline: "売上急減",
  dependency_risk: "依存リスク",
  inventory_turnover_anomaly: "在庫回転異常",
  ltv_decrease: "LTV低下",
  stockout_detected: "欠品検知",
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
    default:
      return <Badge data-testid={`badge-status-${status}`}>アクティブ</Badge>;
  }
}

export default function Alerts() {
  const [severity, setSeverity] = useState("all");
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const { toast } = useToast();

  const queryParams = new URLSearchParams();
  if (severity !== "all") queryParams.set("severity", severity);
  if (status !== "all") queryParams.set("status", status);
  if (type !== "all") queryParams.set("type", type);

  const { data: alerts, isLoading: isAlertsLoading } = useQuery<Alert[]>({
    queryKey: ["/api/os/v1/alerts", severity, status, type],
    queryFn: async () => {
      const res = await fetch(`/api/os/v1/alerts?${queryParams}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch alerts");
      return res.json();
    },
  });

  const { data: stats, isLoading: isStatsLoading } = useQuery<AlertStats>({
    queryKey: ["/api/os/v1/alerts/stats"],
  });

  const runDetection = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/os/v1/alerts/run-detection");
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/os/v1/alerts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/os/v1/alerts/stats"] });
      toast({ title: "検知完了", description: `新規: ${data.newAlerts}件, 解決: ${data.resolvedAlerts}件` });
    },
    onError: () => {
      toast({ title: "エラー", description: "検知実行に失敗しました", variant: "destructive" });
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, newStatus }: { id: number; newStatus: string }) => {
      await apiRequest("PATCH", `/api/os/v1/alerts/${id}/status`, { status: newStatus });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/os/v1/alerts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/os/v1/alerts/stats"] });
      toast({ title: "更新完了", description: "ステータスを更新しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "ステータス更新に失敗しました", variant: "destructive" });
    },
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2" data-testid="text-alerts-title">
            <Bell className="h-6 w-6" />
            アラート管理
          </h1>
          <p className="text-muted-foreground">判断エンジンからのアラート一覧</p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => runDetection.mutate()}
            disabled={runDetection.isPending}
            data-testid="button-run-detection"
          >
            <Play className="h-4 w-4 mr-2" />
            {runDetection.isPending ? "検知中..." : "検知実行"}
          </Button>
          <ManualHelpButton sectionId="alerts" />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {isStatsLoading ? (
          [...Array(3)].map((_, i) => (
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
                <Bell className="h-4 w-4 text-muted-foreground" />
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
                  <SelectItem value="all">すべて</SelectItem>
                  <SelectItem value="info">情報</SelectItem>
                  <SelectItem value="warning">警告</SelectItem>
                  <SelectItem value="critical">重大</SelectItem>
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
                  <SelectItem value="all">すべて</SelectItem>
                  <SelectItem value="active">アクティブ</SelectItem>
                  <SelectItem value="acknowledged">確認済</SelectItem>
                  <SelectItem value="resolved">解決済</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-muted-foreground">タイプ</label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger data-testid="select-type" className="w-[200px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">すべて</SelectItem>
                  <SelectItem value="profit_margin_decline">利益率低下</SelectItem>
                  <SelectItem value="revenue_sudden_decline">売上急減</SelectItem>
                  <SelectItem value="dependency_risk">依存リスク</SelectItem>
                  <SelectItem value="inventory_turnover_anomaly">在庫回転異常</SelectItem>
                  <SelectItem value="ltv_decrease">LTV低下</SelectItem>
                  <SelectItem value="stockout_detected">欠品検知</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          {isAlertsLoading ? (
            <Skeleton className="h-[300px] w-full" />
          ) : alerts && alerts.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>重要度</TableHead>
                    <TableHead>タイトル</TableHead>
                    <TableHead>タイプ</TableHead>
                    <TableHead>ステータス</TableHead>
                    <TableHead className="text-right">優先度</TableHead>
                    <TableHead>作成日</TableHead>
                    <TableHead>アクション</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {alerts.map((alert) => (
                    <TableRow key={alert.id} data-testid={`row-alert-${alert.id}`}>
                      <TableCell><SeverityBadge severity={alert.severity} /></TableCell>
                      <TableCell className="font-medium">{alert.title}</TableCell>
                      <TableCell className="text-muted-foreground">{alertTypeLabels[alert.type] || alert.type}</TableCell>
                      <TableCell><StatusBadge status={alert.status} /></TableCell>
                      <TableCell className="text-right">{alert.priorityScore}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {new Date(alert.createdAt).toLocaleDateString("ja-JP")}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {alert.status === "active" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateStatus.mutate({ id: alert.id, newStatus: "acknowledged" })}
                              disabled={updateStatus.isPending}
                              data-testid={`button-acknowledge-${alert.id}`}
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              確認
                            </Button>
                          )}
                          {(alert.status === "active" || alert.status === "acknowledged") && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateStatus.mutate({ id: alert.id, newStatus: "resolved" })}
                              disabled={updateStatus.isPending}
                              data-testid={`button-resolve-${alert.id}`}
                            >
                              <Check className="h-3 w-3 mr-1" />
                              解決
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            asChild
                            data-testid={`button-consult-${alert.id}`}
                          >
                            <Link href={`/support?alertId=${alert.id}&title=${encodeURIComponent(alert.title)}`}>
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
              <Bell className="h-12 w-12 text-muted-foreground/50 mb-3" />
              <p className="text-sm text-muted-foreground">アラートはありません</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
