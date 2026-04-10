import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FileText, ArrowLeft, Sparkles, CheckCircle, XCircle, Globe } from "lucide-react";
import { Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { usePlan } from "@/hooks/use-plan";
import { formatDistanceToNow } from "date-fns";
import { ja } from "date-fns/locale";

interface Rewrite {
  id: string;
  productId: string;
  productName: string | null;
  originalDescription: string | null;
  rewrittenDescription: string;
  diffSummary: string | null;
  approvalStatus: string;
  publishStatus: string;
  createdAt: string;
}

interface RewriteDetail extends Rewrite {
  targetUser: string | null;
  usageScene: string | null;
  comparisonPoints: string | null;
  strengths: string | null;
  cautions: string | null;
  additionalInfo: string | null;
}

function StatusBadge({ status, publish }: { status: string; publish: string }) {
  if (publish === "published") return <Badge className="bg-green-100 text-green-800 border-0">公開済み</Badge>;
  if (status === "approved") return <Badge className="bg-blue-100 text-blue-800 border-0">承認済み</Badge>;
  if (status === "rejected") return <Badge className="bg-red-100 text-red-800 border-0">差し戻し</Badge>;
  return <Badge variant="outline">承認待ち</Badge>;
}

export default function AioRewrites() {
  const { isPro } = usePlan();
  const { toast } = useToast();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [generatingFor, setGeneratingFor] = useState<string | null>(null);

  const { data: rewrites, isLoading } = useQuery<Rewrite[]>({
    queryKey: ["/api/admin/aio/description-rewrites"],
    enabled: isPro,
  });

  const { data: products } = useQuery<any[]>({
    queryKey: ["/api/products"],
    enabled: isPro,
  });

  const { data: detail, isLoading: isDetailLoading } = useQuery<RewriteDetail>({
    queryKey: ["/api/admin/aio/description-rewrites", selectedId],
    queryFn: () => fetch(`/api/admin/aio/description-rewrites`).then((r) => r.json()).then((arr) => arr.find((x: any) => x.id === selectedId)),
    enabled: !!selectedId,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["/api/admin/aio/description-rewrites"] });

  const generateMutation = useMutation({
    mutationFn: (productId: string) => apiRequest("POST", `/api/admin/aio/products/${productId}/description-rewrites/generate`, {}),
    onSuccess: () => { invalidate(); toast({ title: "再構成案を生成しました" }); setGeneratingFor(null); },
    onError: (err: any) => { toast({ title: "生成失敗", description: err.message, variant: "destructive" }); setGeneratingFor(null); },
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => apiRequest("POST", `/api/admin/aio/description-rewrites/${id}/approve`, {}),
    onSuccess: () => { invalidate(); toast({ title: "承認しました" }); },
    onError: (err: any) => toast({ title: "承認失敗", description: err.message, variant: "destructive" }),
  });

  const rejectMutation = useMutation({
    mutationFn: (id: string) => apiRequest("POST", `/api/admin/aio/description-rewrites/${id}/reject`, {}),
    onSuccess: () => { invalidate(); toast({ title: "差し戻しました" }); },
    onError: (err: any) => toast({ title: "差し戻し失敗", description: err.message, variant: "destructive" }),
  });

  const publishMutation = useMutation({
    mutationFn: (id: string) => apiRequest("POST", `/api/admin/aio/description-rewrites/${id}/publish`, {}),
    onSuccess: () => { invalidate(); toast({ title: "公開しました（商品説明文を更新しました）" }); },
    onError: (err: any) => toast({ title: "公開失敗", description: err.message, variant: "destructive" }),
  });

  if (!isPro) {
    return (
      <div className="p-6">
        <Link href="/aio"><Button variant="ghost" size="sm" className="mb-6"><ArrowLeft className="h-4 w-4 mr-1" />戻る</Button></Link>
        <Card className="border-amber-300/50 bg-amber-50/50 dark:bg-amber-950/20">
          <CardContent className="p-8 text-center">
            <FileText className="h-12 w-12 text-amber-600 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">商品説明再構成</h2>
            <p className="text-muted-foreground mb-4">Proプランでご利用いただけます</p>
            <Link href="/settings?tab=plan"><Button className="bg-amber-500 hover:bg-amber-600">Proプランにアップグレード</Button></Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/aio"><Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4 mr-1" />戻る</Button></Link>
        <div>
          <h1 className="text-xl font-semibold flex items-center gap-2"><FileText className="h-5 w-5" /> 商品説明再構成</h1>
          <p className="text-sm text-muted-foreground">AIが比較・推薦しやすい構造に商品説明文を再構成します（承認制）</p>
        </div>
      </div>

      {/* 生成ボタン */}
      {products && products.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">再構成案を生成する</CardTitle>
            <CardDescription>GPT-4oが商品説明をAI推薦に最適な構造へ再構成します（OPENAI_API_KEY必要）</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {products.slice(0, 20).map((p) => (
                <Button
                  key={p.id}
                  variant="outline"
                  size="sm"
                  disabled={generateMutation.isPending && generatingFor === p.id}
                  onClick={() => { setGeneratingFor(p.id); generateMutation.mutate(p.id); }}
                  data-testid={`button-generate-rewrite-${p.id}`}
                >
                  <Sparkles className="h-3 w-3 mr-1" />
                  {p.name}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 一覧 */}
      <Card>
        <CardHeader><CardTitle className="text-base">再構成案一覧</CardTitle></CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          ) : !rewrites || rewrites.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <FileText className="h-12 w-12 text-muted-foreground/50 mb-3" />
              <p className="text-sm text-muted-foreground">再構成案がありません</p>
              <p className="text-xs text-muted-foreground mt-1">商品を選択して再構成案を生成してください</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>商品</TableHead>
                  <TableHead>変更サマリー</TableHead>
                  <TableHead>ステータス</TableHead>
                  <TableHead>生成日</TableHead>
                  <TableHead>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rewrites.map((rw) => (
                  <TableRow key={rw.id} data-testid={`row-rewrite-${rw.id}`}>
                    <TableCell className="font-medium text-sm">{rw.productName ?? "—"}</TableCell>
                    <TableCell>
                      <p className="text-sm text-muted-foreground line-clamp-2">{rw.diffSummary ?? "—"}</p>
                    </TableCell>
                    <TableCell><StatusBadge status={rw.approvalStatus} publish={rw.publishStatus} /></TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(rw.createdAt), { locale: ja, addSuffix: true })}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setSelectedId(rw.id)} data-testid={`button-view-rewrite-${rw.id}`}>詳細</Button>
                        {rw.approvalStatus === "pending" && (
                          <>
                            <Button variant="ghost" size="sm" className="text-green-700" onClick={() => approveMutation.mutate(rw.id)} disabled={approveMutation.isPending} data-testid={`button-approve-rewrite-${rw.id}`}>
                              <CheckCircle className="h-3.5 w-3.5 mr-1" />承認
                            </Button>
                            <Button variant="ghost" size="sm" className="text-red-700" onClick={() => rejectMutation.mutate(rw.id)} disabled={rejectMutation.isPending} data-testid={`button-reject-rewrite-${rw.id}`}>
                              <XCircle className="h-3.5 w-3.5 mr-1" />差し戻し
                            </Button>
                          </>
                        )}
                        {rw.approvalStatus === "approved" && rw.publishStatus !== "published" && (
                          <Button variant="ghost" size="sm" className="text-blue-700" onClick={() => publishMutation.mutate(rw.id)} disabled={publishMutation.isPending} data-testid={`button-publish-rewrite-${rw.id}`}>
                            <Globe className="h-3.5 w-3.5 mr-1" />公開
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

      {/* 詳細ダイアログ */}
      <Dialog open={!!selectedId} onOpenChange={(o) => !o && setSelectedId(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>再構成案詳細 — {detail?.productName}</DialogTitle>
          </DialogHeader>
          {isDetailLoading ? (
            <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
          ) : detail ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { label: "対象ユーザー", value: detail.targetUser },
                  { label: "利用シーン", value: detail.usageScene },
                  { label: "比較ポイント", value: detail.comparisonPoints },
                  { label: "商品の強み", value: detail.strengths },
                  { label: "注意点", value: detail.cautions },
                  { label: "補足情報", value: detail.additionalInfo },
                ].map((item) => item.value && (
                  <div key={item.label}>
                    <div className="text-xs font-medium text-muted-foreground mb-1">{item.label}</div>
                    <p className="text-sm">{item.value}</p>
                  </div>
                ))}
              </div>
              <div>
                <div className="text-xs font-medium text-muted-foreground mb-2">再構成後の説明文</div>
                <div className="bg-muted/40 rounded-md p-3 text-sm whitespace-pre-wrap">{detail.rewrittenDescription}</div>
              </div>
              {detail.originalDescription && (
                <div>
                  <div className="text-xs font-medium text-muted-foreground mb-2">元の説明文</div>
                  <div className="bg-muted/20 rounded-md p-3 text-sm text-muted-foreground whitespace-pre-wrap">{detail.originalDescription}</div>
                </div>
              )}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
