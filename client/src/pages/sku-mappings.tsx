import { useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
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
import { Textarea } from "@/components/ui/textarea";
import { Link2, Plus, Edit, Trash2, Search, Package, Upload, Wand2, Download, FileText } from "lucide-react";
import { ManualHelpButton } from "@/components/manual-help-button";
import { useUserRole } from "@/hooks/use-user-role";
import type { Store, Product, PlatformType } from "@shared/schema";

interface SkuMappingWithRelations {
  id: string;
  productId: string;
  storeId: string | null;
  platform: PlatformType;
  externalSku: string;
  externalProductId: string | null;
  externalProductName: string | null;
  createdAt: string;
  updatedAt: string;
  product?: { id: string; name: string; sku: string | null };
  store?: { id: string; name: string; platform: string } | null;
}

interface MappingFormData {
  productId: string;
  platform: string;
  externalSku: string;
  storeId: string;
  externalProductId: string;
  externalProductName: string;
}

const emptyFormData: MappingFormData = {
  productId: "",
  platform: "",
  externalSku: "",
  storeId: "",
  externalProductId: "",
  externalProductName: "",
};

const platformLabels: Record<string, string> = {
  amazon_jp: "Amazon JP",
  amazon_us: "Amazon US",
  shopify: "Shopify",
  wix: "WIX",
  rakuten: "楽天市場",
  yahoo_shopping: "Yahoo!",
  base: "BASE",
  stores_jp: "STORES",
  color_me: "カラーミー",
  makeshop: "MakeShop",
  qoo10: "Qoo10",
  ebay: "eBay",
  etsy: "Etsy",
  futureshop: "futureshop",
  au_pay: "au PAY",
  mercari_shops: "メルカリ",
};

function getPlatformLabel(platform: string): string {
  return platformLabels[platform] || platform;
}

const platformOptions: { value: string; label: string }[] = [
  { value: "amazon_jp", label: "Amazon JP" },
  { value: "amazon_us", label: "Amazon US" },
  { value: "shopify", label: "Shopify" },
  { value: "wix", label: "WIX" },
  { value: "rakuten", label: "楽天市場" },
  { value: "yahoo_shopping", label: "Yahoo!" },
  { value: "au_pay", label: "au PAY" },
  { value: "mercari_shops", label: "メルカリ" },
  { value: "base", label: "BASE" },
  { value: "stores_jp", label: "STORES" },
  { value: "color_me", label: "カラーミー" },
  { value: "makeshop", label: "MakeShop" },
  { value: "qoo10", label: "Qoo10" },
  { value: "ebay", label: "eBay" },
  { value: "etsy", label: "Etsy" },
  { value: "futureshop", label: "futureshop" },
];

export default function SkuMappings() {
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [csvDialogOpen, setCsvDialogOpen] = useState(false);
  const [autoMatchDialogOpen, setAutoMatchDialogOpen] = useState(false);
  const [csvText, setCsvText] = useState("");
  const [importResult, setImportResult] = useState<{ created: number; skipped: number; errorCount: number; errors: string[] } | null>(null);
  const [editingMapping, setEditingMapping] = useState<SkuMappingWithRelations | null>(null);
  const [formData, setFormData] = useState<MappingFormData>(emptyFormData);
  const [deleteTarget, setDeleteTarget] = useState<SkuMappingWithRelations | null>(null);
  const { toast } = useToast();
  const { isOrgAdmin } = useUserRole();

  const { data: mappings, isLoading } = useQuery<SkuMappingWithRelations[]>({
    queryKey: ["/api/sku-mappings/org"],
  });

  const { data: products } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const { data: stores } = useQuery<Store[]>({
    queryKey: ["/api/stores"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: Partial<MappingFormData>) => {
      await apiRequest("POST", "/api/sku-mappings", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sku-mappings/org"] });
      toast({ title: "SKUマッピングを追加しました" });
      closeDialog();
    },
    onError: () => {
      toast({ title: "エラー", description: "SKUマッピングの追加に失敗しました", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<MappingFormData> }) => {
      await apiRequest("PATCH", `/api/sku-mappings/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sku-mappings/org"] });
      toast({ title: "SKUマッピングを更新しました" });
      closeDialog();
    },
    onError: () => {
      toast({ title: "エラー", description: "SKUマッピングの更新に失敗しました", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/sku-mappings/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sku-mappings/org"] });
      toast({ title: "SKUマッピングを削除しました" });
    },
    onError: () => {
      toast({ title: "エラー", description: "SKUマッピングの削除に失敗しました", variant: "destructive" });
    },
  });

  const csvImportMutation = useMutation({
    mutationFn: async (csvData: string) => {
      const res = await apiRequest("POST", "/api/sku-mappings/bulk-import", { csvText: csvData });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/sku-mappings/org"] });
      setImportResult(data);
      if (data.created > 0) {
        toast({ title: `${data.created}件のマッピングを追加しました` });
      }
    },
    onError: () => {
      toast({ title: "エラー", description: "CSV一括インポートに失敗しました", variant: "destructive" });
    },
  });

  const autoMatchMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/sku-mappings/auto-match");
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/sku-mappings/org"] });
      setAutoMatchDialogOpen(false);
      if (data.created > 0) {
        toast({ title: `${data.created}件のマッピングを自動作成しました`, description: `${data.skipped}件は既存のため除外` });
      } else {
        toast({ title: "新規マッピングはありませんでした", description: `${data.skipped}件は既にマッピング済み` });
      }
    },
    onError: () => {
      toast({ title: "エラー", description: "自動マッチングに失敗しました", variant: "destructive" });
    },
  });

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setCsvText(ev.target?.result as string || "");
    };
    reader.readAsText(file);
  };

  const downloadCsvTemplate = () => {
    const template = "内部SKU,プラットフォーム,外部SKU,外部商品名\nSKU001,amazon_jp,ASIN-B001,商品A\nSKU002,shopify,SHOP-001,商品B\n";
    const blob = new Blob(["\uFEFF" + template], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sku_mapping_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingMapping(null);
    setFormData(emptyFormData);
  };

  const handleAddClick = () => {
    setEditingMapping(null);
    setFormData(emptyFormData);
    setDialogOpen(true);
  };

  const handleEditClick = (mapping: SkuMappingWithRelations) => {
    setEditingMapping(mapping);
    setFormData({
      productId: mapping.productId,
      platform: mapping.platform,
      externalSku: mapping.externalSku,
      storeId: mapping.storeId || "",
      externalProductId: mapping.externalProductId || "",
      externalProductName: mapping.externalProductName || "",
    });
    setDialogOpen(true);
  };

  const handleDeleteClick = (mapping: SkuMappingWithRelations) => {
    setDeleteTarget(mapping);
  };

  const handleSubmit = () => {
    if (!formData.productId || !formData.platform || !formData.externalSku.trim()) return;
    const payload: Record<string, string | null | undefined> = {
      productId: formData.productId,
      platform: formData.platform,
      externalSku: formData.externalSku,
      storeId: formData.storeId || null,
      externalProductId: formData.externalProductId || null,
      externalProductName: formData.externalProductName || null,
    };
    if (editingMapping) {
      updateMutation.mutate({ id: editingMapping.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const filteredMappings = mappings?.filter((m) => {
    if (!search) return true;
    const lower = search.toLowerCase();
    const productName = m.product?.name?.toLowerCase() || "";
    const externalSku = m.externalSku.toLowerCase();
    const externalName = m.externalProductName?.toLowerCase() || "";
    return productName.includes(lower) || externalSku.includes(lower) || externalName.includes(lower);
  });

  if (isLoading) {
    return <SkuMappingsSkeleton />;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link2 className="h-6 w-6 text-muted-foreground" />
          <div>
            <h1 className="text-2xl font-semibold" data-testid="text-page-title">
              SKUマッピング管理
            </h1>
            <p className="text-sm text-muted-foreground">
              外部ECプラットフォームのSKUと内部商品を紐付けます
            </p>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={() => { setAutoMatchDialogOpen(true); }} data-testid="button-auto-match">
            <Wand2 className="mr-2 h-4 w-4" />
            自動マッチング
          </Button>
          <Button variant="outline" onClick={() => { setCsvDialogOpen(true); setImportResult(null); setCsvText(""); }} data-testid="button-csv-import">
            <Upload className="mr-2 h-4 w-4" />
            CSV一括インポート
          </Button>
          <Button onClick={handleAddClick} data-testid="button-add-mapping">
            <Plus className="mr-2 h-4 w-4" />
            マッピング追加
          </Button>
          <ManualHelpButton sectionId="sku-mappings" />
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-4">
          <CardTitle className="text-base">マッピング一覧</CardTitle>
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="商品名・外部SKUで検索..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              data-testid="input-search-mappings"
            />
          </div>
        </CardHeader>
        <CardContent>
          {!filteredMappings || filteredMappings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Package className="h-16 w-16 text-muted-foreground/30 mb-4" />
              <h3 className="text-lg font-medium" data-testid="text-empty-state">
                SKUマッピングがありません
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                「マッピング追加」ボタンからマッピングを登録してください
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>内部商品</TableHead>
                    <TableHead>内部SKU</TableHead>
                    <TableHead>プラットフォーム</TableHead>
                    <TableHead>外部SKU</TableHead>
                    <TableHead>外部商品名</TableHead>
                    <TableHead>店舗</TableHead>
                    <TableHead>操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMappings.map((mapping) => (
                    <TableRow key={mapping.id} data-testid={`row-mapping-${mapping.id}`}>
                      <TableCell>
                        <span className="font-medium" data-testid={`text-product-name-${mapping.id}`}>
                          {mapping.product?.name || "-"}
                        </span>
                      </TableCell>
                      <TableCell className="text-muted-foreground font-mono text-sm" data-testid={`text-product-sku-${mapping.id}`}>
                        {mapping.product?.sku || "-"}
                      </TableCell>
                      <TableCell>
                        <Badge data-testid={`badge-platform-${mapping.id}`}>
                          {getPlatformLabel(mapping.platform)}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-sm" data-testid={`text-external-sku-${mapping.id}`}>
                        {mapping.externalSku}
                      </TableCell>
                      <TableCell className="text-muted-foreground" data-testid={`text-external-name-${mapping.id}`}>
                        {mapping.externalProductName || "-"}
                      </TableCell>
                      <TableCell className="text-muted-foreground" data-testid={`text-store-name-${mapping.id}`}>
                        {mapping.store?.name || "-"}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleEditClick(mapping)}
                            data-testid={`button-edit-${mapping.id}`}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleDeleteClick(mapping)}
                            disabled={deleteMutation.isPending}
                            data-testid={`button-delete-${mapping.id}`}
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

      <Dialog open={dialogOpen} onOpenChange={(open) => { if (!open) closeDialog(); else setDialogOpen(true); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingMapping ? "SKUマッピング編集" : "SKUマッピング追加"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="mapping-product">内部商品 *</Label>
              <Select value={formData.productId} onValueChange={(val) => setFormData({ ...formData, productId: val })}>
                <SelectTrigger data-testid="select-product">
                  <SelectValue placeholder="商品を選択" />
                </SelectTrigger>
                <SelectContent>
                  {products?.map((product) => (
                    <SelectItem key={product.id} value={product.id}>
                      {product.name}{product.sku ? ` (${product.sku})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="mapping-platform">プラットフォーム *</Label>
              <Select value={formData.platform} onValueChange={(val) => setFormData({ ...formData, platform: val })}>
                <SelectTrigger data-testid="select-platform">
                  <SelectValue placeholder="プラットフォームを選択" />
                </SelectTrigger>
                <SelectContent>
                  {platformOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="mapping-external-sku">外部SKU *</Label>
              <Input
                id="mapping-external-sku"
                value={formData.externalSku}
                onChange={(e) => setFormData({ ...formData, externalSku: e.target.value })}
                placeholder="外部プラットフォームのSKUを入力"
                data-testid="input-external-sku"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="mapping-store">店舗</Label>
              <Select value={formData.storeId} onValueChange={(val) => setFormData({ ...formData, storeId: val === "none" ? "" : val })}>
                <SelectTrigger data-testid="select-store">
                  <SelectValue placeholder="店舗を選択（任意）" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">指定なし</SelectItem>
                  {stores?.map((store) => (
                    <SelectItem key={store.id} value={store.id}>
                      {store.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="mapping-external-product-id">外部商品ID</Label>
              <Input
                id="mapping-external-product-id"
                value={formData.externalProductId}
                onChange={(e) => setFormData({ ...formData, externalProductId: e.target.value })}
                placeholder="外部プラットフォームの商品ID（任意）"
                data-testid="input-external-product-id"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="mapping-external-product-name">外部商品名</Label>
              <Input
                id="mapping-external-product-name"
                value={formData.externalProductName}
                onChange={(e) => setFormData({ ...formData, externalProductName: e.target.value })}
                placeholder="外部プラットフォームの商品名（任意）"
                data-testid="input-external-product-name"
              />
            </div>
            <Button
              onClick={handleSubmit}
              disabled={createMutation.isPending || updateMutation.isPending || !formData.productId || !formData.platform || !formData.externalSku.trim()}
              className="w-full"
              data-testid="button-submit-mapping"
            >
              {createMutation.isPending || updateMutation.isPending
                ? "保存中..."
                : editingMapping
                  ? "更新"
                  : "追加"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="マッピングを削除"
        description={`「${deleteTarget?.externalSku || ""}」のマッピングを削除しますか？`}
        confirmLabel="削除"
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />

      <Dialog open={csvDialogOpen} onOpenChange={(open) => { if (!open) { setCsvDialogOpen(false); setImportResult(null); setCsvText(""); } }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>CSV一括インポート</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="text-sm text-muted-foreground space-y-1">
              <p>CSVファイルまたはテキストで一括登録できます。</p>
              <p>フォーマット: <code className="bg-muted px-1 rounded">内部SKU, プラットフォーム, 外部SKU, 外部商品名(任意)</code></p>
              <p className="text-xs">プラットフォーム名: amazon_jp, amazon_us, shopify, wix, rakuten, yahoo_shopping, base, stores_jp, color_me, makeshop, qoo10, ebay, etsy, futureshop, au_pay, mercari_shops</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={downloadCsvTemplate} data-testid="button-download-template">
                <Download className="mr-2 h-3 w-3" />
                テンプレートDL
              </Button>
              <label>
                <Button variant="outline" size="sm" asChild>
                  <span>
                    <FileText className="mr-2 h-3 w-3" />
                    ファイル選択
                  </span>
                </Button>
                <input type="file" accept=".csv,.txt" onChange={handleCsvFileUpload} className="hidden" data-testid="input-csv-file" />
              </label>
            </div>
            <Textarea
              placeholder={"内部SKU,プラットフォーム,外部SKU,外部商品名\nSKU001,amazon_jp,ASIN-B001,商品A"}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              rows={8}
              className="font-mono text-sm"
              data-testid="textarea-csv"
            />
            {importResult && (
              <div className="rounded-md border p-3 space-y-2">
                <div className="flex gap-4 text-sm">
                  <span className="text-green-600 dark:text-green-400">追加: {importResult.created}件</span>
                  <span className="text-muted-foreground">スキップ: {importResult.skipped}件</span>
                  {importResult.errorCount > 0 && (
                    <span className="text-red-600 dark:text-red-400">エラー: {importResult.errorCount}件</span>
                  )}
                </div>
                {importResult.errors.length > 0 && (
                  <div className="text-xs text-red-600 dark:text-red-400 max-h-32 overflow-y-auto space-y-1">
                    {importResult.errors.map((err, i) => (
                      <p key={i}>{err}</p>
                    ))}
                  </div>
                )}
              </div>
            )}
            <Button
              onClick={() => csvImportMutation.mutate(csvText)}
              disabled={csvImportMutation.isPending || !csvText.trim()}
              className="w-full"
              data-testid="button-execute-import"
            >
              {csvImportMutation.isPending ? "インポート中..." : "インポート実行"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={autoMatchDialogOpen} onOpenChange={setAutoMatchDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>SKU自動マッチング</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="text-sm text-muted-foreground space-y-2">
              <p>登録済みの商品と接続中の各店舗を照合し、<strong>内部SKUが一致する</strong>商品を自動的にマッピングします。</p>
              <p>既にマッピング済みの組み合わせはスキップされます。</p>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => autoMatchMutation.mutate()}
                disabled={autoMatchMutation.isPending}
                className="flex-1"
                data-testid="button-execute-auto-match"
              >
                {autoMatchMutation.isPending ? (
                  <>
                    <Wand2 className="mr-2 h-4 w-4 animate-spin" />
                    マッチング中...
                  </>
                ) : (
                  <>
                    <Wand2 className="mr-2 h-4 w-4" />
                    自動マッチング実行
                  </>
                )}
              </Button>
              <Button variant="outline" onClick={() => setAutoMatchDialogOpen(false)}>
                キャンセル
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SkuMappingsSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="h-6 w-6" />
          <div>
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64 mt-2" />
          </div>
        </div>
        <Skeleton className="h-9 w-36" />
      </div>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-4">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-9 w-64" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
