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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Eye, Truck, Search, ShoppingCart, RefreshCw } from "lucide-react";
import { PlatformBadge, StatusBadge } from "@/components/status-badge";
import { StoreSelector } from "@/components/store-selector";
import { ShipmentDialog } from "@/components/shipment-dialog";
import { formatCurrency, formatShortDate } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Order, OrderStatus, PlatformType } from "@shared/schema";

export default function Orders() {
  const [storeFilter, setStoreFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [shipmentDialogOpen, setShipmentDialogOpen] = useState(false);
  const { toast } = useToast();

  const buildOrdersUrl = () => {
    const params = new URLSearchParams();
    if (storeFilter && storeFilter !== "all") {
      params.set("platform", storeFilter);
    }
    if (searchQuery) {
      params.set("search", searchQuery);
    }
    const queryString = params.toString();
    return queryString ? `/api/orders?${queryString}` : "/api/orders";
  };

  const { data: orders, isLoading, refetch } = useQuery<Order[]>({
    queryKey: ["/api/orders", { platform: storeFilter, search: searchQuery }],
    queryFn: async () => {
      const res = await fetch(buildOrdersUrl(), { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch orders");
      return res.json();
    },
  });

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

  const handleShipmentSubmit = (orderId: string, data: { carrier: string; trackingNumber: string }) => {
    createShipmentMutation.mutate({ orderId, data });
  };

  const openShipmentDialog = (order: Order) => {
    setSelectedOrder(order);
    setShipmentDialogOpen(true);
  };

  // Filtering is now done server-side via query parameters
  const filteredOrders = orders;

  if (isLoading) {
    return <OrdersSkeleton />;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">受注一覧</h1>
          <p className="text-muted-foreground">全ECプラットフォームの注文を管理</p>
        </div>
        <Button variant="outline" onClick={() => refetch()} data-testid="button-refresh-orders">
          <RefreshCw className="mr-2 h-4 w-4" />
          更新
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4 flex-wrap">
              <StoreSelector value={storeFilter} onValueChange={setStoreFilter} />
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="注文番号・顧客名で検索..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 w-[250px]"
                  data-testid="input-search-orders"
                />
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              {filteredOrders?.length ?? 0}件の注文
            </p>
          </div>
        </CardHeader>
        <CardContent>
          {filteredOrders && filteredOrders.length > 0 ? (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="font-semibold">注文番号</TableHead>
                    <TableHead className="font-semibold">EC</TableHead>
                    <TableHead className="font-semibold">注文日時</TableHead>
                    <TableHead className="font-semibold">顧客名</TableHead>
                    <TableHead className="font-semibold text-right">金額</TableHead>
                    <TableHead className="font-semibold">ステータス</TableHead>
                    <TableHead className="font-semibold text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders.map((order) => (
                    <TableRow key={order.id} data-testid={`row-order-${order.id}`}>
                      <TableCell className="font-mono text-sm">
                        {order.externalOrderId}
                      </TableCell>
                      <TableCell>
                        <PlatformBadge platform={order.platform as PlatformType} />
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatShortDate(order.orderDate)}
                      </TableCell>
                      <TableCell className="font-medium">
                        {order.customerName}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {formatCurrency(order.totalAmount, order.currency)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={order.status as OrderStatus} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/orders/${order.id}`}>
                            <Button variant="ghost" size="icon" data-testid={`button-view-order-${order.id}`}>
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          {order.status !== "shipped" && order.status !== "cancelled" && (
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
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <ShoppingCart className="h-16 w-16 text-muted-foreground/30 mb-4" />
              <h3 className="text-lg font-medium">注文がありません</h3>
              <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                {searchQuery || storeFilter !== "all"
                  ? "検索条件に一致する注文が見つかりませんでした"
                  : "EC接続を設定して注文を同期してください"}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <ShipmentDialog
        order={selectedOrder}
        open={shipmentDialogOpen}
        onOpenChange={setShipmentDialogOpen}
        onSubmit={handleShipmentSubmit}
        isPending={createShipmentMutation.isPending}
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
