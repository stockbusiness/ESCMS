import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Lightbulb, ArrowLeft, CheckCircle } from "lucide-react";
import { Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { usePlan } from "@/hooks/use-plan";
import { formatDistanceToNow } from "date-fns";
import { ja } from "date-fns/locale";

interface Suggestion {
  id: string;
  productId: string | null;
  productName: string | null;
  issueType: string;
  issueTitle: string;
  recommendation: string;
  priority: string;
  status: string;
  assigneeId: string | null;
  dueDate: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

function PriorityBadge({ p }: { p: string }) {
  if (p === "high") return <Badge className="bg-red-100 text-red-800 border-0">高</Badge>;
  if (p === "medium") return <Badge className="bg-yellow-100 text-yellow-800 border-0">中</Badge>;
  return <Badge variant="outline" className="text-xs">低</Badge>;
}

function StatusBadge({ s }: { s: string }) {
  if (s === "resolved") return <Badge className="bg-green-100 text-green-800 border-0">解決済み</Badge>;
  if (s === "in_progress") return <Badge className="bg-blue-100 text-blue-800 border-0">対応中</Badge>;
  if (s === "ignored") return <Badge variant="outline" className="text-xs text-muted-foreground">無視</Badge>;
  return <Badge variant="outline" className="text-xs">未対応</Badge>;
}

export default function AioSuggestions() {
  const { isPaid } = usePlan();
  const { toast } = useToast();
  const [filterStatus, setFilterStatus] = useState<string>("open");

  const { data: suggestions, isLoading } = useQuery<Suggestion[]>({
    queryKey: ["/api/admin/aio/improvement-suggestions", filterStatus],
    queryFn: () => fetch(`/api/admin/aio/improvement-suggestions${filterStatus !== "all" ? `?status=${filterStatus}` : ""}`).then((r) => r.json()),
    enabled: isPaid,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/admin/aio/improvement-suggestions"] });
    queryClient.invalidateQueries({ queryKey: ["/api/admin/aio/dashboard"] });
  };

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest("PUT", `/api/admin/aio/improvement-suggestions/${id}`, { status }),
    onSuccess: () => { invalidate(); toast({ title: "更新しました" }); },
    onError: (err: any) => toast({ title: "更新失敗", description: err.message, variant: "destructive" }),
  });

  if (!isPaid) {
    return (
      <div className="p-6">
        <Link href="/aio"><Button variant="ghost" size="sm" className="mb-6"><ArrowLeft className="h-4 w-4 mr-1" />戻る</Button></Link>
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-8 text-center">
            <Lightbulb className="h-12 w-12 text-primary mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">改善提案一覧</h2>
            <p className="text-muted-foreground mb-4">Standardプラン以上でご利用いただけます</p>
            <Link href="/settings?tab=plan"><Button>プランをアップグレード</Button></Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const counts = {
    open: suggestions?.filter((s) => s.status === "open").length ?? 0,
    in_progress: suggestions?.filter((s) => s.status === "in_progress").length ?? 0,
    resolved: suggestions?.filter((s) => s.status === "resolved").length ?? 0,
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/aio"><Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4 mr-1" />戻る</Button></Link>
        <div>
          <h1 className="text-xl font-semibold flex items-center gap-2"><Lightbulb className="h-5 w-5" /> 改善提案一覧</h1>
          <p className="text-sm text-muted-foreground">診断結果から生成された改善タスクを管理します</p>
        </div>
      </div>

      {/* サマリー */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "未対応", count: counts.open, color: "text-orange-600" },
          { label: "対応中", count: counts.in_progress, color: "text-blue-600" },
          { label: "解決済み", count: counts.resolved, color: "text-green-600" },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <div className={`text-2xl font-bold ${s.color}`}>{s.count}</div>
              <div className="text-sm text-muted-foreground">{s.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* フィルター */}
      <div className="flex gap-3">
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-40" data-testid="select-suggestion-status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="open">未対応</SelectItem>
            <SelectItem value="in_progress">対応中</SelectItem>
            <SelectItem value="resolved">解決済み</SelectItem>
            <SelectItem value="all">すべて</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex items-center text-sm text-muted-foreground ml-auto">{suggestions?.length ?? 0}件</div>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          ) : !suggestions || suggestions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <CheckCircle className="h-12 w-12 text-green-500/50 mb-3" />
              <p className="text-sm text-muted-foreground">改善提案はありません</p>
              <p className="text-xs text-muted-foreground mt-1">商品診断を実行すると改善提案が生成されます</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>商品</TableHead>
                  <TableHead>問題</TableHead>
                  <TableHead>優先度</TableHead>
                  <TableHead>ステータス</TableHead>
                  <TableHead>作成日</TableHead>
                  <TableHead>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {suggestions.map((s) => (
                  <TableRow key={s.id} data-testid={`row-suggestion-${s.id}`}>
                    <TableCell className="text-sm text-muted-foreground max-w-[120px] truncate">{s.productName ?? "全体"}</TableCell>
                    <TableCell>
                      <div>
                        <p className="text-sm font-medium">{s.issueTitle}</p>
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{s.recommendation}</p>
                      </div>
                    </TableCell>
                    <TableCell><PriorityBadge p={s.priority} /></TableCell>
                    <TableCell><StatusBadge s={s.status} /></TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(s.createdAt), { locale: ja, addSuffix: true })}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {s.status === "open" && (
                          <Button variant="ghost" size="sm" onClick={() => updateMutation.mutate({ id: s.id, status: "in_progress" })} disabled={updateMutation.isPending} data-testid={`button-start-suggestion-${s.id}`}>
                            対応開始
                          </Button>
                        )}
                        {s.status === "in_progress" && (
                          <Button variant="ghost" size="sm" className="text-green-700" onClick={() => updateMutation.mutate({ id: s.id, status: "resolved" })} disabled={updateMutation.isPending} data-testid={`button-resolve-suggestion-${s.id}`}>
                            解決済みにする
                          </Button>
                        )}
                        {s.status === "open" && (
                          <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => updateMutation.mutate({ id: s.id, status: "ignored" })} disabled={updateMutation.isPending} data-testid={`button-ignore-suggestion-${s.id}`}>
                            無視
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
