import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Link2,
  Plus,
  CheckCircle,
  XCircle,
  Settings,
  RefreshCw,
  Trash2,
  ExternalLink,
  Store,
  Package,
  Users,
  Boxes,
  Truck,
  Megaphone,
  ChevronDown,
  Stethoscope,
  AlertTriangle,
  Loader2,
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  Lightbulb,
} from "lucide-react";
import { SiAmazon, SiShopify } from "react-icons/si";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest, queryClient, sendUpsellEvent } from "@/lib/queryClient";
import { formatJapaneseDate } from "@/lib/format";
import { StoreSettingsDialog } from "@/components/store-settings-dialog";
import { ManualHelpButton } from "@/components/manual-help-button";
import { ConnectionWizard } from "@/components/connection-wizard";
import type { StoreWithConnection, PlatformType } from "@shared/schema";

const platformInfo = {
  amazon_jp: {
    name: "Amazon JP",
    icon: SiAmazon,
    color: "text-orange-500",
    description: "Amazon.co.jp マーケットプレイス",
  },
  amazon_us: {
    name: "Amazon US",
    icon: SiAmazon,
    color: "text-blue-500",
    description: "Amazon.com マーケットプレイス",
  },
  shopify: {
    name: "Shopify",
    icon: SiShopify,
    color: "text-green-500",
    description: "Shopifyオンラインストア",
  },
  wix: {
    name: "WIX",
    icon: Link2,
    color: "text-purple-500",
    description: "WIX eCommerceストア",
  },
  rakuten: {
    name: "楽天市場",
    icon: Store,
    color: "text-red-500",
    description: "楽天市場 出店ストア（準備中）",
  },
  yahoo_shopping: {
    name: "Yahoo!ショッピング",
    icon: Store,
    color: "text-yellow-600",
    description: "Yahoo!ショッピング ストア（準備中）",
  },
  au_pay: {
    name: "au PAY マーケット",
    icon: Store,
    color: "text-orange-600",
    description: "au PAY マーケット（準備中）",
  },
  mercari_shops: {
    name: "メルカリShops",
    icon: Store,
    color: "text-red-500",
    description: "メルカリShops ストア（準備中）",
  },
  base: {
    name: "BASE",
    icon: Store,
    color: "text-yellow-500",
    description: "BASEネットショップ（準備中）",
  },
  stores_jp: {
    name: "STORES",
    icon: Store,
    color: "text-emerald-500",
    description: "STORESネットショップ（準備中）",
  },
  color_me: {
    name: "カラーミーショップ",
    icon: Store,
    color: "text-pink-500",
    description: "カラーミーショップ（準備中）",
  },
  makeshop: {
    name: "MakeShop",
    icon: Store,
    color: "text-indigo-600",
    description: "MakeShopストア（準備中）",
  },
  futureshop: {
    name: "futureshop",
    icon: Store,
    color: "text-cyan-500",
    description: "futureshopストア（準備中）",
  },
  qoo10: {
    name: "Qoo10",
    icon: Store,
    color: "text-rose-500",
    description: "Qoo10マーケットプレイス（準備中）",
  },
  ebay: {
    name: "eBay",
    icon: Store,
    color: "text-blue-600",
    description: "eBayマーケットプレイス（準備中）",
  },
  etsy: {
    name: "Etsy",
    icon: Store,
    color: "text-orange-500",
    description: "Etsyマーケットプレイス（準備中）",
  },
};

const addStoreSchema = z.object({
  name: z.string().min(1, "店舗名を入力してください"),
  platform: z.enum(["amazon_jp", "amazon_us", "shopify", "wix", "rakuten", "yahoo_shopping", "au_pay", "mercari_shops", "base", "stores_jp", "color_me", "makeshop", "futureshop", "qoo10", "ebay", "etsy"], {
    required_error: "プラットフォームを選択してください",
  }),
});

type AddStoreFormValues = z.infer<typeof addStoreSchema>;

interface DiagnosticCheck {
  category: string;
  status: "ok" | "warning" | "error";
  message: string;
  detail?: string;
}

interface DiagnoseResult {
  overallStatus: "healthy" | "warning" | "error";
  checks: DiagnosticCheck[];
  suggestions: string[];
}

export default function Connections() {
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [settingsDialogOpen, setSettingsDialogOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [diagnoseDialogOpen, setDiagnoseDialogOpen] = useState(false);
  const [diagnoseResult, setDiagnoseResult] = useState<DiagnoseResult | null>(null);
  const [selectedStore, setSelectedStore] = useState<StoreWithConnection | null>(null);
  const [syncingStoreIds, setSyncingStoreIds] = useState<Set<string>>(new Set());
  const [testingStoreIds, setTestingStoreIds] = useState<Set<string>>(new Set());
  const { toast } = useToast();

  const addSyncing = (id: string) => setSyncingStoreIds(prev => new Set(prev).add(id));
  const removeSyncing = (id: string) => setSyncingStoreIds(prev => { const next = new Set(prev); next.delete(id); return next; });
  const addTesting = (id: string) => setTestingStoreIds(prev => new Set(prev).add(id));
  const removeTesting = (id: string) => setTestingStoreIds(prev => { const next = new Set(prev); next.delete(id); return next; });

  const { data: stores, isLoading } = useQuery<StoreWithConnection[]>({
    queryKey: ["/api/stores"],
  });

  const form = useForm<AddStoreFormValues>({
    resolver: zodResolver(addStoreSchema),
    defaultValues: {
      name: "",
      platform: undefined,
    },
  });

  const addStoreMutation = useMutation({
    mutationFn: async (data: AddStoreFormValues) => {
      return apiRequest("POST", "/api/stores", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      setAddDialogOpen(false);
      form.reset();
      toast({
        title: "店舗を追加しました",
        description: "EC接続の設定を行ってください",
      });
    },
    onError: () => {
      sendUpsellEvent("mall_add_failure", "growth", { action: "store_add_failed" });
      toast({
        title: "エラー",
        description: "店舗の追加に失敗しました",
        variant: "destructive",
      });
    },
  });

  const deleteStoreMutation = useMutation({
    mutationFn: async (storeId: string) => {
      return apiRequest("DELETE", `/api/stores/${storeId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      setDeleteDialogOpen(false);
      setSelectedStore(null);
      toast({
        title: "店舗を削除しました",
      });
    },
    onError: () => {
      toast({
        title: "エラー",
        description: "店舗の削除に失敗しました",
        variant: "destructive",
      });
    },
  });

  const syncStoreMutation = useMutation({
    onMutate: (storeId: string) => { addSyncing(storeId); },
    mutationFn: async (storeId: string) => {
      const response = await apiRequest("POST", `/api/stores/${storeId}/sync`);
      const data = await response.json();
      if (!data.success) {
        const errorMessage = data.errors?.join(", ") || "同期に失敗しました";
        throw new Error(errorMessage);
      }
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "同期完了",
        description: `${data.newOrdersCount || 0}件の新規注文を取得しました`,
      });
    },
    onError: (error: any) => {
      const errorMessage = error?.message || "同期に失敗しました";
      toast({
        title: "同期エラー",
        description: errorMessage,
        variant: "destructive",
      });
    },
    onSettled: (_d, _e, storeId) => { removeSyncing(storeId); },
  });

  const syncProductsMutation = useMutation({
    onMutate: (storeId: string) => { addSyncing(storeId); },
    mutationFn: async (storeId: string) => {
      const response = await apiRequest("POST", `/api/stores/${storeId}/sync-products`);
      const data = await response.json();
      if (!data.success) {
        const errorMessage = data.errors?.join(", ") || "商品同期に失敗しました";
        throw new Error(errorMessage);
      }
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
      toast({
        title: "商品同期完了",
        description: `${data.newCount || 0}件の新規商品を取得、${data.updatedCount || 0}件を更新しました`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "商品同期エラー",
        description: error?.message || "商品同期に失敗しました",
        variant: "destructive",
      });
    },
    onSettled: (_d, _e, storeId) => { removeSyncing(storeId); },
  });

  const syncCustomersMutation = useMutation({
    onMutate: (storeId: string) => { addSyncing(storeId); },
    mutationFn: async (storeId: string) => {
      const response = await apiRequest("POST", `/api/stores/${storeId}/sync-customers`);
      const data = await response.json();
      if (!data.success) throw new Error(data.errors?.join(", ") || "顧客同期に失敗しました");
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      if (data.unsupported) {
        toast({ title: "顧客同期", description: "このプラットフォームの顧客API連携は現在対応していません" });
      } else {
        toast({ title: "顧客同期完了", description: `${data.newCount || 0}件の新規顧客を取得しました` });
      }
    },
    onError: (error: any) => {
      toast({ title: "顧客同期エラー", description: error?.message || "顧客同期に失敗しました", variant: "destructive" });
    },
    onSettled: (_d, _e, storeId) => { removeSyncing(storeId); },
  });

  const syncInventoryMutation = useMutation({
    onMutate: (storeId: string) => { addSyncing(storeId); },
    mutationFn: async (storeId: string) => {
      const response = await apiRequest("POST", `/api/stores/${storeId}/sync-inventory`);
      const data = await response.json();
      if (!data.success) throw new Error(data.errors?.join(", ") || "在庫同期に失敗しました");
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      if (data.unsupported) {
        toast({ title: "在庫同期", description: "在庫データが見つかりませんでした（商品を先に同期してください）" });
      } else {
        toast({ title: "在庫同期完了", description: `${data.updatedCount || 0}件の在庫を更新しました` });
      }
    },
    onError: (error: any) => {
      toast({ title: "在庫同期エラー", description: error?.message || "在庫同期に失敗しました", variant: "destructive" });
    },
    onSettled: (_d, _e, storeId) => { removeSyncing(storeId); },
  });

  const syncShipmentsMutation = useMutation({
    onMutate: (storeId: string) => { addSyncing(storeId); },
    mutationFn: async (storeId: string) => {
      const response = await apiRequest("POST", `/api/stores/${storeId}/sync-shipments`);
      const data = await response.json();
      if (!data.success) throw new Error(data.errors?.join(", ") || "出荷同期に失敗しました");
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/shipments"] });
      if (data.unsupported) {
        toast({ title: "出荷同期", description: "このプラットフォームの出荷API連携は現在対応していません" });
      } else {
        toast({ title: "出荷同期完了", description: `${data.newCount || 0}件の新規出荷データを取得しました` });
      }
    },
    onError: (error: any) => {
      toast({ title: "出荷同期エラー", description: error?.message || "出荷同期に失敗しました", variant: "destructive" });
    },
    onSettled: (_d, _e, storeId) => { removeSyncing(storeId); },
  });

  const syncAdCostsMutation = useMutation({
    onMutate: (storeId: string) => { addSyncing(storeId); },
    mutationFn: async (storeId: string) => {
      const response = await apiRequest("POST", `/api/stores/${storeId}/sync-adcosts`);
      const data = await response.json();
      if (!data.success) throw new Error(data.errors?.join(", ") || "広告費同期に失敗しました");
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/ad-costs"] });
      if (data.unsupported) {
        toast({ title: "広告費同期", description: "このプラットフォームの広告費API連携は現在対応していません（手動入力をご利用ください）" });
      } else {
        toast({ title: "広告費同期完了", description: `${data.newCount || 0}件の新規広告費データを取得しました` });
      }
    },
    onError: (error: any) => {
      toast({ title: "広告費同期エラー", description: error?.message || "広告費同期に失敗しました", variant: "destructive" });
    },
    onSettled: (_d, _e, storeId) => { removeSyncing(storeId); },
  });

  const testConnectionMutation = useMutation({
    onMutate: (storeId: string) => { addTesting(storeId); },
    mutationFn: async (storeId: string) => {
      return apiRequest("POST", `/api/stores/${storeId}/test-connection`);
    },
    onSuccess: () => {
      toast({
        title: "接続テスト成功",
        description: "APIへの接続が正常に確認できました",
      });
    },
    onError: (error: any) => {
      const errorMessage = error?.message || "接続に失敗しました";
      toast({
        title: "接続テスト失敗",
        description: errorMessage,
        variant: "destructive",
      });
    },
    onSettled: (_d, _e, storeId) => { removeTesting(storeId); },
  });

  const diagnoseStoreMutation = useMutation({
    mutationFn: async (storeId: string) => {
      const response = await apiRequest("POST", `/api/stores/${storeId}/diagnose`);
      return response.json() as Promise<DiagnoseResult>;
    },
    onSuccess: (data) => {
      setDiagnoseResult(data);
    },
    onError: () => {
      toast({
        title: "診断エラー",
        description: "ストアの診断に失敗しました",
        variant: "destructive",
      });
    },
  });

  const handleAddStore = (data: AddStoreFormValues) => {
    addStoreMutation.mutate(data);
  };

  const handleDeleteStore = () => {
    if (selectedStore) {
      deleteStoreMutation.mutate(selectedStore.id);
    }
  };

  const openDeleteDialog = (store: StoreWithConnection) => {
    setSelectedStore(store);
    setDeleteDialogOpen(true);
  };

  const openSettingsDialog = (store: StoreWithConnection) => {
    setSelectedStore(store);
    setSettingsDialogOpen(true);
  };

  const openWizard = (store: StoreWithConnection) => {
    setSelectedStore(store);
    setWizardOpen(true);
  };

  const openDiagnoseDialog = (store: StoreWithConnection) => {
    setSelectedStore(store);
    setDiagnoseResult(null);
    setDiagnoseDialogOpen(true);
    diagnoseStoreMutation.mutate(store.id);
  };

  if (isLoading) {
    return <ConnectionsSkeleton />;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">EC接続設定</h1>
          <p className="text-muted-foreground">ECプラットフォームとの接続を管理</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setAddDialogOpen(true)} data-testid="button-add-store">
            <Plus className="mr-2 h-4 w-4" />
            店舗を追加
          </Button>
          <ManualHelpButton sectionId="connections" />
        </div>
      </div>

      {stores && stores.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {stores.map((store) => {
            const platform = platformInfo[store.platform as keyof typeof platformInfo];
            if (!platform) return null;
            const Icon = platform.icon;
            // Check if actual credentials are configured (not just a placeholder token)
            const hasCredentials = store.connection?.additionalData && 
              Object.keys(store.connection.additionalData as object).length > 0;
            const isConnected = store.isActive && hasCredentials;

            return (
              <Card key={store.id} data-testid={`card-store-${store.id}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-md bg-muted ${platform.color}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-base">{store.name}</CardTitle>
                        <CardDescription className="text-xs">{platform.name}</CardDescription>
                      </div>
                    </div>
                    <Badge
                      variant={isConnected ? "outline" : "secondary"}
                      className={isConnected ? "text-green-600 border-green-300 dark:text-green-400 dark:border-green-800" : ""}
                    >
                      {isConnected ? (
                        <span className="flex items-center gap-1">
                          <CheckCircle className="h-3 w-3" />
                          接続中
                        </span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <XCircle className="h-3 w-3" />
                          未接続
                        </span>
                      )}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">{platform.description}</p>
                  
                  {store.connection?.lastSyncAt && (
                    <div className="text-xs text-muted-foreground">
                      最終同期: {formatJapaneseDate(store.connection.lastSyncAt)}
                    </div>
                  )}

                  <div className="flex items-center gap-2 flex-wrap">
                    {isConnected ? (
                      <>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={syncingStoreIds.has(store.id)}
                              data-testid={`button-sync-menu-${store.id}`}
                            >
                              <RefreshCw className={`mr-2 h-3 w-3 ${syncingStoreIds.has(store.id) ? "animate-spin" : ""}`} />
                              データ同期
                              <ChevronDown className="ml-1 h-3 w-3" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="start">
                            <DropdownMenuItem
                              onClick={() => syncStoreMutation.mutate(store.id)}
                              disabled={syncingStoreIds.has(store.id)}
                              data-testid={`button-sync-orders-${store.id}`}
                            >
                              <RefreshCw className="mr-2 h-4 w-4" />
                              注文同期
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => syncProductsMutation.mutate(store.id)}
                              disabled={syncingStoreIds.has(store.id)}
                              data-testid={`button-sync-products-${store.id}`}
                            >
                              <Package className="mr-2 h-4 w-4" />
                              商品同期
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => syncCustomersMutation.mutate(store.id)}
                              disabled={syncingStoreIds.has(store.id)}
                              data-testid={`button-sync-customers-${store.id}`}
                            >
                              <Users className="mr-2 h-4 w-4" />
                              顧客同期
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => syncInventoryMutation.mutate(store.id)}
                              disabled={syncingStoreIds.has(store.id)}
                              data-testid={`button-sync-inventory-${store.id}`}
                            >
                              <Boxes className="mr-2 h-4 w-4" />
                              在庫同期
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => syncShipmentsMutation.mutate(store.id)}
                              disabled={syncingStoreIds.has(store.id)}
                              data-testid={`button-sync-shipments-${store.id}`}
                            >
                              <Truck className="mr-2 h-4 w-4" />
                              出荷同期
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => syncAdCostsMutation.mutate(store.id)}
                              disabled={syncingStoreIds.has(store.id)}
                              data-testid={`button-sync-adcosts-${store.id}`}
                            >
                              <Megaphone className="mr-2 h-4 w-4" />
                              広告費同期
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => testConnectionMutation.mutate(store.id)}
                          disabled={testingStoreIds.has(store.id)}
                          data-testid={`button-test-${store.id}`}
                        >
                          {testingStoreIds.has(store.id) ? (
                            <RefreshCw className="mr-2 h-3 w-3 animate-spin" />
                          ) : (
                            <CheckCircle className="mr-2 h-3 w-3" />
                          )}
                          接続テスト
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openSettingsDialog(store)}
                          data-testid={`button-settings-${store.id}`}
                        >
                          <Settings className="mr-2 h-3 w-3" />
                          設定
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => openWizard(store)}
                        data-testid={`button-connect-${store.id}`}
                      >
                        <ExternalLink className="mr-2 h-3 w-3" />
                        接続ウィザード
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openDiagnoseDialog(store)}
                      data-testid={`button-diagnose-${store.id}`}
                    >
                      <Stethoscope className="mr-2 h-3 w-3" />
                      診断
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => openDeleteDialog(store)}
                      data-testid={`button-delete-${store.id}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Link2 className="h-16 w-16 text-muted-foreground/30 mb-4" />
            <h3 className="text-lg font-medium">EC接続がありません</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm">
              Amazon JP、Amazon US、Shopifyなどのプラットフォームを接続して、受注データを一元管理しましょう
            </p>
            <Button className="mt-6" onClick={() => setAddDialogOpen(true)} data-testid="button-add-first-store">
              <Plus className="mr-2 h-4 w-4" />
              最初の店舗を追加
            </Button>
          </CardContent>
        </Card>
      )}

      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>店舗を追加</DialogTitle>
            <DialogDescription>
              接続するECプラットフォームを選択してください
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleAddStore)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>店舗名</FormLabel>
                    <FormControl>
                      <Input placeholder="例: メインショップ" data-testid="input-store-name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="platform"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>プラットフォーム</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-platform">
                          <SelectValue placeholder="プラットフォームを選択" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="amazon_jp" data-testid="option-amazon-jp">
                          <span className="flex items-center gap-2">
                            <SiAmazon className="h-4 w-4 text-orange-500" />
                            Amazon JP
                          </span>
                        </SelectItem>
                        <SelectItem value="amazon_us" data-testid="option-amazon-us">
                          <span className="flex items-center gap-2">
                            <SiAmazon className="h-4 w-4 text-blue-500" />
                            Amazon US
                          </span>
                        </SelectItem>
                        <SelectItem value="shopify" data-testid="option-shopify">
                          <span className="flex items-center gap-2">
                            <SiShopify className="h-4 w-4 text-green-500" />
                            Shopify
                          </span>
                        </SelectItem>
                        <SelectItem value="wix" data-testid="option-wix">
                          <span className="flex items-center gap-2">
                            <Link2 className="h-4 w-4 text-purple-500" />
                            WIX
                          </span>
                        </SelectItem>
                        <SelectItem value="rakuten" data-testid="option-rakuten">
                          <span className="flex items-center gap-2">
                            <Store className="h-4 w-4 text-red-500" />
                            楽天市場
                          </span>
                        </SelectItem>
                        <SelectItem value="yahoo_shopping" data-testid="option-yahoo-shopping">
                          <span className="flex items-center gap-2">
                            <Store className="h-4 w-4 text-yellow-600" />
                            Yahoo!ショッピング
                          </span>
                        </SelectItem>
                        <SelectItem value="base" data-testid="option-base">
                          <span className="flex items-center gap-2">
                            <Store className="h-4 w-4 text-yellow-500" />
                            BASE
                          </span>
                        </SelectItem>
                        <SelectItem value="color_me" data-testid="option-color-me">
                          <span className="flex items-center gap-2">
                            <Store className="h-4 w-4 text-pink-500" />
                            カラーミーショップ
                          </span>
                        </SelectItem>
                        <SelectItem value="qoo10" data-testid="option-qoo10">
                          <span className="flex items-center gap-2">
                            <Store className="h-4 w-4 text-rose-500" />
                            Qoo10
                          </span>
                        </SelectItem>
                        <SelectItem value="makeshop" data-testid="option-makeshop">
                          <span className="flex items-center gap-2">
                            <Store className="h-4 w-4 text-indigo-600" />
                            MakeShop
                          </span>
                        </SelectItem>
                        <SelectItem value="au_pay" data-testid="option-au-pay">
                          <span className="flex items-center gap-2">
                            <Store className="h-4 w-4 text-orange-600" />
                            au PAY マーケット
                          </span>
                        </SelectItem>
                        <SelectItem value="mercari_shops" data-testid="option-mercari-shops">
                          <span className="flex items-center gap-2">
                            <Store className="h-4 w-4 text-red-500" />
                            メルカリShops
                          </span>
                        </SelectItem>
                        <SelectItem value="stores_jp" data-testid="option-stores-jp">
                          <span className="flex items-center gap-2">
                            <Store className="h-4 w-4 text-emerald-500" />
                            STORES
                          </span>
                        </SelectItem>
                        <SelectItem value="futureshop" data-testid="option-futureshop">
                          <span className="flex items-center gap-2">
                            <Store className="h-4 w-4 text-cyan-500" />
                            futureshop
                          </span>
                        </SelectItem>
                        <SelectItem value="ebay" data-testid="option-ebay">
                          <span className="flex items-center gap-2">
                            <Store className="h-4 w-4 text-blue-600" />
                            eBay
                          </span>
                        </SelectItem>
                        <SelectItem value="etsy" data-testid="option-etsy">
                          <span className="flex items-center gap-2">
                            <Store className="h-4 w-4 text-orange-500" />
                            Etsy
                          </span>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAddDialogOpen(false)}
                  data-testid="button-cancel-add-store"
                >
                  キャンセル
                </Button>
                <Button type="submit" disabled={addStoreMutation.isPending} data-testid="button-submit-add-store">
                  {addStoreMutation.isPending ? "追加中..." : "追加する"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>店舗を削除</DialogTitle>
            <DialogDescription>
              {selectedStore?.name}を削除してもよろしいですか？この操作は取り消せません。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              data-testid="button-cancel-delete"
            >
              キャンセル
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteStore}
              disabled={deleteStoreMutation.isPending}
              data-testid="button-confirm-delete"
            >
              {deleteStoreMutation.isPending ? "削除中..." : "削除する"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {selectedStore && (
        <StoreSettingsDialog
          store={selectedStore}
          open={settingsDialogOpen}
          onOpenChange={setSettingsDialogOpen}
        />
      )}

      {selectedStore && (
        <ConnectionWizard
          store={selectedStore}
          open={wizardOpen}
          onOpenChange={setWizardOpen}
        />
      )}

      <Dialog open={diagnoseDialogOpen} onOpenChange={setDiagnoseDialogOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5" />
              ストア診断 - {selectedStore?.name}
            </DialogTitle>
            <DialogDescription>
              接続の健全性を診断しています
            </DialogDescription>
          </DialogHeader>

          {diagnoseStoreMutation.isPending ? (
            <div className="flex flex-col items-center justify-center py-10 gap-3">
              <Loader2 className="h-10 w-10 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground" data-testid="text-diagnose-loading">診断中...</p>
            </div>
          ) : diagnoseResult ? (
            <div className="space-y-5">
              <div className="flex items-center gap-3 p-4 rounded-md bg-muted" data-testid="status-diagnose-overall">
                {diagnoseResult.overallStatus === "healthy" ? (
                  <ShieldCheck className="h-8 w-8 text-green-500 dark:text-green-400 shrink-0" />
                ) : diagnoseResult.overallStatus === "warning" ? (
                  <ShieldAlert className="h-8 w-8 text-yellow-500 dark:text-yellow-400 shrink-0" />
                ) : (
                  <ShieldX className="h-8 w-8 text-red-500 dark:text-red-400 shrink-0" />
                )}
                <div>
                  <p className="font-semibold text-base">
                    {diagnoseResult.overallStatus === "healthy"
                      ? "健全"
                      : diagnoseResult.overallStatus === "warning"
                        ? "警告あり"
                        : "エラーあり"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {diagnoseResult.overallStatus === "healthy"
                      ? "すべてのチェックが正常です"
                      : diagnoseResult.overallStatus === "warning"
                        ? "一部の項目に注意が必要です"
                        : "対処が必要な問題があります"}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">チェック項目</p>
                <div className="space-y-2">
                  {diagnoseResult.checks.map((check, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-3 p-3 rounded-md border"
                      data-testid={`row-diagnose-check-${index}`}
                    >
                      {check.status === "ok" ? (
                        <CheckCircle className="h-4 w-4 text-green-500 dark:text-green-400 mt-0.5 shrink-0" />
                      ) : check.status === "warning" ? (
                        <AlertTriangle className="h-4 w-4 text-yellow-500 dark:text-yellow-400 mt-0.5 shrink-0" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-500 dark:text-red-400 mt-0.5 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="secondary" className="text-xs">
                            {check.category === "credentials"
                              ? "認証情報"
                              : check.category === "connection"
                                ? "API接続"
                                : "同期状態"}
                          </Badge>
                          <span className="text-sm font-medium">{check.message}</span>
                        </div>
                        {check.detail && (
                          <p className="text-xs text-muted-foreground mt-1">{check.detail}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {diagnoseResult.suggestions.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Lightbulb className="h-3.5 w-3.5" />
                    対処提案
                  </p>
                  <div className="space-y-1.5">
                    {diagnoseResult.suggestions.map((suggestion, index) => (
                      <p
                        key={index}
                        className="text-sm text-muted-foreground pl-5 relative before:content-[''] before:absolute before:left-1.5 before:top-2 before:h-1 before:w-1 before:rounded-full before:bg-muted-foreground"
                        data-testid={`text-diagnose-suggestion-${index}`}
                      >
                        {suggestion}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDiagnoseDialogOpen(false)}
              data-testid="button-close-diagnose"
            >
              閉じる
            </Button>
            {selectedStore && (
              <Button
                onClick={() => {
                  setDiagnoseResult(null);
                  diagnoseStoreMutation.mutate(selectedStore.id);
                }}
                disabled={diagnoseStoreMutation.isPending}
                data-testid="button-re-diagnose"
              >
                {diagnoseStoreMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="mr-2 h-4 w-4" />
                )}
                再診断
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ConnectionsSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-56 mt-2" />
        </div>
        <Skeleton className="h-9 w-32" />
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {[...Array(3)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-md" />
                <div>
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-3 w-16 mt-1" />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-8 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
