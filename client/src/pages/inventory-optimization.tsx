import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { UpsellDialog } from "@/components/upsell-dialog";
import { usePlan } from "@/hooks/use-plan";
import { formatCurrency } from "@/lib/format";
import { PackageSearch, AlertTriangle, PackageCheck, TrendingUp, RefreshCw, Package } from "lucide-react";

interface AbcAnalysisResult {
  productId: string;
  productName: string;
  sku: string | null;
  totalRevenue: number;
  totalQuantity: number;
  revenueShare: number;
  cumulativeShare: number;
  rank: "A" | "B" | "C";
  currentStock: number;
  turnoverRate: number;
}

interface ReorderPointResult {
  productId: string;
  productName: string;
  sku: string | null;
  avgDailySales: number;
  leadTimeDays: number;
  safetyStock: number;
  reorderPoint: number;
  currentStock: number;
  needsReorder: boolean;
  daysUntilStockout: number;
  recommendedOrderQty: number;
}

interface InventoryOptimizationData {
  summary: {
    totalProducts: number;
    abcDistribution: { A: number; B: number; C: number };
    reorderNeeded: number;
    overstocked: number;
    understocked: number;
    totalInventoryValue: number;
    totalReorderValue: number;
  };
  abcAnalysis: AbcAnalysisResult[];
  reorderPoints: ReorderPointResult[];
}

function getRankBadge(rank: "A" | "B" | "C") {
  switch (rank) {
    case "A":
      return <Badge variant="default" className="bg-green-600 text-white" data-testid={`badge-rank-${rank}`}>A</Badge>;
    case "B":
      return <Badge variant="default" className="bg-yellow-500 text-white" data-testid={`badge-rank-${rank}`}>B</Badge>;
    case "C":
      return <Badge variant="destructive" data-testid={`badge-rank-${rank}`}>C</Badge>;
  }
}

function getStatusBadge(item: ReorderPointResult) {
  if (item.needsReorder) {
    return <Badge variant="destructive" data-testid={`badge-status-reorder-${item.productId}`}>要発注</Badge>;
  }
  if (item.daysUntilStockout > 90) {
    return <Badge variant="default" className="bg-yellow-500 text-white" data-testid={`badge-status-overstock-${item.productId}`}>過剰</Badge>;
  }
  return <Badge variant="default" className="bg-green-600 text-white" data-testid={`badge-status-ok-${item.productId}`}>適正</Badge>;
}

export default function InventoryOptimization() {
  const { isPro, planType, isLoading: planLoading } = usePlan();
  const [showUpsell, setShowUpsell] = useState(false);
  const [leadTimeDays, setLeadTimeDays] = useState(7);
  const [inputLeadTime, setInputLeadTime] = useState("7");
  const [rankFilter, setRankFilter] = useState<"all" | "A" | "B" | "C">("all");

  const { data, isLoading, refetch, isFetching } = useQuery<InventoryOptimizationData>({
    queryKey: ["/api/os/v1/inventory-optimization", leadTimeDays],
    queryFn: async () => {
      const res = await fetch(`/api/os/v1/inventory-optimization?leadTimeDays=${leadTimeDays}`);
      if (res.status === 403) {
        setShowUpsell(true);
        throw new Error("Pro plan required");
      }
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
    enabled: isPro,
    retry: false,
  });

  if (planLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  if (!isPro) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-3 flex-wrap">
          <PackageSearch className="h-6 w-6" />
          <h1 className="text-2xl font-bold" data-testid="text-page-title">在庫最適化</h1>
          <Badge variant="secondary">Pro</Badge>
        </div>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 gap-4">
            <PackageSearch className="h-12 w-12 text-muted-foreground" />
            <p className="text-lg font-medium" data-testid="text-upsell-message">在庫最適化はProプランで利用できます</p>
            <p className="text-sm text-muted-foreground text-center max-w-md">
              ABC分析による売上貢献度分類、発注点計算、適正在庫の推奨で在庫管理を最適化します。
            </p>
            <Button onClick={() => setShowUpsell(true)} data-testid="button-upgrade-prompt">
              プランをアップグレード
            </Button>
          </CardContent>
        </Card>
        <UpsellDialog
          open={showUpsell}
          onOpenChange={setShowUpsell}
          triggerType="feature_lock"
          currentPlan={planType}
          featureName="在庫最適化"
        />
      </div>
    );
  }

  const handleRefresh = () => {
    const parsed = parseInt(inputLeadTime);
    if (!isNaN(parsed) && parsed > 0 && parsed <= 90) {
      setLeadTimeDays(parsed);
    }
  };

  const summary = data?.summary;
  const abcData = data?.abcAnalysis || [];
  const reorderData = data?.reorderPoints || [];

  const filteredAbc = rankFilter === "all" ? abcData : abcData.filter((r) => r.rank === rankFilter);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3 flex-wrap">
        <PackageSearch className="h-6 w-6" />
        <h1 className="text-2xl font-bold" data-testid="text-page-title">在庫最適化</h1>
        <Badge variant="secondary">Pro</Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">分析商品数</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <div className="text-2xl font-bold" data-testid="text-total-products">{summary?.totalProducts ?? 0}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">要発注</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <div className="text-2xl font-bold text-destructive" data-testid="text-reorder-needed">{summary?.reorderNeeded ?? 0}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">過剰在庫</CardTitle>
            <PackageCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <div className="text-2xl font-bold" data-testid="text-overstocked">{summary?.overstocked ?? 0}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">ABC分布</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <div className="flex items-center gap-2 flex-wrap" data-testid="text-abc-distribution">
                <Badge variant="default" className="bg-green-600 text-white">A: {summary?.abcDistribution.A ?? 0}</Badge>
                <Badge variant="default" className="bg-yellow-500 text-white">B: {summary?.abcDistribution.B ?? 0}</Badge>
                <Badge variant="destructive">C: {summary?.abcDistribution.C ?? 0}</Badge>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-sm font-medium text-muted-foreground">リードタイム（日）:</span>
        <Input
          type="number"
          min={1}
          max={90}
          value={inputLeadTime}
          onChange={(e) => setInputLeadTime(e.target.value)}
          className="w-20"
          data-testid="input-lead-time"
        />
        <Button
          variant="outline"
          onClick={handleRefresh}
          disabled={isFetching}
          data-testid="button-refresh"
        >
          <RefreshCw className={`h-4 w-4 mr-1 ${isFetching ? "animate-spin" : ""}`} />
          更新
        </Button>
      </div>

      <Tabs defaultValue="abc" data-testid="tabs-inventory-optimization">
        <TabsList data-testid="tabs-list">
          <TabsTrigger value="abc" data-testid="tab-abc">ABC分析</TabsTrigger>
          <TabsTrigger value="reorder" data-testid="tab-reorder">発注推奨</TabsTrigger>
        </TabsList>

        <TabsContent value="abc" className="mt-4">
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <span className="text-sm text-muted-foreground">ランク:</span>
            {(["all", "A", "B", "C"] as const).map((r) => (
              <Button
                key={r}
                variant={rankFilter === r ? "default" : "outline"}
                size="sm"
                onClick={() => setRankFilter(r)}
                data-testid={`button-filter-rank-${r}`}
              >
                {r === "all" ? "すべて" : r}
              </Button>
            ))}
          </div>

          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : filteredAbc.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground" data-testid="text-abc-empty">
                分析対象の商品がありません
              </CardContent>
            </Card>
          ) : (
            <div className="rounded-md border">
              <Table data-testid="table-abc-analysis">
                <TableHeader>
                  <TableRow>
                    <TableHead>ランク</TableHead>
                    <TableHead>商品名</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead className="text-right">売上金額</TableHead>
                    <TableHead className="text-right">売上構成比(%)</TableHead>
                    <TableHead className="text-right">累積構成比(%)</TableHead>
                    <TableHead className="text-right">在庫数</TableHead>
                    <TableHead className="text-right">回転率</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAbc.map((item) => (
                    <TableRow key={item.productId} data-testid={`row-abc-${item.productId}`}>
                      <TableCell>{getRankBadge(item.rank)}</TableCell>
                      <TableCell className="font-medium" data-testid={`text-product-name-${item.productId}`}>{item.productName}</TableCell>
                      <TableCell className="text-muted-foreground">{item.sku || "-"}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.totalRevenue)}</TableCell>
                      <TableCell className="text-right">{item.revenueShare.toFixed(1)}%</TableCell>
                      <TableCell className="text-right">{item.cumulativeShare.toFixed(1)}%</TableCell>
                      <TableCell className="text-right">{item.currentStock.toLocaleString()}</TableCell>
                      <TableCell className="text-right">{item.turnoverRate.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="reorder" className="mt-4">
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : reorderData.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground" data-testid="text-reorder-empty">
                分析対象の商品がありません
              </CardContent>
            </Card>
          ) : (
            <div className="rounded-md border">
              <Table data-testid="table-reorder-points">
                <TableHeader>
                  <TableRow>
                    <TableHead>商品名</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead className="text-right">平均日販</TableHead>
                    <TableHead className="text-right">安全在庫</TableHead>
                    <TableHead className="text-right">発注点</TableHead>
                    <TableHead className="text-right">現在庫</TableHead>
                    <TableHead className="text-right">在庫日数</TableHead>
                    <TableHead className="text-right">推奨発注数</TableHead>
                    <TableHead>ステータス</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reorderData.map((item) => (
                    <TableRow key={item.productId} data-testid={`row-reorder-${item.productId}`}>
                      <TableCell className="font-medium" data-testid={`text-reorder-product-${item.productId}`}>{item.productName}</TableCell>
                      <TableCell className="text-muted-foreground">{item.sku || "-"}</TableCell>
                      <TableCell className="text-right">{item.avgDailySales.toFixed(1)}</TableCell>
                      <TableCell className="text-right">{item.safetyStock}</TableCell>
                      <TableCell className="text-right">{item.reorderPoint}</TableCell>
                      <TableCell className="text-right">{item.currentStock.toLocaleString()}</TableCell>
                      <TableCell className="text-right">{item.daysUntilStockout >= 999 ? "-" : item.daysUntilStockout.toFixed(0)}</TableCell>
                      <TableCell className="text-right">{item.recommendedOrderQty > 0 ? item.recommendedOrderQty.toLocaleString() : "-"}</TableCell>
                      <TableCell>{getStatusBadge(item)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      <UpsellDialog
        open={showUpsell}
        onOpenChange={setShowUpsell}
        triggerType="feature_lock"
        currentPlan={planType}
        featureName="在庫最適化"
      />
    </div>
  );
}
