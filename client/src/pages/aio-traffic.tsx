import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TrendingUp, ArrowLeft, Plus, Pencil, Trash2 } from "lucide-react";
import { Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { usePlan } from "@/hooks/use-plan";

interface TrafficSummary {
  sourceName: string;
  sessions: number;
  conversions: number;
  revenue: number;
}

interface ReferrerRule {
  id: string;
  sourceName: string;
  matchType: string;
  matchValue: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
}

const MATCH_TYPE_LABELS: Record<string, string> = {
  contains: "含む",
  prefix: "前方一致",
  suffix: "後方一致",
  exact: "完全一致",
  regex: "正規表現",
};

export default function AioTraffic() {
  const { isPro } = usePlan();
  const { toast } = useToast();
  const [days, setDays] = useState(30);
  const [showRuleDialog, setShowRuleDialog] = useState(false);
  const [editRule, setEditRule] = useState<ReferrerRule | null>(null);
  const [form, setForm] = useState({ sourceName: "", matchType: "contains", matchValue: "", sortOrder: 0, isActive: true });

  const { data: summary, isLoading: isSummaryLoading } = useQuery<{ traffic: TrafficSummary[]; days: number }>({
    queryKey: ["/api/admin/aio/traffic/summary", days],
    queryFn: () => fetch(`/api/admin/aio/traffic/summary?days=${days}`).then((r) => r.json()),
    enabled: isPro,
  });

  const { data: rules, isLoading: isRulesLoading } = useQuery<ReferrerRule[]>({
    queryKey: ["/api/admin/aio/referrer-rules"],
    enabled: isPro,
  });

  const invalidateRules = () => queryClient.invalidateQueries({ queryKey: ["/api/admin/aio/referrer-rules"] });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/admin/aio/referrer-rules", data),
    onSuccess: () => { invalidateRules(); toast({ title: "ルールを追加しました" }); resetDialog(); },
    onError: (err: any) => toast({ title: "追加失敗", description: err.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }: any) => apiRequest("PUT", `/api/admin/aio/referrer-rules/${id}`, data),
    onSuccess: () => { invalidateRules(); toast({ title: "ルールを更新しました" }); resetDialog(); },
    onError: (err: any) => toast({ title: "更新失敗", description: err.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiRequest("DELETE", `/api/admin/aio/referrer-rules/${id}`, {}),
    onSuccess: () => { invalidateRules(); toast({ title: "ルールを削除しました" }); },
    onError: (err: any) => toast({ title: "削除失敗", description: err.message, variant: "destructive" }),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      apiRequest("PUT", `/api/admin/aio/referrer-rules/${id}`, { isActive }),
    onSuccess: () => invalidateRules(),
    onError: (err: any) => toast({ title: "更新失敗", description: err.message, variant: "destructive" }),
  });

  function openCreate() {
    setEditRule(null);
    setForm({ sourceName: "", matchType: "contains", matchValue: "", sortOrder: (rules?.length ?? 0) * 10, isActive: true });
    setShowRuleDialog(true);
  }

  function openEdit(rule: ReferrerRule) {
    setEditRule(rule);
    setForm({ sourceName: rule.sourceName, matchType: rule.matchType, matchValue: rule.matchValue, sortOrder: rule.sortOrder, isActive: rule.isActive });
    setShowRuleDialog(true);
  }

  function resetDialog() { setShowRuleDialog(false); setEditRule(null); }

  function handleSave() {
    if (editRule) updateMutation.mutate({ id: editRule.id, ...form });
    else createMutation.mutate(form);
  }

  if (!isPro) {
    return (
      <div className="p-6">
        <Link href="/aio"><Button variant="ghost" size="sm" className="mb-6"><ArrowLeft className="h-4 w-4 mr-1" />戻る</Button></Link>
        <Card className="border-amber-300/50 bg-amber-50/50 dark:bg-amber-950/20">
          <CardContent className="p-8 text-center">
            <TrendingUp className="h-12 w-12 text-amber-600 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">AI流入計測</h2>
            <p className="text-muted-foreground mb-4">Proプランでご利用いただけます</p>
            <Link href="/settings?tab=plan"><Button className="bg-amber-500 hover:bg-amber-600">Proプランにアップグレード</Button></Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalSessions = summary?.traffic.reduce((s, t) => s + Number(t.sessions), 0) ?? 0;
  const totalConversions = summary?.traffic.reduce((s, t) => s + Number(t.conversions), 0) ?? 0;
  const totalRevenue = summary?.traffic.reduce((s, t) => s + Number(t.revenue), 0) ?? 0;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/aio"><Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4 mr-1" />戻る</Button></Link>
        <div>
          <h1 className="text-xl font-semibold flex items-center gap-2"><TrendingUp className="h-5 w-5" /> AI流入計測</h1>
          <p className="text-sm text-muted-foreground">AI経由のアクセス・コンバージョン・売上寄与を計測します</p>
        </div>
      </div>

      {/* 期間選択 */}
      <div className="flex gap-2">
        {[7, 14, 30, 90].map((d) => (
          <Button key={d} variant={days === d ? "default" : "outline"} size="sm" onClick={() => setDays(d)} data-testid={`button-traffic-days-${d}`}>
            {d}日
          </Button>
        ))}
      </div>

      {/* サマリーカード */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">AI流入セッション数</CardTitle></CardHeader>
          <CardContent>
            {isSummaryLoading ? <Skeleton className="h-8 w-24" /> : (
              <div className="text-2xl font-bold">{totalSessions.toLocaleString()}</div>
            )}
            <p className="text-xs text-muted-foreground">過去{days}日合計</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">コンバージョン数</CardTitle></CardHeader>
          <CardContent>
            {isSummaryLoading ? <Skeleton className="h-8 w-24" /> : (
              <div className="text-2xl font-bold">{totalConversions.toLocaleString()}</div>
            )}
            <p className="text-xs text-muted-foreground">CVR: {totalSessions > 0 ? ((totalConversions / totalSessions) * 100).toFixed(1) : 0}%</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">売上寄与</CardTitle></CardHeader>
          <CardContent>
            {isSummaryLoading ? <Skeleton className="h-8 w-24" /> : (
              <div className="text-2xl font-bold">¥{totalRevenue.toLocaleString()}</div>
            )}
            <p className="text-xs text-muted-foreground">AI流入起因の売上</p>
          </CardContent>
        </Card>
      </div>

      {/* 流入元別内訳 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">AI流入元別集計</CardTitle>
          <CardDescription>判定ルールに基づきAI経由のアクセスを分類しています</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isSummaryLoading ? (
            <div className="p-6 space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          ) : !summary?.traffic || summary.traffic.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <TrendingUp className="h-12 w-12 text-muted-foreground/50 mb-3" />
              <p className="text-sm text-muted-foreground">AI流入データがありません</p>
              <p className="text-xs text-muted-foreground mt-1">アクセスログの取り込みと判定ルールの設定が必要です</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>流入元</TableHead>
                  <TableHead className="text-right">セッション数</TableHead>
                  <TableHead className="text-right">CV数</TableHead>
                  <TableHead className="text-right">CVR</TableHead>
                  <TableHead className="text-right">売上寄与</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary.traffic.map((t) => (
                  <TableRow key={t.sourceName} data-testid={`row-traffic-${t.sourceName}`}>
                    <TableCell><Badge variant="outline">{t.sourceName}</Badge></TableCell>
                    <TableCell className="text-right">{Number(t.sessions).toLocaleString()}</TableCell>
                    <TableCell className="text-right">{Number(t.conversions).toLocaleString()}</TableCell>
                    <TableCell className="text-right">
                      {t.sessions > 0 ? ((Number(t.conversions) / Number(t.sessions)) * 100).toFixed(1) : 0}%
                    </TableCell>
                    <TableCell className="text-right">¥{Number(t.revenue).toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* AI流入判定ルール管理 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">AI流入判定ルール管理</CardTitle>
              <CardDescription>sort_order昇順で評価し、最初に一致したルールのみ採用します</CardDescription>
            </div>
            <Button size="sm" onClick={openCreate} data-testid="button-add-referrer-rule">
              <Plus className="h-4 w-4 mr-1" />ルール追加
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isRulesLoading ? (
            <div className="p-6 space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          ) : !rules || rules.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <p className="text-sm text-muted-foreground">判定ルールがありません</p>
              <p className="text-xs text-muted-foreground mt-1">「ルール追加」からChatGPT等のリファラルールを登録してください</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">順序</TableHead>
                  <TableHead>流入元名</TableHead>
                  <TableHead>判定方式</TableHead>
                  <TableHead>判定値</TableHead>
                  <TableHead>有効</TableHead>
                  <TableHead>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rules.map((rule) => (
                  <TableRow key={rule.id} data-testid={`row-referrer-rule-${rule.id}`}>
                    <TableCell className="text-sm text-muted-foreground">{rule.sortOrder}</TableCell>
                    <TableCell className="font-medium">{rule.sourceName}</TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{MATCH_TYPE_LABELS[rule.matchType] ?? rule.matchType}</Badge></TableCell>
                    <TableCell className="text-sm font-mono">{rule.matchValue}</TableCell>
                    <TableCell>
                      <Switch
                        checked={rule.isActive}
                        onCheckedChange={(v) => toggleMutation.mutate({ id: rule.id, isActive: v })}
                        data-testid={`switch-referrer-rule-${rule.id}`}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(rule)} data-testid={`button-edit-referrer-rule-${rule.id}`}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="sm" className="text-destructive" onClick={() => deleteMutation.mutate(rule.id)} disabled={deleteMutation.isPending} data-testid={`button-delete-referrer-rule-${rule.id}`}>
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

      {/* ルール追加/編集ダイアログ */}
      <Dialog open={showRuleDialog} onOpenChange={(o) => !o && resetDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editRule ? "ルールを編集" : "ルールを追加"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>流入元名 <span className="text-destructive">*</span></Label>
              <Input value={form.sourceName} onChange={(e) => setForm((f) => ({ ...f, sourceName: e.target.value }))} placeholder="例: ChatGPT, Perplexity" className="mt-1" data-testid="input-rule-source-name" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>判定方式 <span className="text-destructive">*</span></Label>
                <Select value={form.matchType} onValueChange={(v) => setForm((f) => ({ ...f, matchType: v }))}>
                  <SelectTrigger className="mt-1" data-testid="select-rule-match-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(MATCH_TYPE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>順序 (sort_order)</Label>
                <Input type="number" value={form.sortOrder} onChange={(e) => setForm((f) => ({ ...f, sortOrder: parseInt(e.target.value) || 0 }))} className="mt-1" data-testid="input-rule-sort-order" />
              </div>
            </div>
            <div>
              <Label>判定値 <span className="text-destructive">*</span></Label>
              <Input value={form.matchValue} onChange={(e) => setForm((f) => ({ ...f, matchValue: e.target.value }))} placeholder="例: chat.openai.com" className="mt-1" data-testid="input-rule-match-value" />
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={form.isActive} onCheckedChange={(v) => setForm((f) => ({ ...f, isActive: v }))} data-testid="switch-rule-active" />
              <Label>有効</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={resetDialog}>キャンセル</Button>
            <Button onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending || !form.sourceName || !form.matchValue} data-testid="button-save-referrer-rule">
              {editRule ? "更新" : "追加"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
