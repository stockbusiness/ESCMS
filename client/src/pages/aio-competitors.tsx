import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { BarChart3, ArrowLeft, Plus, Trash2, Pencil, Play } from "lucide-react";
import { Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { usePlan } from "@/hooks/use-plan";
import { formatDistanceToNow } from "date-fns";
import { ja } from "date-fns/locale";

interface CompetitorProduct {
  id: string;
  competitorName: string;
  productName: string;
  productUrl: string | null;
  specs: string | null;
  description: string | null;
  priceInfo: string | null;
  notes: string | null;
  createdAt: string;
}

export default function AioCompetitors() {
  const { isPro } = usePlan();
  const { toast } = useToast();
  const [showDialog, setShowDialog] = useState(false);
  const [editTarget, setEditTarget] = useState<CompetitorProduct | null>(null);
  const [showCompareDialog, setShowCompareDialog] = useState(false);
  const [compareProductId, setCompareProductId] = useState("");
  const [compareCompetitorId, setCompareCompetitorId] = useState("");
  const [compareResult, setCompareResult] = useState<any | null>(null);
  const [form, setForm] = useState({ competitorName: "", productName: "", productUrl: "", specs: "", description: "", faqSnapshot: "", priceInfo: "", notes: "" });

  const { data: competitors, isLoading } = useQuery<CompetitorProduct[]>({
    queryKey: ["/api/admin/aio/competitor-products"],
    enabled: isPro,
  });

  const { data: products } = useQuery<any[]>({
    queryKey: ["/api/products"],
    enabled: isPro,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["/api/admin/aio/competitor-products"] });

  function openCreate() { setEditTarget(null); setForm({ competitorName: "", productName: "", productUrl: "", specs: "", description: "", faqSnapshot: "", priceInfo: "", notes: "" }); setShowDialog(true); }
  function openEdit(c: CompetitorProduct) {
    setEditTarget(c);
    setForm({ competitorName: c.competitorName, productName: c.productName, productUrl: c.productUrl ?? "", specs: c.specs ?? "", description: c.description ?? "", faqSnapshot: "", priceInfo: c.priceInfo ?? "", notes: c.notes ?? "" });
    setShowDialog(true);
  }

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/admin/aio/competitor-products", data),
    onSuccess: () => { invalidate(); toast({ title: "競合商品を登録しました" }); setShowDialog(false); },
    onError: (err: any) => toast({ title: "登録失敗", description: err.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }: any) => apiRequest("PUT", `/api/admin/aio/competitor-products/${id}`, data),
    onSuccess: () => { invalidate(); toast({ title: "更新しました" }); setShowDialog(false); },
    onError: (err: any) => toast({ title: "更新失敗", description: err.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/admin/aio/competitor-products/${id}`, {}),
    onSuccess: () => { invalidate(); toast({ title: "削除しました" }); },
    onError: (err: any) => toast({ title: "削除失敗", description: err.message, variant: "destructive" }),
  });

  const compareMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/admin/aio/competitor-comparisons", data),
    onSuccess: (data: any) => { setCompareResult(data); toast({ title: "比較分析完了" }); },
    onError: (err: any) => toast({ title: "比較分析失敗", description: err.message, variant: "destructive" }),
  });

  function handleSave() {
    if (editTarget) updateMutation.mutate({ id: editTarget.id, ...form });
    else createMutation.mutate(form);
  }

  if (!isPro) {
    return (
      <div className="p-6">
        <Link href="/aio"><Button variant="ghost" size="sm" className="mb-6"><ArrowLeft className="h-4 w-4 mr-1" />戻る</Button></Link>
        <Card className="border-amber-300/50 bg-amber-50/50 dark:bg-amber-950/20">
          <CardContent className="p-8 text-center">
            <BarChart3 className="h-12 w-12 text-amber-600 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">競合比較分析</h2>
            <p className="text-muted-foreground mb-4">Proプランでご利用いただけます</p>
            <Link href="/settings?tab=plan"><Button className="bg-amber-500 hover:bg-amber-600">Proプランにアップグレード</Button></Link>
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
            <h1 className="text-xl font-semibold flex items-center gap-2"><BarChart3 className="h-5 w-5" /> 競合比較分析</h1>
            <p className="text-sm text-muted-foreground">競合商品情報を手動入力して差分分析を実行します（自動クローリングは非対応）</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => { setCompareResult(null); setShowCompareDialog(true); }} data-testid="button-run-compare">
            <Play className="h-4 w-4 mr-1" />比較分析実行
          </Button>
          <Button size="sm" onClick={openCreate} data-testid="button-add-competitor">
            <Plus className="h-4 w-4 mr-1" />競合商品を追加
          </Button>
        </div>
      </div>

      {/* 競合商品一覧 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">競合商品一覧</CardTitle>
          <CardDescription>商品ページのURLや仕様・説明文を手動でコピー貼り付けして登録します</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
          ) : !competitors || competitors.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <BarChart3 className="h-12 w-12 text-muted-foreground/50 mb-3" />
              <p className="text-sm text-muted-foreground">競合商品がありません</p>
              <p className="text-xs text-muted-foreground mt-1">「競合商品を追加」から登録してください</p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {competitors.map((c) => (
                <Card key={c.id} className="relative" data-testid={`card-competitor-${c.id}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <Badge variant="outline" className="text-xs mb-1">{c.competitorName}</Badge>
                        <p className="text-sm font-medium truncate">{c.productName}</p>
                        {c.productUrl && <p className="text-xs text-muted-foreground truncate mt-0.5">{c.productUrl}</p>}
                        {c.priceInfo && <p className="text-xs text-muted-foreground mt-0.5">価格: {c.priceInfo}</p>}
                        <p className="text-xs text-muted-foreground mt-1">{formatDistanceToNow(new Date(c.createdAt), { locale: ja, addSuffix: true })}</p>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(c)} data-testid={`button-edit-competitor-${c.id}`}><Pencil className="h-3.5 w-3.5" /></Button>
                        <Button variant="ghost" size="sm" className="text-destructive" onClick={() => deleteMutation.mutate(c.id)} disabled={deleteMutation.isPending} data-testid={`button-delete-competitor-${c.id}`}><Trash2 className="h-3.5 w-3.5" /></Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 競合商品追加/編集ダイアログ */}
      <Dialog open={showDialog} onOpenChange={(o) => !o && setShowDialog(false)}>
        <DialogContent className="max-w-xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editTarget ? "競合商品を編集" : "競合商品を追加"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>競合名 <span className="text-destructive">*</span></Label>
                <Input value={form.competitorName} onChange={(e) => setForm((f) => ({ ...f, competitorName: e.target.value }))} placeholder="例: 楽天市場・競合A社" className="mt-1" data-testid="input-competitor-name" />
              </div>
              <div>
                <Label>商品名 <span className="text-destructive">*</span></Label>
                <Input value={form.productName} onChange={(e) => setForm((f) => ({ ...f, productName: e.target.value }))} placeholder="競合商品名" className="mt-1" data-testid="input-competitor-product-name" />
              </div>
            </div>
            <div>
              <Label>URL</Label>
              <Input value={form.productUrl} onChange={(e) => setForm((f) => ({ ...f, productUrl: e.target.value }))} placeholder="https://..." className="mt-1" data-testid="input-competitor-url" />
            </div>
            <div>
              <Label>価格情報</Label>
              <Input value={form.priceInfo} onChange={(e) => setForm((f) => ({ ...f, priceInfo: e.target.value }))} placeholder="例: ¥5,980" className="mt-1" data-testid="input-competitor-price" />
            </div>
            <div>
              <Label>仕様（コピー貼り付け）</Label>
              <Textarea value={form.specs} onChange={(e) => setForm((f) => ({ ...f, specs: e.target.value }))} rows={4} placeholder="競合商品の仕様情報をコピーしてください" className="mt-1" data-testid="input-competitor-specs" />
            </div>
            <div>
              <Label>説明文（コピー貼り付け）</Label>
              <Textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={4} placeholder="競合商品の説明文をコピーしてください" className="mt-1" data-testid="input-competitor-description" />
            </div>
            <div>
              <Label>備考</Label>
              <Textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} rows={2} className="mt-1" data-testid="input-competitor-notes" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>キャンセル</Button>
            <Button onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending || !form.competitorName || !form.productName} data-testid="button-save-competitor">
              {editTarget ? "更新" : "登録"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 比較分析実行ダイアログ */}
      <Dialog open={showCompareDialog} onOpenChange={(o) => !o && setShowCompareDialog(false)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>競合比較分析を実行</DialogTitle>
          </DialogHeader>
          {!compareResult ? (
            <div className="space-y-4">
              <div>
                <Label>自社商品を選択</Label>
                <Select value={compareProductId} onValueChange={setCompareProductId}>
                  <SelectTrigger className="mt-1" data-testid="select-compare-product">
                    <SelectValue placeholder="商品を選択" />
                  </SelectTrigger>
                  <SelectContent>
                    {products?.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>比較する競合商品を選択</Label>
                <Select value={compareCompetitorId} onValueChange={setCompareCompetitorId}>
                  <SelectTrigger className="mt-1" data-testid="select-compare-competitor">
                    <SelectValue placeholder="競合商品を選択" />
                  </SelectTrigger>
                  <SelectContent>
                    {competitors?.map((c) => <SelectItem key={c.id} value={c.id}>{c.competitorName} / {c.productName}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <p className="text-xs text-muted-foreground">GPT-4oによる比較分析を実行します。OPENAI_API_KEYが必要です。</p>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowCompareDialog(false)}>キャンセル</Button>
                <Button
                  onClick={() => compareMutation.mutate({ productId: compareProductId, competitorProductId: compareCompetitorId })}
                  disabled={compareMutation.isPending || !compareProductId || !compareCompetitorId}
                  data-testid="button-execute-compare"
                >
                  {compareMutation.isPending ? "分析中..." : "比較分析実行"}
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold mb-2">サマリー</h3>
                <p className="text-sm text-muted-foreground">{compareResult.comparison?.summary}</p>
              </div>
              {compareResult.comparison?.diffItems?.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold mb-2">差分一覧</h3>
                  <div className="space-y-2">
                    {compareResult.comparison.diffItems.map((item: any, i: number) => (
                      <div key={i} className="p-3 bg-muted/40 rounded-md text-sm">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium">{item.field}</span>
                          <Badge variant="outline" className={`text-xs ${item.priority === "high" ? "border-red-300 text-red-700" : ""}`}>{item.priority}</Badge>
                        </div>
                        <p className="text-muted-foreground">{item.gap}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {compareResult.comparison?.reinforceItems?.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold mb-2">補強推奨項目</h3>
                  <div className="space-y-2">
                    {compareResult.comparison.reinforceItems.map((item: any, i: number) => (
                      <div key={i} className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-md text-sm">
                        <span className="font-medium">{item.field}</span>
                        <p className="text-muted-foreground mt-0.5">{item.recommendation}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <Button variant="outline" onClick={() => setCompareResult(null)} className="w-full">再実行する</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
