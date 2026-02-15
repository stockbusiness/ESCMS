import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ShoppingCart, Truck, AlertCircle, CheckCircle, Package, TrendingUp, BarChart3, Brain, Sparkles } from "lucide-react";
import { PlatformBadge, StatusBadge } from "@/components/status-badge";
import { formatCurrency } from "@/lib/format";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";
import type { Order, Store, SyncLog } from "@shared/schema";
import { usePlan } from "@/hooks/use-plan";
import { Badge } from "@/components/ui/badge";
import { Crown } from "lucide-react";

interface GrowthAlertTeaser {
  hasData: boolean;
  teaser: {
    estimatedLoss: number;
    alertCount: number;
    message: string;
  };
}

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

interface ChartDataPoint {
  date: string;
  orders: number;
  revenue: number;
}

export default function Dashboard() {
  const { planType, isFree, isPro, displayInfo } = usePlan();
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  const { data: chartData, isLoading: isChartLoading } = useQuery<ChartDataPoint[]>({
    queryKey: ["/api/dashboard/chart"],
  });

  const { data: growthAlert } = useQuery<GrowthAlertTeaser>({
    queryKey: ["/api/os/v1/decision-os/growth-alert"],
    enabled: !isPro,
  });

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return `${date.getMonth() + 1}/${date.getDate()}`;
  };

  const formatYen = (value: number) => {
    if (value >= 1000000) {
      return `¥${(value / 1000000).toFixed(1)}M`;
    } else if (value >= 1000) {
      return `¥${(value / 1000).toFixed(0)}K`;
    }
    return `¥${value}`;
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold">ダッシュボード</h1>
          <p className="text-muted-foreground">受注状況の概要を確認できます</p>
        </div>
        <div className="flex items-center gap-2" data-testid="badge-plan-indicator">
          <Badge variant={isFree ? "secondary" : "default"}>
            <Crown className="h-3 w-3 mr-1" />
            {displayInfo.name}
          </Badge>
          {isFree && (
            <Link href="/plan">
              <Button variant="ghost" size="sm" data-testid="link-upgrade-plan">
                アップグレード
              </Button>
            </Link>
          )}
        </div>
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

      {!isPro && growthAlert && (
        <Card className="border-dashed" data-testid="card-growth-alert-teaser">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <div className="flex items-center gap-2 flex-wrap">
              <Brain className="h-5 w-5 text-muted-foreground" />
              <CardTitle className="text-base">経営判断OSプレビュー</CardTitle>
              <Badge variant="secondary">Pro</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {growthAlert.teaser.estimatedLoss > 0 && (
              <div className="flex items-baseline gap-2" data-testid="text-growth-estimated-loss">
                <span className="text-2xl font-bold text-destructive">
                  ¥{growthAlert.teaser.estimatedLoss.toLocaleString()}
                </span>
                <span className="text-sm text-muted-foreground">の改善余地を検出</span>
              </div>
            )}
            <p className="text-sm text-muted-foreground" data-testid="text-growth-message">
              {growthAlert.teaser.message}
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              <Link href="/plan">
                <Button size="sm" data-testid="button-growth-upgrade">
                  <Sparkles className="w-3 h-3 mr-1" />
                  Proで詳細を確認
                </Button>
              </Link>
              <Link href="/decision-os">
                <Button variant="outline" size="sm" data-testid="button-growth-learn-more">
                  判断OSについて
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              売上推移（過去30日）
            </CardTitle>
            <CardDescription>日別の売上金額</CardDescription>
          </CardHeader>
          <CardContent>
            {isChartLoading ? (
              <Skeleton className="h-[250px] w-full" />
            ) : chartData && chartData.length > 0 ? (
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={formatDate}
                      tick={{ fontSize: 11 }}
                      className="text-muted-foreground"
                      tickLine={false}
                      interval="preserveStartEnd"
                    />
                    <YAxis 
                      tickFormatter={formatYen}
                      tick={{ fontSize: 11 }}
                      className="text-muted-foreground"
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip 
                      formatter={(value: number) => [`¥${value.toLocaleString()}`, "売上"]}
                      labelFormatter={(label: string) => `${new Date(label).toLocaleDateString("ja-JP")}`}
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <BarChart3 className="h-12 w-12 text-muted-foreground/50 mb-3" />
                <p className="text-sm text-muted-foreground">データがありません</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              注文数推移（過去30日）
            </CardTitle>
            <CardDescription>日別の注文件数</CardDescription>
          </CardHeader>
          <CardContent>
            {isChartLoading ? (
              <Skeleton className="h-[250px] w-full" />
            ) : chartData && chartData.length > 0 ? (
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={formatDate}
                      tick={{ fontSize: 11 }}
                      className="text-muted-foreground"
                      tickLine={false}
                      interval="preserveStartEnd"
                    />
                    <YAxis 
                      tick={{ fontSize: 11 }}
                      className="text-muted-foreground"
                      tickLine={false}
                      axisLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip 
                      formatter={(value: number) => [`${value}件`, "注文数"]}
                      labelFormatter={(label: string) => `${new Date(label).toLocaleDateString("ja-JP")}`}
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="orders" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4, fill: "hsl(var(--primary))" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <TrendingUp className="h-12 w-12 text-muted-foreground/50 mb-3" />
                <p className="text-sm text-muted-foreground">データがありません</p>
              </div>
            )}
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
            <CardContent>
              <Skeleton className="h-[250px] w-full" />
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
