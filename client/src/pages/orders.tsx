import { useState, useRef, useEffect } from "react";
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
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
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
import { Eye, Truck, Search, ShoppingCart, RefreshCw, Download, CheckSquare, Filter, ChevronDown, ChevronLeft, ChevronRight, X, Upload, SlidersHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ManualHelpButton } from "@/components/manual-help-button";
import { PlatformBadge, StatusBadge } from "@/components/status-badge";
import { StoreSelector } from "@/components/store-selector";
import { ShipmentDialog } from "@/components/shipment-dialog";
import { BulkShipmentDialog } from "@/components/bulk-shipment-dialog";
import { formatCurrency, formatShortDate } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Order, OrderStatus, PlatformType } from "@shared/schema";
import { CsvImportDialog } from "@/components/csv-import-dialog";

interface OrderFilters {
  platform: string;
  search: string;
  dateFrom: string;
  dateTo: string;
  minAmount: string;
  maxAmount: string;
  status: string;
}

const defaultFilters: OrderFilters = {
  platform: "all",
  search: "",
  dateFrom: "",
  dateTo: "",
  minAmount: "",
  maxAmount: "",
  status: "all",
};

const COLUMN_STORAGE_KEY = "escms_order_columns_v1";

interface ColumnVisibility {
  orderNumber: boolean;
  platform: boolean;
  orderDate: boolean;
  customer: boolean;
  amount: boolean;
  status: boolean;
}

const defaultColumns: ColumnVisibility = {
  orderNumber: true,
  platform: true,
  orderDate: true,
  customer: true,
  amount: true,
  status: true,
};

function loadColumnSettings(): ColumnVisibility {
  try {
    const saved = localStorage.getItem(COLUMN_STORAGE_KEY);
    if (saved) return { ...defaultColumns, ...JSON.parse(saved) };
  } catch {}
  return defaultColumns;
}

export default function Orders() {
  const [filters, setFilters] = useState<OrderFilters>(defaultFilters);
  const [searchInputValue, setSearchInputValue] = useState("");
  const isComposingRef = useRef(false);
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [shipmentDialogOpen, setShipmentDialogOpen] = useState(false);
  const [selectedOrderIds, setSelectedOrderIds] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState<string>("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [bulkShipmentDialogOpen, setBulkShipmentDialogOpen] = useState(false);
  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const [columns, setColumns] = useState<ColumnVisibility>(loadColumnSettings);
  const { toast } = useToast();

  const toggleColumn = (key: keyof ColumnVisibility) => {
    setColumns((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try { localStorage.setItem(COLUMN_STORAGE_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const buildOrdersUrl = () => {
    const params = new URLSearchParams();
    if (filters.platform && filters.platform !== "all") {
      params.set("platform", filters.platform);
    }
    if (filters.search) {
      params.set("search", filters.search);
    }
    if (filters.dateFrom) {
      params.set("dateFrom", filters.dateFrom);
    }
    if (filters.dateTo) {
      params.set("dateTo", filters.dateTo);
    }
    if (filters.minAmount) {
      params.set("minAmount", filters.minAmount);
    }
    if (filters.maxAmount) {
      params.set("maxAmount", filters.maxAmount);
    }
    if (filters.status && filters.status !== "all") {
      params.set("status", filters.status);
    }
    params.set("page", String(page));
    const queryString = params.toString();
    return queryString ? `/api/orders?${queryString}` : "/api/orders";
  };

  const { data: ordersResult, isLoading, isFetching, refetch } = useQuery<{ data: Order[]; total: number; page: number; limit: number }>({
    queryKey: ["/api/orders", filters, page],
    queryFn: async () => {
      const res = await fetch(buildOrdersUrl(), { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch orders");
      return res.json();
    },
    placeholderData: keepPreviousData,
  });

  const orders = ordersResult?.data;
  const total = ordersResult?.total ?? 0;
  const currentLimit = ordersResult?.limit ?? 50;
  const totalPages = Math.max(1, Math.ceil(total / currentLimit));

  const createShipmentMutation = useMutation({
    mutationFn: async ({ orderId, data }: { orderId: string; data: { carrier: string; trackingNumber: string } }) => {
      return apiRequest("POST", `/api/orders/${orderId}/shipment`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      setShipmentDialogOpen(false);
      toast({
        title: "出荷登録完了",
        description: "出荷情報が登録されました",
      });
    },
    onError: () => {
      toast({
        title: "エラー",
        description: "出荷登録に失敗しました",
        variant: "destructive",
      });
    },
  });

  const bulkUpdateMutation = useMutation({
    mutationFn: async ({ orderIds, status }: { orderIds: string[]; status: string }) => {
      return apiRequest("POST", "/api/orders/bulk-status", { orderIds, status });
    },
    onSuccess: (_, { orderIds }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      setSelectedOrderIds(new Set());
      setBulkStatus("");
      toast({
        title: "ステータス更新完了",
        description: `${orderIds.length}件の注文を更新しました`,
      });
    },
    onError: () => {
      toast({
        title: "エラー",
        description: "ステータスの更新に失敗しました",
        variant: "destructive",
      });
    },
  });

  const bulkShipmentMutation = useMutation({
    mutationFn: async ({ orderIds, carrier, trackingNumber }: { orderIds: string[]; carrier: string; trackingNumber: string }) => {
      return apiRequest("POST", "/api/orders/bulk-shipment", { orderIds, carrier, trackingNumber });
    },
    onSuccess: async (res) => {
      const data = await res.json();
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/shipments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      setSelectedOrderIds(new Set());
      setBulkShipmentDialogOpen(false);
      if (data.failCount > 0) {
        toast({
          title: "一括出荷登録完了",
          description: `${data.successCount}件成功、${data.failCount}件失敗`,
          variant: data.successCount > 0 ? "default" : "destructive",
        });
      } else {
        toast({
          title: "一括出荷登録完了",
          description: `${data.successCount}件の出荷を登録しました`,
        });
      }
    },
    onError: () => {
      toast({
        title: "エラー",
        description: "一括出荷登録に失敗しました",
        variant: "destructive",
      });
    },
  });

  const handleShipmentSubmit = (orderId: string, data: { carrier: string; trackingNumber: string }) => {
    createShipmentMutation.mutate({ orderId, data });
  };

  const openShipmentDialog = (order: Order) => {
    setSelectedOrder(order);
    setShipmentDialogOpen(true);
  };

  const filteredOrders = orders ?? [];

  const handleExportCSV = async () => {
    const params = new URLSearchParams();
    if (filters.platform && filters.platform !== "all") {
      params.set("platform", filters.platform);
    }
    if (filters.search) {
      params.set("search", filters.search);
    }
    if (filters.dateFrom) {
      params.set("dateFrom", filters.dateFrom);
    }
    if (filters.dateTo) {
      params.set("dateTo", filters.dateTo);
    }
    if (filters.minAmount) {
      params.set("minAmount", filters.minAmount);
    }
    if (filters.maxAmount) {
      params.set("maxAmount", filters.maxAmount);
    }
    if (filters.status && filters.status !== "all") {
      params.set("status", filters.status);
    }
    const queryString = params.toString();
    const url = queryString ? `/api/export/orders?${queryString}` : "/api/export/orders";
    window.location.href = url;
  };

  const toggleOrderSelection = (orderId: string) => {
    const newSelected = new Set(selectedOrderIds);
    if (newSelected.has(orderId)) {
      newSelected.delete(orderId);
    } else {
      newSelected.add(orderId);
    }
    setSelectedOrderIds(newSelected);
  };

  const toggleAllOrders = () => {
    if (!filteredOrders) return;
    if (selectedOrderIds.size === filteredOrders.length) {
      setSelectedOrderIds(new Set());
    } else {
      setSelectedOrderIds(new Set(filteredOrders.map((o) => o.id)));
    }
  };

  const handleBulkUpdate = () => {
    if (selectedOrderIds.size === 0 || !bulkStatus) return;
    bulkUpdateMutation.mutate({
      orderIds: Array.from(selectedOrderIds),
      status: bulkStatus,
    });
  };

  const updateFilter = (key: keyof OrderFilters, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const clearFilters = () => {
    setFilters(defaultFilters);
    setSearchInputValue("");
    setPage(1);
  };

  const hasActiveFilters = 
    filters.dateFrom || 
    filters.dateTo || 
    filters.minAmount || 
    filters.maxAmount || 
    (filters.status && filters.status !== "all");

  if (isLoading) {
    return <OrdersSkeleton />;
  }

  const allSelected = filteredOrders.length > 0 && selectedOrderIds.size === filteredOrders.length;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">受注一覧</h1>
          <p className="text-muted-foreground">全ECプラットフォームの注文を管理</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setCsvImportOpen(true)}
            data-testid="button-csv-import"
          >
            <Upload className="mr-2 h-4 w-4" />
            CSVインポート
          </Button>
          <Button variant="outline" onClick={handleExportCSV} data-testid="button-csv-export">
            <Download className="mr-2 h-4 w-4" />
            CSV出力
          </Button>
          <Button variant="outline" onClick={() => refetch()} data-testid="button-refresh-orders">
            <RefreshCw className="mr-2 h-4 w-4" />
            更新
          </Button>
          <ManualHelpButton sectionId="orders" />
        </div>
      </div>

      {selectedOrderIds.size > 0 && (
        <Card className="bg-muted/50">
          <CardContent className="py-3">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4" />
                <span className="text-sm font-medium">{selectedOrderIds.size}件選択中</span>
              </div>
              <div className="flex items-center gap-2">
                <Select value={bulkStatus} onValueChange={setBulkStatus}>
                  <SelectTrigger className="w-[160px]" data-testid="select-bulk-status">
                    <SelectValue placeholder="ステータスを選択" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">保留中</SelectItem>
                    <SelectItem value="processing">処理中</SelectItem>
                    <SelectItem value="shipped">発送済み</SelectItem>
                    <SelectItem value="cancelled">キャンセル</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  onClick={handleBulkUpdate}
                  disabled={!bulkStatus || bulkUpdateMutation.isPending}
                  data-testid="button-bulk-update"
                >
                  {bulkUpdateMutation.isPending ? "更新中..." : "一括更新"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setBulkShipmentDialogOpen(true)}
                  data-testid="button-open-bulk-shipment"
                >
                  <Truck className="mr-2 h-4 w-4" />
                  一括出荷登録
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setSelectedOrderIds(new Set())}
                  data-testid="button-clear-selection"
                >
                  選択解除
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4 flex-wrap">
              <StoreSelector value={filters.platform} onValueChange={(v) => updateFilter("platform", v)} />
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="注文番号・顧客名で検索..."
                  value={searchInputValue}
                  onChange={(e) => {
                    setSearchInputValue(e.target.value);
                    if (!isComposingRef.current) {
                      updateFilter("search", e.target.value);
                    }
                  }}
                  onCompositionStart={() => { isComposingRef.current = true; }}
                  onCompositionEnd={(e) => {
                    isComposingRef.current = false;
                    updateFilter("search", e.currentTarget.value);
                  }}
                  className="pl-10 w-[250px]"
                  data-testid="input-search-orders"
                />
              </div>
              <Collapsible open={filtersOpen} onOpenChange={setFiltersOpen}>
                <CollapsibleTrigger asChild>
                  <Button variant="outline" size="sm" data-testid="button-toggle-filters">
                    <Filter className="mr-2 h-4 w-4" />
                    詳細フィルター
                    {hasActiveFilters && (
                      <span className="ml-2 h-2 w-2 rounded-full bg-primary" />
                    )}
                    <ChevronDown className={`ml-2 h-4 w-4 transition-transform ${filtersOpen ? "rotate-180" : ""}`} />
                  </Button>
                </CollapsibleTrigger>
              </Collapsible>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" data-testid="button-column-settings">
                    <SlidersHorizontal className="mr-2 h-4 w-4" />
                    列の表示
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  <DropdownMenuLabel className="text-xs">表示する列</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {([
                    { key: "orderNumber", label: "注文番号" },
                    { key: "platform", label: "EC" },
                    { key: "orderDate", label: "注文日時" },
                    { key: "customer", label: "顧客名" },
                    { key: "amount", label: "金額" },
                    { key: "status", label: "ステータス" },
                  ] as { key: keyof ColumnVisibility; label: string }[]).map(({ key, label }) => (
                    <DropdownMenuCheckboxItem
                      key={key}
                      checked={columns[key]}
                      onCheckedChange={() => toggleColumn(key)}
                      data-testid={`checkbox-col-${key}`}
                    >
                      {label}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              {isFetching && !isLoading && (
                <span className="inline-block h-3 w-3 rounded-full border-2 border-primary border-t-transparent animate-spin" />
              )}
              {total}件の注文
            </p>
          </div>

          <Collapsible open={filtersOpen} onOpenChange={setFiltersOpen}>
            <CollapsibleContent>
              <div className="grid gap-4 pt-4 border-t sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-2">
                  <Label>注文日（開始）</Label>
                  <Input
                    type="date"
                    value={filters.dateFrom}
                    onChange={(e) => updateFilter("dateFrom", e.target.value)}
                    data-testid="input-date-from"
                  />
                </div>
                <div className="space-y-2">
                  <Label>注文日（終了）</Label>
                  <Input
                    type="date"
                    value={filters.dateTo}
                    onChange={(e) => updateFilter("dateTo", e.target.value)}
                    data-testid="input-date-to"
                  />
                </div>
                <div className="space-y-2">
                  <Label>金額（最小）</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={filters.minAmount}
                    onChange={(e) => updateFilter("minAmount", e.target.value)}
                    data-testid="input-min-amount"
                  />
                </div>
                <div className="space-y-2">
                  <Label>金額（最大）</Label>
                  <Input
                    type="number"
                    placeholder="制限なし"
                    value={filters.maxAmount}
                    onChange={(e) => updateFilter("maxAmount", e.target.value)}
                    data-testid="input-max-amount"
                  />
                </div>
                <div className="space-y-2">
                  <Label>ステータス</Label>
                  <Select value={filters.status} onValueChange={(v) => updateFilter("status", v)}>
                    <SelectTrigger data-testid="select-status-filter">
                      <SelectValue placeholder="すべて" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">すべて</SelectItem>
                      <SelectItem value="pending">保留中</SelectItem>
                      <SelectItem value="processing">処理中</SelectItem>
                      <SelectItem value="shipped">発送済み</SelectItem>
                      <SelectItem value="cancelled">キャンセル</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button variant="ghost" onClick={clearFilters} data-testid="button-clear-filters">
                    <X className="mr-2 h-4 w-4" />
                    フィルターをクリア
                  </Button>
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>
        </CardHeader>
        <CardContent>
          {filteredOrders.length > 0 ? (
            <>
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[40px]">
                      <Checkbox
                        checked={allSelected}
                        onCheckedChange={toggleAllOrders}
                        data-testid="checkbox-select-all"
                      />
                    </TableHead>
                    {columns.orderNumber && <TableHead className="font-semibold">注文番号</TableHead>}
                    {columns.platform && <TableHead className="font-semibold">EC</TableHead>}
                    {columns.orderDate && <TableHead className="font-semibold">注文日時</TableHead>}
                    {columns.customer && <TableHead className="font-semibold">顧客名</TableHead>}
                    {columns.amount && <TableHead className="font-semibold text-right">金額</TableHead>}
                    {columns.status && <TableHead className="font-semibold">ステータス</TableHead>}
                    <TableHead className="font-semibold text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders.map((order) => (
                    <TableRow key={order.id} data-testid={`row-order-${order.id}`}>
                      <TableCell>
                        <Checkbox
                          checked={selectedOrderIds.has(order.id)}
                          onCheckedChange={() => toggleOrderSelection(order.id)}
                          data-testid={`checkbox-order-${order.id}`}
                        />
                      </TableCell>
                      {columns.orderNumber && (
                        <TableCell className="font-mono text-sm">
                          {order.externalOrderId}
                        </TableCell>
                      )}
                      {columns.platform && (
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <PlatformBadge platform={order.platform as PlatformType} />
                            {order.fulfillmentChannel === "AFN" && (
                              <span className="inline-flex items-center rounded-md bg-orange-50 px-1.5 py-0.5 text-[10px] font-semibold text-orange-700 ring-1 ring-inset ring-orange-600/20 dark:bg-orange-950 dark:text-orange-400 dark:ring-orange-500/30" data-testid={`badge-fba-${order.id}`}>FBA</span>
                            )}
                          </div>
                        </TableCell>
                      )}
                      {columns.orderDate && (
                        <TableCell className="text-sm text-muted-foreground">
                          {formatShortDate(order.orderDate)}
                        </TableCell>
                      )}
                      {columns.customer && (
                        <TableCell className="font-medium">
                          {order.customerName}
                        </TableCell>
                      )}
                      {columns.amount && (
                        <TableCell className="text-right font-mono">
                          {formatCurrency(order.totalAmount, order.currency)}
                        </TableCell>
                      )}
                      {columns.status && (
                        <TableCell>
                          <StatusBadge status={order.status as OrderStatus} />
                        </TableCell>
                      )}
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/orders/${order.id}`}>
                            <Button variant="ghost" size="icon" data-testid={`button-view-order-${order.id}`}>
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          {order.status !== "shipped" && order.status !== "cancelled" && order.fulfillmentChannel !== "AFN" && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openShipmentDialog(order)}
                              data-testid={`button-ship-order-${order.id}`}
                            >
                              <Truck className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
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
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <ShoppingCart className="h-16 w-16 text-muted-foreground/30 mb-4" />
              <h3 className="text-lg font-medium">注文がありません</h3>
              <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                {filters.search || filters.platform !== "all" || hasActiveFilters
                  ? "検索条件に一致する注文が見つかりませんでした"
                  : "EC接続を設定して注文を同期してください"}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <CsvImportDialog
        open={csvImportOpen}
        onOpenChange={setCsvImportOpen}
        type="orders"
      />

      <ShipmentDialog
        order={selectedOrder}
        open={shipmentDialogOpen}
        onOpenChange={setShipmentDialogOpen}
        onSubmit={handleShipmentSubmit}
        isPending={createShipmentMutation.isPending}
      />

      <BulkShipmentDialog
        orderCount={selectedOrderIds.size}
        open={bulkShipmentDialogOpen}
        onOpenChange={setBulkShipmentDialogOpen}
        onSubmit={(data) => {
          bulkShipmentMutation.mutate({
            orderIds: Array.from(selectedOrderIds),
            carrier: data.carrier,
            trackingNumber: data.trackingNumber,
          });
        }}
        isPending={bulkShipmentMutation.isPending}
      />

    </div>
  );
}

function OrdersSkeleton() {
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
          <div className="flex items-center gap-4">
            <Skeleton className="h-9 w-[180px]" />
            <Skeleton className="h-9 w-[250px]" />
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
