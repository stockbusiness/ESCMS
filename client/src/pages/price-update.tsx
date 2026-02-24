import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Store,
  CheckCircle,
  XCircle,
  AlertTriangle,
  DollarSign,
  Package,
  RefreshCw,
  ArrowRight,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { formatJapaneseDate } from "@/lib/format";

const platformNames: Record<string, string> = {
  amazon_jp: "Amazon JP",
  amazon_us: "Amazon US",
  shopify: "Shopify",
  wix: "WIX",
  rakuten: "楽天市場",
  yahoo_shopping: "Yahoo!ショッピング",
  base: "BASE",
  color_me: "カラーミーショップ",
  qoo10: "Qoo10",
  ebay: "eBay",
  etsy: "Etsy",
  makeshop: "MakeShop",
  au_pay: "au PAY マーケット",
  mercari_shops: "メルカリShops",
  stores_jp: "STORES",
  futureshop: "futureshop",
};

interface Product {
  id: string;
  name: string;
  sku: string;
  unitPrice: number;
  description: string;
  category: string;
  isActive: boolean;
}

interface StoreInfo {
  id: string;
  name: string;
  platform: string;
  isActive: boolean;
}

interface PriceUpdateLog {
  id: string;
  organizationId: string;
  storeId: string;
  productId: string;
  productTitle: string;
  sku: string;
  previousPrice: string | null;
  newPrice: string;
  status: string;
  errorMessage: string | null;
  createdAt: string;
}

function ProductsSkeleton() {
  return (
    <div className="space-y-2">
      {[1, 2, 3, 4, 5].map((i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}

function LogsSkeleton() {
  return (
    <div className="space-y-2">
      {[1, 2, 3, 4, 5].map((i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}

export default function PriceUpdate() {
  const [activeTab, setActiveTab] = useState("products");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedStoreIds, setSelectedStoreIds] = useState<string[]>([]);
  const [newPrice, setNewPrice] = useState("");
  const { toast } = useToast();

  const { data: products, isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const { data: stores, isLoading: storesLoading } = useQuery<StoreInfo[]>({
    queryKey: ["/api/stores"],
  });

  const {
    data: logs,
    isLoading: logsLoading,
    refetch: refetchLogs,
  } = useQuery<PriceUpdateLog[]>({
    queryKey: ["/api/price-update/logs", "?limit=50"],
    enabled: activeTab === "logs",
  });

  const activeStores = stores?.filter((s) => s.isActive) ?? [];

  const updateMutation = useMutation({
    mutationFn: async ({
      productId,
      newPrice,
      storeIds,
    }: {
      productId: string;
      newPrice: number;
      storeIds: string[];
    }) => {
      const res = await apiRequest("POST", "/api/price-update/update", {
        productId,
        newPrice,
        storeIds,
      });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/price-update/logs"] });
      setDialogOpen(false);
      setSelectedProduct(null);
      setSelectedStoreIds([]);
      setNewPrice("");
      const updated = data?.updatedCount || 0;
      const failed = data?.failedCount || 0;
      const unsupported = data?.unsupportedCount || 0;
      toast({
        title: "価格更新処理が完了しました",
        description: `成功: ${updated}件、失敗: ${failed}件、未対応: ${unsupported}件`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "価格更新エラー",
        description: error.message || "価格更新に失敗しました",
        variant: "destructive",
      });
    },
  });

  const handleOpenDialog = (product: Product) => {
    setSelectedProduct(product);
    setNewPrice(product.unitPrice ? String(product.unitPrice) : "");
    setSelectedStoreIds([]);
    setDialogOpen(true);
  };

  const handleToggleStore = (storeId: string) => {
    setSelectedStoreIds((prev) =>
      prev.includes(storeId)
        ? prev.filter((id) => id !== storeId)
        : [...prev, storeId]
    );
  };

  const handleToggleAll = () => {
    if (selectedStoreIds.length === activeStores.length) {
      setSelectedStoreIds([]);
    } else {
      setSelectedStoreIds(activeStores.map((s) => s.id));
    }
  };

  const handleSubmitUpdate = () => {
    if (!selectedProduct || selectedStoreIds.length === 0 || !newPrice) return;
    const parsedPrice = parseFloat(newPrice);
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      toast({
        title: "入力エラー",
        description: "0以上の数値を入力してください",
        variant: "destructive",
      });
      return;
    }
    updateMutation.mutate({
      productId: selectedProduct.id,
      newPrice: parsedPrice,
      storeIds: selectedStoreIds,
    });
  };

  const getStoreName = (storeId: string): string => {
    const store = stores?.find((s) => s.id === storeId);
    return store?.name ?? storeId;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "success":
        return (
          <Badge data-testid={`badge-status-${status}`}>
            <CheckCircle className="mr-1 h-3 w-3" />
            成功
          </Badge>
        );
      case "failed":
        return (
          <Badge variant="destructive" data-testid={`badge-status-${status}`}>
            <XCircle className="mr-1 h-3 w-3" />
            失敗
          </Badge>
        );
      case "unsupported":
        return (
          <Badge variant="secondary" data-testid={`badge-status-${status}`}>
            <AlertTriangle className="mr-1 h-3 w-3" />
            未対応
          </Badge>
        );
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const formatPrice = (price: string | number | null | undefined) => {
    if (price === null || price === undefined) return "-";
    const num = typeof price === "string" ? parseFloat(price) : price;
    if (isNaN(num)) return "-";
    return `¥${num.toLocaleString("ja-JP")}`;
  };

  const allSelected = activeStores.length > 0 && selectedStoreIds.length === activeStores.length;
  const skuProducts = products?.filter((p) => p.sku) ?? [];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold" data-testid="text-page-title">
          一括価格更新
        </h1>
        <p className="text-muted-foreground" data-testid="text-page-description">
          ESCMSの商品価格を各ECモールに一括反映します
        </p>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        data-testid="tabs-price-update"
      >
        <TabsList>
          <TabsTrigger value="products" data-testid="tab-products">
            <Package className="mr-2 h-4 w-4" />
            商品価格
          </TabsTrigger>
          <TabsTrigger value="logs" data-testid="tab-logs">
            <DollarSign className="mr-2 h-4 w-4" />
            更新ログ
          </TabsTrigger>
        </TabsList>

        <TabsContent value="products" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">商品一覧（SKU設定済み）</CardTitle>
            </CardHeader>
            <CardContent>
              {productsLoading ? (
                <ProductsSkeleton />
              ) : skuProducts.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>商品名</TableHead>
                        <TableHead>SKU</TableHead>
                        <TableHead className="text-right">現在価格</TableHead>
                        <TableHead>アクション</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {skuProducts.map((product) => (
                        <TableRow
                          key={product.id}
                          data-testid={`product-row-${product.id}`}
                        >
                          <TableCell data-testid={`text-product-name-${product.id}`}>
                            {product.name}
                          </TableCell>
                          <TableCell
                            className="font-mono text-sm"
                            data-testid={`text-product-sku-${product.id}`}
                          >
                            {product.sku}
                          </TableCell>
                          <TableCell
                            className="text-right"
                            data-testid={`text-product-price-${product.id}`}
                          >
                            {formatPrice(product.unitPrice)}
                          </TableCell>
                          <TableCell>
                            <Button
                              size="sm"
                              onClick={() => handleOpenDialog(product)}
                              data-testid={`button-update-price-${product.id}`}
                            >
                              <DollarSign className="mr-2 h-4 w-4" />
                              価格更新
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Package className="h-12 w-12 text-muted-foreground/30 mb-4" />
                  <p className="text-muted-foreground">SKUが設定された商品がありません</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    価格更新にはSKUの設定が必要です
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-lg">価格更新ログ</CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetchLogs()}
                disabled={logsLoading}
                data-testid="button-refresh-logs"
              >
                <RefreshCw
                  className={`mr-2 h-4 w-4 ${logsLoading ? "animate-spin" : ""}`}
                />
                更新
              </Button>
            </CardHeader>
            <CardContent>
              {logsLoading ? (
                <LogsSkeleton />
              ) : logs && logs.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>日時</TableHead>
                        <TableHead>商品名</TableHead>
                        <TableHead>SKU</TableHead>
                        <TableHead>店舗</TableHead>
                        <TableHead className="text-right">価格変更</TableHead>
                        <TableHead>ステータス</TableHead>
                        <TableHead>エラー</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {logs.map((log) => (
                        <TableRow key={log.id} data-testid={`log-row-${log.id}`}>
                          <TableCell
                            className="whitespace-nowrap text-sm"
                            data-testid={`text-log-date-${log.id}`}
                          >
                            {formatJapaneseDate(log.createdAt)}
                          </TableCell>
                          <TableCell data-testid={`text-log-product-${log.id}`}>
                            {log.productTitle}
                          </TableCell>
                          <TableCell
                            className="font-mono text-sm"
                            data-testid={`text-log-sku-${log.id}`}
                          >
                            {log.sku || "-"}
                          </TableCell>
                          <TableCell data-testid={`text-log-store-${log.id}`}>
                            {getStoreName(log.storeId)}
                          </TableCell>
                          <TableCell
                            className="text-right whitespace-nowrap"
                            data-testid={`text-log-price-${log.id}`}
                          >
                            <span className="text-muted-foreground">
                              {formatPrice(log.previousPrice)}
                            </span>
                            <ArrowRight className="inline mx-1 h-3 w-3 text-muted-foreground" />
                            <span className="font-medium">
                              {formatPrice(log.newPrice)}
                            </span>
                          </TableCell>
                          <TableCell data-testid={`text-log-status-${log.id}`}>
                            {getStatusBadge(log.status)}
                          </TableCell>
                          <TableCell
                            className="max-w-[200px] truncate text-sm text-muted-foreground"
                            data-testid={`text-log-error-${log.id}`}
                          >
                            {log.errorMessage || "-"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <DollarSign className="h-12 w-12 text-muted-foreground/30 mb-4" />
                  <p className="text-muted-foreground">価格更新ログがありません</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle data-testid="text-dialog-title">
              価格一括更新
            </DialogTitle>
            <DialogDescription data-testid="text-dialog-description">
              「{selectedProduct?.name}」の価格を更新する店舗と新しい価格を指定してください
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="current-price">現在の価格</Label>
              <Input
                id="current-price"
                value={formatPrice(selectedProduct?.unitPrice)}
                disabled
                data-testid="input-current-price"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="new-price">新しい価格（円）</Label>
              <Input
                id="new-price"
                type="number"
                min="0"
                step="1"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                placeholder="新しい価格を入力"
                data-testid="input-new-price"
              />
            </div>

            <div className="space-y-2">
              <Label>更新先店舗</Label>
              <div className="flex items-center gap-2 mb-2">
                <Checkbox
                  id="select-all-stores"
                  checked={allSelected}
                  onCheckedChange={handleToggleAll}
                  data-testid="checkbox-select-all"
                />
                <label
                  htmlFor="select-all-stores"
                  className="text-sm font-medium cursor-pointer"
                >
                  {allSelected ? "すべて解除" : "すべて選択"}
                </label>
              </div>

              <div className="space-y-3 max-h-[250px] overflow-y-auto">
                {storesLoading ? (
                  <div className="space-y-2">
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-10 w-full" />
                    ))}
                  </div>
                ) : activeStores.length > 0 ? (
                  activeStores.map((store) => (
                    <div
                      key={store.id}
                      className="flex items-center gap-3 rounded-md border p-3"
                      data-testid={`store-option-${store.id}`}
                    >
                      <Checkbox
                        id={`store-${store.id}`}
                        checked={selectedStoreIds.includes(store.id)}
                        onCheckedChange={() => handleToggleStore(store.id)}
                        data-testid={`checkbox-store-${store.id}`}
                      />
                      <label
                        htmlFor={`store-${store.id}`}
                        className="flex flex-1 items-center gap-2 cursor-pointer"
                      >
                        <Store className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">{store.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {platformNames[store.platform] || store.platform}
                          </p>
                        </div>
                      </label>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    有効な店舗がありません
                  </p>
                )}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              data-testid="button-cancel-update"
            >
              キャンセル
            </Button>
            <Button
              onClick={handleSubmitUpdate}
              disabled={
                selectedStoreIds.length === 0 ||
                !newPrice ||
                updateMutation.isPending
              }
              data-testid="button-submit-update"
            >
              {updateMutation.isPending ? (
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <DollarSign className="mr-2 h-4 w-4" />
              )}
              価格を更新する
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
