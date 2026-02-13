import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUserRole } from "@/hooks/use-user-role";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Merge,
  Users,
  Search,
  Mail,
  Phone,
  MapPin,
  Plus,
  Trash2,
  RefreshCw,
  ExternalLink,
  ArrowRight,
  AlertTriangle,
  CheckCircle,
  History,
  ShoppingCart,
  Eye,
} from "lucide-react";
import { ManualHelpButton } from "@/components/manual-help-button";
import { formatCurrency, formatShortDate } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Customer, CustomerIdentifier, PlatformType } from "@shared/schema";

interface DuplicateGroup {
  customer: Customer;
  duplicates: Customer[];
}

interface MergedGroup {
  target: Customer;
  sources: Customer[];
}

const identifierTypeLabels: Record<string, string> = {
  email: "メール",
  phone: "電話番号",
  external_id: "外部ID",
  address: "住所",
  name: "名前",
};

const platformLabels: Record<string, string> = {
  amazon_jp: "Amazon JP",
  amazon_us: "Amazon US",
  shopify: "Shopify",
  wix: "WIX",
  rakuten: "楽天",
  yahoo_shopping: "Yahoo!ショッピング",
  base: "BASE",
  color_me: "カラーミー",
  qoo10: "Qoo10",
  ebay: "eBay",
  etsy: "Etsy",
  makeshop: "MakeShop",
  au_pay: "au PAY",
  mercari_shops: "メルカリShops",
  stores_jp: "STORES",
  futureshop: "futureshop",
};

export default function CustomerMerge() {
  const [selectedGroup, setSelectedGroup] = useState<DuplicateGroup | null>(null);
  const [confirmMerge, setConfirmMerge] = useState<{ targetId: string; sourceId: string; targetName: string; sourceName: string } | null>(null);
  const [identifierCustomerId, setIdentifierCustomerId] = useState<string | null>(null);
  const [identifierCustomerName, setIdentifierCustomerName] = useState<string>("");
  const [addIdentifierOpen, setAddIdentifierOpen] = useState(false);
  const [newIdentifier, setNewIdentifier] = useState({ identifierType: "email" as string, identifierValue: "", platform: "" });
  const { toast } = useToast();
  const { isOrgAdmin } = useUserRole();

  const { data: duplicates, isLoading: duplicatesLoading, refetch: refetchDuplicates } = useQuery<DuplicateGroup[]>({
    queryKey: ["/api/customers/duplicates/candidates"],
  });

  const { data: mergedHistory, isLoading: mergedLoading } = useQuery<MergedGroup[]>({
    queryKey: ["/api/customers/merged-history"],
  });

  const { data: identifiers, isLoading: identifiersLoading } = useQuery<CustomerIdentifier[]>({
    queryKey: [`/api/customers/${identifierCustomerId}/identifiers`],
    enabled: !!identifierCustomerId,
  });

  const mergeMutation = useMutation({
    mutationFn: async (data: { targetId: string; sourceId: string }) => {
      await apiRequest("POST", "/api/customers/merge", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/customers/duplicates/candidates"] });
      queryClient.invalidateQueries({ queryKey: ["/api/customers/merged-history"] });
      setConfirmMerge(null);
      setSelectedGroup(null);
      toast({ title: "統合完了", description: "顧客情報を統合しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "顧客統合に失敗しました", variant: "destructive" });
    },
  });

  const backfillMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/customers/backfill");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/customers/duplicates/candidates"] });
      toast({ title: "一括紐付け完了", description: "既存注文の顧客紐付けが完了しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "顧客紐付けに失敗しました", variant: "destructive" });
    },
  });

  const addIdentifierMutation = useMutation({
    mutationFn: async (data: { customerId: string; identifierType: string; identifierValue: string; platform?: string }) => {
      await apiRequest("POST", `/api/customers/${data.customerId}/identifiers`, {
        customerId: data.customerId,
        identifierType: data.identifierType,
        identifierValue: data.identifierValue,
        platform: data.platform || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/customers/${identifierCustomerId}/identifiers`] });
      setAddIdentifierOpen(false);
      setNewIdentifier({ identifierType: "email", identifierValue: "", platform: "" });
      toast({ title: "追加完了", description: "識別子を追加しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "識別子の追加に失敗しました", variant: "destructive" });
    },
  });

  const deleteIdentifierMutation = useMutation({
    mutationFn: async (identifierId: string) => {
      await apiRequest("DELETE", `/api/customer-identifiers/${identifierId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/customers/${identifierCustomerId}/identifiers`] });
      toast({ title: "削除完了", description: "識別子を削除しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "識別子の削除に失敗しました", variant: "destructive" });
    },
  });

  const totalDuplicateGroups = duplicates?.length ?? 0;
  const totalDuplicateRecords = duplicates?.reduce((sum, g) => sum + g.duplicates.length, 0) ?? 0;
  const totalMergedGroups = mergedHistory?.length ?? 0;
  const totalMergedSources = mergedHistory?.reduce((sum, g) => sum + g.sources.length, 0) ?? 0;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 flex-wrap">
          <Merge className="h-6 w-6 text-muted-foreground" />
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">
            名寄せ管理
          </h1>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            onClick={() => backfillMutation.mutate()}
            disabled={backfillMutation.isPending}
            data-testid="button-backfill"
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${backfillMutation.isPending ? "animate-spin" : ""}`} />
            一括紐付け
          </Button>
          <Button
            variant="outline"
            onClick={() => refetchDuplicates()}
            data-testid="button-refresh-duplicates"
          >
            <Search className="mr-2 h-4 w-4" />
            重複再検索
          </Button>
          <ManualHelpButton sectionId="customers" />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card data-testid="stat-duplicate-groups">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">重複グループ数</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalDuplicateGroups}</div>
            <p className="text-xs text-muted-foreground mt-1">名寄せが必要な可能性</p>
          </CardContent>
        </Card>
        <Card data-testid="stat-duplicate-records">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">重複レコード数</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalDuplicateRecords}</div>
            <p className="text-xs text-muted-foreground mt-1">統合候補の顧客数</p>
          </CardContent>
        </Card>
        <Card data-testid="stat-merged-count">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">名寄せ済み</CardTitle>
            <History className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalMergedSources}</div>
            <p className="text-xs text-muted-foreground mt-1">{totalMergedGroups}件の顧客に統合</p>
          </CardContent>
        </Card>
        <Card data-testid="stat-merge-status">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ステータス</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {totalDuplicateGroups === 0 ? (
                <span className="text-green-600 dark:text-green-400">完了</span>
              ) : (
                <span className="text-amber-600 dark:text-amber-400">要確認</span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {totalDuplicateGroups === 0 ? "重複なし" : "確認が必要です"}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
          <CardTitle className="text-base flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            名寄せ候補一覧
          </CardTitle>
          <Badge variant="secondary" data-testid="badge-duplicate-count">
            {totalDuplicateGroups}グループ
          </Badge>
        </CardHeader>
        <CardContent>
          {duplicatesLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-24 w-full" />
              ))}
            </div>
          ) : !duplicates || duplicates.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <CheckCircle className="h-16 w-16 text-green-500/30 mb-4" />
              <h3 className="text-lg font-medium" data-testid="text-no-duplicates">
                重複の可能性がある顧客は見つかりませんでした
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                すべての顧客データが適切に管理されています
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {duplicates.map((group, gi) => (
                <div
                  key={gi}
                  className="border rounded-md p-4 space-y-3"
                  data-testid={`card-duplicate-group-${gi}`}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="secondary">グループ {gi + 1}</Badge>
                      <span className="font-medium" data-testid={`text-group-name-${gi}`}>
                        {group.customer.canonicalName}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setIdentifierCustomerId(group.customer.id);
                          setIdentifierCustomerName(group.customer.canonicalName);
                        }}
                        data-testid={`button-identifiers-${gi}`}
                      >
                        識別子管理
                      </Button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>顧客名</TableHead>
                          <TableHead>メール</TableHead>
                          <TableHead>電話番号</TableHead>
                          <TableHead className="text-right">注文数</TableHead>
                          <TableHead className="text-right">累計金額</TableHead>
                          <TableHead>操作</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow data-testid={`row-primary-${group.customer.id}`}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Badge variant="default">メイン</Badge>
                              <Link href={`/customers/${group.customer.id}`}>
                                <span className="font-medium hover:underline" data-testid={`text-primary-name-${gi}`}>
                                  {group.customer.canonicalName}
                                </span>
                              </Link>
                            </div>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {group.customer.email ? (
                              <span className="flex items-center gap-1">
                                <Mail className="h-3 w-3" />
                                {group.customer.email}
                              </span>
                            ) : "-"}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {group.customer.phone ? (
                              <span className="flex items-center gap-1">
                                <Phone className="h-3 w-3" />
                                {group.customer.phone}
                              </span>
                            ) : "-"}
                          </TableCell>
                          <TableCell className="text-right">{group.customer.totalOrders}</TableCell>
                          <TableCell className="text-right font-mono">{formatCurrency(group.customer.totalSpent)}</TableCell>
                          <TableCell>
                            <Link href={`/customers/${group.customer.id}`}>
                              <Button variant="ghost" size="icon" data-testid={`button-view-primary-${gi}`}>
                                <ExternalLink className="h-4 w-4" />
                              </Button>
                            </Link>
                          </TableCell>
                        </TableRow>
                        {group.duplicates.map((dup, di) => (
                          <TableRow key={dup.id} data-testid={`row-duplicate-${dup.id}`}>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Badge variant="secondary">重複</Badge>
                                <Link href={`/customers/${dup.id}`}>
                                  <span className="font-medium hover:underline" data-testid={`text-dup-name-${dup.id}`}>
                                    {dup.canonicalName}
                                  </span>
                                </Link>
                              </div>
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {dup.email ? (
                                <span className="flex items-center gap-1">
                                  <Mail className="h-3 w-3" />
                                  {dup.email}
                                </span>
                              ) : "-"}
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {dup.phone ? (
                                <span className="flex items-center gap-1">
                                  <Phone className="h-3 w-3" />
                                  {dup.phone}
                                </span>
                              ) : "-"}
                            </TableCell>
                            <TableCell className="text-right">{dup.totalOrders}</TableCell>
                            <TableCell className="text-right font-mono">{formatCurrency(dup.totalSpent)}</TableCell>
                            <TableCell>
                              {isOrgAdmin && (
                                <div className="flex items-center gap-1">
                                  <Button
                                    size="sm"
                                    onClick={() =>
                                      setConfirmMerge({
                                        targetId: group.customer.id,
                                        sourceId: dup.id,
                                        targetName: group.customer.canonicalName,
                                        sourceName: dup.canonicalName,
                                      })
                                    }
                                    data-testid={`button-merge-${dup.id}`}
                                  >
                                    <Merge className="mr-1 h-4 w-4" />
                                    統合
                                  </Button>
                                </div>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card data-testid="card-merged-history">
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
          <CardTitle className="text-base flex items-center gap-2">
            <History className="h-4 w-4" />
            名寄せ済み顧客一覧
          </CardTitle>
          <Badge variant="outline" data-testid="badge-merged-count">
            {totalMergedGroups}件
          </Badge>
        </CardHeader>
        <CardContent>
          {mergedLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : !mergedHistory || mergedHistory.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <History className="h-12 w-12 text-muted-foreground/30 mb-3" />
              <h3 className="text-base font-medium" data-testid="text-no-merged">
                名寄せ済みの顧客はまだありません
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                上の名寄せ候補から顧客を統合すると、ここに表示されます
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {mergedHistory.map((group, gi) => (
                <div
                  key={group.target.id}
                  className="border rounded-md p-4 space-y-3"
                  data-testid={`card-merged-group-${group.target.id}`}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="default">統合先</Badge>
                      <Link href={`/customers/${group.target.id}`} data-testid={`link-merged-target-${group.target.id}`}>
                        <span className="font-medium hover:underline cursor-pointer" data-testid={`text-merged-target-name-${group.target.id}`}>
                          {group.target.canonicalName}
                        </span>
                      </Link>
                      {group.target.email && (
                        <span className="text-sm text-muted-foreground flex items-center gap-1">
                          <Mail className="h-3 w-3" />
                          {group.target.email}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm text-muted-foreground flex items-center gap-1">
                        <ShoppingCart className="h-3 w-3" />
                        {group.target.totalOrders}件
                      </span>
                      <span className="text-sm font-mono text-muted-foreground">
                        {formatCurrency(group.target.totalSpent)}
                      </span>
                      <Link href={`/customers/${group.target.id}`} data-testid={`link-view-history-${group.target.id}`}>
                        <Button variant="outline" size="sm" data-testid={`button-view-merged-${group.target.id}`}>
                          <Eye className="mr-1 h-4 w-4" />
                          購入履歴
                        </Button>
                      </Link>
                    </div>
                  </div>

                  <div className="pl-4 border-l-2 border-muted space-y-2">
                    <p className="text-xs text-muted-foreground">統合された顧客（{group.sources.length}件）</p>
                    {group.sources.map((source) => (
                      <div
                        key={source.id}
                        className="flex items-center gap-3 flex-wrap text-sm"
                        data-testid={`row-merged-source-${source.id}`}
                      >
                        <Badge variant="secondary" className="text-xs">統合元</Badge>
                        <span className="text-muted-foreground">{source.canonicalName}</span>
                        {source.email && (
                          <span className="text-muted-foreground flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {source.email}
                          </span>
                        )}
                        {source.updatedAt && (
                          <span className="text-xs text-muted-foreground">
                            統合日: {formatShortDate(source.updatedAt)}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!confirmMerge} onOpenChange={() => setConfirmMerge(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>顧客統合の確認</DialogTitle>
            <DialogDescription>
              以下の顧客を統合します。この操作は取り消せません。
            </DialogDescription>
          </DialogHeader>
          {confirmMerge && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 justify-center flex-wrap" data-testid="section-merge-preview">
                <div className="border rounded-md p-3 text-center min-w-[120px]">
                  <p className="text-xs text-muted-foreground mb-1">統合元（削除される）</p>
                  <p className="font-medium" data-testid="text-merge-source">{confirmMerge.sourceName}</p>
                </div>
                <ArrowRight className="h-5 w-5 text-muted-foreground" />
                <div className="border rounded-md p-3 text-center min-w-[120px]">
                  <p className="text-xs text-muted-foreground mb-1">統合先（残る）</p>
                  <p className="font-medium" data-testid="text-merge-target">{confirmMerge.targetName}</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground text-center">
                統合元の注文履歴・識別子はすべて統合先に移行されます
              </p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmMerge(null)} data-testid="button-cancel-merge">
              キャンセル
            </Button>
            <Button
              onClick={() => {
                if (confirmMerge) {
                  mergeMutation.mutate({ targetId: confirmMerge.targetId, sourceId: confirmMerge.sourceId });
                }
              }}
              disabled={mergeMutation.isPending}
              data-testid="button-confirm-merge"
            >
              {mergeMutation.isPending ? "処理中..." : "統合する"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!identifierCustomerId} onOpenChange={(open) => { if (!open) setIdentifierCustomerId(null); }}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              識別子管理
              <Badge variant="secondary">{identifierCustomerName}</Badge>
            </DialogTitle>
            <DialogDescription>
              この顧客に紐づく識別子（メール、電話番号、外部IDなど）を管理します
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap" data-testid="section-identifiers">
              <p className="text-sm text-muted-foreground">登録済み識別子</p>
              {isOrgAdmin && (
                <Button
                  size="sm"
                  onClick={() => setAddIdentifierOpen(true)}
                  data-testid="button-add-identifier"
                >
                  <Plus className="mr-1 h-4 w-4" />
                  追加
                </Button>
              )}
            </div>
            {identifiersLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : !identifiers || identifiers.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                識別子が登録されていません
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>種類</TableHead>
                    <TableHead>値</TableHead>
                    <TableHead>プラットフォーム</TableHead>
                    <TableHead>信頼度</TableHead>
                    {isOrgAdmin && <TableHead>操作</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {identifiers.map((id) => (
                    <TableRow key={id.id} data-testid={`row-identifier-${id.id}`}>
                      <TableCell>
                        <Badge variant="outline">
                          {identifierTypeLabels[id.identifierType] || id.identifierType}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-sm" data-testid={`text-identifier-value-${id.id}`}>
                        {id.identifierValue}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {id.platform ? (platformLabels[id.platform] || id.platform) : "-"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={Number(id.confidence) >= 0.8 ? "default" : "secondary"}>
                          {(Number(id.confidence) * 100).toFixed(0)}%
                        </Badge>
                      </TableCell>
                      {isOrgAdmin && (
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => deleteIdentifierMutation.mutate(id.id)}
                            disabled={deleteIdentifierMutation.isPending}
                            data-testid={`button-delete-identifier-${id.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={addIdentifierOpen} onOpenChange={setAddIdentifierOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>識別子を追加</DialogTitle>
            <DialogDescription>
              顧客「{identifierCustomerName}」に新しい識別子を追加します
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="identifierType">種類</Label>
              <Select value={newIdentifier.identifierType} onValueChange={(v) => setNewIdentifier({ ...newIdentifier, identifierType: v })}>
                <SelectTrigger data-testid="select-identifier-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="email">メール</SelectItem>
                  <SelectItem value="phone">電話番号</SelectItem>
                  <SelectItem value="external_id">外部ID</SelectItem>
                  <SelectItem value="address">住所</SelectItem>
                  <SelectItem value="name">名前</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="identifierValue">値</Label>
              <Input
                id="identifierValue"
                value={newIdentifier.identifierValue}
                onChange={(e) => setNewIdentifier({ ...newIdentifier, identifierValue: e.target.value })}
                placeholder={newIdentifier.identifierType === "email" ? "example@example.com" : "値を入力"}
                data-testid="input-identifier-value"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="platform">プラットフォーム（任意）</Label>
              <Select value={newIdentifier.platform} onValueChange={(v) => setNewIdentifier({ ...newIdentifier, platform: v })}>
                <SelectTrigger data-testid="select-identifier-platform">
                  <SelectValue placeholder="すべて" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">指定なし</SelectItem>
                  {Object.entries(platformLabels).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddIdentifierOpen(false)} data-testid="button-cancel-add-identifier">
              キャンセル
            </Button>
            <Button
              onClick={() => {
                if (identifierCustomerId && newIdentifier.identifierValue) {
                  addIdentifierMutation.mutate({
                    customerId: identifierCustomerId,
                    identifierType: newIdentifier.identifierType,
                    identifierValue: newIdentifier.identifierValue,
                    platform: newIdentifier.platform === "none" ? undefined : newIdentifier.platform,
                  });
                }
              }}
              disabled={addIdentifierMutation.isPending || !newIdentifier.identifierValue}
              data-testid="button-submit-identifier"
            >
              {addIdentifierMutation.isPending ? "処理中..." : "追加"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
