import { useState, useRef, useCallback } from "react";
import { useQuery, useMutation, keepPreviousData } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Package,
  AlertTriangle,
  XCircle,
  Search,
  Plus,
  Edit,
  Trash2,
  PackagePlus,
  Archive,
  Upload,
  FileText,
  Loader2,
  CheckCircle,
  Download,
  TrendingUp,
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { formatCurrency } from "@/lib/format";
import { ManualHelpButton } from "@/components/manual-help-button";
import { useUserRole } from "@/hooks/use-user-role";
import { ProductCsvImportDialog } from "@/components/product-csv-import-dialog";
import type { ProductWithInventory, Store } from "@shared/schema";

interface InventoryStats {
  totalProducts: number;
  totalStock: number;
  lowStockCount: number;
  outOfStockCount: number;
}

interface ProductFormData {
  name: string;
  sku: string;
  janCode: string;
  category: string;
  unitPrice: string;
  costPrice: string;
  description: string;
  commitrevProductCode: string;
}

const emptyFormData: ProductFormData = {
  name: "",
  sku: "",
  janCode: "",
  category: "",
  unitPrice: "",
  costPrice: "",
  description: "",
  commitrevProductCode: "",
};

const categories = [
  "食品",
  "飲料",
  "日用品",
  "衣料品",
  "電子機器",
  "書籍",
  "美容・健康",
  "スポーツ",
  "その他",
];

function getStockBadge(product: ProductWithInventory) {
  const threshold = product.inventory[0]?.lowStockThreshold ?? 5;
  if (product.availableStock <= 0) {
    return (
      <Badge variant="destructive" data-testid={`badge-stock-status-${product.id}`}>
        <XCircle className="mr-1 h-3 w-3" />
        在庫切れ
      </Badge>
    );
  }
  if (product.availableStock <= threshold) {
    return (
      <Badge
        className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30"
        data-testid={`badge-stock-status-${product.id}`}
      >
        <AlertTriangle className="mr-1 h-3 w-3" />
        在庫少
      </Badge>
    );
  }
  return (
    <Badge
      className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
      data-testid={`badge-stock-status-${product.id}`}
    >
      在庫あり
    </Badge>
  );
}

export default function Products() {
  const [search, setSearch] = useState("");
  const [searchInputValue, setSearchInputValue] = useState("");
  const isComposingRef = useRef(false);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [inventoryDialogOpen, setInventoryDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductWithInventory | null>(null);
  const [formData, setFormData] = useState<ProductFormData>(emptyFormData);
  const [inventoryStoreId, setInventoryStoreId] = useState("");
  const [inventoryQuantity, setInventoryQuantity] = useState("");
  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const [bulkInventoryOpen, setBulkInventoryOpen] = useState(false);
  const [trendDialogOpen, setTrendDialogOpen] = useState(false);
  const [trendProduct, setTrendProduct] = useState<ProductWithInventory | null>(null);
  const { toast } = useToast();
  const { isOrgAdmin } = useUserRole();

  const { data: products, isLoading, isFetching } = useQuery<ProductWithInventory[]>({
    queryKey: ["/api/products", search, categoryFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (categoryFilter && categoryFilter !== "all") params.set("category", categoryFilter);
      const qs = params.toString();
      const url = qs ? `/api/products?${qs}` : "/api/products";
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch products");
      return res.json();
    },
    placeholderData: keepPreviousData,
  });

  const { data: stats } = useQuery<InventoryStats>({
    queryKey: ["/api/products/stats"],
  });

  const { data: stores } = useQuery<Store[]>({
    queryKey: ["/api/stores"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("POST", "/api/products", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products/stats"] });
      toast({ title: "商品を追加しました" });
      setAddDialogOpen(false);
      setFormData(emptyFormData);
    },
    onError: () => {
      toast({ title: "エラー", description: "商品の追加に失敗しました", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      await apiRequest("PATCH", `/api/products/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products/stats"] });
      toast({ title: "商品を更新しました" });
      setEditDialogOpen(false);
      setSelectedProduct(null);
      setFormData(emptyFormData);
    },
    onError: () => {
      toast({ title: "エラー", description: "商品の更新に失敗しました", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/products/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products/stats"] });
      toast({ title: "商品を削除しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "商品の削除に失敗しました", variant: "destructive" });
    },
  });

  const inventoryMutation = useMutation({
    mutationFn: async ({ productId, storeId, quantity }: { productId: string; storeId: string | null; quantity: number }) => {
      await apiRequest("PUT", `/api/products/${productId}/inventory`, { storeId, quantity });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products/stats"] });
      toast({ title: "在庫を更新しました" });
      setInventoryDialogOpen(false);
      setSelectedProduct(null);
      setInventoryStoreId("");
      setInventoryQuantity("");
    },
    onError: () => {
      toast({ title: "エラー", description: "在庫の更新に失敗しました", variant: "destructive" });
    },
  });

  const handleAddSubmit = () => {
    if (!formData.name.trim()) return;
    createMutation.mutate({
      name: formData.name,
      sku: formData.sku || null,
      janCode: formData.janCode || null,
      category: formData.category || null,
      unitPrice: formData.unitPrice || null,
      costPrice: formData.costPrice || null,
      description: formData.description || null,
      commitrevProductCode: formData.commitrevProductCode || null,
    });
  };

  const handleEditSubmit = () => {
    if (!selectedProduct || !formData.name.trim()) return;
    updateMutation.mutate({
      id: selectedProduct.id,
      data: {
        name: formData.name,
        sku: formData.sku || null,
        janCode: formData.janCode || null,
        category: formData.category || null,
        unitPrice: formData.unitPrice || null,
        costPrice: formData.costPrice || null,
        description: formData.description || null,
        commitrevProductCode: formData.commitrevProductCode || null,
      },
    });
  };

  const handleEditClick = (product: ProductWithInventory) => {
    setSelectedProduct(product);
    setFormData({
      name: product.name,
      sku: product.sku || "",
      janCode: product.janCode || "",
      category: product.category || "",
      unitPrice: product.unitPrice || "",
      costPrice: product.costPrice || "",
      description: product.description || "",
      commitrevProductCode: product.commitrevProductCode || "",
    });
    setEditDialogOpen(true);
  };

  const handleInventoryClick = (product: ProductWithInventory) => {
    setSelectedProduct(product);
    setInventoryStoreId("");
    setInventoryQuantity("");
    setInventoryDialogOpen(true);
  };

  const handleInventorySubmit = () => {
    if (!selectedProduct) return;
    const qty = parseInt(inventoryQuantity, 10);
    if (isNaN(qty) || qty < 0) return;
    inventoryMutation.mutate({
      productId: selectedProduct.id,
      storeId: inventoryStoreId || null,
      quantity: qty,
    });
  };

  if (isLoading) {
    return <ProductsPageSkeleton />;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Package className="h-6 w-6 text-muted-foreground" />
          <h1 className="text-2xl font-semibold" data-testid="text-page-title">
            在庫・商品管理
          </h1>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant="outline"
            onClick={() => setBulkInventoryOpen(true)}
            data-testid="button-bulk-inventory-update"
          >
            <PackagePlus className="mr-2 h-4 w-4" />
            在庫一括更新
          </Button>
          <Button
            variant="outline"
            onClick={() => setCsvImportOpen(true)}
            data-testid="button-csv-import-products"
          >
            <Upload className="mr-2 h-4 w-4" />
            CSVインポート
          </Button>
          <Button
            onClick={() => {
              setFormData(emptyFormData);
              setAddDialogOpen(true);
            }}
            data-testid="button-add-product"
          >
            <Plus className="mr-2 h-4 w-4" />
            商品追加
          </Button>
          <ManualHelpButton sectionId="products" />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card data-testid="stat-total-products">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">登録商品数</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-products">
              {stats?.totalProducts ?? 0}
            </div>
          </CardContent>
        </Card>
        <Card data-testid="stat-total-stock">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">総在庫数</CardTitle>
            <Archive className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-stock">
              {stats?.totalStock ?? 0}
            </div>
          </CardContent>
        </Card>
        <Card data-testid="stat-low-stock">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">在庫少</CardTitle>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600" data-testid="text-low-stock">
              {stats?.lowStockCount ?? 0}
            </div>
          </CardContent>
        </Card>
        <Card data-testid="stat-out-of-stock">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">在庫切れ</CardTitle>
            <XCircle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive" data-testid="text-out-of-stock">
              {stats?.outOfStockCount ?? 0}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            商品リスト
            {isFetching && !isLoading && (
              <span className="inline-block h-3 w-3 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            )}
          </CardTitle>
          <div className="flex items-center gap-2 flex-wrap w-full max-w-xl">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="商品名・SKU・JANコードで検索..."
                value={searchInputValue}
                onChange={(e) => {
                  setSearchInputValue(e.target.value);
                  if (!isComposingRef.current) {
                    setSearch(e.target.value);
                  }
                }}
                onCompositionStart={() => { isComposingRef.current = true; }}
                onCompositionEnd={(e) => {
                  isComposingRef.current = false;
                  setSearch(e.currentTarget.value);
                }}
                className="pl-9"
                data-testid="input-search-products"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[160px]" data-testid="select-category-filter">
                <SelectValue placeholder="カテゴリ" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">すべて</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {!products || products.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Package className="h-16 w-16 text-muted-foreground/30 mb-4" />
              <h3 className="text-lg font-medium" data-testid="text-empty-state">
                商品データがありません
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                「商品追加」または「CSVインポート」から商品を登録してください
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>商品名</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>カテゴリ</TableHead>
                    <TableHead className="text-right">単価</TableHead>
                    <TableHead className="text-right">在庫数</TableHead>
                    <TableHead>ステータス</TableHead>
                    <TableHead>操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((product) => (
                    <TableRow key={product.id} data-testid={`row-product-${product.id}`}>
                      <TableCell>
                        <span className="font-medium" data-testid={`text-product-name-${product.id}`}>
                          {product.name}
                        </span>
                      </TableCell>
                      <TableCell className="text-muted-foreground" data-testid={`text-product-sku-${product.id}`}>
                        {product.sku || "-"}
                      </TableCell>
                      <TableCell className="text-muted-foreground" data-testid={`text-product-category-${product.id}`}>
                        {product.category || "-"}
                      </TableCell>
                      <TableCell className="text-right font-mono" data-testid={`text-product-price-${product.id}`}>
                        {product.unitPrice ? formatCurrency(product.unitPrice) : "-"}
                      </TableCell>
                      <TableCell className="text-right" data-testid={`text-product-stock-${product.id}`}>
                        {product.availableStock}
                      </TableCell>
                      <TableCell>
                        {getStockBadge(product)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => { setTrendProduct(product); setTrendDialogOpen(true); }}
                            title="利益トレンド"
                            data-testid={`button-trend-${product.id}`}
                          >
                            <TrendingUp className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleInventoryClick(product)}
                            data-testid={`button-inventory-${product.id}`}
                          >
                            <PackagePlus className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleEditClick(product)}
                            data-testid={`button-edit-${product.id}`}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => deleteMutation.mutate(product.id)}
                            disabled={deleteMutation.isPending}
                            data-testid={`button-delete-${product.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>商品追加</DialogTitle>
          </DialogHeader>
          <ProductForm
            formData={formData}
            setFormData={setFormData}
            onSubmit={handleAddSubmit}
            isPending={createMutation.isPending}
            submitLabel="追加"
          />
        </DialogContent>
      </Dialog>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>商品編集</DialogTitle>
          </DialogHeader>
          <ProductForm
            formData={formData}
            setFormData={setFormData}
            onSubmit={handleEditSubmit}
            isPending={updateMutation.isPending}
            submitLabel="更新"
          />
        </DialogContent>
      </Dialog>

      <Dialog open={inventoryDialogOpen} onOpenChange={setInventoryDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>在庫更新 - {selectedProduct?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {selectedProduct && selectedProduct.inventory.length > 0 && (
              <div className="space-y-2">
                <Label className="text-sm font-medium">現在の在庫</Label>
                <div className="border rounded-md divide-y">
                  {selectedProduct.inventory.map((inv) => (
                    <div key={inv.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                      <span className="text-muted-foreground">
                        {inv.store?.name || "共通在庫"}
                      </span>
                      <span className="font-mono font-medium" data-testid={`text-inventory-qty-${inv.id}`}>
                        {inv.quantity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="inv-store">店舗</Label>
              <Select value={inventoryStoreId} onValueChange={setInventoryStoreId}>
                <SelectTrigger data-testid="select-inventory-store">
                  <SelectValue placeholder="共通在庫" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="common">共通在庫</SelectItem>
                  {stores?.map((store) => (
                    <SelectItem key={store.id} value={store.id}>
                      {store.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="inv-quantity">数量</Label>
              <Input
                id="inv-quantity"
                type="number"
                min="0"
                value={inventoryQuantity}
                onChange={(e) => setInventoryQuantity(e.target.value)}
                placeholder="0"
                data-testid="input-inventory-quantity"
              />
            </div>
            <Button
              onClick={handleInventorySubmit}
              disabled={inventoryMutation.isPending || !inventoryQuantity}
              className="w-full"
              data-testid="button-submit-inventory"
            >
              {inventoryMutation.isPending ? "更新中..." : "在庫を更新"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ProductCsvImportDialog
        open={csvImportOpen}
        onOpenChange={setCsvImportOpen}
      />

      <BulkInventoryDialog
        open={bulkInventoryOpen}
        onOpenChange={setBulkInventoryOpen}
      />

      <ProductTrendDialog
        open={trendDialogOpen}
        onOpenChange={setTrendDialogOpen}
        product={trendProduct}
      />
    </div>
  );
}

function ProductTrendDialog({
  open,
  onOpenChange,
  product,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  product: ProductWithInventory | null;
}) {
  const { data: trendData, isLoading } = useQuery<{ month: string; revenue: number; orders: number }[]>({
    queryKey: ["/api/analytics/sku-profit-trend", product?.id],
    queryFn: async () => {
      if (!product?.id) return [];
      const res = await fetch(`/api/analytics/sku-profit-trend?productId=${product.id}&months=6`, { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: open && !!product?.id,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl" data-testid="dialog-product-trend">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            利益トレンド - {product?.name}
          </DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : trendData && trendData.length > 0 ? (
          <div className="space-y-4">
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={trendData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `¥${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(value: number) => [`¥${value.toLocaleString()}`, "売上"]} />
                <Line type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-3 gap-3">
              {trendData.map((d) => (
                <div key={d.month} className="bg-muted/30 rounded-lg p-3 text-center">
                  <p className="text-xs text-muted-foreground">{d.month}</p>
                  <p className="text-sm font-bold">¥{d.revenue.toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">{d.orders}件</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <TrendingUp className="h-12 w-12 opacity-30 mb-3" />
            <p className="text-sm">この商品の売上データはまだありません</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ProductForm({
  formData,
  setFormData,
  onSubmit,
  isPending,
  submitLabel,
}: {
  formData: ProductFormData;
  setFormData: (data: ProductFormData) => void;
  onSubmit: () => void;
  isPending: boolean;
  submitLabel: string;
}) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="product-name">商品名 *</Label>
        <Input
          id="product-name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="商品名を入力"
          data-testid="input-product-name"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="product-sku">SKU</Label>
          <Input
            id="product-sku"
            value={formData.sku}
            onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
            placeholder="SKU"
            data-testid="input-product-sku"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="product-jan">JANコード</Label>
          <Input
            id="product-jan"
            value={formData.janCode}
            onChange={(e) => setFormData({ ...formData, janCode: e.target.value })}
            placeholder="JANコード"
            data-testid="input-product-jan"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="product-category">カテゴリ</Label>
        <Select
          value={formData.category}
          onValueChange={(val) => setFormData({ ...formData, category: val })}
        >
          <SelectTrigger data-testid="select-product-category">
            <SelectValue placeholder="カテゴリを選択" />
          </SelectTrigger>
          <SelectContent>
            {categories.map((cat) => (
              <SelectItem key={cat} value={cat}>
                {cat}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="product-unit-price">販売価格</Label>
          <Input
            id="product-unit-price"
            type="number"
            min="0"
            step="0.01"
            value={formData.unitPrice}
            onChange={(e) => setFormData({ ...formData, unitPrice: e.target.value })}
            placeholder="0"
            data-testid="input-product-unit-price"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="product-cost-price">原価</Label>
          <Input
            id="product-cost-price"
            type="number"
            min="0"
            step="0.01"
            value={formData.costPrice}
            onChange={(e) => setFormData({ ...formData, costPrice: e.target.value })}
            placeholder="0"
            data-testid="input-product-cost-price"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="product-description">説明</Label>
        <Input
          id="product-description"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="商品の説明"
          data-testid="input-product-description"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="product-commitrev-code">CommitRevプロダクトコード</Label>
        <Input
          id="product-commitrev-code"
          value={formData.commitrevProductCode}
          onChange={(e) => setFormData({ ...formData, commitrevProductCode: e.target.value })}
          placeholder="CommitRev連携用のプロダクトコード"
          data-testid="input-product-commitrev-code"
        />
      </div>
      <Button
        onClick={onSubmit}
        disabled={isPending || !formData.name.trim()}
        className="w-full"
        data-testid="button-submit-product"
      >
        {isPending ? "処理中..." : submitLabel}
      </Button>
    </div>
  );
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (inQuotes) {
      if (char === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        fields.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
  }
  fields.push(current.trim());
  return fields;
}

interface BulkInventoryResult {
  success: number;
  skipped: number;
  failed: number;
  errors: string[];
}

function BulkInventoryDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [step, setStep] = useState<"upload" | "preview" | "result">("upload");
  const [parsedRows, setParsedRows] = useState<{ sku: string; storeName: string; quantity: string }[]>([]);
  const [result, setResult] = useState<BulkInventoryResult | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const resetState = useCallback(() => {
    setStep("upload");
    setParsedRows([]);
    setResult(null);
    setIsUploading(false);
  }, []);

  const handleOpenChange = useCallback((val: boolean) => {
    if (!val) resetState();
    onOpenChange(val);
  }, [onOpenChange, resetState]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      if (!text) return;
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l);
      if (lines.length === 0) {
        toast({ title: "CSVファイルが空です", variant: "destructive" });
        return;
      }

      const firstLine = lines[0].toLowerCase();
      const hasHeader = firstLine.includes("sku") || firstLine.includes("数量") || firstLine.includes("quantity");
      const dataLines = hasHeader ? lines.slice(1) : lines;

      const rows: { sku: string; storeName: string; quantity: string }[] = [];
      for (const line of dataLines) {
        const cols = parseCsvLine(line);
        if (cols.length < 2) continue;
        rows.push({
          sku: cols[0] || "",
          storeName: cols.length >= 3 ? (cols[1] || "") : "",
          quantity: cols.length >= 3 ? (cols[2] || "") : (cols[1] || ""),
        });
      }

      if (rows.length === 0) {
        toast({ title: "有効なデータ行がありません", variant: "destructive" });
        return;
      }

      setParsedRows(rows);
      setStep("preview");
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, [toast]);

  const handleSubmit = useCallback(async () => {
    setIsUploading(true);
    try {
      const res = await apiRequest("POST", "/api/products/bulk-inventory-update", { rows: parsedRows });
      const data: BulkInventoryResult = await res.json();
      setResult(data);
      setStep("result");
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products/stats"] });
      toast({
        title: "在庫一括更新完了",
        description: `成功: ${data.success}件, スキップ: ${data.skipped}件, 失敗: ${data.failed}件`,
      });
    } catch {
      toast({ title: "在庫一括更新に失敗しました", variant: "destructive" });
    } finally {
      setIsUploading(false);
    }
  }, [parsedRows, toast]);

  const handleDownloadTemplate = useCallback(() => {
    const bom = "\uFEFF";
    const csv = bom + "SKU,店舗名,数量\nSKU-001,,100\nSKU-002,Amazon店舗,50\nSKU-003,楽天店舗,30\n";
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "在庫一括更新テンプレート.csv";
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>在庫一括更新（CSV）</DialogTitle>
        </DialogHeader>

        {step === "upload" && (
          <div className="space-y-4">
            <div className="text-sm text-muted-foreground space-y-1">
              <p>CSVファイルで複数商品の在庫数を一括で更新できます。</p>
              <p>フォーマット: <span className="font-mono text-foreground">SKU, 店舗名(任意), 数量</span></p>
              <p>店舗名を省略すると共通在庫として更新されます。</p>
            </div>
            <Button
              variant="outline"
              onClick={handleDownloadTemplate}
              data-testid="button-download-inventory-template"
            >
              <Download className="mr-2 h-4 w-4" />
              テンプレートCSVをダウンロード
            </Button>
            <div
              className="border-2 border-dashed rounded-md p-8 text-center cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
              data-testid="dropzone-bulk-inventory"
            >
              <Upload className="mx-auto h-10 w-10 text-muted-foreground/50 mb-3" />
              <p className="text-sm font-medium">CSVファイルを選択</p>
              <p className="text-xs text-muted-foreground mt-1">クリックしてファイルを選択してください</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.txt"
              className="hidden"
              onChange={handleFileSelect}
              data-testid="input-bulk-inventory-file"
            />
          </div>
        )}

        {step === "preview" && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm" data-testid="text-preview-count">{parsedRows.length}件のデータを検出</span>
            </div>
            <div className="overflow-x-auto max-h-[300px] overflow-y-auto border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>SKU</TableHead>
                    <TableHead>店舗名</TableHead>
                    <TableHead className="text-right">数量</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parsedRows.slice(0, 50).map((row, idx) => (
                    <TableRow key={idx} data-testid={`row-preview-${idx}`}>
                      <TableCell className="font-mono text-sm">{row.sku || "-"}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{row.storeName || "共通在庫"}</TableCell>
                      <TableCell className="text-right font-mono text-sm">{row.quantity}</TableCell>
                    </TableRow>
                  ))}
                  {parsedRows.length > 50 && (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-sm text-muted-foreground">
                        ...他 {parsedRows.length - 50} 件
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={resetState} data-testid="button-cancel-bulk-inventory">
                戻る
              </Button>
              <Button onClick={handleSubmit} disabled={isUploading} data-testid="button-submit-bulk-inventory">
                {isUploading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    更新中...
                  </>
                ) : (
                  `${parsedRows.length}件を一括更新`
                )}
              </Button>
            </div>
          </div>
        )}

        {step === "result" && result && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-emerald-500" />
              <span className="font-medium" data-testid="text-result-title">更新完了</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Card>
                <CardContent className="pt-4 text-center">
                  <div className="text-2xl font-bold text-emerald-600" data-testid="text-result-success">{result.success}</div>
                  <div className="text-xs text-muted-foreground">成功</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4 text-center">
                  <div className="text-2xl font-bold text-muted-foreground" data-testid="text-result-skipped">{result.skipped}</div>
                  <div className="text-xs text-muted-foreground">スキップ</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4 text-center">
                  <div className="text-2xl font-bold text-destructive" data-testid="text-result-failed">{result.failed}</div>
                  <div className="text-xs text-muted-foreground">失敗</div>
                </CardContent>
              </Card>
            </div>
            {result.errors.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-1">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  <span className="text-sm font-medium">エラー詳細</span>
                </div>
                <div className="max-h-[150px] overflow-y-auto border rounded-md p-3 space-y-1">
                  {result.errors.map((err, idx) => (
                    <p key={idx} className="text-xs text-muted-foreground" data-testid={`text-error-${idx}`}>{err}</p>
                  ))}
                </div>
              </div>
            )}
            <Button onClick={() => handleOpenChange(false)} className="w-full" data-testid="button-close-bulk-inventory">
              閉じる
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ProductsPageSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Skeleton className="h-6 w-6" />
        <Skeleton className="h-8 w-40" />
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardHeader className="pb-2">
              <Skeleton className="h-4 w-20" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-24" />
        </CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
