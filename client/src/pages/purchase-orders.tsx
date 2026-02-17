import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Package, Trash2, Edit, ChevronDown, ChevronRight, PackageCheck } from "lucide-react";
import { formatJapaneseDate, formatCurrency } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Supplier, PurchaseOrderWithItems, PurchaseOrderItem, Product, InventoryAllocationRule } from "@shared/schema";

type Store = { id: string; name: string; platform: string };

const statusLabels: Record<string, string> = {
  draft: "下書き",
  ordered: "発注済",
  partial_received: "一部入荷",
  received: "入荷完了",
  cancelled: "キャンセル",
};

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-700 border-gray-300 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600",
  ordered: "bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-900 dark:text-blue-300 dark:border-blue-700",
  partial_received: "bg-yellow-100 text-yellow-700 border-yellow-300 dark:bg-yellow-900 dark:text-yellow-300 dark:border-yellow-700",
  received: "bg-green-100 text-green-700 border-green-300 dark:bg-green-900 dark:text-green-300 dark:border-green-700",
  cancelled: "bg-red-100 text-red-700 border-red-300 dark:bg-red-900 dark:text-red-300 dark:border-red-700",
};

interface NewPOItem {
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitCost: string;
}

export default function PurchaseOrders() {
  const { toast } = useToast();
  const [createPOOpen, setCreatePOOpen] = useState(false);
  const [supplierDialogOpen, setSupplierDialogOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [expandedPOId, setExpandedPOId] = useState<string | null>(null);
  const [receiveDialogOpen, setReceiveDialogOpen] = useState(false);
  const [receivingItem, setReceivingItem] = useState<PurchaseOrderItem | null>(null);
  const [receiveQuantity, setReceiveQuantity] = useState("");
  const [allocationDialogOpen, setAllocationDialogOpen] = useState(false);

  const [newPOSupplierId, setNewPOSupplierId] = useState("");
  const [newPOOrderNumber, setNewPOOrderNumber] = useState("");
  const [newPOExpectedDate, setNewPOExpectedDate] = useState("");
  const [newPONote, setNewPONote] = useState("");
  const [newPOItems, setNewPOItems] = useState<NewPOItem[]>([
    { productId: "", productName: "", sku: "", quantity: 1, unitCost: "0" },
  ]);

  const { data: purchaseOrders, isLoading: poLoading } = useQuery<PurchaseOrderWithItems[]>({
    queryKey: ["/api/purchase-orders"],
  });

  const { data: suppliers, isLoading: suppliersLoading } = useQuery<Supplier[]>({
    queryKey: ["/api/suppliers"],
  });

  const { data: products } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const { data: stores } = useQuery<Store[]>({
    queryKey: ["/api/stores"],
  });

  const { data: allocationRules, isLoading: rulesLoading } = useQuery<(InventoryAllocationRule & { product?: Product | null; store?: Store | null })[]>({
    queryKey: ["/api/inventory-allocation-rules"],
  });

  const createPOMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/purchase-orders", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/purchase-orders"] });
      toast({ title: "発注を作成しました" });
      setCreatePOOpen(false);
      resetPOForm();
    },
    onError: (error: any) => {
      toast({ title: "発注の作成に失敗しました", description: error.message, variant: "destructive" });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await apiRequest("PATCH", `/api/purchase-orders/${id}/status`, { status });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/purchase-orders"] });
      toast({ title: "ステータスを更新しました" });
    },
    onError: (error: any) => {
      toast({ title: "ステータスの更新に失敗しました", description: error.message, variant: "destructive" });
    },
  });

  const receiveItemMutation = useMutation({
    mutationFn: async ({ id, receivedQuantity }: { id: string; receivedQuantity: number }) => {
      const res = await apiRequest("PATCH", `/api/purchase-order-items/${id}/receive`, { receivedQuantity });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/purchase-orders"] });
      toast({ title: "入荷処理を完了しました" });
      setReceiveDialogOpen(false);
      setReceivingItem(null);
      setReceiveQuantity("");
    },
    onError: (error: any) => {
      toast({ title: "入荷処理に失敗しました", description: error.message, variant: "destructive" });
    },
  });

  const createSupplierMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/suppliers", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/suppliers"] });
      toast({ title: "仕入先を作成しました" });
      setSupplierDialogOpen(false);
    },
    onError: (error: any) => {
      toast({ title: "仕入先の作成に失敗しました", description: error.message, variant: "destructive" });
    },
  });

  const updateSupplierMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await apiRequest("PATCH", `/api/suppliers/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/suppliers"] });
      toast({ title: "仕入先を更新しました" });
      setSupplierDialogOpen(false);
      setEditingSupplier(null);
    },
    onError: (error: any) => {
      toast({ title: "仕入先の更新に失敗しました", description: error.message, variant: "destructive" });
    },
  });

  const deleteSupplierMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/suppliers/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/suppliers"] });
      toast({ title: "仕入先を削除しました" });
    },
    onError: (error: any) => {
      toast({ title: "仕入先の削除に失敗しました", description: error.message, variant: "destructive" });
    },
  });

  const createAllocationRuleMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/inventory-allocation-rules", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inventory-allocation-rules"] });
      toast({ title: "在庫配分ルールを作成しました" });
      setAllocationDialogOpen(false);
    },
    onError: (error: any) => {
      toast({ title: "在庫配分ルールの作成に失敗しました", description: error.message, variant: "destructive" });
    },
  });

  const deleteAllocationRuleMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/inventory-allocation-rules/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inventory-allocation-rules"] });
      toast({ title: "在庫配分ルールを削除しました" });
    },
    onError: (error: any) => {
      toast({ title: "在庫配分ルールの削除に失敗しました", description: error.message, variant: "destructive" });
    },
  });

  const resetPOForm = () => {
    setNewPOSupplierId("");
    setNewPOOrderNumber("");
    setNewPOExpectedDate("");
    setNewPONote("");
    setNewPOItems([{ productId: "", productName: "", sku: "", quantity: 1, unitCost: "0" }]);
  };

  const handleCreatePO = () => {
    const items = newPOItems.filter((item) => item.productName.trim() !== "");
    if (!newPOSupplierId || !newPOOrderNumber || items.length === 0) {
      toast({ title: "仕入先、発注番号、明細を入力してください", variant: "destructive" });
      return;
    }
    const totalAmount = items.reduce((sum, item) => sum + item.quantity * parseFloat(item.unitCost || "0"), 0);
    createPOMutation.mutate({
      supplierId: newPOSupplierId,
      orderNumber: newPOOrderNumber,
      expectedDeliveryAt: newPOExpectedDate || null,
      note: newPONote || null,
      totalAmount: String(totalAmount),
      items: items.map((item) => ({
        productId: item.productId || null,
        productName: item.productName,
        sku: item.sku || null,
        quantity: item.quantity,
        unitCost: item.unitCost,
      })),
    });
  };

  const addPOItem = () => {
    setNewPOItems([...newPOItems, { productId: "", productName: "", sku: "", quantity: 1, unitCost: "0" }]);
  };

  const updatePOItem = (index: number, field: keyof NewPOItem, value: string | number) => {
    const updated = [...newPOItems];
    (updated[index] as any)[field] = value;
    if (field === "productId" && value && products) {
      const product = products.find((p) => p.id === value);
      if (product) {
        updated[index].productName = product.name;
        updated[index].sku = product.sku || "";
      }
    }
    setNewPOItems(updated);
  };

  const removePOItem = (index: number) => {
    if (newPOItems.length <= 1) return;
    setNewPOItems(newPOItems.filter((_, i) => i !== index));
  };

  const handleSaveSupplier = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name") as string,
      contactName: (formData.get("contactPerson") as string) || null,
      email: (formData.get("email") as string) || null,
      phone: (formData.get("phone") as string) || null,
      address: (formData.get("address") as string) || null,
      note: (formData.get("note") as string) || null,
    };
    if (editingSupplier) {
      updateSupplierMutation.mutate({ id: editingSupplier.id, data });
    } else {
      createSupplierMutation.mutate(data);
    }
  };

  const openEditSupplier = (supplier: Supplier) => {
    setEditingSupplier(supplier);
    setSupplierDialogOpen(true);
  };

  const openReceiveDialog = (item: PurchaseOrderItem) => {
    setReceivingItem(item);
    setReceiveQuantity(String(item.quantity));
    setReceiveDialogOpen(true);
  };

  const handleReceive = () => {
    if (!receivingItem) return;
    const qty = parseInt(receiveQuantity, 10);
    if (isNaN(qty) || qty < 0) {
      toast({ title: "有効な数量を入力してください", variant: "destructive" });
      return;
    }
    receiveItemMutation.mutate({ id: receivingItem.id, receivedQuantity: qty });
  };

  const handleCreateAllocationRule = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createAllocationRuleMutation.mutate({
      productId: formData.get("productId") as string,
      storeId: formData.get("storeId") as string,
      allocationPercent: parseInt(formData.get("allocationPercent") as string, 10),
    });
  };

  if (poLoading && suppliersLoading) {
    return <PurchaseOrdersSkeleton />;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-purchase-orders-title">発注・仕入管理</h1>
          <p className="text-muted-foreground">発注書の作成・仕入先の管理・在庫配分ルール</p>
        </div>
      </div>

      <Tabs defaultValue="purchase-orders" className="space-y-4">
        <TabsList data-testid="tabs-purchase-orders">
          <TabsTrigger value="purchase-orders" data-testid="tab-purchase-orders">発注一覧</TabsTrigger>
          <TabsTrigger value="suppliers" data-testid="tab-suppliers">仕入先管理</TabsTrigger>
          <TabsTrigger value="allocation" data-testid="tab-allocation">在庫配分ルール</TabsTrigger>
        </TabsList>

        <TabsContent value="purchase-orders" className="space-y-4">
          <div className="flex justify-end">
            <Dialog open={createPOOpen} onOpenChange={(open) => { setCreatePOOpen(open); if (!open) resetPOForm(); }}>
              <DialogTrigger asChild>
                <Button data-testid="button-create-po">
                  <Plus className="mr-2 h-4 w-4" />
                  新規発注
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>新規発注作成</DialogTitle>
                  <DialogDescription>発注書の情報を入力してください</DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label>仕入先</Label>
                      <Select value={newPOSupplierId} onValueChange={setNewPOSupplierId}>
                        <SelectTrigger data-testid="select-po-supplier">
                          <SelectValue placeholder="仕入先を選択" />
                        </SelectTrigger>
                        <SelectContent>
                          {(suppliers || []).map((s) => (
                            <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>発注番号</Label>
                      <Input
                        value={newPOOrderNumber}
                        onChange={(e) => setNewPOOrderNumber(e.target.value)}
                        placeholder="PO-001"
                        data-testid="input-po-order-number"
                      />
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label>入荷予定日</Label>
                      <Input
                        type="date"
                        value={newPOExpectedDate}
                        onChange={(e) => setNewPOExpectedDate(e.target.value)}
                        data-testid="input-po-expected-date"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>備考</Label>
                      <Input
                        value={newPONote}
                        onChange={(e) => setNewPONote(e.target.value)}
                        placeholder="備考（任意）"
                        data-testid="input-po-note"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <Label className="text-base font-medium">発注明細</Label>
                      <Button type="button" variant="outline" size="sm" onClick={addPOItem} data-testid="button-add-po-item">
                        <Plus className="mr-1 h-3 w-3" />
                        明細追加
                      </Button>
                    </div>
                    {newPOItems.map((item, index) => (
                      <div key={index} className="grid gap-2 sm:grid-cols-5 items-end border rounded-md p-3">
                        <div className="space-y-1 sm:col-span-2">
                          <Label className="text-xs">商品</Label>
                          <Select
                            value={item.productId}
                            onValueChange={(v) => updatePOItem(index, "productId", v)}
                          >
                            <SelectTrigger data-testid={`select-po-item-product-${index}`}>
                              <SelectValue placeholder="商品を選択（任意）" />
                            </SelectTrigger>
                            <SelectContent>
                              {(products || []).map((p) => (
                                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Input
                            value={item.productName}
                            onChange={(e) => updatePOItem(index, "productName", e.target.value)}
                            placeholder="商品名"
                            className="mt-1"
                            data-testid={`input-po-item-name-${index}`}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">数量</Label>
                          <Input
                            type="number"
                            min={1}
                            value={item.quantity}
                            onChange={(e) => updatePOItem(index, "quantity", parseInt(e.target.value, 10) || 1)}
                            data-testid={`input-po-item-quantity-${index}`}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">単価</Label>
                          <Input
                            type="number"
                            min={0}
                            value={item.unitCost}
                            onChange={(e) => updatePOItem(index, "unitCost", e.target.value)}
                            data-testid={`input-po-item-cost-${index}`}
                          />
                        </div>
                        <div className="flex items-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removePOItem(index)}
                            disabled={newPOItems.length <= 1}
                            data-testid={`button-remove-po-item-${index}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setCreatePOOpen(false)} data-testid="button-cancel-po">
                      キャンセル
                    </Button>
                    <Button onClick={handleCreatePO} disabled={createPOMutation.isPending} data-testid="button-submit-po">
                      {createPOMutation.isPending ? "作成中..." : "発注を作成"}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Package className="h-4 w-4" />
                発注一覧
              </CardTitle>
              <CardDescription>{purchaseOrders?.length ?? 0}件の発注</CardDescription>
            </CardHeader>
            <CardContent>
              {purchaseOrders && purchaseOrders.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[30px]" />
                        <TableHead className="font-semibold">発注番号</TableHead>
                        <TableHead className="font-semibold">仕入先</TableHead>
                        <TableHead className="font-semibold">ステータス</TableHead>
                        <TableHead className="font-semibold text-right">合計金額</TableHead>
                        <TableHead className="font-semibold">入荷予定日</TableHead>
                        <TableHead className="font-semibold">作成日</TableHead>
                        <TableHead className="font-semibold">操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {purchaseOrders.map((po) => (
                        <>
                          <TableRow
                            key={po.id}
                            className="cursor-pointer"
                            onClick={() => setExpandedPOId(expandedPOId === po.id ? null : po.id)}
                            data-testid={`row-po-${po.id}`}
                          >
                            <TableCell>
                              {expandedPOId === po.id ? (
                                <ChevronDown className="h-4 w-4" />
                              ) : (
                                <ChevronRight className="h-4 w-4" />
                              )}
                            </TableCell>
                            <TableCell className="font-mono text-sm" data-testid={`text-po-number-${po.id}`}>
                              {po.orderNumber}
                            </TableCell>
                            <TableCell data-testid={`text-po-supplier-${po.id}`}>
                              {po.supplier?.name || "-"}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={statusColors[po.status] || ""}
                                data-testid={`badge-po-status-${po.id}`}
                              >
                                {statusLabels[po.status] || po.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right font-mono" data-testid={`text-po-amount-${po.id}`}>
                              {formatCurrency(po.totalAmount)}
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {po.expectedDeliveryAt ? formatJapaneseDate(po.expectedDeliveryAt) : "-"}
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {formatJapaneseDate(po.createdAt)}
                            </TableCell>
                            <TableCell>
                              <div onClick={(e) => e.stopPropagation()}>
                                <Select
                                  value={po.status}
                                  onValueChange={(v) => updateStatusMutation.mutate({ id: po.id, status: v })}
                                >
                                  <SelectTrigger className="w-[130px]" data-testid={`select-po-status-${po.id}`}>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="draft">下書き</SelectItem>
                                    <SelectItem value="ordered">発注済</SelectItem>
                                    <SelectItem value="partial_received">一部入荷</SelectItem>
                                    <SelectItem value="received">入荷完了</SelectItem>
                                    <SelectItem value="cancelled">キャンセル</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                            </TableCell>
                          </TableRow>
                          {expandedPOId === po.id && po.items && po.items.length > 0 && (
                            <TableRow key={`${po.id}-items`}>
                              <TableCell colSpan={8} className="bg-muted/30 p-0">
                                <div className="p-4">
                                  <Table>
                                    <TableHeader>
                                      <TableRow>
                                        <TableHead className="font-semibold text-xs">商品名</TableHead>
                                        <TableHead className="font-semibold text-xs">SKU</TableHead>
                                        <TableHead className="font-semibold text-xs text-right">数量</TableHead>
                                        <TableHead className="font-semibold text-xs text-right">単価</TableHead>
                                        <TableHead className="font-semibold text-xs text-right">小計</TableHead>
                                        <TableHead className="font-semibold text-xs text-right">入荷済</TableHead>
                                        <TableHead className="font-semibold text-xs">操作</TableHead>
                                      </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                      {po.items.map((item) => (
                                        <TableRow key={item.id} data-testid={`row-po-item-${item.id}`}>
                                          <TableCell className="text-sm">{item.productName}</TableCell>
                                          <TableCell className="text-sm font-mono text-muted-foreground">{item.sku || "-"}</TableCell>
                                          <TableCell className="text-sm text-right">{item.quantity}</TableCell>
                                          <TableCell className="text-sm text-right font-mono">{formatCurrency(item.unitCost)}</TableCell>
                                          <TableCell className="text-sm text-right font-mono">
                                            {formatCurrency(String(item.quantity * parseFloat(item.unitCost)))}
                                          </TableCell>
                                          <TableCell className="text-sm text-right">
                                            <span className={item.receivedQuantity >= item.quantity ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}>
                                              {item.receivedQuantity} / {item.quantity}
                                            </span>
                                          </TableCell>
                                          <TableCell>
                                            <Button
                                              variant="outline"
                                              size="sm"
                                              onClick={() => openReceiveDialog(item)}
                                              disabled={item.receivedQuantity >= item.quantity}
                                              data-testid={`button-receive-item-${item.id}`}
                                            >
                                              <PackageCheck className="mr-1 h-3 w-3" />
                                              入荷処理
                                            </Button>
                                          </TableCell>
                                        </TableRow>
                                      ))}
                                    </TableBody>
                                  </Table>
                                </div>
                              </TableCell>
                            </TableRow>
                          )}
                        </>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <Package className="h-16 w-16 text-muted-foreground/30 mb-4" />
                  <h3 className="text-lg font-medium">発注がありません</h3>
                  <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                    「新規発注」ボタンから発注書を作成してください
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Dialog open={receiveDialogOpen} onOpenChange={setReceiveDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>入荷処理</DialogTitle>
                <DialogDescription>
                  {receivingItem?.productName} の入荷数量を入力してください
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>入荷数量</Label>
                  <Input
                    type="number"
                    min={0}
                    max={receivingItem?.quantity}
                    value={receiveQuantity}
                    onChange={(e) => setReceiveQuantity(e.target.value)}
                    data-testid="input-receive-quantity"
                  />
                  <p className="text-xs text-muted-foreground">
                    発注数量: {receivingItem?.quantity} / 既入荷: {receivingItem?.receivedQuantity}
                  </p>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setReceiveDialogOpen(false)}>
                    キャンセル
                  </Button>
                  <Button onClick={handleReceive} disabled={receiveItemMutation.isPending} data-testid="button-submit-receive">
                    {receiveItemMutation.isPending ? "処理中..." : "入荷登録"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </TabsContent>

        <TabsContent value="suppliers" className="space-y-4">
          <div className="flex justify-end">
            <Dialog open={supplierDialogOpen} onOpenChange={(open) => { setSupplierDialogOpen(open); if (!open) setEditingSupplier(null); }}>
              <DialogTrigger asChild>
                <Button data-testid="button-create-supplier">
                  <Plus className="mr-2 h-4 w-4" />
                  仕入先追加
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editingSupplier ? "仕入先編集" : "仕入先追加"}</DialogTitle>
                  <DialogDescription>
                    {editingSupplier ? "仕入先情報を編集してください" : "新しい仕入先を登録してください"}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSaveSupplier} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="supplier-name">名前</Label>
                    <Input
                      id="supplier-name"
                      name="name"
                      defaultValue={editingSupplier?.name || ""}
                      required
                      data-testid="input-supplier-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="supplier-contact">担当者</Label>
                    <Input
                      id="supplier-contact"
                      name="contactPerson"
                      defaultValue={editingSupplier?.contactName || ""}
                      data-testid="input-supplier-contact"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="supplier-email">メール</Label>
                    <Input
                      id="supplier-email"
                      name="email"
                      type="email"
                      defaultValue={editingSupplier?.email || ""}
                      data-testid="input-supplier-email"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="supplier-phone">電話</Label>
                    <Input
                      id="supplier-phone"
                      name="phone"
                      defaultValue={editingSupplier?.phone || ""}
                      data-testid="input-supplier-phone"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="supplier-address">住所</Label>
                    <Input
                      id="supplier-address"
                      name="address"
                      defaultValue={editingSupplier?.address || ""}
                      data-testid="input-supplier-address"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="supplier-note">備考</Label>
                    <Textarea
                      id="supplier-note"
                      name="note"
                      defaultValue={editingSupplier?.note || ""}
                      data-testid="input-supplier-note"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={createSupplierMutation.isPending || updateSupplierMutation.isPending}
                    data-testid="button-save-supplier"
                  >
                    {createSupplierMutation.isPending || updateSupplierMutation.isPending ? "保存中..." : "保存"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">仕入先一覧</CardTitle>
              <CardDescription>{suppliers?.length ?? 0}件の仕入先</CardDescription>
            </CardHeader>
            <CardContent>
              {suppliers && suppliers.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="font-semibold">名前</TableHead>
                        <TableHead className="font-semibold">担当者</TableHead>
                        <TableHead className="font-semibold">メール</TableHead>
                        <TableHead className="font-semibold">電話</TableHead>
                        <TableHead className="font-semibold">住所</TableHead>
                        <TableHead className="font-semibold text-right">操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {suppliers.map((supplier) => (
                        <TableRow key={supplier.id} data-testid={`row-supplier-${supplier.id}`}>
                          <TableCell className="font-medium" data-testid={`text-supplier-name-${supplier.id}`}>
                            {supplier.name}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {supplier.contactName || "-"}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {supplier.email || "-"}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {supplier.phone || "-"}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {supplier.address || "-"}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => openEditSupplier(supplier)}
                                data-testid={`button-edit-supplier-${supplier.id}`}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    data-testid={`button-delete-supplier-${supplier.id}`}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>仕入先を削除しますか？</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      「{supplier.name}」を削除します。この操作は取り消せません。
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>キャンセル</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => deleteSupplierMutation.mutate(supplier.id)}
                                      data-testid={`button-confirm-delete-supplier-${supplier.id}`}
                                    >
                                      削除
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <Package className="h-16 w-16 text-muted-foreground/30 mb-4" />
                  <h3 className="text-lg font-medium">仕入先がありません</h3>
                  <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                    「仕入先追加」ボタンから仕入先を登録してください
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="allocation" className="space-y-4">
          <div className="flex justify-end">
            <Dialog open={allocationDialogOpen} onOpenChange={setAllocationDialogOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-create-allocation-rule">
                  <Plus className="mr-2 h-4 w-4" />
                  ルール追加
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>在庫配分ルール追加</DialogTitle>
                  <DialogDescription>商品ごとのモール別配分比率を設定します</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCreateAllocationRule} className="space-y-4">
                  <div className="space-y-2">
                    <Label>商品</Label>
                    <Select name="productId" required>
                      <SelectTrigger data-testid="select-allocation-product">
                        <SelectValue placeholder="商品を選択" />
                      </SelectTrigger>
                      <SelectContent>
                        {(products || []).map((p) => (
                          <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>モール（店舗）</Label>
                    <Select name="storeId" required>
                      <SelectTrigger data-testid="select-allocation-store">
                        <SelectValue placeholder="モールを選択" />
                      </SelectTrigger>
                      <SelectContent>
                        {(stores || []).map((s) => (
                          <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>配分比率（%）</Label>
                    <Input
                      name="allocationPercent"
                      type="number"
                      min={0}
                      max={100}
                      defaultValue={100}
                      required
                      data-testid="input-allocation-percent"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={createAllocationRuleMutation.isPending}
                    data-testid="button-save-allocation-rule"
                  >
                    {createAllocationRuleMutation.isPending ? "保存中..." : "ルールを保存"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">在庫配分ルール一覧</CardTitle>
              <CardDescription>{allocationRules?.length ?? 0}件のルール</CardDescription>
            </CardHeader>
            <CardContent>
              {allocationRules && allocationRules.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="font-semibold">商品名</TableHead>
                        <TableHead className="font-semibold">モール</TableHead>
                        <TableHead className="font-semibold text-right">配分比率(%)</TableHead>
                        <TableHead className="font-semibold text-right">操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {allocationRules.map((rule) => (
                        <TableRow key={rule.id} data-testid={`row-allocation-rule-${rule.id}`}>
                          <TableCell className="font-medium" data-testid={`text-rule-product-${rule.id}`}>
                            {(rule as any).product?.name || rule.productId || "-"}
                          </TableCell>
                          <TableCell data-testid={`text-rule-store-${rule.id}`}>
                            {(rule as any).store?.name || rule.storeId || "-"}
                          </TableCell>
                          <TableCell className="text-right font-mono" data-testid={`text-rule-percent-${rule.id}`}>
                            {rule.allocationPercent}%
                          </TableCell>
                          <TableCell className="text-right">
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  data-testid={`button-delete-rule-${rule.id}`}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>ルールを削除しますか？</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    この在庫配分ルールを削除します。この操作は取り消せません。
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>キャンセル</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => deleteAllocationRuleMutation.mutate(rule.id)}
                                    data-testid={`button-confirm-delete-rule-${rule.id}`}
                                  >
                                    削除
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <Package className="h-16 w-16 text-muted-foreground/30 mb-4" />
                  <h3 className="text-lg font-medium">配分ルールがありません</h3>
                  <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                    「ルール追加」ボタンから在庫配分ルールを設定してください
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function PurchaseOrdersSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-56 mt-2" />
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-3 w-16" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
