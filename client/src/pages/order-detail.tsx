import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import {
  ArrowLeft,
  Package,
  User,
  MapPin,
  CreditCard,
  Truck,
  CheckCircle,
  ExternalLink,
  Calculator,
  History,
  Pencil,
} from "lucide-react";
import { PlatformBadge, StatusBadge } from "@/components/status-badge";
import { ShipmentDialog } from "@/components/shipment-dialog";
import { formatCurrency, formatJapaneseDate, getCarrierLabel, getTrackingUrl, getStatusLabel } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState } from "react";
import type { OrderWithItems, OrderStatus, PlatformType } from "@shared/schema";

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const [shipmentDialogOpen, setShipmentDialogOpen] = useState(false);
  const [profitEditMode, setProfitEditMode] = useState(false);
  const [profitForm, setProfitForm] = useState({
    platformFee: "",
    shippingCost: "",
    costTotal: "",
    profit: "",
  });
  const { toast } = useToast();

  const { data: order, isLoading } = useQuery<OrderWithItems>({
    queryKey: ["/api/orders", id],
    queryFn: async () => {
      const res = await fetch(`/api/orders/${id}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch order");
      return res.json();
    },
  });

  const createShipmentMutation = useMutation({
    mutationFn: async ({ orderId, data }: { orderId: string; data: { carrier: string; trackingNumber: string } }) => {
      return apiRequest("POST", `/api/orders/${orderId}/shipment`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders", id] });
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

  const profitMutation = useMutation({
    mutationFn: async (data: { platformFee: string; shippingCost: string; costTotal: string; profit: string }) => {
      return apiRequest("PATCH", `/api/orders/${id}/profit`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/change-history/order", id] });
      setProfitEditMode(false);
      toast({
        title: "利益情報更新",
        description: "利益情報が更新されました",
      });
    },
    onError: () => {
      toast({
        title: "エラー",
        description: "利益情報の更新に失敗しました",
        variant: "destructive",
      });
    },
  });

  const { data: changeHistoryData } = useQuery<Array<{
    id: string;
    entityType: string;
    entityId: string;
    field: string;
    oldValue: string | null;
    newValue: string | null;
    changedBy: string | null;
    changedAt: string;
    metadata: unknown;
  }>>({
    queryKey: ["/api/change-history/order", id],
    queryFn: async () => {
      const res = await fetch(`/api/change-history/order/${id}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch change history");
      return res.json();
    },
  });

  const handleShipmentSubmit = (orderId: string, data: { carrier: string; trackingNumber: string }) => {
    createShipmentMutation.mutate({ orderId, data });
  };

  const handleProfitEdit = () => {
    setProfitForm({
      platformFee: order?.platformFee ?? "",
      shippingCost: order?.shippingCost ?? "",
      costTotal: order?.costTotal ?? "",
      profit: order?.profit ?? "",
    });
    setProfitEditMode(true);
  };

  const handleProfitFieldChange = (field: string, value: string) => {
    setProfitForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field !== "profit" && order) {
        const total = parseFloat(order.totalAmount) || 0;
        const fee = parseFloat(next.platformFee) || 0;
        const shipping = parseFloat(next.shippingCost) || 0;
        const cost = parseFloat(next.costTotal) || 0;
        next.profit = (total - fee - shipping - cost).toFixed(2);
      }
      return next;
    });
  };

  const handleProfitSave = () => {
    const cleanedData = {
      platformFee: profitForm.platformFee || null,
      shippingCost: profitForm.shippingCost || null,
      costTotal: profitForm.costTotal || null,
      profit: profitForm.profit || null,
    };
    profitMutation.mutate(cleanedData as any);
  };

  const getFieldLabel = (field: string): string => {
    const labels: Record<string, string> = {
      status: "ステータス",
      platformFee: "プラットフォーム手数料",
      shippingCost: "送料原価",
      costTotal: "原価合計",
      profit: "利益",
      customerName: "顧客名",
      customerEmail: "メールアドレス",
      shippingAddress: "配送先住所",
      totalAmount: "合計金額",
    };
    return labels[field] || field;
  };

  const formatChangeValue = (field: string, value: string | null): string => {
    if (value === null || value === undefined) return "-";
    if (field === "status") return getStatusLabel(value);
    return value;
  };

  if (isLoading) {
    return <OrderDetailSkeleton />;
  }

  if (!order) {
    return (
      <div className="p-6">
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Package className="h-16 w-16 text-muted-foreground/30 mb-4" />
          <h3 className="text-lg font-medium">注文が見つかりません</h3>
          <Link href="/orders">
            <Button variant="outline" className="mt-4">
              <ArrowLeft className="mr-2 h-4 w-4" />
              受注一覧に戻る
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Link href="/orders">
            <Button variant="ghost" size="icon" data-testid="button-back-to-orders">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold font-mono" data-testid="text-order-id">
                {order.externalOrderId}
              </h1>
              <PlatformBadge platform={order.platform as PlatformType} />
              {order.fulfillmentChannel === "AFN" && (
                <span className="inline-flex items-center rounded-md bg-orange-50 px-1.5 py-0.5 text-xs font-semibold text-orange-700 ring-1 ring-inset ring-orange-600/20 dark:bg-orange-950 dark:text-orange-400 dark:ring-orange-500/30" data-testid="badge-fba">FBA</span>
              )}
              <StatusBadge status={order.status as OrderStatus} />
            </div>
            <p className="text-muted-foreground mt-1">
              注文日時: {formatJapaneseDate(order.orderDate)}
            </p>
          </div>
        </div>
        {order.status !== "shipped" && order.status !== "cancelled" && order.fulfillmentChannel !== "AFN" && (
          <Button onClick={() => setShipmentDialogOpen(true)} data-testid="button-register-shipment">
            <Truck className="mr-2 h-4 w-4" />
            出荷を登録
          </Button>
        )}
        {order.fulfillmentChannel === "AFN" && (
          <span className="text-sm text-muted-foreground" data-testid="text-fba-notice">FBA注文 — Amazonが出荷を管理</span>
        )}
      </div>

      {order.shipment && (
        <Card className="border-green-200 dark:border-green-900 bg-green-50/50 dark:bg-green-950/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2 text-green-700 dark:text-green-400">
              <CheckCircle className="h-4 w-4" />
              出荷済み
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-muted-foreground">配送業者</p>
                <p className="font-medium">{getCarrierLabel(order.shipment.carrier)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">追跡番号</p>
                {(() => {
                  const url = getTrackingUrl(order.shipment.carrier, order.shipment.trackingNumber);
                  return url ? (
                    <a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 font-mono font-medium text-primary hover:underline" data-testid="link-tracking-detail">
                      {order.shipment.trackingNumber}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <p className="font-mono font-medium">{order.shipment.trackingNumber}</p>
                  );
                })()}
              </div>
              <div>
                <p className="text-xs text-muted-foreground">出荷日時</p>
                <p className="font-medium">{formatJapaneseDate(order.shipment.shippedAt)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <User className="h-4 w-4" />
              顧客情報
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">顧客名</p>
                <p className="font-medium" data-testid="text-customer-name">{order.customerName}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">メールアドレス</p>
                <p className="font-medium" data-testid="text-customer-email">{order.customerEmail || "-"}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">電話番号</p>
                <p className="font-medium" data-testid="text-customer-phone">{order.customerPhone || "-"}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              配送先
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <p className="text-xs text-muted-foreground">住所1</p>
                <p className="font-medium" data-testid="text-shipping-address">{order.shippingAddress || "-"}</p>
              </div>
              {order.shippingAddress2 && (
                <div className="sm:col-span-2">
                  <p className="text-xs text-muted-foreground">住所2</p>
                  <p className="font-medium" data-testid="text-shipping-address2">{order.shippingAddress2}</p>
                </div>
              )}
              <div>
                <p className="text-xs text-muted-foreground">郵便番号</p>
                <p className="font-medium" data-testid="text-shipping-postal">{order.shippingPostalCode || "-"}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">都市</p>
                <p className="font-medium" data-testid="text-shipping-city">{order.shippingCity || "-"}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">国</p>
                <p className="font-medium" data-testid="text-shipping-country">{order.shippingCountry || "-"}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Package className="h-4 w-4" />
            注文明細
          </CardTitle>
          <CardDescription>
            {order.items?.length ?? 0}件の商品
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="font-semibold">商品名</TableHead>
                  <TableHead className="font-semibold">SKU</TableHead>
                  <TableHead className="font-semibold text-right">数量</TableHead>
                  <TableHead className="font-semibold text-right">単価</TableHead>
                  <TableHead className="font-semibold text-right">小計</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {order.items?.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.productName}</TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground">
                      {item.sku || "-"}
                    </TableCell>
                    <TableCell className="text-right">{item.quantity}</TableCell>
                    <TableCell className="text-right font-mono">
                      {formatCurrency(item.unitPrice, order.currency)}
                    </TableCell>
                    <TableCell className="text-right font-mono font-medium">
                      {formatCurrency(item.totalPrice, order.currency)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Separator className="my-4" />
          <div className="flex items-center justify-end gap-4">
            <span className="text-sm text-muted-foreground">合計金額</span>
            <span className="text-2xl font-bold font-mono" data-testid="text-total-amount">
              {formatCurrency(order.totalAmount, order.currency)}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <CreditCard className="h-4 w-4" />
            支払情報
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-muted-foreground">通貨</p>
              <p className="font-medium">{order.currency}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">合計金額</p>
              <p className="font-mono font-medium">{formatCurrency(order.totalAmount, order.currency)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">注文日</p>
              <p className="font-medium">{formatJapaneseDate(order.orderDate)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Calculator className="h-4 w-4" />
            利益計算
          </CardTitle>
          {!profitEditMode ? (
            <Button variant="ghost" size="sm" onClick={handleProfitEdit} data-testid="button-edit-profit">
              <Pencil className="mr-1 h-3 w-3" />
              編集
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setProfitEditMode(false)} data-testid="button-cancel-profit">
                キャンセル
              </Button>
              <Button size="sm" onClick={handleProfitSave} disabled={profitMutation.isPending} data-testid="button-save-profit">
                保存
              </Button>
            </div>
          )}
        </CardHeader>
        <CardContent>
          {profitEditMode ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground mb-1">プラットフォーム手数料</p>
                <Input
                  type="number"
                  step="0.01"
                  value={profitForm.platformFee}
                  onChange={(e) => handleProfitFieldChange("platformFee", e.target.value)}
                  data-testid="input-platform-fee"
                />
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">送料原価</p>
                <Input
                  type="number"
                  step="0.01"
                  value={profitForm.shippingCost}
                  onChange={(e) => handleProfitFieldChange("shippingCost", e.target.value)}
                  data-testid="input-shipping-cost"
                />
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">原価合計</p>
                <Input
                  type="number"
                  step="0.01"
                  value={profitForm.costTotal}
                  onChange={(e) => handleProfitFieldChange("costTotal", e.target.value)}
                  data-testid="input-cost-total"
                />
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">利益（自動計算）</p>
                <Input
                  type="number"
                  step="0.01"
                  value={profitForm.profit}
                  readOnly
                  className="bg-muted"
                  data-testid="input-profit"
                />
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-xs text-muted-foreground">プラットフォーム手数料</p>
                <p className="font-mono font-medium" data-testid="text-platform-fee">
                  {order.platformFee ? formatCurrency(order.platformFee, order.currency) : "-"}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">送料原価</p>
                <p className="font-mono font-medium" data-testid="text-shipping-cost">
                  {order.shippingCost ? formatCurrency(order.shippingCost, order.currency) : "-"}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">原価合計</p>
                <p className="font-mono font-medium" data-testid="text-cost-total">
                  {order.costTotal ? formatCurrency(order.costTotal, order.currency) : "-"}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">利益</p>
                <p className="font-mono font-medium" data-testid="text-profit">
                  {order.profit ? formatCurrency(order.profit, order.currency) : "-"}
                </p>
                {order.profit && order.totalAmount && (
                  <p className="text-xs text-muted-foreground mt-1" data-testid="text-profit-margin">
                    利益率: {((parseFloat(order.profit) / parseFloat(order.totalAmount)) * 100).toFixed(1)}%
                  </p>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <History className="h-4 w-4" />
            変更履歴
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!changeHistoryData || changeHistoryData.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4" data-testid="text-no-change-history">
              変更履歴なし
            </p>
          ) : (
            <div className="space-y-3">
              {changeHistoryData.map((entry) => (
                <div key={entry.id} className="flex items-start gap-3 text-sm border-b pb-3 last:border-b-0 last:pb-0" data-testid={`change-history-entry-${entry.id}`}>
                  <div className="mt-1 h-2 w-2 rounded-full bg-muted-foreground/50 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium">{getFieldLabel(entry.field)}</p>
                    <p className="text-muted-foreground">
                      {formatChangeValue(entry.field, entry.oldValue)} → {formatChangeValue(entry.field, entry.newValue)}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-muted-foreground">
                      <span>{formatJapaneseDate(entry.changedAt)}</span>
                      {entry.changedBy && <span>by {entry.changedBy}</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <ShipmentDialog
        order={order}
        open={shipmentDialogOpen}
        onOpenChange={setShipmentDialogOpen}
        onSubmit={handleShipmentSubmit}
        isPending={createShipmentMutation.isPending}
      />
    </div>
  );
}

function OrderDetailSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Skeleton className="h-9 w-9" />
        <div>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-32 mt-2" />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {[...Array(2)].map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-5 w-24" />
            </CardHeader>
            <CardContent className="space-y-4">
              <Skeleton className="h-20 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-24" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-40 w-full" />
        </CardContent>
      </Card>
    </div>
  );
}
