import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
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
} from "lucide-react";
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
}

const emptyFormData: ProductFormData = {
  name: "",
  sku: "",
  janCode: "",
  category: "",
  unitPrice: "",
  costPrice: "",
  description: "",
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
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [inventoryDialogOpen, setInventoryDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductWithInventory | null>(null);
  const [formData, setFormData] = useState<ProductFormData>(emptyFormData);
  const [inventoryStoreId, setInventoryStoreId] = useState("");
  const [inventoryQuantity, setInventoryQuantity] = useState("");
  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const { toast } = useToast();
  const { isOrgAdmin } = useUserRole();

  const { data: products, isLoading } = useQuery<ProductWithInventory[]>({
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
        <div className="flex gap-2">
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
          <CardTitle className="text-base">商品リスト</CardTitle>
          <div className="flex items-center gap-2 flex-wrap w-full max-w-xl">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="商品名・SKU・JANコードで検索..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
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
    </div>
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
