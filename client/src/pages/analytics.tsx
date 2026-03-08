import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { TrendingUp, ShoppingCart, DollarSign, Package, Download, BarChart3, Wallet, Trophy, Users, Lock, ArrowUpRight } from "lucide-react";
import { ManualHelpButton } from "@/components/manual-help-button";
import { usePlan } from "@/hooks/use-plan";
import { Link } from "wouter";
import { sendUpsellEvent } from "@/lib/queryClient";

interface PlatformData {
  platform: string;
  totalOrders: number;
  totalRevenue: string;
  avgOrderValue: string;
}

interface TrendData {
  date: string;
  totalOrders: number;
  totalRevenue: string;
}

interface SummaryData {
  totalOrders: number;
  totalRevenue: string;
  avgOrderValue: string;
  maxOrderValue: string;
}

interface TopProduct {
  productName: string;
  totalQuantity: number;
  totalRevenue: string;
  orderCount: number;
}

interface ProfitAnalysisSummary {
  totalRevenue: string;
  totalProfit: string;
  totalCost: string;
  totalPlatformFees: string;
  totalShippingCost: string;
  profitMargin: number;
  orderCount: number;
}

interface ProfitAnalysisPlatform {
  platform: string;
  totalRevenue: string;
  totalProfit: string;
  totalCost: string;
  totalPlatformFees: string;
  profitMargin: number;
  orderCount: number;
}

interface ProfitAnalysisData {
  summary: ProfitAnalysisSummary;
  platforms: ProfitAnalysisPlatform[];
}

interface ProductProfitRanking {
  productName: string;
  sku: string;
  totalQuantity: number;
  totalRevenue: string;
  estimatedProfit: string;
  orderCount: number;
  profitMargin: number;
}

interface CustomerLTV {
  id: number;
  canonicalName: string;
  email: string;
  totalOrders: number;
  totalSpent: string;
  totalProfit: string;
  avgOrderValue: string;
  ltv: string;
  lifetimeDays: number;
  firstOrderDate: string;
  lastOrderDate: string;
}

const platformColors: Record<string, string> = {
  amazon_jp: "hsl(var(--chart-1))",
  amazon_us: "hsl(var(--chart-2))",
  shopify: "hsl(var(--chart-3))",
  wix: "hsl(var(--chart-4))",
  rakuten: "hsl(var(--chart-5))",
  yahoo_shopping: "#FF9900",
  au_pay: "#E85298",
  mercari_shops: "#FF0211",
  base: "#FFD400",
  stores_jp: "#1DA1F2",
  color_me: "#E91E63",
  makeshop: "#4A148C",
  futureshop: "#00ACC1",
  qoo10: "#E53935",
  ebay: "#0064D2",
  etsy: "#F56400",
};

const platformLabels: Record<string, string> = {
  amazon_jp: "Amazon JP",
  amazon_us: "Amazon US",
  shopify: "Shopify",
  wix: "WIX",
  rakuten: "楽天市場",
  yahoo_shopping: "Yahoo!ショッピング",
  au_pay: "au PAY マーケット",
  mercari_shops: "メルカリShops",
  base: "BASE",
  stores_jp: "STORES",
  color_me: "カラーミーショップ",
  makeshop: "MakeShop",
  futureshop: "futureshop",
  qoo10: "Qoo10",
  ebay: "eBay",
  etsy: "Etsy",
};

const formatCurrency = (value: string | number) => {
  const num = typeof value === "string" ? parseFloat(value) : value;
  return new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY", maximumFractionDigits: 0 }).format(num);
};

const formatYen = (value: number) => {
  if (value >= 1000000) {
    return `¥${(value / 1000000).toFixed(1)}M`;
  } else if (value >= 1000) {
    return `¥${(value / 1000).toFixed(0)}K`;
  }
  return `¥${value}`;
};

function PlanUpgradeCard({ title, icon: Icon, description }: { title: string; icon: any; description: string }) {
  return (
    <Card className="border-dashed">
      <CardContent className="py-6">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-muted">
            <Lock className="h-5 w-5 text-muted-foreground" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-0.5">
              <Icon className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium text-sm">{title}</span>
              <Badge variant="outline" className="text-xs">Standard</Badge>
            </div>
            <p className="text-xs text-muted-foreground">{description}</p>
          </div>
          <Link href="/plan">
            <Button variant="outline" size="sm" data-testid="button-upgrade-plan">
              <ArrowUpRight className="h-3.5 w-3.5 mr-1" />
              詳細版へ
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Analytics() {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [period, setPeriod] = useState("daily");
  const { isPaid, isFeatureAvailable } = usePlan();
  const hasDetailedProfit = isFeatureAvailable("detailedProfitAnalysis");

  useEffect(() => {
    sendUpsellEvent("report_view_weekly_3plus", "usage", { page: "analytics" });
    fetch("/api/activity/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activityType: "analytics_visit" }),
    }).catch(() => {});
  }, []);

  const queryParams = new URLSearchParams();
  if (dateFrom) queryParams.set("dateFrom", dateFrom);
  if (dateTo) queryParams.set("dateTo", dateTo);

  const trendParams = new URLSearchParams(queryParams);
  trendParams.set("period", period);

  const { data: summaryData, isLoading: isSummaryLoading } = useQuery<SummaryData>({
    queryKey: ["/api/analytics/summary", dateFrom, dateTo],
    queryFn: async () => {
      const res = await fetch(`/api/analytics/summary?${queryParams}`);
      return res.json();
    },
  });

  const { data: platformData, isLoading: isPlatformLoading } = useQuery<PlatformData[]>({
    queryKey: ["/api/analytics/platform-comparison", dateFrom, dateTo],
    queryFn: async () => {
      const res = await fetch(`/api/analytics/platform-comparison?${queryParams}`);
      return res.json();
    },
  });

  const { data: trendData, isLoading: isTrendLoading } = useQuery<TrendData[]>({
    queryKey: ["/api/analytics/revenue-trend", dateFrom, dateTo, period],
    queryFn: async () => {
      const res = await fetch(`/api/analytics/revenue-trend?${trendParams}`);
      return res.json();
    },
  });

  const { data: topProducts, isLoading: isProductsLoading } = useQuery<TopProduct[]>({
    queryKey: ["/api/analytics/top-products", dateFrom, dateTo],
    queryFn: async () => {
      const res = await fetch(`/api/analytics/top-products?${queryParams}`);
      return res.json();
    },
  });

  const { data: profitData, isLoading: isProfitLoading } = useQuery<any>({
    queryKey: ["/api/analytics/profit-analysis", dateFrom, dateTo],
    queryFn: async () => {
      const res = await fetch(`/api/analytics/profit-analysis?${queryParams}`);
      return res.json();
    },
  });

  const { data: productProfitRanking, isLoading: isProductProfitLoading } = useQuery<ProductProfitRanking[]>({
    queryKey: ["/api/analytics/product-profit-ranking", dateFrom, dateTo],
    queryFn: async () => {
      const params = new URLSearchParams(queryParams);
      params.set("limit", "10");
      const res = await fetch(`/api/analytics/product-profit-ranking?${params}`);
      return res.json();
    },
    enabled: hasDetailedProfit,
  });

  const { data: customerLtvData, isLoading: isCustomerLtvLoading } = useQuery<any>({
    queryKey: ["/api/analytics/customer-ltv"],
    queryFn: async () => {
      const res = await fetch(`/api/analytics/customer-ltv?limit=20`);
      return res.json();
    },
  });

  const handleExportCSV = (type: string) => {
    const params = new URLSearchParams();
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);
    params.set("type", type);
    sendUpsellEvent("csv_export_frequent", "usage", { exportType: type });
    window.open(`/api/analytics/export-csv?${params}`, "_blank");
  };

  const chartPlatformData = Array.isArray(platformData) ? platformData.map(d => ({
    ...d,
    name: platformLabels[d.platform] || d.platform,
    revenue: parseFloat(d.totalRevenue),
    fill: platformColors[d.platform] || "hsl(var(--chart-1))",
  })) : [];

  const chartTrendData = Array.isArray(trendData) ? trendData.map(d => ({
    ...d,
    revenue: parseFloat(d.totalRevenue),
  })) : [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-analytics-title">売上・利益分析</h1>
          <p className="text-muted-foreground">プラットフォーム別比較・期間指定レポート</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            onClick={() => handleExportCSV("revenue")}
            data-testid="button-export-revenue-csv"
          >
            <Download className="h-4 w-4 mr-2" />
            売上CSV
          </Button>
          <Button
            variant="outline"
            onClick={() => handleExportCSV("platform")}
            data-testid="button-export-platform-csv"
          >
            <Download className="h-4 w-4 mr-2" />
            PF別CSV
          </Button>
          <ManualHelpButton sectionId="analytics" />
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end flex-wrap">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-muted-foreground">開始日</label>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                }}
                data-testid="input-date-from"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-muted-foreground">終了日</label>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                data-testid="input-date-to"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-muted-foreground">集計期間</label>
              <Select
                value={period}
                onValueChange={(val) => {
                  setPeriod(val);
                }}
              >
                <SelectTrigger data-testid="select-period" className="w-[140px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily" data-testid="select-period-daily">日別</SelectItem>
                  <SelectItem value="monthly">月別</SelectItem>
                  <SelectItem value="yearly">年別</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              variant="outline"
              onClick={() => { setDateFrom(""); setDateTo(""); }}
              data-testid="button-reset-filters"
            >
              リセット
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {isSummaryLoading ? (
          [...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-20" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-24" />
              </CardContent>
            </Card>
          ))
        ) : (
          <>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">総売上</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-summary-revenue">
                  {formatCurrency(summaryData?.totalRevenue || "0")}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">注文件数</CardTitle>
                <ShoppingCart className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-summary-orders">
                  {summaryData?.totalOrders ?? 0}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">平均注文額</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-summary-avg">
                  {formatCurrency(summaryData?.avgOrderValue || "0")}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">最大注文額</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-summary-max">
                  {formatCurrency(summaryData?.maxOrderValue || "0")}
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              プラットフォーム別売上
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isPlatformLoading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : chartPlatformData.length > 0 ? (
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartPlatformData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 12 }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={formatYen}
                      tick={{ fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      formatter={(value: number) => [formatCurrency(value), "売上"]}
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Bar dataKey="revenue" radius={[4, 4, 0, 0]}>
                      {chartPlatformData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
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
              売上推移
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isTrendLoading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : chartTrendData.length > 0 ? (
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartTrendData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11 }}
                      tickLine={false}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      tickFormatter={formatYen}
                      tick={{ fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      formatter={(value: number) => [formatCurrency(value), "売上"]}
                      contentStyle={{
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="revenue"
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

      <Card>
        <CardHeader>
          <CardTitle>プラットフォーム別比較</CardTitle>
        </CardHeader>
        <CardContent>
          {isPlatformLoading ? (
            <Skeleton className="h-[200px] w-full" />
          ) : platformData && platformData.length > 0 ? (
            <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>プラットフォーム</TableHead>
                  <TableHead className="text-right">注文件数</TableHead>
                  <TableHead className="text-right">売上合計</TableHead>
                  <TableHead className="text-right">平均注文額</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {platformData.map((row) => (
                  <TableRow key={row.platform} data-testid={`row-platform-${row.platform}`}>
                    <TableCell className="font-medium">
                      {platformLabels[row.platform] || row.platform}
                    </TableCell>
                    <TableCell className="text-right">{row.totalOrders}</TableCell>
                    <TableCell className="text-right">{formatCurrency(row.totalRevenue)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(row.avgOrderValue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <BarChart3 className="h-12 w-12 text-muted-foreground/50 mb-3" />
              <p className="text-sm text-muted-foreground">データがありません</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-4 w-4" />
            商品ランキング（売上順）
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isProductsLoading ? (
            <Skeleton className="h-[300px] w-full" />
          ) : topProducts && topProducts.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">順位</TableHead>
                  <TableHead>商品名</TableHead>
                  <TableHead className="text-right">販売数</TableHead>
                  <TableHead className="text-right">注文件数</TableHead>
                  <TableHead className="text-right">売上合計</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topProducts.map((product, index) => (
                  <TableRow key={product.productName} data-testid={`row-product-${index}`}>
                    <TableCell className="font-medium text-muted-foreground">{index + 1}</TableCell>
                    <TableCell className="font-medium">{product.productName}</TableCell>
                    <TableCell className="text-right">{product.totalQuantity}</TableCell>
                    <TableCell className="text-right">{product.orderCount}</TableCell>
                    <TableCell className="text-right">{formatCurrency(product.totalRevenue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Package className="h-12 w-12 text-muted-foreground/50 mb-3" />
              <p className="text-sm text-muted-foreground">データがありません</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="h-4 w-4" />
            {hasDetailedProfit ? "利益分析" : "概算利益（簡易）"}
            {!hasDetailedProfit && <Badge variant="outline" className="text-xs">簡易版</Badge>}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {isProfitLoading ? (
            <Skeleton className="h-[200px] w-full" />
          ) : profitData?.summary ? (
            <>
              {hasDetailedProfit ? (
                <>
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">総利益</CardTitle>
                        <Wallet className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold" data-testid="text-profit-total">
                          {formatCurrency(profitData.summary.totalProfit)}
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">原価合計</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold" data-testid="text-profit-cost">
                          {formatCurrency(profitData.summary.totalCost)}
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">手数料合計</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold" data-testid="text-profit-fees">
                          {formatCurrency(profitData.summary.totalPlatformFees)}
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">利益率</CardTitle>
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold" data-testid="text-profit-margin">
                          {profitData.summary.profitMargin.toFixed(1)}%
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {Array.isArray(profitData.platforms) && profitData.platforms.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>プラットフォーム</TableHead>
                          <TableHead className="text-right">売上</TableHead>
                          <TableHead className="text-right">利益</TableHead>
                          <TableHead className="text-right">原価</TableHead>
                          <TableHead className="text-right">手数料</TableHead>
                          <TableHead className="text-right">利益率</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {profitData.platforms.map((row: ProfitAnalysisPlatform) => (
                          <TableRow key={row.platform} data-testid={`row-profit-platform-${row.platform}`}>
                            <TableCell className="font-medium">
                              {platformLabels[row.platform] || row.platform}
                            </TableCell>
                            <TableCell className="text-right">{formatCurrency(row.totalRevenue)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(row.totalProfit)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(row.totalCost)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(row.totalPlatformFees)}</TableCell>
                            <TableCell className="text-right">{row.profitMargin.toFixed(1)}%</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-8 text-center">
                      <Wallet className="h-12 w-12 text-muted-foreground/50 mb-3" />
                      <p className="text-sm text-muted-foreground">データがありません</p>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="grid gap-4 md:grid-cols-3">
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">概算利益</CardTitle>
                        <Wallet className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold" data-testid="text-profit-total-simple">
                          {formatCurrency(profitData.summary.totalProfit)}
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">売上</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold" data-testid="text-revenue-simple">
                          {formatCurrency(profitData.summary.totalRevenue)}
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">利益率</CardTitle>
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold" data-testid="text-profit-margin-simple">
                          {profitData.summary.profitMargin?.toFixed(1) ?? "0.0"}%
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                  <PlanUpgradeCard
                    title="詳細利益分析（SKU別・チャネル別）"
                    icon={Wallet}
                    description="原価・手数料・送料の内訳、プラットフォーム別利益率、SKU別利益ランキングなど詳細な分析。"
                  />
                </>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Wallet className="h-12 w-12 text-muted-foreground/50 mb-3" />
              <p className="text-sm text-muted-foreground">データがありません</p>
            </div>
          )}
        </CardContent>
      </Card>

      {hasDetailedProfit ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-4 w-4" />
              商品別利益ランキング
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isProductProfitLoading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : Array.isArray(productProfitRanking) && productProfitRanking.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">順位</TableHead>
                    <TableHead>商品名</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead className="text-right">販売数</TableHead>
                    <TableHead className="text-right">売上</TableHead>
                    <TableHead className="text-right">推定利益</TableHead>
                    <TableHead className="text-right">利益率</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {productProfitRanking.map((product, index) => (
                    <TableRow key={`${product.sku}-${index}`} data-testid={`row-product-profit-${index}`}>
                      <TableCell className="font-medium text-muted-foreground">{index + 1}</TableCell>
                      <TableCell className="font-medium">{product.productName}</TableCell>
                      <TableCell className="text-muted-foreground">{product.sku}</TableCell>
                      <TableCell className="text-right">{product.totalQuantity}</TableCell>
                      <TableCell className="text-right">{formatCurrency(product.totalRevenue)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(product.estimatedProfit)}</TableCell>
                      <TableCell className="text-right">{product.profitMargin.toFixed(1)}%</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Trophy className="h-12 w-12 text-muted-foreground/50 mb-3" />
                <p className="text-sm text-muted-foreground">データがありません</p>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <PlanUpgradeCard
          title="商品別利益ランキング（SKU別詳細）"
          icon={Trophy}
          description="SKU単位の利益率分析・販売数・推定利益のランキング表示。"
        />
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            {hasDetailedProfit ? "顧客LTVランキング" : "基本LTV（簡易）"}
            {!hasDetailedProfit && <Badge variant="outline" className="text-xs">簡易版</Badge>}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isCustomerLtvLoading ? (
            <Skeleton className="h-[200px] w-full" />
          ) : (() => {
            const isSimplified = customerLtvData?.simplified;
            const ltvList: any[] = isSimplified ? (customerLtvData?.data || []) : (Array.isArray(customerLtvData) ? customerLtvData : []);
            if (ltvList.length === 0) {
              return (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Users className="h-12 w-12 text-muted-foreground/50 mb-3" />
                  <p className="text-sm text-muted-foreground">データがありません</p>
                </div>
              );
            }
            return (
              <div className="space-y-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10">順位</TableHead>
                      <TableHead>顧客名</TableHead>
                      {!isSimplified && <TableHead>メール</TableHead>}
                      <TableHead className="text-right">注文回数</TableHead>
                      <TableHead className="text-right">累計購入額</TableHead>
                      <TableHead className="text-right">LTV</TableHead>
                      {!isSimplified && <TableHead className="text-right">平均注文額</TableHead>}
                      {!isSimplified && <TableHead className="text-right">顧客期間(日)</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ltvList.map((customer: any, index: number) => (
                      <TableRow key={customer.id} data-testid={`row-customer-ltv-${index}`}>
                        <TableCell className="font-medium text-muted-foreground">{index + 1}</TableCell>
                        <TableCell className="font-medium">{customer.canonicalName}</TableCell>
                        {!isSimplified && <TableCell className="text-muted-foreground">{customer.email}</TableCell>}
                        <TableCell className="text-right">{customer.totalOrders}</TableCell>
                        <TableCell className="text-right">{formatCurrency(customer.totalSpent)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(customer.ltv)}</TableCell>
                        {!isSimplified && <TableCell className="text-right">{formatCurrency(customer.avgOrderValue)}</TableCell>}
                        {!isSimplified && <TableCell className="text-right">{customer.lifetimeDays}</TableCell>}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {isSimplified && (
                  <PlanUpgradeCard
                    title="正確なLTV分析（セグメント別）"
                    icon={Users}
                    description="顧客セグメント別のLTV分析、メール・平均注文額・顧客期間など詳細な指標を表示。"
                  />
                )}
              </div>
            );
          })()}
        </CardContent>
      </Card>

    </div>
  );
}
