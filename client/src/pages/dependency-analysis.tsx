import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { GitBranch, Play, Store, Box, Users, BarChart3 } from "lucide-react";
import { ManualHelpButton } from "@/components/manual-help-button";
import { usePlan } from "@/hooks/use-plan";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface PlatformBreakdown {
  platform: string;
  revenue: number;
  percentage: number;
}

interface DependencyDetails {
  platformBreakdown?: PlatformBreakdown[];
  [key: string]: unknown;
}

interface DependencyMetric {
  id: number;
  mallDependencyRate: number;
  skuConcentrationRate: number;
  customerDependencyRate: number;
  hhi: number;
  details: DependencyDetails | null;
  calculatedAt: string;
}

function getColorClass(value: number): string {
  if (value < 60) return "text-green-600 dark:text-green-400";
  if (value < 80) return "text-yellow-600 dark:text-yellow-400";
  return "text-red-600 dark:text-red-400";
}

function getHhiRisk(hhi: number): { label: string; color: string } {
  if (hhi < 1500) return { label: "低リスク", color: "text-green-600 dark:text-green-400" };
  if (hhi < 2500) return { label: "中リスク", color: "text-yellow-600 dark:text-yellow-400" };
  return { label: "高リスク", color: "text-red-600 dark:text-red-400" };
}

export default function DependencyAnalysis() {
  const { toast } = useToast();
  const { isPaid, isLoading: planLoading } = usePlan();

  const { data: metric, isLoading } = useQuery<DependencyMetric | null>({
    queryKey: ["/api/os/v1/dependency-analysis"],
  });

  const calculate = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/os/v1/dependency-analysis/calculate");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/os/v1/dependency-analysis"] });
      toast({ title: "分析完了", description: "依存度分析が完了しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "分析の実行に失敗しました", variant: "destructive" });
    },
  });

  const platformBreakdown = metric?.details?.platformBreakdown;
  const chartData = platformBreakdown?.map((p) => ({
    name: p.platform,
    revenue: p.revenue,
    percentage: p.percentage,
  })) || [];

  const hhiRisk = metric ? getHhiRisk(metric.hhi) : null;

  if (!planLoading && !isPaid) {
    return (
      <div className="p-6 space-y-6" data-testid="dependency-analysis-upsell">
        <h1 className="text-2xl font-semibold flex items-center gap-2"><GitBranch className="h-6 w-6" />依存度分析</h1>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 gap-4">
            <GitBranch className="h-12 w-12 text-muted-foreground" />
            <p className="text-lg font-medium">この機能はStandardプラン以上でご利用いただけます</p>
            <p className="text-sm text-muted-foreground text-center">チャネル依存度分析・HHI計算はStandard / Proプランの機能です。</p>
            <p className="text-sm text-muted-foreground">プランのアップグレードについては担当者にお問い合わせください。</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2" data-testid="text-dependency-title">
            <GitBranch className="h-6 w-6" />
            依存度分析
          </h1>
          <p className="text-muted-foreground">モール・SKU・顧客の依存度を可視化</p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => calculate.mutate()}
            disabled={calculate.isPending}
            data-testid="button-run-analysis"
          >
            <Play className="h-4 w-4 mr-2" />
            {calculate.isPending ? "分析中..." : "分析実行"}
          </Button>
          <ManualHelpButton sectionId="dependency-analysis" />
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2"><Skeleton className="h-4 w-20" /></CardHeader>
              <CardContent><Skeleton className="h-8 w-16" /></CardContent>
            </Card>
          ))}
        </div>
      ) : metric ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">モール依存率</CardTitle>
                <Store className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${getColorClass(metric.mallDependencyRate)}`} data-testid="text-mall-dependency">
                  {metric.mallDependencyRate.toFixed(1)}%
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">SKU集中率</CardTitle>
                <Box className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${getColorClass(metric.skuConcentrationRate)}`} data-testid="text-sku-concentration">
                  {metric.skuConcentrationRate.toFixed(1)}%
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">顧客依存率</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${getColorClass(metric.customerDependencyRate)}`} data-testid="text-customer-dependency">
                  {metric.customerDependencyRate.toFixed(1)}%
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">HHI</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-hhi">
                  {metric.hhi.toLocaleString()}
                </div>
              </CardContent>
            </Card>
          </div>

          {chartData.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4" />
                  プラットフォーム別売上構成
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis type="number" tickFormatter={(v) => `¥${(v / 10000).toFixed(0)}万`} tick={{ fontSize: 11 }} />
                      <YAxis dataKey="name" type="category" tick={{ fontSize: 12 }} width={100} />
                      <Tooltip
                        formatter={(value: number) => [
                          new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY", maximumFractionDigits: 0 }).format(value),
                          "売上",
                        ]}
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                        }}
                      />
                      <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}

          {hhiRisk && (
            <Card>
              <CardHeader>
                <CardTitle>リスク評価</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  <span className="text-muted-foreground">HHIリスクレベル:</span>
                  <Badge variant="outline" className="no-default-hover-elevate no-default-active-elevate">
                    <span className={`font-semibold ${hhiRisk.color}`} data-testid="text-hhi-risk">{hhiRisk.label}</span>
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  HHI (ハーフィンダール・ハーシュマン指数): {metric.hhi.toLocaleString()} — {hhiRisk.label}
                </p>
              </CardContent>
            </Card>
          )}
        </>
      ) : (
        <Card>
          <CardContent className="py-12">
            <div className="flex flex-col items-center justify-center text-center">
              <GitBranch className="h-12 w-12 text-muted-foreground/50 mb-3" />
              <p className="text-sm text-muted-foreground" data-testid="text-empty-state">
                分析実行ボタンをクリックして初回の分析を行ってください
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
