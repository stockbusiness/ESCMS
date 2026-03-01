import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { History, ChevronDown, RefreshCw, AlertCircle, CheckCircle, Clock } from "lucide-react";
import { ManualHelpButton } from "@/components/manual-help-button";
import { SyncStatusBadge } from "@/components/status-badge";
import { formatJapaneseDate } from "@/lib/format";
import { sendUpsellEvent } from "@/lib/queryClient";
import type { SyncLog, SyncStatus, Store } from "@shared/schema";

interface SyncLogWithStore extends SyncLog {
  store?: Store;
}

export default function SyncLogs() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const { data: logs, isLoading, refetch } = useQuery<SyncLogWithStore[]>({
    queryKey: ["/api/sync-logs"],
  });

  const toggleRowExpanded = (id: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedRows(newExpanded);
  };

  useEffect(() => {
    if (logs) {
      const errorLogs = logs.filter((l) => l.status === "error");
      if (errorLogs.length >= 5) {
        sendUpsellEvent("error_weekly_5plus", "issue", { errorCount: errorLogs.length });
      }
    }
  }, [logs]);

  const filteredLogs = logs?.filter((log) => {
    if (statusFilter === "all") return true;
    return log.status === statusFilter;
  });

  const getActionIcon = (action: string) => {
    if (action.includes("sync") || action.includes("fetch")) {
      return <RefreshCw className="h-4 w-4" />;
    }
    if (action.includes("error") || action.includes("fail")) {
      return <AlertCircle className="h-4 w-4 text-destructive" />;
    }
    return <Clock className="h-4 w-4" />;
  };

  if (isLoading) {
    return <SyncLogsSkeleton />;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">同期ログ</h1>
          <p className="text-muted-foreground">API連携の履歴とエラーを確認</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => refetch()} data-testid="button-refresh-logs">
            <RefreshCw className="mr-2 h-4 w-4" />
            更新
          </Button>
          <ManualHelpButton sectionId="sync" />
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <History className="h-4 w-4" />
                同期履歴
              </CardTitle>
              <CardDescription>
                {filteredLogs?.length ?? 0}件のログ
              </CardDescription>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px]" data-testid="select-status-filter">
                <SelectValue placeholder="ステータス" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">すべて</SelectItem>
                <SelectItem value="success">成功のみ</SelectItem>
                <SelectItem value="error">エラーのみ</SelectItem>
                <SelectItem value="pending">処理中のみ</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {filteredLogs && filteredLogs.length > 0 ? (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[40px]"></TableHead>
                    <TableHead className="font-semibold">日時</TableHead>
                    <TableHead className="font-semibold">店舗</TableHead>
                    <TableHead className="font-semibold">アクション</TableHead>
                    <TableHead className="font-semibold">ステータス</TableHead>
                    <TableHead className="font-semibold">所要時間</TableHead>
                    <TableHead className="font-semibold">メッセージ</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map((log) => (
                    <Collapsible
                      key={log.id}
                      open={expandedRows.has(log.id)}
                      onOpenChange={() => toggleRowExpanded(log.id)}
                      asChild
                    >
                      <>
                        <TableRow data-testid={`row-log-${log.id}`}>
                          <TableCell>
                            {!!log.details && (
                              <CollapsibleTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-6 w-6" data-testid={`button-expand-${log.id}`}>
                                  <ChevronDown className={`h-4 w-4 transition-transform ${expandedRows.has(log.id) ? "rotate-180" : ""}`} />
                                </Button>
                              </CollapsibleTrigger>
                            )}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                            {formatJapaneseDate(log.createdAt)}
                          </TableCell>
                          <TableCell className="font-medium">
                            {log.store?.name || "-"}
                          </TableCell>
                          <TableCell>
                            <span className="flex items-center gap-2">
                              {getActionIcon(log.action)}
                              <span className="text-sm">{log.action}</span>
                            </span>
                          </TableCell>
                          <TableCell>
                            <SyncStatusBadge status={log.status as SyncStatus} />
                          </TableCell>
                          <TableCell className="font-mono text-sm text-muted-foreground">
                            {log.duration ? `${log.duration}ms` : "-"}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                            {log.message || "-"}
                          </TableCell>
                        </TableRow>
                        {!!log.details && (
                          <CollapsibleContent asChild>
                            <TableRow className="bg-muted/50">
                              <TableCell colSpan={7} className="p-4">
                                <div className="space-y-2">
                                  <p className="text-xs font-medium text-muted-foreground">詳細情報</p>
                                  <pre className="text-xs bg-background p-3 rounded-md overflow-auto max-h-40 font-mono">
                                    {JSON.stringify(log.details, null, 2)}
                                  </pre>
                                </div>
                              </TableCell>
                            </TableRow>
                          </CollapsibleContent>
                        )}
                      </>
                    </Collapsible>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <History className="h-16 w-16 text-muted-foreground/30 mb-4" />
              <h3 className="text-lg font-medium">同期ログがありません</h3>
              <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                {statusFilter !== "all"
                  ? "選択したステータスのログが見つかりませんでした"
                  : "EC接続を設定すると、同期ログがここに表示されます"}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function SyncLogsSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-48 mt-2" />
        </div>
        <Skeleton className="h-9 w-24" />
      </div>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-3 w-16 mt-1" />
            </div>
            <Skeleton className="h-9 w-[150px]" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
