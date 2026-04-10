import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ClipboardCheck, Play, CheckCircle, XCircle, AlertTriangle, ArrowLeft, RefreshCw } from "lucide-react";
import { Link } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { usePlan } from "@/hooks/use-plan";
import { formatDistanceToNow } from "date-fns";
import { ja } from "date-fns/locale";

interface Audit {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  status: string;
  overallScore: number | null;
  summary: string | null;
  createdAt: string;
  completedAt: string | null;
}

interface AuditDetail extends Audit {
  items: any[];
  product: any;
}

function ScoreBadge({ score }: { score: number | null }) {
  if (score === null) return <span className="text-muted-foreground text-sm">—</span>;
  const s = Math.round(score);
  const color = s >= 80 ? "bg-green-100 text-green-800" : s >= 60 ? "bg-yellow-100 text-yellow-800" : s >= 40 ? "bg-orange-100 text-orange-800" : "bg-red-100 text-red-800";
  return <Badge className={`${color} border-0`}>{s}点</Badge>;
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; className: string }> = {
    completed: { label: "完了", className: "bg-green-100 text-green-800 border-0" },
    running: { label: "実行中", className: "bg-blue-100 text-blue-800 border-0" },
    pending: { label: "待機中", className: "bg-gray-100 text-gray-800 border-0" },
    failed: { label: "失敗", className: "bg-red-100 text-red-800 border-0" },
  };
  const info = map[status] ?? { label: status, className: "" };
  return <Badge className={info.className}>{info.label}</Badge>;
}

export default function AioAudits() {
  const { isPaid } = usePlan();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedAuditId, setSelectedAuditId] = useState<string | null>(null);
  const [runningProductId, setRunningProductId] = useState<string | null>(null);

  const { data: audits, isLoading } = useQuery<Audit[]>({
    queryKey: ["/api/admin/aio/products/audits"],
    enabled: isPaid,
  });

  const { data: auditDetail, isLoading: isDetailLoading } = useQuery<AuditDetail>({
    queryKey: ["/api/admin/aio/products/audits", selectedAuditId],
    queryFn: () => fetch(`/api/admin/aio/products/audits/${selectedAuditId}`).then((r) => r.json()),
    enabled: !!selectedAuditId,
  });

  const { data: products } = useQuery<any[]>({
    queryKey: ["/api/products"],
    enabled: isPaid,
  });

  const runAuditMutation = useMutation({
    mutationFn: (productId: string) => apiRequest("POST", `/api/admin/aio/products/${productId}/audit`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/aio/products/audits"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/aio/dashboard"] });
      toast({ title: "診断完了", description: "商品診断を実行しました" });
      setRunningProductId(null);
    },
    onError: (err: any) => {
      toast({ title: "診断失敗", description: err.message, variant: "destructive" });
      setRunningProductId(null);
    },
  });

  if (!isPaid) {
    return (
      <div className="p-6">
        <div className="flex items-center gap-2 mb-6">
          <Link href="/aio"><Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4 mr-1" />AIOダッシュボード</Button></Link>
        </div>
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-8 text-center">
            <ClipboardCheck className="h-12 w-12 text-primary mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">商品データ整備チェック</h2>
            <p className="text-muted-foreground mb-4">Standardプラン以上でご利用いただけます</p>
            <Link href="/settings?tab=plan"><Button data-testid="button-upgrade-audits">プランをアップグレード</Button></Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/aio"><Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4 mr-1" />戻る</Button></Link>
          <div>
            <h1 className="text-xl font-semibold flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5" /> 商品データ整備チェック
            </h1>
            <p className="text-sm text-muted-foreground">商品情報の不足・欠損を診断します</p>
          </div>
        </div>
      </div>

      {/* 商品を選んで診断実行 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">診断を実行する</CardTitle>
          <CardDescription>商品を選択して診断を実行してください</CardDescription>
        </CardHeader>
        <CardContent>
          {products && products.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {products.slice(0, 20).map((p) => (
                <Button
                  key={p.id}
                  variant="outline"
                  size="sm"
                  disabled={runAuditMutation.isPending && runningProductId === p.id}
                  onClick={() => {
                    setRunningProductId(p.id);
                    runAuditMutation.mutate(p.id);
                  }}
                  data-testid={`button-run-audit-${p.id}`}
                >
                  {runAuditMutation.isPending && runningProductId === p.id ? (
                    <RefreshCw className="h-3 w-3 mr-1 animate-spin" />
                  ) : (
                    <Play className="h-3 w-3 mr-1" />
                  )}
                  {p.name}
                </Button>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-3 py-2">
              <p className="text-sm text-muted-foreground">診断できる商品がありません。</p>
              <Link href="/products">
                <Button variant="outline" size="sm" data-testid="button-go-to-products">
                  商品管理へ移動
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 診断結果一覧 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">診断履歴</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          ) : !audits || audits.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <ClipboardCheck className="h-12 w-12 text-muted-foreground/50 mb-3" />
              <p className="text-sm text-muted-foreground">まだ診断結果がありません</p>
              <p className="text-xs text-muted-foreground mt-1">上のボタンから診断を実行してください</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>商品名</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>ステータス</TableHead>
                  <TableHead>スコア</TableHead>
                  <TableHead>実行日時</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {audits.map((audit) => (
                  <TableRow key={audit.id} data-testid={`row-audit-${audit.id}`}>
                    <TableCell className="font-medium">{audit.productName ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">{audit.productSku ?? "—"}</TableCell>
                    <TableCell><StatusBadge status={audit.status} /></TableCell>
                    <TableCell><ScoreBadge score={audit.overallScore} /></TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {audit.completedAt ? formatDistanceToNow(new Date(audit.completedAt), { locale: ja, addSuffix: true }) : "—"}
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => setSelectedAuditId(audit.id)} data-testid={`button-view-audit-${audit.id}`}>
                        詳細
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* 診断詳細ダイアログ */}
      <Dialog open={!!selectedAuditId} onOpenChange={(o) => !o && setSelectedAuditId(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>診断詳細 — {auditDetail?.product?.name}</DialogTitle>
          </DialogHeader>
          {isDetailLoading ? (
            <div className="space-y-3">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          ) : auditDetail ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <ScoreBadge score={auditDetail.overallScore} />
                <span className="text-sm text-muted-foreground">{auditDetail.summary}</span>
              </div>
              <div className="space-y-2">
                {auditDetail.items?.map((item: any) => (
                  <div key={item.id} className="flex items-start gap-3 p-3 rounded-md bg-muted/40" data-testid={`row-audit-item-${item.id}`}>
                    <div className="mt-0.5 shrink-0">
                      {item.passed
                        ? <CheckCircle className="h-4 w-4 text-green-500" />
                        : item.severity === "critical"
                        ? <XCircle className="h-4 w-4 text-red-500" />
                        : <AlertTriangle className="h-4 w-4 text-yellow-500" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{item.checkLabel}</span>
                        {!item.passed && (
                          <Badge variant="outline" className={`text-xs ${item.severity === "critical" ? "border-red-300 text-red-700" : "border-yellow-300 text-yellow-700"}`}>
                            {item.severity === "critical" ? "重大" : "警告"}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{item.message}</p>
                      {item.recommendation && !item.passed && (
                        <p className="text-xs text-primary mt-1">{item.recommendation}</p>
                      )}
                    </div>
                    <div className="text-sm font-medium shrink-0">{Math.round(item.score)}pt</div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
