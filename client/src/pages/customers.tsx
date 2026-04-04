import { useState, useRef } from "react";
import { useQuery, useMutation, keepPreviousData } from "@tanstack/react-query";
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
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Users, Search, RefreshCw, Copy, TrendingUp, Repeat, GitMerge, AlertTriangle, CheckCircle, ChevronLeft, ChevronRight, Upload, Download, Wand2 } from "lucide-react";
import { ManualHelpButton } from "@/components/manual-help-button";
import { useUserRole } from "@/hooks/use-user-role";
import { formatCurrency, formatShortDate } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Customer } from "@shared/schema";
import { CsvImportDialog } from "@/components/csv-import-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface DuplicateGroup {
  customer: Customer;
  duplicates: Customer[];
}

interface CustomerStats {
  totalCustomers: number;
  averageSpend: number;
  repeatRate: number;
}

interface TrendDataPoint {
  label: string;
  count: number;
}

interface AutoMergePreview {
  totalGroups: number;
  totalDuplicates: number;
  groups: {
    targetName: string;
    targetEmail: string | null;
    targetPhone: string | null;
    targetId: string;
    duplicateCount: number;
    duplicates: {
      id: string;
      name: string;
      email: string | null;
      phone: string | null;
      totalOrders: number;
    }[];
  }[];
}

interface AutoMergeResult {
  success: boolean;
  mergedGroups: number;
  mergedCustomers: number;
  errors: number;
}

type CustomerWithStatus = Customer & { mergeStatus: string; mergedSourceCount: number };

export default function Customers() {
  const [search, setSearch] = useState("");
  const [searchInputValue, setSearchInputValue] = useState("");
  const isComposingRef = useRef(false);
  const [sortValue, setSortValue] = useState("totalOrders-desc");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [duplicatesDialogOpen, setDuplicatesDialogOpen] = useState(false);
  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const [trendPeriod, setTrendPeriod] = useState<"monthly" | "yearly">("monthly");
  const [autoMergeDialogOpen, setAutoMergeDialogOpen] = useState(false);
  const [autoMergeResult, setAutoMergeResult] = useState<AutoMergeResult | null>(null);
  const { toast } = useToast();
  const { isOrgAdmin } = useUserRole();

  const sortBy = sortValue.split("-")[0];
  const sortOrder = sortValue.split("-")[1];

  const buildUrl = () => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (sortBy) params.set("sortBy", sortBy);
    if (sortOrder) params.set("sortOrder", sortOrder);
    if (statusFilter && statusFilter !== "all") params.set("status", statusFilter);
    params.set("page", String(page));
    const qs = params.toString();
    return qs ? `/api/customers?${qs}` : "/api/customers";
  };

  const { data: customersResult, isLoading, isFetching } = useQuery<{ data: CustomerWithStatus[]; total: number; page: number; limit: number }>({
    queryKey: ["/api/customers", search, sortBy, sortOrder, statusFilter, page],
    queryFn: async () => {
      const res = await fetch(buildUrl(), { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch customers");
      return res.json();
    },
    placeholderData: keepPreviousData,
  });

  const customers = customersResult?.data;
  const total = customersResult?.total ?? 0;
  const currentLimit = customersResult?.limit ?? 50;
  const totalPages = Math.max(1, Math.ceil(total / currentLimit));

  const { data: stats } = useQuery<CustomerStats>({
    queryKey: ["/api/customers/stats"],
  });

  const { data: trendData } = useQuery<TrendDataPoint[]>({
    queryKey: ["/api/customers/trend", trendPeriod],
    queryFn: async () => {
      const res = await fetch(`/api/customers/trend?period=${trendPeriod}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch trend");
      return res.json();
    },
  });

  const { data: duplicates, isLoading: duplicatesLoading } = useQuery<DuplicateGroup[]>({
    queryKey: ["/api/customers/duplicates/candidates"],
    enabled: duplicatesDialogOpen,
  });

  const backfillMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/customers/backfill");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      toast({
        title: "紐付け完了",
        description: "既存注文の顧客紐付けが完了しました",
      });
    },
    onError: () => {
      toast({
        title: "エラー",
        description: "顧客紐付けに失敗しました",
        variant: "destructive",
      });
    },
  });

  const mergeMutation = useMutation({
    mutationFn: async (data: { targetId: string; sourceId: string }) => {
      await apiRequest("POST", "/api/customers/merge", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/customers/duplicates/candidates"] });
      toast({
        title: "統合完了",
        description: "顧客情報を統合しました",
      });
    },
    onError: () => {
      toast({
        title: "エラー",
        description: "顧客統合に失敗しました",
        variant: "destructive",
      });
    },
  });

  const { data: autoMergePreview, isLoading: autoMergePreviewLoading } = useQuery<AutoMergePreview>({
    queryKey: ["/api/customers/auto-merge/preview"],
    queryFn: async () => {
      const res = await fetch("/api/customers/auto-merge/preview", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch auto-merge preview");
      return res.json();
    },
    enabled: autoMergeDialogOpen && !autoMergeResult,
  });

  const autoMergeMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/customers/auto-merge");
      return res.json() as Promise<AutoMergeResult>;
    },
    onSuccess: (data) => {
      setAutoMergeResult(data);
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/customers/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/customers/duplicates/candidates"] });
      toast({
        title: "一括マージ完了",
        description: `${data.mergedCustomers}件の重複顧客を統合しました`,
      });
    },
    onError: () => {
      toast({
        title: "エラー",
        description: "自動マージに失敗しました",
        variant: "destructive",
      });
    },
  });

  const statusCounts = customers ? {
    all: total,
    normal: customers.filter(c => c.mergeStatus === "normal").length,
    has_duplicates: customers.filter(c => c.mergeStatus === "has_duplicates").length,
    merge_target: customers.filter(c => c.mergeStatus === "merge_target").length,
  } : { all: 0, normal: 0, has_duplicates: 0, merge_target: 0 };

  if (isLoading) {
    return <CustomersListSkeleton />;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Users className="h-6 w-6 text-muted-foreground" />
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">
            顧客管理
          </h1>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            onClick={() => setCsvImportOpen(true)}
            data-testid="button-csv-import"
          >
            <Upload className="mr-2 h-4 w-4" />
            CSVインポート
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              window.open("/api/export/customers", "_blank");
            }}
            data-testid="button-export-customers"
          >
            <Download className="mr-2 h-4 w-4" />
            CSV出力
          </Button>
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
            onClick={() => { setAutoMergeResult(null); setAutoMergeDialogOpen(true); }}
            data-testid="button-auto-merge"
          >
            <Wand2 className="mr-2 h-4 w-4" />
            重複自動検出・一括マージ
          </Button>
          <Link href="/customers/merge">
            <Button variant="outline" data-testid="button-goto-merge">
              <GitMerge className="mr-2 h-4 w-4" />
              名寄せ管理
            </Button>
          </Link>
          <ManualHelpButton sectionId="customers" />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card data-testid="stat-total-customers">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">総顧客数</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats?.totalCustomers ?? 0}
            </div>
          </CardContent>
        </Card>
        <Card data-testid="stat-average-spend">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">平均顧客単価</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(Math.round(stats?.averageSpend ?? 0))}
            </div>
          </CardContent>
        </Card>
        <Card data-testid="stat-repeat-rate">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">リピート率</CardTitle>
            <Repeat className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {(stats?.repeatRate ?? 0).toFixed(1)}%
            </div>
          </CardContent>
        </Card>
        <Card data-testid="stat-merge-summary">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">名寄せ状態</CardTitle>
            <GitMerge className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 flex-wrap text-sm">
              {statusFilter === "all" && statusCounts.has_duplicates > 0 ? (
                <span className="text-orange-600 dark:text-orange-400 font-medium" data-testid="text-duplicates-count">
                  重複候補 {statusCounts.has_duplicates}件
                </span>
              ) : (
                <span className="text-muted-foreground" data-testid="text-duplicates-count">
                  重複候補 {statusCounts.has_duplicates}件
                </span>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            顧客数推移
          </CardTitle>
          <div className="flex items-center gap-1">
            <Button
              variant={trendPeriod === "monthly" ? "default" : "outline"}
              size="sm"
              onClick={() => setTrendPeriod("monthly")}
              data-testid="button-trend-monthly"
            >
              月別
            </Button>
            <Button
              variant={trendPeriod === "yearly" ? "default" : "outline"}
              size="sm"
              onClick={() => setTrendPeriod("yearly")}
              data-testid="button-trend-yearly"
            >
              年別
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-[250px]" data-testid="chart-customer-trend">
            {trendData && trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11 }}
                    className="text-muted-foreground"
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    className="text-muted-foreground"
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="count"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    name="顧客数"
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                データがありません
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-4 space-y-0 pb-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <CardTitle className="text-base flex items-center gap-2">
              顧客リスト
              {isFetching && !isLoading && (
                <span className="inline-block h-3 w-3 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              )}
            </CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="名前・メール・電話等で検索..."
                  value={searchInputValue}
                  onChange={(e) => {
                    setSearchInputValue(e.target.value);
                    if (!isComposingRef.current) {
                      setSearch(e.target.value);
                      setPage(1);
                    }
                  }}
                  onCompositionStart={() => { isComposingRef.current = true; }}
                  onCompositionEnd={(e) => {
                    isComposingRef.current = false;
                    setSearch(e.currentTarget.value);
                    setPage(1);
                  }}
                  className="pl-9"
                  data-testid="input-search-customers"
                />
              </div>
              <Select value={sortValue} onValueChange={(v) => { setSortValue(v); setPage(1); }}>
                <SelectTrigger className="w-[180px]" data-testid="select-sort">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="totalOrders-desc">注文数が多い順</SelectItem>
                  <SelectItem value="totalOrders-asc">注文数が少ない順</SelectItem>
                  <SelectItem value="totalSpent-desc">購入金額が多い順</SelectItem>
                  <SelectItem value="totalSpent-asc">購入金額が少ない順</SelectItem>
                  <SelectItem value="canonicalName-asc">名前順</SelectItem>
                  <SelectItem value="lastOrderDate-desc">最終注文日が新しい順</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant={statusFilter === "all" ? "default" : "outline"}
              size="sm"
              onClick={() => { setStatusFilter("all"); setPage(1); }}
              data-testid="button-filter-all"
            >
              すべて
            </Button>
            <Button
              variant={statusFilter === "normal" ? "default" : "outline"}
              size="sm"
              onClick={() => { setStatusFilter("normal"); setPage(1); }}
              data-testid="button-filter-normal"
            >
              <CheckCircle className="mr-1 h-3.5 w-3.5" />
              通常
            </Button>
            <Button
              variant={statusFilter === "has_duplicates" ? "default" : "outline"}
              size="sm"
              onClick={() => { setStatusFilter("has_duplicates"); setPage(1); }}
              data-testid="button-filter-duplicates"
            >
              <AlertTriangle className="mr-1 h-3.5 w-3.5" />
              重複候補あり
            </Button>
            <Button
              variant={statusFilter === "merge_target" ? "default" : "outline"}
              size="sm"
              onClick={() => { setStatusFilter("merge_target"); setPage(1); }}
              data-testid="button-filter-merged"
            >
              <GitMerge className="mr-1 h-3.5 w-3.5" />
              名寄せ済み
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {!customers || customers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Users className="h-16 w-16 text-muted-foreground/30 mb-4" />
              <h3 className="text-lg font-medium" data-testid="text-empty-state">
                {statusFilter !== "all" ? "該当する顧客はありません" : "顧客データがありません"}
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                {statusFilter !== "all" ? "フィルターを変更してください" : "注文を同期すると顧客データが自動作成されます"}
              </p>
            </div>
          ) : (
            <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>顧客名</TableHead>
                    <TableHead>ステータス</TableHead>
                    <TableHead>メール</TableHead>
                    <TableHead>電話番号</TableHead>
                    <TableHead className="text-right">注文数</TableHead>
                    <TableHead className="text-right">累計購入金額</TableHead>
                    <TableHead>最終注文日</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {customers.map((customer) => (
                    <TableRow
                      key={customer.id}
                      className="cursor-pointer"
                      data-testid={`row-customer-${customer.id}`}
                    >
                      <TableCell>
                        <Link href={`/customers/${customer.id}`} data-testid={`link-customer-${customer.id}`}>
                          <span className="font-medium hover:underline" data-testid={`text-customer-name-${customer.id}`}>
                            {customer.canonicalName}
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell data-testid={`text-customer-status-${customer.id}`}>
                        <MergeStatusBadge status={customer.mergeStatus} sourceCount={customer.mergedSourceCount} />
                      </TableCell>
                      <TableCell className="text-muted-foreground" data-testid={`text-customer-email-${customer.id}`}>
                        {customer.email || "-"}
                      </TableCell>
                      <TableCell className="text-muted-foreground" data-testid={`text-customer-phone-${customer.id}`}>
                        {customer.phone || "-"}
                      </TableCell>
                      <TableCell className="text-right" data-testid={`text-customer-orders-${customer.id}`}>
                        {customer.totalOrders}
                      </TableCell>
                      <TableCell className="text-right font-mono" data-testid={`text-customer-spent-${customer.id}`}>
                        {formatCurrency(customer.totalSpent)}
                      </TableCell>
                      <TableCell className="text-muted-foreground" data-testid={`text-customer-last-order-${customer.id}`}>
                        {customer.lastOrderDate
                          ? formatShortDate(customer.lastOrderDate)
                          : "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {total > 0 && (
              <div className="flex items-center justify-between gap-4 pt-4">
                <p className="text-sm text-muted-foreground" data-testid="text-pagination-info">
                  {total}件中 {((page - 1) * currentLimit) + 1}〜{Math.min(page * currentLimit, total)}件目
                </p>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)} data-testid="button-prev-page">
                    <ChevronLeft className="mr-1 h-4 w-4" />
                    前のページ
                  </Button>
                  <span className="text-sm">{page} / {totalPages}</span>
                  <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} data-testid="button-next-page">
                    次のページ
                    <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
            </>
          )}
        </CardContent>
      </Card>

      <CsvImportDialog
        open={csvImportOpen}
        onOpenChange={setCsvImportOpen}
        type="customers"
      />

      <Dialog open={autoMergeDialogOpen} onOpenChange={(open) => { setAutoMergeDialogOpen(open); if (!open) setAutoMergeResult(null); }}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle data-testid="text-auto-merge-title">
              {autoMergeResult ? "一括マージ結果" : "重複自動検出・一括マージ"}
            </DialogTitle>
            <DialogDescription>
              {autoMergeResult
                ? "マージ処理が完了しました"
                : "メールアドレスまたは電話番号が一致する顧客を自動的にマージします"}
            </DialogDescription>
          </DialogHeader>

          {autoMergeResult ? (
            <div className="space-y-4" data-testid="auto-merge-result">
              <div className="grid gap-3 sm:grid-cols-3">
                <Card>
                  <CardContent className="pt-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold" data-testid="text-merged-groups">{autoMergeResult.mergedGroups}</p>
                      <p className="text-sm text-muted-foreground">グループ</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold" data-testid="text-merged-customers">{autoMergeResult.mergedCustomers}</p>
                      <p className="text-sm text-muted-foreground">統合された顧客</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold" data-testid="text-merge-errors">{autoMergeResult.errors}</p>
                      <p className="text-sm text-muted-foreground">エラー</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
              <div className="flex justify-end">
                <Button onClick={() => setAutoMergeDialogOpen(false)} data-testid="button-close-result">
                  閉じる
                </Button>
              </div>
            </div>
          ) : autoMergePreviewLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : !autoMergePreview || autoMergePreview.totalGroups === 0 ? (
            <div className="py-8 text-center text-muted-foreground" data-testid="text-no-duplicates">
              重複の可能性がある顧客は見つかりませんでした
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2 flex-wrap text-sm">
                <Badge variant="secondary" data-testid="badge-preview-groups">
                  {autoMergePreview.totalGroups}グループ
                </Badge>
                <Badge variant="secondary" data-testid="badge-preview-duplicates">
                  {autoMergePreview.totalDuplicates}件の重複
                </Badge>
              </div>

              <div className="space-y-3 max-h-[40vh] overflow-y-auto">
                {autoMergePreview.groups.map((group, gi) => (
                  <div key={gi} className="border rounded-md p-3 space-y-2" data-testid={`auto-merge-group-${gi}`}>
                    <p className="text-sm font-medium flex items-center gap-2 flex-wrap">
                      <GitMerge className="h-3.5 w-3.5 text-muted-foreground" />
                      {group.targetName}
                      {group.targetEmail && <span className="text-muted-foreground text-xs">{group.targetEmail}</span>}
                    </p>
                    <div className="pl-5 space-y-1">
                      {group.duplicates.map((dup) => (
                        <div key={dup.id} className="flex items-center gap-2 flex-wrap text-sm text-muted-foreground">
                          <span>{dup.name}</span>
                          {dup.email && <span className="text-xs">{dup.email}</span>}
                          {dup.phone && <span className="text-xs">{dup.phone}</span>}
                          <span className="text-xs">({dup.totalOrders}件)</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-4 pt-2">
                <p className="text-sm text-muted-foreground">
                  {autoMergePreview.totalDuplicates}件の重複顧客を{autoMergePreview.totalGroups}グループに統合します
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setAutoMergeDialogOpen(false)}
                    data-testid="button-cancel-auto-merge"
                  >
                    キャンセル
                  </Button>
                  <Button
                    onClick={() => autoMergeMutation.mutate()}
                    disabled={autoMergeMutation.isPending}
                    data-testid="button-execute-auto-merge"
                  >
                    {autoMergeMutation.isPending ? (
                      <>
                        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                        マージ中...
                      </>
                    ) : (
                      <>
                        <Wand2 className="mr-2 h-4 w-4" />
                        一括マージ実行
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={duplicatesDialogOpen} onOpenChange={setDuplicatesDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>重複顧客の確認</DialogTitle>
            <DialogDescription>
              同一顧客と思われるレコードを統合できます
            </DialogDescription>
          </DialogHeader>
          {duplicatesLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : !duplicates || duplicates.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              重複の可能性がある顧客は見つかりませんでした
            </div>
          ) : (
            <div className="space-y-4">
              {duplicates.map((group, gi) => (
                <div key={gi} className="border rounded-md p-4 space-y-2">
                  <p className="text-sm font-medium">{group.customer.canonicalName}</p>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap text-sm text-muted-foreground">
                      <span>{group.customer.canonicalName}</span>
                      <span>{group.customer.email || ""}</span>
                      <span className="text-xs">({group.customer.totalOrders}件)</span>
                    </div>
                    {group.duplicates.map((dup) => (
                      <div key={dup.id} className="flex items-center justify-between gap-2 flex-wrap text-sm">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span>{dup.canonicalName}</span>
                          <span className="text-muted-foreground">{dup.email || ""}</span>
                          <span className="text-xs text-muted-foreground">({dup.totalOrders}件)</span>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            mergeMutation.mutate({
                              targetId: group.customer.id,
                              sourceId: dup.id,
                            })
                          }
                          disabled={mergeMutation.isPending}
                          data-testid={`button-merge-${dup.id}`}
                        >
                          統合
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function MergeStatusBadge({ status, sourceCount }: { status: string; sourceCount: number }) {
  switch (status) {
    case "merge_target":
      return (
        <Badge variant="default" className="text-xs" data-testid="badge-merge-target">
          <GitMerge className="mr-1 h-3 w-3" />
          統合済 ({sourceCount})
        </Badge>
      );
    case "has_duplicates":
      return (
        <Badge variant="secondary" className="text-xs" data-testid="badge-has-duplicates">
          <AlertTriangle className="mr-1 h-3 w-3" />
          重複候補
        </Badge>
      );
    default:
      return (
        <Badge variant="outline" className="text-xs" data-testid="badge-normal">
          <CheckCircle className="mr-1 h-3 w-3" />
          通常
        </Badge>
      );
  }
}

function CustomersListSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Skeleton className="h-6 w-6" />
        <Skeleton className="h-8 w-32" />
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardHeader className="pb-2">
              <Skeleton className="h-4 w-20" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-24" />
        </CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
