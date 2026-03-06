import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
} from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Warehouse as WarehouseIcon,
  Plus,
  Pencil,
  Trash2,
  Truck,
  RefreshCw,
  Package,
  CheckCircle,
  Clock,
  AlertCircle,
  XCircle,
  Loader2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Warehouse, WarehouseShipment, WarehouseType, WarehouseShipmentStatus } from "@shared/schema";

const warehouseTypeLabels: Record<WarehouseType, string> = {
  fba: "Amazon FBA",
  openlogi: "OpenLogi",
  stockcrew: "StockCrew",
  other: "その他",
};

const shipmentStatusLabels: Record<WarehouseShipmentStatus, string> = {
  pending: "待機中",
  submitted: "送信済み",
  processing: "処理中",
  shipped: "出荷済み",
  failed: "失敗",
  cancelled: "キャンセル",
};

function getShipmentStatusVariant(status: WarehouseShipmentStatus): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "shipped":
      return "default";
    case "processing":
    case "submitted":
      return "secondary";
    case "failed":
      return "destructive";
    default:
      return "outline";
  }
}

function getShipmentStatusIcon(status: WarehouseShipmentStatus) {
  switch (status) {
    case "shipped":
      return CheckCircle;
    case "processing":
      return Loader2;
    case "submitted":
      return Clock;
    case "failed":
      return AlertCircle;
    case "cancelled":
      return XCircle;
    default:
      return Clock;
  }
}

function formatDate(dateStr: string | Date | null | undefined) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  return d.toLocaleDateString("ja-JP", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}

export default function Warehouses() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState<Warehouse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Warehouse | null>(null);

  const [formName, setFormName] = useState("");
  const [formType, setFormType] = useState<WarehouseType>("fba");
  const [formEndpoint, setFormEndpoint] = useState("");
  const [formIsActive, setFormIsActive] = useState(true);
  const [formApiKey, setFormApiKey] = useState("");
  const [formApiSecret, setFormApiSecret] = useState("");

  const { data: warehouses, isLoading: warehousesLoading } = useQuery<Warehouse[]>({
    queryKey: ["/api/warehouses"],
  });

  const { data: shipments, isLoading: shipmentsLoading } = useQuery<WarehouseShipment[]>({
    queryKey: ["/api/warehouse-shipments"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: { name: string; type: string; apiEndpoint?: string; isActive: boolean }) => {
      const res = await apiRequest("POST", "/api/warehouses", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/warehouses"] });
      toast({ title: "倉庫を登録しました" });
      closeDialog();
    },
    onError: () => {
      toast({ title: "倉庫の登録に失敗しました", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Warehouse> }) => {
      const res = await apiRequest("PUT", `/api/warehouses/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/warehouses"] });
      toast({ title: "倉庫情報を更新しました" });
      closeDialog();
    },
    onError: () => {
      toast({ title: "倉庫の更新に失敗しました", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/warehouses/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/warehouses"] });
      toast({ title: "倉庫を削除しました" });
      setDeleteTarget(null);
    },
    onError: () => {
      toast({ title: "倉庫の削除に失敗しました", variant: "destructive" });
    },
  });

  const retryMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/warehouse-shipments/${id}/retry`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/warehouse-shipments"] });
      toast({ title: "出荷指示をリトライしました" });
    },
    onError: () => {
      toast({ title: "リトライに失敗しました", variant: "destructive" });
    },
  });

  function openCreateDialog() {
    setEditingWarehouse(null);
    setFormName("");
    setFormType("fba");
    setFormEndpoint("");
    setFormIsActive(true);
    setFormApiKey("");
    setFormApiSecret("");
    setDialogOpen(true);
  }

  function openEditDialog(warehouse: Warehouse) {
    setEditingWarehouse(warehouse);
    setFormName(warehouse.name);
    setFormType(warehouse.type as WarehouseType);
    setFormEndpoint(warehouse.apiEndpoint || "");
    setFormIsActive(warehouse.isActive);
    setFormApiKey("");
    setFormApiSecret("");
    setDialogOpen(true);
  }

  function closeDialog() {
    setDialogOpen(false);
    setEditingWarehouse(null);
    setFormApiKey("");
    setFormApiSecret("");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload: Record<string, any> = {
      name: formName,
      type: formType,
      apiEndpoint: formEndpoint || undefined,
      isActive: formIsActive,
    };
    if (formApiKey) payload.apiKey = formApiKey;
    if (formApiSecret) payload.apiSecret = formApiSecret;
    if (editingWarehouse) {
      updateMutation.mutate({ id: editingWarehouse.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  }

  const isSaving = createMutation.isPending || updateMutation.isPending;

  if (warehousesLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64" />
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  const activeCount = warehouses?.filter((w) => w.isActive).length ?? 0;
  const totalShipments = shipments?.length ?? 0;
  const shippedCount = shipments?.filter((s) => s.status === "shipped").length ?? 0;
  const failedCount = shipments?.filter((s) => s.status === "failed").length ?? 0;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-warehouses-title">倉庫連携</h1>
          <p className="text-muted-foreground">外部倉庫との連携設定と出荷指示の管理</p>
        </div>
        <Button onClick={openCreateDialog} data-testid="button-add-warehouse">
          <Plus className="mr-2 h-4 w-4" />
          倉庫を追加
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">登録倉庫</CardTitle>
            <WarehouseIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-warehouse-count">{warehouses?.length ?? 0}</div>
            <p className="text-xs text-muted-foreground">稼働中: {activeCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">出荷指示</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-shipment-total">{totalShipments}</div>
            <p className="text-xs text-muted-foreground">全出荷指示数</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">出荷完了</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-shipped-count">{shippedCount}</div>
            <p className="text-xs text-muted-foreground">出荷済み件数</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">エラー</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-failed-count">{failedCount}</div>
            <p className="text-xs text-muted-foreground">失敗した出荷指示</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="warehouses" className="space-y-4">
        <TabsList data-testid="tabs-warehouse-mode">
          <TabsTrigger value="warehouses" data-testid="tab-warehouses">倉庫一覧</TabsTrigger>
          <TabsTrigger value="shipments" data-testid="tab-shipments">出荷指示履歴</TabsTrigger>
        </TabsList>

        <TabsContent value="warehouses">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <WarehouseIcon className="h-4 w-4" />
                倉庫一覧
              </CardTitle>
              <CardDescription>{warehouses?.length ?? 0}件の倉庫が登録されています</CardDescription>
            </CardHeader>
            <CardContent>
              {warehouses && warehouses.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="font-semibold">倉庫名</TableHead>
                        <TableHead className="font-semibold">タイプ</TableHead>
                        <TableHead className="font-semibold">APIエンドポイント</TableHead>
                        <TableHead className="font-semibold">API認証</TableHead>
                        <TableHead className="font-semibold">ステータス</TableHead>
                        <TableHead className="font-semibold">登録日</TableHead>
                        <TableHead className="font-semibold text-right">操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {warehouses.map((warehouse) => (
                        <TableRow key={warehouse.id} data-testid={`row-warehouse-${warehouse.id}`}>
                          <TableCell className="font-medium" data-testid={`text-warehouse-name-${warehouse.id}`}>
                            {warehouse.name}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" data-testid={`badge-warehouse-type-${warehouse.id}`}>
                              {warehouseTypeLabels[warehouse.type as WarehouseType] || warehouse.type}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                            {warehouse.apiEndpoint || "-"}
                          </TableCell>
                          <TableCell>
                            {(warehouse.credentials as any)?.apiKey || (warehouse.credentials as any)?.apiSecret ? (
                              <div className="flex gap-1">
                                {(warehouse.credentials as any)?.apiKey && (
                                  <Badge variant="default" className="text-xs" data-testid={`badge-warehouse-apikey-${warehouse.id}`}>
                                    <CheckCircle className="w-3 h-3 mr-1" />Key
                                  </Badge>
                                )}
                                {(warehouse.credentials as any)?.apiSecret && (
                                  <Badge variant="default" className="text-xs" data-testid={`badge-warehouse-apisecret-${warehouse.id}`}>
                                    <CheckCircle className="w-3 h-3 mr-1" />Secret
                                  </Badge>
                                )}
                              </div>
                            ) : (
                              <span className="text-sm text-muted-foreground">未設定</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={warehouse.isActive ? "default" : "secondary"}
                              data-testid={`badge-warehouse-status-${warehouse.id}`}
                            >
                              {warehouse.isActive ? "稼働中" : "停止中"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {formatDate(warehouse.createdAt)}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => openEditDialog(warehouse)}
                                data-testid={`button-edit-warehouse-${warehouse.id}`}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => setDeleteTarget(warehouse)}
                                data-testid={`button-delete-warehouse-${warehouse.id}`}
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
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <WarehouseIcon className="h-12 w-12 text-muted-foreground/50 mb-4" />
                  <p className="text-muted-foreground mb-2">倉庫が登録されていません</p>
                  <p className="text-sm text-muted-foreground mb-4">
                    外部倉庫（FBA、OpenLogi等）を登録して出荷を自動化しましょう
                  </p>
                  <Button onClick={openCreateDialog} data-testid="button-add-warehouse-empty">
                    <Plus className="mr-2 h-4 w-4" />
                    倉庫を追加
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="shipments">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Truck className="h-4 w-4" />
                出荷指示履歴
              </CardTitle>
              <CardDescription>{totalShipments}件の出荷指示</CardDescription>
            </CardHeader>
            <CardContent>
              {shipmentsLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : shipments && shipments.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="font-semibold">注文ID</TableHead>
                        <TableHead className="font-semibold">倉庫ID</TableHead>
                        <TableHead className="font-semibold">ステータス</TableHead>
                        <TableHead className="font-semibold">追跡番号</TableHead>
                        <TableHead className="font-semibold">送信日時</TableHead>
                        <TableHead className="font-semibold">出荷日時</TableHead>
                        <TableHead className="font-semibold text-right">操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {shipments.map((shipment) => {
                        const StatusIcon = getShipmentStatusIcon(shipment.status as WarehouseShipmentStatus);
                        return (
                          <TableRow key={shipment.id} data-testid={`row-wh-shipment-${shipment.id}`}>
                            <TableCell className="font-mono text-sm" data-testid={`text-wh-shipment-order-${shipment.id}`}>
                              {shipment.orderId}
                            </TableCell>
                            <TableCell className="font-mono text-sm">
                              {shipment.warehouseId}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={getShipmentStatusVariant(shipment.status as WarehouseShipmentStatus)}
                                data-testid={`badge-wh-shipment-status-${shipment.id}`}
                              >
                                <StatusIcon className={`mr-1 h-3 w-3 ${shipment.status === "processing" ? "animate-spin" : ""}`} />
                                {shipmentStatusLabels[shipment.status as WarehouseShipmentStatus] || shipment.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="font-mono text-sm">
                              {shipment.trackingNumber || "-"}
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {formatDate(shipment.submittedAt)}
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {formatDate(shipment.shippedAt)}
                            </TableCell>
                            <TableCell className="text-right">
                              {shipment.status === "failed" && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => retryMutation.mutate(shipment.id)}
                                  disabled={retryMutation.isPending}
                                  data-testid={`button-retry-shipment-${shipment.id}`}
                                >
                                  <RefreshCw className={`mr-1 h-3 w-3 ${retryMutation.isPending ? "animate-spin" : ""}`} />
                                  リトライ
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Truck className="h-12 w-12 text-muted-foreground/50 mb-4" />
                  <p className="text-muted-foreground">出荷指示はまだありません</p>
                  <p className="text-sm text-muted-foreground">
                    倉庫を通じて注文を出荷すると、ここに履歴が表示されます
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingWarehouse ? "倉庫を編集" : "倉庫を追加"}</DialogTitle>
            <DialogDescription>
              {editingWarehouse ? "倉庫の情報を更新します" : "新しい外部倉庫を登録します"}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="wh-name">倉庫名</Label>
              <Input
                id="wh-name"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                required
                data-testid="input-warehouse-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="wh-type">タイプ</Label>
              <Select value={formType} onValueChange={(v) => setFormType(v as WarehouseType)}>
                <SelectTrigger data-testid="select-warehouse-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fba">Amazon FBA</SelectItem>
                  <SelectItem value="openlogi">OpenLogi</SelectItem>
                  <SelectItem value="stockcrew">StockCrew</SelectItem>
                  <SelectItem value="other">その他</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="wh-endpoint">APIエンドポイント（任意）</Label>
              <Input
                id="wh-endpoint"
                value={formEndpoint}
                onChange={(e) => setFormEndpoint(e.target.value)}
                placeholder="https://api.example.com"
                data-testid="input-warehouse-endpoint"
              />
            </div>
            {formType !== "other" && (
              <div className="border rounded-lg p-4 space-y-3 bg-muted/30">
                <p className="text-sm font-medium flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  API認証情報
                </p>
                {editingWarehouse && (editingWarehouse.credentials as any)?.apiKey && (
                  <p className="text-xs text-muted-foreground">API Keyは設定済みです。変更する場合のみ入力してください。</p>
                )}
                {editingWarehouse && (editingWarehouse.credentials as any)?.apiSecret && (
                  <p className="text-xs text-muted-foreground">API Secretは設定済みです。変更する場合のみ入力してください。</p>
                )}
                <div className="space-y-2">
                  <Label htmlFor="wh-apikey">API Key</Label>
                  <Input
                    id="wh-apikey"
                    type="password"
                    value={formApiKey}
                    onChange={(e) => setFormApiKey(e.target.value)}
                    placeholder={editingWarehouse && (editingWarehouse.credentials as any)?.apiKey ? "設定済み（変更する場合のみ入力）" : "API Key"}
                    data-testid="input-warehouse-api-key"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="wh-apisecret">API Secret</Label>
                  <Input
                    id="wh-apisecret"
                    type="password"
                    value={formApiSecret}
                    onChange={(e) => setFormApiSecret(e.target.value)}
                    placeholder={editingWarehouse && (editingWarehouse.credentials as any)?.apiSecret ? "設定済み（変更する場合のみ入力）" : "API Secret"}
                    data-testid="input-warehouse-api-secret"
                  />
                </div>
              </div>
            )}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="wh-active"
                checked={formIsActive}
                onChange={(e) => setFormIsActive(e.target.checked)}
                className="rounded"
                data-testid="checkbox-warehouse-active"
              />
              <Label htmlFor="wh-active">有効化</Label>
            </div>
            <Button type="submit" className="w-full" disabled={isSaving} data-testid="button-save-warehouse">
              {isSaving ? "保存中..." : editingWarehouse ? "更新" : "登録"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>倉庫を削除しますか？</AlertDialogTitle>
            <AlertDialogDescription>
              「{deleteTarget?.name}」を削除します。この操作は取り消せません。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">キャンセル</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
              disabled={deleteMutation.isPending}
              data-testid="button-confirm-delete"
            >
              {deleteMutation.isPending ? "削除中..." : "削除"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
