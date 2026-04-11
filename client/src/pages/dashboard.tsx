import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ShoppingCart, Truck, AlertCircle, CheckCircle, Package, TrendingUp, BarChart3, Activity, Sparkles, PackageSearch, ShieldAlert, ArrowRight, Lightbulb, Target, Copy, Check, Users, PartyPopper, CalendarRange } from "lucide-react";
import { PlatformBadge, StatusBadge } from "@/components/status-badge";
import { formatCurrency } from "@/lib/format";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";
import { useBrand } from "@/hooks/use-brand";
import { useUserRole } from "@/hooks/use-user-role";
import { usePlan } from "@/hooks/use-plan";
import { useToast } from "@/hooks/use-toast";
import { featureKeyLabels, type FeatureKey } from "@shared/schema";
import type { OrderWithItems, Store, SyncLog } from "@shared/schema";

type PeriodPreset = 7 | 14 | 30 | 90;

interface ChartPeriod {
  type: "preset";
  days: PeriodPreset;
}

interface ChartCustomPeriod {
  type: "custom";
  startDate: string;
  endDate: string;
}

interface DashboardStats {
  totalOrders: number;
  pendingOrders: number;
  processingOrders: number;
  shippedOrders: number;
  todayOrders: number;
  yesterdayOrders: number;
  last7daysOrders: number;
  prev7daysOrders: number;
  last7daysRevenue: string;
  prev7daysRevenue: string;
  totalRevenue: string;
  recentOrders: OrderWithItems[];
  stores: Store[];
  recentLogs: SyncLog[];
}

function TrendBadge({ current, previous, suffix = "件" }: { current: number; previous: number; suffix?: string }) {
  if (previous === 0) return <p className="text-xs text-muted-foreground">前期間データなし</p>;
  const diff = current - previous;
  const pct = ((diff / previous) * 100).toFixed(1);
  const up = diff >= 0;
  return (
    <p className={`text-xs font-medium flex items-center gap-0.5 ${up ? "text-green-600 dark:text-green-400" : "text-red-500 dark:text-red-400"}`} data-testid="text-kpi-trend">
      {up ? "▲" : "▼"} {Math.abs(Number(pct))}%
      <span className="text-muted-foreground font-normal ml-1">前7日比</span>
    </p>
  );
}

interface ChartDataPoint {
  date: string;
  orders: number;
  revenue: number;
}

const PRESET_OPTIONS: { label: string; days: PeriodPreset }[] = [
  { label: "7日", days: 7 },
  { label: "14日", days: 14 },
  { label: "30日", days: 30 },
  { label: "90日", days: 90 },
];

function buildChartQueryString(period: ChartPeriod | ChartCustomPeriod): string {
  if (period.type === "preset") {
    return `/api/dashboard/chart?days=${period.days}`;
  }
  return `/api/dashboard/chart?startDate=${period.startDate}&endDate=${period.endDate}`;
}

function periodLabel(period: ChartPeriod | ChartCustomPeriod): string {
  if (period.type === "preset") {
    return `過去${period.days}日`;
  }
  return `${period.startDate} 〜 ${period.endDate}`;
}

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  const [period, setPeriod] = useState<ChartPeriod | ChartCustomPeriod>({ type: "preset", days: 30 });
  const [showCustom, setShowCustom] = useState(false);
  const [customStart, setCustomStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 29);
    return d.toISOString().split("T")[0];
  });
  const [customEnd, setCustomEnd] = useState(() => new Date().toISOString().split("T")[0]);

  useEffect(() => {
    fetch("/api/activity/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activityType: "dashboard_visit" }),
    }).catch(() => {});
  }, []);

  const chartQueryKey = period.type === "preset"
    ? ["/api/dashboard/chart", period.days]
    : ["/api/dashboard/chart", period.startDate, period.endDate];

  const { data: chartData, isLoading: isChartLoading } = useQuery<ChartDataPoint[]>({
    queryKey: chartQueryKey,
    queryFn: () => fetch(buildChartQueryString(period)).then((r) => r.json()),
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

  const handlePreset = (days: PeriodPreset) => {
    setShowCustom(false);
    setPeriod({ type: "preset", days });
  };

  const handleApplyCustom = () => {
    if (customStart && customEnd && customStart <= customEnd) {
      setPeriod({ type: "custom", startDate: customStart, endDate: customEnd });
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">ダッシュボード</h1>
        <p className="text-muted-foreground">受注状況の概要を確認できます</p>
      </div>

      <GlobalTriggerCounter />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">今日の受注</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-orders">
              {stats?.todayOrders ?? 0}
              <span className="text-sm font-normal text-muted-foreground ml-1">件</span>
            </div>
            <div className="flex items-center justify-between mt-1">
              {stats ? (
                <TrendBadge current={stats.todayOrders} previous={stats.yesterdayOrders} />
              ) : (
                <p className="text-xs text-muted-foreground">—</p>
              )}
              <p className="text-xs text-muted-foreground">前日: {stats?.yesterdayOrders ?? 0}件</p>
            </div>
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
              <span className="text-sm font-normal text-muted-foreground ml-1">件</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              処理が必要な注文
            </p>
            {(stats?.processingOrders ?? 0) > 0 && (
              <Link href="/shipments">
                <div className="mt-2 flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-800 cursor-pointer" data-testid="link-shipment-ready">
                  <Package className="h-3.5 w-3.5" />
                  <span>出荷待ち {stats?.processingOrders}件</span>
                  <Badge variant="secondary" className="ml-auto h-5 px-1.5 text-[10px] bg-blue-100 text-blue-700" data-testid="badge-processing-orders">
                    {stats?.processingOrders}
                  </Badge>
                </div>
              </Link>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">7日間の受注</CardTitle>
            <Truck className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600" data-testid="text-shipped-orders">
              {stats?.last7daysOrders ?? 0}
              <span className="text-sm font-normal text-muted-foreground ml-1">件</span>
            </div>
            <div className="flex items-center justify-between mt-1">
              {stats ? (
                <TrendBadge current={stats.last7daysOrders} previous={stats.prev7daysOrders} />
              ) : (
                <p className="text-xs text-muted-foreground">—</p>
              )}
              <p className="text-xs text-muted-foreground">前7日: {stats?.prev7daysOrders ?? 0}件</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">7日間の売上</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-revenue">
              {formatCurrency(stats?.last7daysRevenue ?? "0")}
            </div>
            <div className="flex items-center justify-between mt-1">
              {stats ? (
                <TrendBadge current={Number(stats.last7daysRevenue)} previous={Number(stats.prev7daysRevenue)} />
              ) : (
                <p className="text-xs text-muted-foreground">—</p>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              累計: {formatCurrency(stats?.totalRevenue ?? "0")}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 期間セレクター */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3" data-testid="chart-period-selector">
        <div className="flex items-center gap-1.5 flex-wrap">
          <CalendarRange className="h-4 w-4 text-muted-foreground shrink-0" />
          {PRESET_OPTIONS.map((opt) => (
            <Button
              key={opt.days}
              variant={period.type === "preset" && period.days === opt.days ? "default" : "outline"}
              size="sm"
              className="h-7 px-3 text-xs"
              onClick={() => handlePreset(opt.days)}
              data-testid={`button-period-${opt.days}`}
            >
              {opt.label}
            </Button>
          ))}
          <Button
            variant={showCustom || period.type === "custom" ? "default" : "outline"}
            size="sm"
            className="h-7 px-3 text-xs"
            onClick={() => setShowCustom((v) => !v)}
            data-testid="button-period-custom"
          >
            カスタム
          </Button>
        </div>
        {showCustom && (
          <div className="flex items-center gap-2 flex-wrap">
            <input
              type="date"
              value={customStart}
              max={customEnd}
              onChange={(e) => setCustomStart(e.target.value)}
              className="h-7 rounded-md border border-input bg-background px-2 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
              data-testid="input-period-start"
            />
            <span className="text-xs text-muted-foreground">〜</span>
            <input
              type="date"
              value={customEnd}
              min={customStart}
              max={new Date().toISOString().split("T")[0]}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="h-7 rounded-md border border-input bg-background px-2 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
              data-testid="input-period-end"
            />
            <Button
              size="sm"
              className="h-7 px-3 text-xs"
              onClick={handleApplyCustom}
              disabled={!customStart || !customEnd || customStart > customEnd}
              data-testid="button-period-apply"
            >
              適用
            </Button>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              売上推移（{periodLabel(period)}）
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
              注文数推移（{periodLabel(period)}）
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
                          <p className="text-sm font-medium truncate max-w-[220px]">
                            {order.items?.[0]?.productName
                              ? (order.items.length > 1
                                  ? `${order.items[0].productName} 他${order.items.length - 1}点`
                                  : order.items[0].productName)
                              : order.externalOrderId}
                          </p>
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

      <GrowthAlertTeaser />
      <OsQuickAccess />
    </div>
  );
}

interface GrowthAlertData {
  hasData: boolean;
  teaser: {
    estimatedLoss: number;
    alertCount: number;
    message: string;
  };
}

function GrowthAlertTeaser() {
  const { isPro } = usePlan();
  const { isOrgAdmin } = useUserRole();

  const { data, isLoading } = useQuery<GrowthAlertData>({
    queryKey: ["/api/os/v1/decision-os/growth-alert"],
    enabled: !isPro && isOrgAdmin,
    staleTime: 5 * 60 * 1000,
  });

  if (isPro || !isOrgAdmin || isLoading) return null;
  if (!data) return null;

  const { teaser } = data;

  return (
    <Card className="border-l-0 border-r-0 border-t-0 border-b-0" data-testid="card-growth-alert-teaser">
      <CardContent className="p-0">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-md" style={{ background: "hsl(var(--os-accent))" }}>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md" style={{ background: "hsl(var(--os-primary))" }}>
            <Lightbulb className="h-5 w-5" style={{ color: "hsl(var(--os-primary-foreground))" }} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-sm font-semibold" style={{ color: "hsl(var(--os-primary))" }}>
                EC判断OS - Growth Alert
              </p>
              <Badge variant="outline" className="text-[10px] px-1.5 py-0">Free</Badge>
            </div>
            {data.hasData ? (
              <div className="mt-1">
                <p className="text-sm text-foreground" data-testid="text-growth-alert-message">
                  {teaser.message}
                </p>
                <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                  {teaser.estimatedLoss > 0 && (
                    <p className="text-xs text-muted-foreground" data-testid="text-growth-alert-loss">
                      推定機会損失: <span className="font-semibold text-foreground">{formatCurrency(String(teaser.estimatedLoss))}</span> / 月
                    </p>
                  )}
                  {teaser.alertCount > 0 && (
                    <p className="text-xs text-muted-foreground" data-testid="text-growth-alert-count">
                      改善ポイント: <span className="font-semibold text-foreground">{teaser.alertCount}件</span>
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground mt-1" data-testid="text-growth-alert-message">
                {teaser.message}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link href="/decision-os">
              <Button size="sm" variant="outline" data-testid="button-growth-alert-detail">
                詳細を見る
              </Button>
            </Link>
            <Link href="/decision-os">
              <Button size="sm" data-testid="button-growth-alert-upgrade">
                Proで分析する
                <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Button>
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function OsQuickAccess() {
  const { mode } = useBrand();
  const { isOrgAdmin } = useUserRole();

  if (mode === "os" || !isOrgAdmin) return null;

  const osLinks = [
    { title: "経営判断OS", description: "6つのエンジンによる経営判断支援", url: "/decision-os", icon: ShieldAlert },
    { title: "AI分析・予測", description: "GPT-4oによる売上・利益分析", url: "/ai-analysis", icon: Sparkles },
    { title: "在庫最適化", description: "ABC分析・発注点計算", url: "/inventory-optimization", icon: PackageSearch },
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="flex h-6 w-6 items-center justify-center rounded" style={{ background: "hsl(var(--os-primary))" }}>
          <Activity className="h-3.5 w-3.5" style={{ color: "hsl(var(--os-primary-foreground))" }} />
        </div>
        <h2 className="text-lg font-semibold">EC判断OS</h2>
        <Badge variant="outline" className="text-[10px] px-1.5 py-0">Pro</Badge>
      </div>
      <p className="text-sm text-muted-foreground">データを基にした経営判断・最適化エンジン</p>
      <div className="grid gap-4 md:grid-cols-3">
        {osLinks.map((link) => (
          <Link key={link.url} href={link.url}>
            <Card className="hover-elevate active-elevate-2 cursor-pointer h-full" data-testid={`card-os-${link.url.replace("/", "")}`}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md" style={{ background: "hsl(var(--os-accent))" }}>
                    <link.icon className="h-4 w-4" style={{ color: "hsl(var(--os-primary))" }} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{link.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{link.description}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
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

interface GlobalTriggerInfo {
  activeOrgCount: number;
  nextTrigger: {
    triggerKey: string;
    threshold: number;
    featureKeys: string[];
    remaining: number;
  } | null;
  recentlyTriggered: {
    triggerKey: string;
    featureKeys: string[];
    triggeredAt: string;
  } | null;
}

function GlobalTriggerCounter() {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const { data, isLoading } = useQuery<GlobalTriggerInfo>({
    queryKey: ["/api/global-triggers/current"],
    staleTime: 60000,
    refetchInterval: 300000,
  });

  if (isLoading || !data) return null;

  const handleCopyReferralLink = async () => {
    const url = `${window.location.origin}/apply?ref=invite`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast({ title: "紹介リンクをコピーしました" });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "コピーに失敗しました", variant: "destructive" });
    }
  };

  if (data.recentlyTriggered) {
    const featureNames = data.recentlyTriggered.featureKeys
      .map(k => featureKeyLabels[k as FeatureKey] ?? k)
      .join("・");
    return (
      <Card className="border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950/30" data-testid="card-global-trigger-banner">
        <CardContent className="flex items-center gap-4 py-4">
          <div className="flex-shrink-0">
            <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
              <PartyPopper className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-green-800 dark:text-green-200" data-testid="text-trigger-celebration">
              新機能が解放されました
            </p>
            <p className="text-xs text-green-600 dark:text-green-400 mt-0.5">
              「{featureNames}」が全ユーザーに解放されました
            </p>
          </div>
          {data.nextTrigger && (
            <div className="flex-shrink-0 text-right">
              <p className="text-xs text-green-600 dark:text-green-400">
                次の解放まで あと {data.nextTrigger.remaining}社
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  if (!data.nextTrigger) return null;

  const nextFeatureNames = data.nextTrigger.featureKeys
    .map(k => featureKeyLabels[k as FeatureKey] ?? k)
    .join("・");

  return (
    <Card className="border-primary/20 bg-primary/5" data-testid="card-global-trigger-counter">
      <CardContent className="flex items-center gap-4 py-4">
        <div className="flex-shrink-0">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Target className="h-5 w-5 text-primary" />
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium" data-testid="text-trigger-remaining">
            次の機能解放まで あと <span className="text-lg font-bold text-primary">{data.nextTrigger.remaining}</span> 社
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {data.nextTrigger.threshold}社達成で「{nextFeatureNames}」が全ユーザーに解放されます
          </p>
        </div>
        <div className="flex-shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopyReferralLink}
            className="gap-1.5"
            data-testid="button-copy-referral"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{copied ? "コピー済" : "紹介リンクをコピー"}</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
