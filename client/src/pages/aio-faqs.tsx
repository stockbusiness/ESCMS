import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { HelpCircle, Sparkles, CheckCircle, XCircle, Globe, ArrowLeft, Trash2 } from "lucide-react";
import { Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { usePlan } from "@/hooks/use-plan";
import { formatDistanceToNow } from "date-fns";
import { ja } from "date-fns/locale";

interface FaqCandidate {
  id: string;
  productId: string;
  productName: string | null;
  question: string;
  answer: string;
  approvalStatus: string;
  publishStatus: string;
  approvedAt: string | null;
  publishedAt: string | null;
  sortOrder: number;
  createdAt: string;
}

function StatusBadge({ status, publish }: { status: string; publish: string }) {
  if (publish === "published") return <Badge className="bg-green-100 text-green-800 border-0">公開中</Badge>;
  if (status === "approved") return <Badge className="bg-blue-100 text-blue-800 border-0">承認済み</Badge>;
  if (status === "rejected") return <Badge className="bg-red-100 text-red-800 border-0">差し戻し</Badge>;
  return <Badge variant="outline">承認待ち</Badge>;
}

export default function AioFaqs() {
  const { isPaid } = usePlan();
  const { toast } = useToast();
  const qc = queryClient;
  const [filterProductId, setFilterProductId] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [editTarget, setEditTarget] = useState<FaqCandidate | null>(null);
  const [editQ, setEditQ] = useState("");
  const [editA, setEditA] = useState("");
  const [generatingFor, setGeneratingFor] = useState<string | null>(null);

  const { data: faqs, isLoading } = useQuery<FaqCandidate[]>({
    queryKey: ["/api/admin/aio/faqs"],
    enabled: isPaid,
  });

  const { data: products } = useQuery<any[]>({
    queryKey: ["/api/products"],
    enabled: isPaid,
  });

  const filtered = faqs?.filter((f) => {
    if (filterProductId !== "all" && f.productId !== filterProductId) return false;
    if (filterStatus === "pending" && f.approvalStatus !== "pending") return false;
    if (filterStatus === "approved" && f.approvalStatus !== "approved") return false;
    if (filterStatus === "published" && f.publishStatus !== "published") return false;
    return true;
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["/api/admin/aio/faqs"] });

  const generateMutation = useMutation({
    mutationFn: (productId: string) => apiRequest("POST", `/api/admin/aio/products/${productId}/faqs/generate`, {}),
    onSuccess: (_, productId) => { invalidate(); toast({ title: "FAQ生成完了" }); setGeneratingFor(null); },
    onError: (err: any) => { toast({ title: "FAQ生成失敗", description: err.message, variant: "destructive" }); setGeneratingFor(null); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, question, answer }: { id: string; question: string; answer: string }) =>
      apiRequest("PUT", `/api/admin/aio/faqs/${id}`, { question, answer }),
    onSuccess: () => { invalidate(); toast({ title: "FAQ更新完了" }); setEditTarget(null); },
    onError: (err: any) => toast({ title: "更新失敗", description: err.message, variant: "destructive" }),
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => apiRequest("POST", `/api/admin/aio/faqs/${id}/approve`, {}),
    onSuccess: () => { invalidate(); toast({ title: "FAQ承認完了" }); },
    onError: (err: any) => toast({ title: "承認失敗", description: err.message, variant: "destructive" }),
  });

  const rejectMutation = useMutation({
    mutationFn: (id: string) => apiRequest("POST", `/api/admin/aio/faqs/${id}/reject`, {}),
    onSuccess: () => { invalidate(); toast({ title: "差し戻し完了" }); },
    onError: (err: any) => toast({ title: "差し戻し失敗", description: err.message, variant: "destructive" }),
  });

  const publishMutation = useMutation({
    mutationFn: (id: string) => apiRequest("POST", `/api/admin/aio/faqs/${id}/publish`, {}),
    onSuccess: () => { invalidate(); toast({ title: "FAQ公開完了" }); },
    onError: (err: any) => toast({ title: "公開失敗", description: err.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/admin/aio/faqs/${id}`, {}),
    onSuccess: () => { invalidate(); toast({ title: "削除完了" }); },
    onError: (err: any) => toast({ title: "削除失敗", description: err.message, variant: "destructive" }),
  });

  if (!isPaid) {
    return (
      <div className="p-6">
        <Link href="/aio"><Button variant="ghost" size="sm" className="mb-6"><ArrowLeft className="h-4 w-4 mr-1" />戻る</Button></Link>
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-8 text-center">
            <HelpCircle className="h-12 w-12 text-primary mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">FAQ自動補完</h2>
            <p className="text-muted-foreground mb-4">Standardプラン以上でご利用いただけます</p>
            <Link href="/settings?tab=plan"><Button>プランをアップグレード</Button></Link>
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
            <h1 className="text-xl font-semibold flex items-center gap-2"><HelpCircle className="h-5 w-5" /> FAQ自動補完</h1>
            <p className="text-sm text-muted-foreground">AI生成したFAQ候補を承認・公開管理します</p>
          </div>
        </div>
      </div>

      {/* FAQ生成ボタン */}
      {products && products.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">FAQ候補を生成する</CardTitle>
            <CardDescription>商品を選択してAIがFAQ候補を生成します</CardDescription>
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
                  data-testid={`button-generate-faq-${p.id}`}
                >
                  <Sparkles className="h-3 w-3 mr-1" />
                  {p.name}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* フィルター */}
      <div className="flex flex-wrap gap-3">
        <Select value={filterProductId} onValueChange={setFilterProductId}>
          <SelectTrigger className="w-48" data-testid="select-faq-product">
            <SelectValue placeholder="商品で絞り込み" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">すべての商品</SelectItem>
            {products?.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-40" data-testid="select-faq-status">
            <SelectValue placeholder="ステータス" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">すべて</SelectItem>
            <SelectItem value="pending">承認待ち</SelectItem>
            <SelectItem value="approved">承認済み</SelectItem>
            <SelectItem value="published">公開中</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2 text-sm text-muted-foreground ml-auto">
          {filtered?.length ?? 0}件
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
          ) : !filtered || filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <HelpCircle className="h-12 w-12 text-muted-foreground/50 mb-3" />
              <p className="text-sm text-muted-foreground">FAQ候補がありません</p>
              <p className="text-xs text-muted-foreground mt-1">商品を選択してFAQを生成してください</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>商品</TableHead>
                  <TableHead>質問</TableHead>
                  <TableHead>ステータス</TableHead>
                  <TableHead>生成日</TableHead>
                  <TableHead>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((faq) => (
                  <TableRow key={faq.id} data-testid={`row-faq-${faq.id}`}>
                    <TableCell className="text-sm text-muted-foreground max-w-[120px] truncate">{faq.productName ?? "—"}</TableCell>
                    <TableCell>
                      <div>
                        <p className="text-sm font-medium">{faq.question}</p>
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{faq.answer}</p>
                      </div>
                    </TableCell>
                    <TableCell><StatusBadge status={faq.approvalStatus} publish={faq.publishStatus} /></TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(faq.createdAt), { locale: ja, addSuffix: true })}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="sm" onClick={() => { setEditTarget(faq); setEditQ(faq.question); setEditA(faq.answer); }} data-testid={`button-edit-faq-${faq.id}`}>
                          編集
                        </Button>
                        {faq.approvalStatus === "pending" && (
                          <>
                            <Button variant="ghost" size="sm" className="text-green-700" onClick={() => approveMutation.mutate(faq.id)} disabled={approveMutation.isPending} data-testid={`button-approve-faq-${faq.id}`}>
                              <CheckCircle className="h-3.5 w-3.5 mr-1" />承認
                            </Button>
                            <Button variant="ghost" size="sm" className="text-red-700" onClick={() => rejectMutation.mutate(faq.id)} disabled={rejectMutation.isPending} data-testid={`button-reject-faq-${faq.id}`}>
                              <XCircle className="h-3.5 w-3.5 mr-1" />差し戻し
                            </Button>
                          </>
                        )}
                        {faq.approvalStatus === "approved" && faq.publishStatus !== "published" && (
                          <Button variant="ghost" size="sm" className="text-blue-700" onClick={() => publishMutation.mutate(faq.id)} disabled={publishMutation.isPending} data-testid={`button-publish-faq-${faq.id}`}>
                            <Globe className="h-3.5 w-3.5 mr-1" />公開
                          </Button>
                        )}
                        <Button variant="ghost" size="sm" className="text-destructive" onClick={() => deleteMutation.mutate(faq.id)} disabled={deleteMutation.isPending} data-testid={`button-delete-faq-${faq.id}`}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* 編集ダイアログ */}
      <Dialog open={!!editTarget} onOpenChange={(o) => !o && setEditTarget(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>FAQ編集</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>質問</Label>
              <Input value={editQ} onChange={(e) => setEditQ(e.target.value)} className="mt-1" data-testid="input-faq-question" />
            </div>
            <div>
              <Label>回答</Label>
              <Textarea value={editA} onChange={(e) => setEditA(e.target.value)} rows={5} className="mt-1" data-testid="input-faq-answer" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditTarget(null)}>キャンセル</Button>
            <Button
              onClick={() => editTarget && updateMutation.mutate({ id: editTarget.id, question: editQ, answer: editA })}
              disabled={updateMutation.isPending}
              data-testid="button-save-faq"
            >
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
