import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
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
import { Eye, Truck, Package, CheckCircle, ExternalLink, Download, Upload, Settings, FileText } from "lucide-react";
import { ManualHelpButton } from "@/components/manual-help-button";
import { PlatformBadge } from "@/components/status-badge";
import { formatJapaneseDate, getCarrierLabel, getTrackingUrl } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Shipment, Order, PlatformType, SenderSetting } from "@shared/schema";

interface ShipmentWithOrder extends Shipment {
  order: Order;
}

interface CarrierFormat {
  value: string;
  label: string;
}

interface ImportResult {
  total: number;
  matched: number;
  skipped: number;
  errors: string[];
}

export default function Shipments() {
  const { toast } = useToast();
  const [selectedCarrier, setSelectedCarrier] = useState("yamato_b2");
  const [exportStatus, setExportStatus] = useState("processing");
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [senderDialogOpen, setSenderDialogOpen] = useState(false);
  const [importCarrier, setImportCarrier] = useState("yamato_b2");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: shipments, isLoading } = useQuery<ShipmentWithOrder[]>({
    queryKey: ["/api/shipments"],
  });

  const { data: carrierFormats } = useQuery<CarrierFormat[]>({
    queryKey: ["/api/carrier/formats"],
  });

  const { data: senderSettings } = useQuery<SenderSetting[]>({
    queryKey: ["/api/sender-settings"],
  });

  const senderSetting = senderSettings?.[0];

  const saveSenderMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/sender-settings", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sender-settings"] });
      toast({ title: "差出人設定を保存しました" });
      setSenderDialogOpen(false);
    },
    onError: () => {
      toast({ title: "保存に失敗しました", variant: "destructive" });
    },
  });

  const importMutation = useMutation({
    mutationFn: async ({ format, csvContent }: { format: string; csvContent: string }) => {
      const res = await apiRequest("POST", `/api/carrier/import/${format}`, { csvContent });
      return res.json() as Promise<ImportResult>;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/shipments"] });
      toast({
        title: "送り状CSV取込完了",
        description: `${data.matched}件の追跡番号を登録しました（${data.skipped}件スキップ）`,
      });
      setImportDialogOpen(false);
    },
    onError: (error: any) => {
      toast({ title: "取込に失敗しました", description: error.message, variant: "destructive" });
    },
  });

  const handleCarrierExport = () => {
    window.location.href = `/api/carrier/export/${selectedCarrier}?status=${exportStatus}`;
  };

  const handleExportCSV = () => {
    window.location.href = "/api/export/shipments";
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    importMutation.mutate({ format: importCarrier, csvContent: text });
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSaveSender = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    saveSenderMutation.mutate({
      name: formData.get("name"),
      phone: formData.get("phone"),
      postalCode: formData.get("postalCode"),
      address1: formData.get("address1"),
      address2: formData.get("address2") || "",
      isDefault: true,
    });
  };

  if (isLoading) {
    return <ShipmentsSkeleton />;
  }

  const formats = carrierFormats || [
    { value: "yamato_b2", label: "ヤマト運輸 B2クラウド" },
    { value: "sagawa_ehiden", label: "佐川急便 e飛伝" },
    { value: "yupack_yupri", label: "日本郵便 ゆうプリR" },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="text-shipments-title">出荷管理</h1>
          <p className="text-muted-foreground">送り状連携・出荷情報の確認</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ManualHelpButton sectionId="shipments" />
        </div>
      </div>

      <Tabs defaultValue="carrier" className="space-y-4">
        <TabsList data-testid="tabs-shipment-mode">
          <TabsTrigger value="carrier" data-testid="tab-carrier">送り状連携</TabsTrigger>
          <TabsTrigger value="history" data-testid="tab-history">出荷履歴</TabsTrigger>
        </TabsList>

        <TabsContent value="carrier" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Download className="h-4 w-4" />
                  送り状CSV出力
                </CardTitle>
                <CardDescription>
                  注文データを送り状ソフト用CSVに変換
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>送り状ソフト</Label>
                  <Select value={selectedCarrier} onValueChange={setSelectedCarrier}>
                    <SelectTrigger data-testid="select-carrier-export">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {formats.map((f) => (
                        <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>対象ステータス</Label>
                  <Select value={exportStatus} onValueChange={setExportStatus}>
                    <SelectTrigger data-testid="select-export-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="processing">処理中</SelectItem>
                      <SelectItem value="pending">保留中</SelectItem>
                      <SelectItem value="shipped">出荷済み</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {!senderSetting && (
                  <p className="text-sm text-muted-foreground">
                    差出人情報が未設定です。設定ボタンから登録してください。
                  </p>
                )}
                <Button onClick={handleCarrierExport} className="w-full" data-testid="button-carrier-export">
                  <Download className="mr-2 h-4 w-4" />
                  CSV出力
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Upload className="h-4 w-4" />
                  追跡番号CSV取込
                </CardTitle>
                <CardDescription>
                  送り状ソフトの結果CSVから追跡番号を自動登録
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>送り状ソフト</Label>
                  <Select value={importCarrier} onValueChange={setImportCarrier}>
                    <SelectTrigger data-testid="select-carrier-import">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {formats.map((f) => (
                        <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>CSVファイル</Label>
                  <Input
                    type="file"
                    accept=".csv"
                    ref={fileInputRef}
                    onChange={handleFileImport}
                    data-testid="input-carrier-import-file"
                  />
                </div>
                {importMutation.isPending && (
                  <p className="text-sm text-muted-foreground">取込中...</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Settings className="h-4 w-4" />
                  差出人設定
                </CardTitle>
                <CardDescription>
                  送り状CSVに使用する差出人情報
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {senderSetting ? (
                  <div className="space-y-1 text-sm">
                    <p><span className="text-muted-foreground">名前:</span> {senderSetting.name}</p>
                    <p><span className="text-muted-foreground">電話:</span> {senderSetting.phone}</p>
                    <p><span className="text-muted-foreground">〒:</span> {senderSetting.postalCode}</p>
                    <p><span className="text-muted-foreground">住所:</span> {senderSetting.address1}</p>
                    {senderSetting.address2 && (
                      <p><span className="text-muted-foreground">住所2:</span> {senderSetting.address2}</p>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">未設定</p>
                )}
                <Dialog open={senderDialogOpen} onOpenChange={setSenderDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="w-full" data-testid="button-sender-settings">
                      <Settings className="mr-2 h-4 w-4" />
                      {senderSetting ? "編集" : "設定する"}
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>差出人設定</DialogTitle>
                      <DialogDescription>
                        送り状CSVに出力する差出人（ご依頼主）情報を設定します
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSaveSender} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="sender-name">名前（会社名）</Label>
                        <Input
                          id="sender-name"
                          name="name"
                          defaultValue={senderSetting?.name || ""}
                          required
                          data-testid="input-sender-name"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="sender-phone">電話番号</Label>
                        <Input
                          id="sender-phone"
                          name="phone"
                          defaultValue={senderSetting?.phone || ""}
                          required
                          data-testid="input-sender-phone"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="sender-postal">郵便番号</Label>
                        <Input
                          id="sender-postal"
                          name="postalCode"
                          defaultValue={senderSetting?.postalCode || ""}
                          required
                          data-testid="input-sender-postal"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="sender-address1">住所1</Label>
                        <Input
                          id="sender-address1"
                          name="address1"
                          defaultValue={senderSetting?.address1 || ""}
                          required
                          data-testid="input-sender-address1"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="sender-address2">住所2（建物名等）</Label>
                        <Input
                          id="sender-address2"
                          name="address2"
                          defaultValue={senderSetting?.address2 || ""}
                          data-testid="input-sender-address2"
                        />
                      </div>
                      <Button type="submit" className="w-full" disabled={saveSenderMutation.isPending} data-testid="button-save-sender">
                        {saveSenderMutation.isPending ? "保存中..." : "保存"}
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="h-4 w-4" />
                送り状連携の使い方
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3 text-sm">
                <div className="space-y-2">
                  <h4 className="font-medium">1. 差出人設定</h4>
                  <p className="text-muted-foreground">
                    まず差出人（ご依頼主）の名前・住所・電話番号を設定します。この情報が送り状CSVに自動反映されます。
                  </p>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium">2. CSV出力</h4>
                  <p className="text-muted-foreground">
                    対象ステータスの注文データを選択した送り状ソフト形式でCSV出力します。このCSVを送り状ソフト（B2、e飛伝、ゆうプリR）に取り込んで印刷します。
                  </p>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium">3. 追跡番号取込</h4>
                  <p className="text-muted-foreground">
                    送り状ソフトで発行された結果CSVをアップロードすると、追跡番号が自動的に対応する注文に紐付けられます。
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <div className="flex justify-end mb-4">
            <Button variant="outline" onClick={handleExportCSV} data-testid="button-export-shipments">
              <Download className="mr-2 h-4 w-4" />
              出荷履歴CSV出力
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Truck className="h-4 w-4" />
                出荷履歴
              </CardTitle>
              <CardDescription>
                {shipments?.length ?? 0}件の出荷
              </CardDescription>
            </CardHeader>
            <CardContent>
              {shipments && shipments.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="font-semibold">注文番号</TableHead>
                        <TableHead className="font-semibold">EC</TableHead>
                        <TableHead className="font-semibold">配送業者</TableHead>
                        <TableHead className="font-semibold">追跡番号</TableHead>
                        <TableHead className="font-semibold">出荷日時</TableHead>
                        <TableHead className="font-semibold">外部連携</TableHead>
                        <TableHead className="font-semibold text-right">操作</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {shipments.map((shipment) => (
                        <TableRow key={shipment.id} data-testid={`row-shipment-${shipment.id}`}>
                          <TableCell className="font-mono text-sm">
                            {shipment.order?.externalOrderId}
                          </TableCell>
                          <TableCell>
                            {shipment.order && (
                              <PlatformBadge platform={shipment.order.platform as PlatformType} />
                            )}
                          </TableCell>
                          <TableCell className="font-medium">
                            {getCarrierLabel(shipment.carrier)}
                          </TableCell>
                          <TableCell className="font-mono text-sm">
                            {(() => {
                              const url = getTrackingUrl(shipment.carrier, shipment.trackingNumber);
                              return url ? (
                                <a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-primary hover:underline" data-testid={`link-tracking-${shipment.id}`}>
                                  {shipment.trackingNumber}
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              ) : (
                                shipment.trackingNumber
                              );
                            })()}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {formatJapaneseDate(shipment.shippedAt)}
                          </TableCell>
                          <TableCell>
                            {shipment.syncedToExternal ? (
                              <Badge variant="outline" className="text-green-600 border-green-300 dark:text-green-400 dark:border-green-800">
                                <CheckCircle className="mr-1 h-3 w-3" />
                                同期済み
                              </Badge>
                            ) : (
                              <Badge variant="secondary">
                                未同期
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <Link href={`/orders/${shipment.orderId}`}>
                              <Button variant="ghost" size="icon" data-testid={`button-view-order-${shipment.orderId}`}>
                                <Eye className="h-4 w-4" />
                              </Button>
                            </Link>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <Package className="h-16 w-16 text-muted-foreground/30 mb-4" />
                  <h3 className="text-lg font-medium">出荷履歴がありません</h3>
                  <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                    受注一覧から出荷登録を行うか、送り状CSVを取り込むと、ここに履歴が表示されます
                  </p>
                  <Link href="/orders">
                    <Button variant="outline" className="mt-6" data-testid="link-go-to-orders">
                      <ExternalLink className="mr-2 h-4 w-4" />
                      受注一覧へ
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ShipmentsSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-4 w-48 mt-2" />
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
