import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { usePlan } from "@/hooks/use-plan";
import type { MonthlyReport } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UpsellDialog } from "@/components/upsell-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  FileBarChart,
  TrendingUp,
  TrendingDown,
  Minus,
  DollarSign,
  ShoppingCart,
  Percent,
  Megaphone,
  Loader2,
  Plus,
  Eye,
  ChevronUp,
  ChevronDown,
} from "lucide-react";

const platformLabels: Record<string, string> = {
  amazon_jp: "Amazon JP",
  amazon_us: "Amazon US",
  shopify: "Shopify",
  wix: "Wix",
  rakuten: "楽天",
  yahoo_shopping: "Yahoo!ショッピング",
  au_pay: "au PAY",
  mercari_shops: "メルカリShops",
  base: "BASE",
  stores_jp: "STORES",
  color_me: "カラーミー",
  makeshop: "MakeShop",
  futureshop: "futureshop",
  qoo10: "Qoo10",
  ebay: "eBay",
  etsy: "Etsy",
};

function formatCurrency(amount: string | number): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  return new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" }).format(num);
}

function formatPercent(value: string | number): string {
  const num = typeof value === "string" ? parseFloat(value) : value;
  return `${num.toFixed(1)}%`;
}

function ChangeIndicator({ value }: { value: number }) {
  if (value > 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-green-600 dark:text-green-400" data-testid="change-positive">
        <ChevronUp className="h-4 w-4" />
        +{value.toFixed(1)}%
      </span>
    );
  }
  if (value < 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-red-600 dark:text-red-400" data-testid="change-negative">
        <ChevronDown className="h-4 w-4" />
        {value.toFixed(1)}%
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-0.5 text-muted-foreground" data-testid="change-neutral">
      <Minus className="h-4 w-4" />
      0%
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "completed") {
    return <Badge variant="default" data-testid="status-completed">完了</Badge>;
  }
  if (status === "generating") {
    return <Badge variant="secondary" data-testid="status-generating">生成中</Badge>;
  }
  return <Badge variant="destructive" data-testid="status-failed">失敗</Badge>;
}

export default function Reports() {
  const { toast } = useToast();
  const { isPro, planType } = usePlan();
  const [upsellOpen, setUpsellOpen] = useState(false);
  const [generateDialogOpen, setGenerateDialogOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<MonthlyReport | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [generateYear, setGenerateYear] = useState(String(new Date().getFullYear()));
  const [generateMonth, setGenerateMonth] = useState(String(new Date().getMonth() + 1));

  const { data: reports, isLoading, error } = useQuery<MonthlyReport[]>({
    queryKey: ["/api/analytics/reports"],
    enabled: isPro,
  });

  const generateMutation = useMutation({
    mutationFn: async ({ year, month }: { year: number; month: number }) => {
      const res = await apiRequest("POST", "/api/analytics/reports/generate", { year, month });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/analytics/reports"] });
      setGenerateDialogOpen(false);
      toast({ title: "レポート生成完了", description: "月次レポートが正常に生成されました。" });
    },
    onError: (error: any) => {
      toast({ title: "エラー", description: error?.message || "レポートの生成に失敗しました。", variant: "destructive" });
    },
  });

  if (!isPro) {
    return (
      <div className="p-6 space-y-6" data-testid="reports-page">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-page-title">月次レポート</h1>
            <p className="text-muted-foreground">月次の売上・利益レポートを自動生成します</p>
          </div>
        </div>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 gap-4">
            <FileBarChart className="h-12 w-12 text-muted-foreground" />
            <p className="text-lg font-medium">月次レポートはProプランで利用できます</p>
            <p className="text-sm text-muted-foreground">毎月の売上・利益を自動でレポート化し、プラットフォーム別の分析や前月比較が可能になります。</p>
            <Button onClick={() => setUpsellOpen(true)} data-testid="button-upgrade-pro">
              Proプランにアップグレード
            </Button>
          </CardContent>
        </Card>
        <UpsellDialog
          open={upsellOpen}
          onOpenChange={setUpsellOpen}
          triggerType="feature_lock"
          currentPlan={planType}
          featureName="月次レポート"
        />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="p-6 space-y-6" data-testid="reports-page-loading">
        <Skeleton className="h-8 w-48" />
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      </div>
    );
  }

  const handleViewDetail = (report: MonthlyReport) => {
    setSelectedReport(report);
    setDetailDialogOpen(true);
  };

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i);
  const months = Array.from({ length: 12 }, (_, i) => i + 1);

  return (
    <div className="p-6 space-y-6" data-testid="reports-page">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">月次レポート</h1>
          <p className="text-muted-foreground">月次の売上・利益レポートを自動生成します</p>
        </div>
        <Button onClick={() => setGenerateDialogOpen(true)} data-testid="button-generate-report">
          <Plus className="h-4 w-4 mr-1" />
          レポート生成
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">レポート一覧</CardTitle>
        </CardHeader>
        <CardContent>
          {!reports || reports.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3" data-testid="empty-reports">
              <FileBarChart className="h-10 w-10 text-muted-foreground" />
              <p className="text-muted-foreground">まだレポートがありません</p>
              <p className="text-sm text-muted-foreground">「レポート生成」ボタンから手動で生成するか、毎月1日に自動生成されます。</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table data-testid="reports-table">
                <TableHeader>
                  <TableRow>
                    <TableHead>期間</TableHead>
                    <TableHead className="text-right">売上</TableHead>
                    <TableHead className="text-right">利益</TableHead>
                    <TableHead className="text-right">利益率</TableHead>
                    <TableHead className="text-right">注文数</TableHead>
                    <TableHead>ステータス</TableHead>
                    <TableHead>操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reports.map((report) => (
                    <TableRow key={report.id} data-testid={`report-row-${report.id}`}>
                      <TableCell data-testid={`text-period-${report.id}`}>
                        {report.year}年{report.month}月
                      </TableCell>
                      <TableCell className="text-right" data-testid={`text-revenue-${report.id}`}>
                        {formatCurrency(report.totalRevenue)}
                      </TableCell>
                      <TableCell className="text-right" data-testid={`text-profit-${report.id}`}>
                        {formatCurrency(report.totalProfit)}
                      </TableCell>
                      <TableCell className="text-right" data-testid={`text-margin-${report.id}`}>
                        {formatPercent(report.profitMargin || "0")}
                      </TableCell>
                      <TableCell className="text-right" data-testid={`text-orders-${report.id}`}>
                        {report.totalOrders.toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={report.status} />
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleViewDetail(report)}
                          disabled={report.status !== "completed"}
                          data-testid={`button-view-${report.id}`}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          詳細
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={generateDialogOpen} onOpenChange={setGenerateDialogOpen}>
        <DialogContent data-testid="generate-dialog">
          <DialogHeader>
            <DialogTitle>レポート生成</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="text-sm font-medium mb-1 block">年</label>
                <Select value={generateYear} onValueChange={setGenerateYear}>
                  <SelectTrigger data-testid="select-year">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {years.map((y) => (
                      <SelectItem key={y} value={String(y)}>{y}年</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1">
                <label className="text-sm font-medium mb-1 block">月</label>
                <Select value={generateMonth} onValueChange={setGenerateMonth}>
                  <SelectTrigger data-testid="select-month">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {months.map((m) => (
                      <SelectItem key={m} value={String(m)}>{m}月</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGenerateDialogOpen(false)} data-testid="button-cancel-generate">
              キャンセル
            </Button>
            <Button
              onClick={() => generateMutation.mutate({ year: parseInt(generateYear), month: parseInt(generateMonth) })}
              disabled={generateMutation.isPending}
              data-testid="button-confirm-generate"
            >
              {generateMutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
              生成する
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto" data-testid="detail-dialog">
          {selectedReport && (
            <>
              <DialogHeader>
                <DialogTitle data-testid="text-detail-title">
                  {selectedReport.year}年{selectedReport.month}月 月次レポート
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-6 py-4">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <Card>
                    <CardContent className="pt-4 pb-3">
                      <div className="flex items-center gap-2 mb-1">
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">売上</span>
                      </div>
                      <p className="text-lg font-bold" data-testid="text-detail-revenue">
                        {formatCurrency(selectedReport.totalRevenue)}
                      </p>
                      {selectedReport.previousMonthComparison && (
                        <ChangeIndicator value={selectedReport.previousMonthComparison.revenueChange} />
                      )}
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-4 pb-3">
                      <div className="flex items-center gap-2 mb-1">
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">利益</span>
                      </div>
                      <p className="text-lg font-bold" data-testid="text-detail-profit">
                        {formatCurrency(selectedReport.totalProfit)}
                      </p>
                      {selectedReport.previousMonthComparison && (
                        <ChangeIndicator value={selectedReport.previousMonthComparison.profitChange} />
                      )}
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-4 pb-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Percent className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">利益率</span>
                      </div>
                      <p className="text-lg font-bold" data-testid="text-detail-margin">
                        {formatPercent(selectedReport.profitMargin || "0")}
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-4 pb-3">
                      <div className="flex items-center gap-2 mb-1">
                        <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">注文数</span>
                      </div>
                      <p className="text-lg font-bold" data-testid="text-detail-orders">
                        {selectedReport.totalOrders.toLocaleString()}
                      </p>
                      {selectedReport.previousMonthComparison && (
                        <ChangeIndicator value={selectedReport.previousMonthComparison.orderChange} />
                      )}
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-4 pb-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Megaphone className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">広告費</span>
                      </div>
                      <p className="text-lg font-bold" data-testid="text-detail-adcost">
                        {formatCurrency(selectedReport.totalAdCost)}
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-4 pb-3">
                      <div className="flex items-center gap-2 mb-1">
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-muted-foreground">平均注文額</span>
                      </div>
                      <p className="text-lg font-bold" data-testid="text-detail-avg-order">
                        {formatCurrency(selectedReport.avgOrderValue || "0")}
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {selectedReport.platformBreakdown && selectedReport.platformBreakdown.length > 0 && (
                  <div>
                    <h3 className="text-base font-semibold mb-3">プラットフォーム別内訳</h3>
                    <div className="overflow-x-auto">
                      <Table data-testid="platform-breakdown-table">
                        <TableHeader>
                          <TableRow>
                            <TableHead>プラットフォーム</TableHead>
                            <TableHead className="text-right">売上</TableHead>
                            <TableHead className="text-right">利益</TableHead>
                            <TableHead className="text-right">注文数</TableHead>
                            <TableHead className="text-right">広告費</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {selectedReport.platformBreakdown.map((item, idx) => (
                            <TableRow key={idx} data-testid={`platform-row-${idx}`}>
                              <TableCell>{platformLabels[item.platform] || item.platform}</TableCell>
                              <TableCell className="text-right">{formatCurrency(item.revenue)}</TableCell>
                              <TableCell className="text-right">{formatCurrency(item.profit)}</TableCell>
                              <TableCell className="text-right">{item.orders.toLocaleString()}</TableCell>
                              <TableCell className="text-right">{formatCurrency(item.adCost)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                )}

                {selectedReport.topProducts && selectedReport.topProducts.length > 0 && (
                  <div>
                    <h3 className="text-base font-semibold mb-3">売上上位商品（Top 10）</h3>
                    <div className="overflow-x-auto">
                      <Table data-testid="top-products-table">
                        <TableHeader>
                          <TableRow>
                            <TableHead>#</TableHead>
                            <TableHead>商品名</TableHead>
                            <TableHead className="text-right">売上</TableHead>
                            <TableHead className="text-right">数量</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {selectedReport.topProducts.map((product, idx) => (
                            <TableRow key={idx} data-testid={`product-row-${idx}`}>
                              <TableCell>{idx + 1}</TableCell>
                              <TableCell>{product.productName}</TableCell>
                              <TableCell className="text-right">{formatCurrency(product.revenue)}</TableCell>
                              <TableCell className="text-right">{product.quantity.toLocaleString()}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                )}

                {selectedReport.previousMonthComparison && (
                  <div>
                    <h3 className="text-base font-semibold mb-3">前月比較</h3>
                    <div className="grid grid-cols-3 gap-4">
                      <Card>
                        <CardContent className="pt-4 pb-3 text-center">
                          <p className="text-sm text-muted-foreground mb-1">売上変動</p>
                          <ChangeIndicator value={selectedReport.previousMonthComparison.revenueChange} />
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="pt-4 pb-3 text-center">
                          <p className="text-sm text-muted-foreground mb-1">利益変動</p>
                          <ChangeIndicator value={selectedReport.previousMonthComparison.profitChange} />
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="pt-4 pb-3 text-center">
                          <p className="text-sm text-muted-foreground mb-1">注文数変動</p>
                          <ChangeIndicator value={selectedReport.previousMonthComparison.orderChange} />
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
