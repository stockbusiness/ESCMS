import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ShoppingCart, Truck, AlertCircle, CheckCircle, Package, TrendingUp } from "lucide-react";
import { PlatformBadge, StatusBadge } from "@/components/status-badge";
import { formatCurrency, formatShortDate } from "@/lib/format";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import type { Order, Store, SyncLog } from "@shared/schema";

interface DashboardStats {
  totalOrders: number;
  pendingOrders: number;
  shippedOrders: number;
  todayOrders: number;
  totalRevenue: string;
  recentOrders: Order[];
  stores: Store[];
  recentLogs: SyncLog[];
}

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">ダッシュボード</h1>
        <p className="text-muted-foreground">受注状況の概要を確認できます</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">総受注数</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-orders">
              {stats?.totalOrders ?? 0}
            </div>
            <p className="text-xs text-muted-foreground">
              本日: {stats?.todayOrders ?? 0}件
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">未処理</CardTitle>
            <AlertCircle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600" data-testid="text-pending-orders">
              {stats?.pendingOrders ?? 0}
            </div>
            <p className="text-xs text-muted-foreground">
              処理が必要な注文
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">出荷済み</CardTitle>
            <Truck className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600" data-testid="text-shipped-orders">
              {stats?.shippedOrders ?? 0}
            </div>
            <p className="text-xs text-muted-foreground">
              完了した注文
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">総売上</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-revenue">
              {formatCurrency(stats?.totalRevenue ?? "0")}
            </div>
            <p className="text-xs text-muted-foreground">
              全店舗合計
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>最近の受注</CardTitle>
              <CardDescription>直近の注文を表示しています</CardDescription>
            </div>
            <Link href="/orders">
              <Button variant="outline" size="sm" data-testid="link-view-all-orders">
                すべて見る
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {stats?.recentOrders && stats.recentOrders.length > 0 ? (
              <div className="space-y-3">
                {stats.recentOrders.map((order) => (
                  <Link key={order.id} href={`/orders/${order.id}`}>
                    <div className="flex items-center justify-between gap-4 p-3 rounded-md hover-elevate active-elevate-2 cursor-pointer" data-testid={`card-order-${order.id}`}>
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-muted">
                          <Package className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="text-sm font-medium font-mono">{order.externalOrderId}</p>
                          <p className="text-xs text-muted-foreground">{order.customerName}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <PlatformBadge platform={order.platform as any} />
                        <StatusBadge status={order.status as any} />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <ShoppingCart className="h-12 w-12 text-muted-foreground/50 mb-3" />
                <p className="text-sm text-muted-foreground">注文がありません</p>
                <p className="text-xs text-muted-foreground mt-1">
                  EC接続を設定して注文を同期してください
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>接続済み店舗</CardTitle>
              <CardDescription>ECプラットフォームの接続状況</CardDescription>
            </div>
            <Link href="/connections">
              <Button variant="outline" size="sm" data-testid="link-manage-connections">
                管理する
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {stats?.stores && stats.stores.length > 0 ? (
              <div className="space-y-3">
                {stats.stores.map((store) => (
                  <div key={store.id} className="flex items-center justify-between gap-4 p-3 rounded-md bg-muted/50" data-testid={`card-store-${store.id}`}>
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-md bg-background">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{store.name}</p>
                        <PlatformBadge platform={store.platform as any} />
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {store.isActive ? "接続中" : "未接続"}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <AlertCircle className="h-12 w-12 text-muted-foreground/50 mb-3" />
                <p className="text-sm text-muted-foreground">店舗が接続されていません</p>
                <Link href="/connections">
                  <Button variant="outline" size="sm" className="mt-3" data-testid="button-add-connection">
                    EC接続を追加
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64 mt-2" />
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="pb-2">
              <Skeleton className="h-4 w-20" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3 w-24 mt-2" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {[...Array(2)].map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-3 w-48" />
            </CardHeader>
            <CardContent className="space-y-3">
              {[...Array(3)].map((_, j) => (
                <Skeleton key={j} className="h-16 w-full" />
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
