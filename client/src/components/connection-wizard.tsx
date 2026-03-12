import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { 
  Loader2, 
  CheckCircle2, 
  Check,
  XCircle, 
  ExternalLink, 
  ArrowRight, 
  ArrowLeft,
  Copy,
  AlertCircle
} from "lucide-react";
import { SiAmazon, SiShopify } from "react-icons/si";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { StoreWithConnection, PlatformType } from "@shared/schema";
import { getPlatformLabel } from "@/lib/format";

interface ConnectionWizardProps {
  store: StoreWithConnection;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type WizardStep = "intro" | "step1" | "step2" | "step3" | "step4" | "step5" | "verify" | "complete";

export function ConnectionWizard({ store, open, onOpenChange }: ConnectionWizardProps) {
  const isAmazon = store.platform === "amazon_jp" || store.platform === "amazon_us";
  const isShopify = store.platform === "shopify";
  const isWix = store.platform === "wix";
  const isBase = store.platform === "base";
  const isEbay = store.platform === "ebay";
  const isEtsy = store.platform === "etsy";
  const isColorMe = store.platform === "color_me";
  if (isAmazon) {
    return <AmazonWizard store={store} open={open} onOpenChange={onOpenChange} />;
  }
  if (isShopify) {
    return <ShopifyWizard store={store} open={open} onOpenChange={onOpenChange} />;
  }
  if (isWix) {
    return <WixWizard store={store} open={open} onOpenChange={onOpenChange} />;
  }
  if (isBase) {
    return <BaseWizard store={store} open={open} onOpenChange={onOpenChange} />;
  }
  if (isEbay) {
    return <EbayWizard store={store} open={open} onOpenChange={onOpenChange} />;
  }
  if (isEtsy) {
    return <EtsyWizard store={store} open={open} onOpenChange={onOpenChange} />;
  }
  if (isColorMe) {
    return <ColorMeWizard store={store} open={open} onOpenChange={onOpenChange} />;
  }
  return <GenericPlatformWizard store={store} open={open} onOpenChange={onOpenChange} />;
}

function BaseWizard({ store, open, onOpenChange }: ConnectionWizardProps) {
  const { toast } = useToast();
  const [oauthLoading, setOauthLoading] = useState(false);
  const [step, setStep] = useState<"intro" | "complete">("intro");

  const { data: baseApiStatus } = useQuery<{ systemCredentialsConfigured: boolean; oauthSupported: boolean }>({
    queryKey: ["/api/settings/base-api/status"],
    enabled: open,
  });
  const oauthSupported = baseApiStatus?.oauthSupported ?? false;

  const oauthInitiateMutation = useMutation({
    mutationFn: async (storeId: string) => {
      const res = await apiRequest("GET", `/api/base/oauth/initiate?storeId=${storeId}`);
      return res.json() as Promise<{ authUrl: string }>;
    },
  });

  const handleOAuthFlow = async () => {
    setOauthLoading(true);
    try {
      const result = await oauthInitiateMutation.mutateAsync(store.id);

      const oauthWindow = window.open(result.authUrl, "base-oauth", "width=800,height=700,scrollbars=yes");

      const handleMessage = (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;
        if (event.data?.type === "base-oauth-result") {
          window.removeEventListener("message", handleMessage);
          if (event.data.success) {
            queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
            setStep("complete");
            toast({
              title: "接続成功",
              description: "BASEとの接続が完了しました",
            });
          } else {
            toast({
              title: "接続失敗",
              description: "BASE認可に失敗しました。再度お試しください。",
              variant: "destructive",
            });
          }
          setOauthLoading(false);
        }
      };

      window.addEventListener("message", handleMessage);

      const pollTimer = setInterval(() => {
        if (oauthWindow?.closed) {
          clearInterval(pollTimer);
          window.removeEventListener("message", handleMessage);
          setOauthLoading(false);
        }
      }, 1000);
    } catch (error) {
      toast({
        title: "エラー",
        description: "OAuth認可の開始に失敗しました",
        variant: "destructive",
      });
      setOauthLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!oauthLoading) { onOpenChange(v); setStep("intro"); } }}>
      <DialogContent className="max-w-md" data-testid="dialog-base-wizard">
        <DialogHeader>
          <DialogTitle>BASE 接続設定</DialogTitle>
          <DialogDescription>
            BASEショップとの連携設定
          </DialogDescription>
        </DialogHeader>

        {step === "complete" ? (
          <div className="flex flex-col items-center gap-4 py-8">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
              <CheckCircle2 className="h-8 w-8 text-green-600" />
            </div>
            <p className="text-lg font-medium text-center">接続完了</p>
            <p className="text-sm text-muted-foreground text-center">
              BASEショップとの接続が完了しました。注文データの同期を開始できます。
            </p>
            <Button onClick={() => { onOpenChange(false); setStep("intro"); }} data-testid="button-base-complete-close">
              閉じる
            </Button>
          </div>
        ) : oauthSupported ? (
          <div className="flex flex-col items-center gap-4 py-8">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <CheckCircle2 className="h-8 w-8 text-primary" />
            </div>
            <p className="text-lg font-medium text-center">BASEアカウントで認可</p>
            <p className="text-sm text-muted-foreground text-center">
              ボタンをクリックするとBASEの認可画面が開きます。ESCMSからのアクセスを許可してください。
            </p>
            <Button
              onClick={handleOAuthFlow}
              disabled={oauthLoading}
              className="gap-2"
              data-testid="button-base-oauth"
            >
              {oauthLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  認可中...
                </>
              ) : (
                <>
                  <ExternalLink className="h-4 w-4" />
                  BASEで認可する
                </>
              )}
            </Button>
            <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="button-base-cancel">
              キャンセル
            </Button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 py-8">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <CheckCircle2 className="h-8 w-8 text-primary" />
            </div>
            <p className="text-lg font-medium text-center">API連携対応済み</p>
            <p className="text-sm text-muted-foreground text-center">
              BASEのAPI連携機能が利用可能です。店舗設定画面からAPI認証情報を入力して接続してください。
            </p>
            <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="button-base-close">
              閉じる
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function GenericPlatformWizard({ store, open, onOpenChange }: ConnectionWizardProps) {
  const platformName = getPlatformLabel(store.platform);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" data-testid="dialog-generic-wizard">
        <DialogHeader>
          <DialogTitle>{platformName} 接続設定</DialogTitle>
          <DialogDescription>
            {platformName}との連携設定
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center gap-4 py-8">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <CheckCircle2 className="h-8 w-8 text-primary" />
          </div>
          <p className="text-lg font-medium text-center">API連携対応済み</p>
          <p className="text-sm text-muted-foreground text-center">
            {platformName}のAPI連携機能が利用可能です。店舗設定画面からAPI認証情報を入力して接続してください。
          </p>
          <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="button-generic-close">
            閉じる
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const shopifyStep1Schema = z.object({
  shopDomain: z.string().min(1, "Shop Domainを入力してください").regex(
    /^[a-zA-Z0-9][a-zA-Z0-9-]*\.myshopify\.com$/,
    "有効なShopify Domain（例: your-store.myshopify.com）を入力してください"
  ),
});

const shopifyStep2Schema = z.object({
  clientId: z.string().min(1, "Client IDを入力してください"),
  clientSecret: z.string().min(1, "Client Secretを入力してください"),
});

function ShopifyWizard({ store, open, onOpenChange }: ConnectionWizardProps) {
  const [step, setStep] = useState<"intro" | "step1" | "step2" | "verify" | "complete">("intro");
  const [shopDomain, setShopDomain] = useState("");
  const [oauthLoading, setOauthLoading] = useState(false);
  const { toast } = useToast();

  const { data: shopifyStatus } = useQuery<{ systemCredentialsConfigured: boolean; oauthSupported: boolean }>({
    queryKey: ["/api/settings/shopify-api/status"],
  });

  const domainForm = useForm({
    resolver: zodResolver(shopifyStep1Schema),
    defaultValues: { shopDomain: "" },
  });

  const tokenForm = useForm({
    resolver: zodResolver(shopifyStep2Schema),
    defaultValues: { clientId: "", clientSecret: "" },
  });

  const saveCredentialsMutation = useMutation({
    mutationFn: async (credentials: { shopDomain: string; clientId: string; clientSecret: string }) => {
      return apiRequest("PUT", `/api/stores/${store.id}/credentials`, { credentials });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
    },
  });

  const testConnectionMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/stores/${store.id}/test-connection`);
    },
  });

  const handleDomainSubmit = (data: { shopDomain: string }) => {
    setShopDomain(data.shopDomain);
    setStep("step1");
  };

  const handleOAuthStart = async () => {
    if (!shopDomain) return;
    setOauthLoading(true);
    try {
      const res = await apiRequest("GET", `/api/shopify/oauth/initiate?storeId=${store.id}&shopDomain=${encodeURIComponent(shopDomain)}`);
      const data = await res.json();
      const oauthWindow = window.open(data.authUrl, "shopify-oauth", "width=600,height=700,scrollbars=yes");

      const handleMessage = (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;
        if (event.data?.type === "shopify-oauth-result") {
          window.removeEventListener("message", handleMessage);
          if (event.data.success) {
            queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
            setStep("complete");
            toast({ title: "接続成功", description: "Shopifyストアとの接続が完了しました" });
          } else {
            toast({ title: "接続失敗", description: "Shopify認可に失敗しました。再度お試しください。", variant: "destructive" });
          }
          setOauthLoading(false);
        }
      };
      window.addEventListener("message", handleMessage);
      const pollTimer = setInterval(() => {
        if (oauthWindow?.closed) {
          clearInterval(pollTimer);
          window.removeEventListener("message", handleMessage);
          setOauthLoading(false);
        }
      }, 1000);
    } catch (error) {
      toast({ title: "エラー", description: "OAuth認可の開始に失敗しました", variant: "destructive" });
      setOauthLoading(false);
    }
  };

  const handleTokenSubmit = async (data: { clientId: string; clientSecret: string }) => {
    setStep("verify");
    try {
      await saveCredentialsMutation.mutateAsync({ shopDomain, clientId: data.clientId, clientSecret: data.clientSecret });
      await testConnectionMutation.mutateAsync();
      setStep("complete");
      toast({ title: "接続成功", description: "Shopifyストアとの接続が完了しました" });
    } catch (error) {
      let errorMessage = "認証情報を確認してください";
      if (error instanceof Error) errorMessage = error.message;
      toast({ title: "接続エラー", description: errorMessage, variant: "destructive" });
      setStep("step2");
    }
  };

  const handleClose = () => {
    if (oauthLoading) return;
    onOpenChange(false);
    setTimeout(() => {
      setStep("intro");
      setShopDomain("");
      setOauthLoading(false);
      domainForm.reset();
      tokenForm.reset();
    }, 300);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-xl" data-testid="dialog-shopify-wizard">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <SiShopify className="h-5 w-5 text-green-500" />
            Shopify接続ウィザード
          </DialogTitle>
          <DialogDescription>ステップに沿って設定を進めてください</DialogDescription>
        </DialogHeader>

        {step === "intro" && (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Shop Domainの入力</CardTitle>
                <CardDescription>
                  {shopifyStatus?.oauthSupported
                    ? "ドメインを入力すると、OAuth認可でShopifyストアを接続できます"
                    : "Shopifyとの接続にはClient IDとClient Secretが必要です"}
                </CardDescription>
              </CardHeader>
            </Card>

            <Form {...domainForm}>
              <form onSubmit={domainForm.handleSubmit(handleDomainSubmit)} className="space-y-4">
                <FormField
                  control={domainForm.control}
                  name="shopDomain"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Shop Domain</FormLabel>
                      <FormControl>
                        <Input placeholder="your-store.myshopify.com" data-testid="input-wizard-shopify-domain" {...field} />
                      </FormControl>
                      <FormDescription>Shopify管理画面のURLから確認できます</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end">
                  <Button type="submit" data-testid="button-wizard-next-intro">
                    次へ <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </form>
            </Form>
          </div>
        )}

        {step === "step1" && shopifyStatus?.oauthSupported && (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Shopify OAuth認可</CardTitle>
                <CardDescription>
                  ボタンをクリックすると、Shopifyの認可画面が開きます。アクセスを許可すると自動的に接続が完了します。
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">接続先: <strong>{shopDomain}</strong></p>
                <Button
                  className="w-full"
                  onClick={handleOAuthStart}
                  disabled={oauthLoading}
                  data-testid="button-shopify-oauth-start"
                >
                  {oauthLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <SiShopify className="mr-2 h-4 w-4" />}
                  {oauthLoading ? "認可中..." : "Shopifyで認可する"}
                </Button>
              </CardContent>
            </Card>
            <div className="flex justify-between">
              <Button variant="outline" onClick={() => { setStep("intro"); setShopDomain(""); domainForm.reset(); }} data-testid="button-wizard-back-step1">
                <ArrowLeft className="mr-2 h-4 w-4" /> 戻る
              </Button>
            </div>
          </div>
        )}

        {step === "step1" && !shopifyStatus?.oauthSupported && (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm">1</span>
                  Dev Dashboardでアプリを作成
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <p>Shopify Partners（Dev Dashboard）でアプリを作成してください。</p>
                <Button variant="outline" className="w-full" asChild>
                  <a href="https://partners.shopify.com" target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-2 h-4 w-4" /> Shopify Partnersを開く
                  </a>
                </Button>
              </CardContent>
            </Card>
            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep("intro")} data-testid="button-wizard-back-step1">
                <ArrowLeft className="mr-2 h-4 w-4" /> 戻る
              </Button>
              <Button onClick={() => setStep("step2")} data-testid="button-wizard-next-step1">
                完了したので次へ <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {step === "step2" && (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm">2</span>
                  Client IDとSecretを入力
                </CardTitle>
              </CardHeader>
            </Card>
            <Form {...tokenForm}>
              <form onSubmit={tokenForm.handleSubmit(handleTokenSubmit)} className="space-y-4">
                <FormField control={tokenForm.control} name="clientId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client ID</FormLabel>
                    <FormControl><Input placeholder="cf3f8f301542d027e670fd3376f6568c" data-testid="input-wizard-shopify-client-id" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={tokenForm.control} name="clientSecret" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client Secret</FormLabel>
                    <FormControl><Input type="password" placeholder="shpss_xxxxxxxx" data-testid="input-wizard-shopify-client-secret" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <div className="flex justify-between">
                  <Button variant="outline" type="button" onClick={() => setStep("step1")} data-testid="button-wizard-back-step2">
                    <ArrowLeft className="mr-2 h-4 w-4" /> 戻る
                  </Button>
                  <Button type="submit" disabled={saveCredentialsMutation.isPending} data-testid="button-wizard-verify">
                    {saveCredentialsMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    接続をテスト <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </form>
            </Form>
          </div>
        )}

        {step === "verify" && (
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <p className="text-lg font-medium">接続を確認中...</p>
          </div>
        )}

        {step === "complete" && (
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900">
              <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
            </div>
            <p className="text-lg font-medium">接続が完了しました</p>
            <p className="text-sm text-muted-foreground text-center">
              Shopifyストアとの連携が正常に設定されました。<br />注文の同期を開始できます。
            </p>
            <Button onClick={handleClose} data-testid="button-wizard-complete">完了</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

const wixStep1Schema = z.object({
  siteId: z.string().min(1, "Site IDを入力してください").regex(
    /^[a-f0-9-]{36}$/,
    "有効なWIX Site ID（UUID形式）を入力してください"
  ),
});

const wixStep2Schema = z.object({
  accessToken: z.string().min(20, "有効なAccess Tokenを入力してください"),
});

function WixWizard({ store, open, onOpenChange }: ConnectionWizardProps) {
  const [step, setStep] = useState<"intro" | "step1" | "step2" | "verify" | "complete">("intro");
  const [siteId, setSiteId] = useState("");
  const { toast } = useToast();

  const siteIdForm = useForm({
    resolver: zodResolver(wixStep1Schema),
    defaultValues: { siteId: "" },
  });

  const tokenForm = useForm({
    resolver: zodResolver(wixStep2Schema),
    defaultValues: { accessToken: "" },
  });

  const saveCredentialsMutation = useMutation({
    mutationFn: async (credentials: { siteId: string; accessToken: string }) => {
      return apiRequest("PUT", `/api/stores/${store.id}/credentials`, { credentials });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
    },
  });

  const testConnectionMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/stores/${store.id}/test-connection`);
    },
  });

  const handleSiteIdSubmit = (data: { siteId: string }) => {
    setSiteId(data.siteId);
    setStep("step1");
  };

  const handleTokenSubmit = async (data: { accessToken: string }) => {
    setStep("verify");

    try {
      await saveCredentialsMutation.mutateAsync({
        siteId: siteId,
        accessToken: data.accessToken,
      });

      await testConnectionMutation.mutateAsync();
      setStep("complete");
      
      toast({
        title: "接続成功",
        description: "WIXストアとの接続が完了しました",
      });
    } catch (error) {
      setStep("step2");
      let errorMessage = "認証情報を確認してください";
      if (error instanceof Error) {
        errorMessage = error.message;
      }
      toast({
        title: "接続エラー",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  const getProgress = () => {
    switch (step) {
      case "intro": return 0;
      case "step1": return 33;
      case "step2": return 66;
      case "verify": return 90;
      case "complete": return 100;
      default: return 0;
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    setTimeout(() => {
      setStep("intro");
      setSiteId("");
      siteIdForm.reset();
      tokenForm.reset();
    }, 300);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="h-5 w-5 text-purple-500 font-bold">W</span>
            WIX接続ウィザード
          </DialogTitle>
          <DialogDescription>
            ステップに沿って設定を進めてください
          </DialogDescription>
        </DialogHeader>

        <Progress value={getProgress()} className="mb-4" />

        {step === "intro" && (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Site IDを確認</CardTitle>
                <CardDescription>
                  WIXダッシュボードからSite IDを取得します
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <p>Site IDの確認方法：</p>
                <ol className="list-decimal pl-5 space-y-2 text-muted-foreground">
                  <li>WIXダッシュボードにログイン</li>
                  <li>サイトを選択</li>
                  <li>ブラウザのURLを確認：<br />
                    <code className="bg-muted px-1 rounded text-xs">
                      manage.wix.com/dashboard/<strong>xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx</strong>/...
                    </code>
                  </li>
                  <li>ハイライト部分がSite IDです</li>
                </ol>
                <Button variant="outline" className="w-full" asChild>
                  <a href="https://manage.wix.com/" target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    WIXダッシュボードを開く
                  </a>
                </Button>
              </CardContent>
            </Card>

            <Form {...siteIdForm}>
              <form onSubmit={siteIdForm.handleSubmit(handleSiteIdSubmit)} className="space-y-4">
                <FormField
                  control={siteIdForm.control}
                  name="siteId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Site ID</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" 
                          data-testid="input-wizard-wix-siteid"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end">
                  <Button type="submit" data-testid="button-wizard-next-wix-intro">
                    次へ
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </form>
            </Form>
          </div>
        )}

        {step === "step1" && (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm">1</span>
                  APIキーを作成
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <p>WIX開発者センターでAPIキーを作成します：</p>
                <ol className="list-decimal pl-5 space-y-2 text-muted-foreground">
                  <li>下のボタンからWIX開発者センターを開く</li>
                  <li>サイトダッシュボード→「設定」→「APIキー」</li>
                  <li>「APIキーを生成」をクリック</li>
                  <li>名前を入力（例: 受注管理）</li>
                  <li>以下の権限を選択：
                    <ul className="list-disc pl-5 mt-1">
                      <li><code className="bg-muted px-1 rounded">Wix Stores - 注文を読む</code></li>
                      <li><code className="bg-muted px-1 rounded">Wix Stores - 注文を管理</code></li>
                    </ul>
                  </li>
                  <li>「保存」してトークンをコピー</li>
                </ol>

                <Button variant="outline" className="w-full" asChild>
                  <a href="https://manage.wix.com/account/api-keys" target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    WIX APIキー設定を開く
                  </a>
                </Button>
              </CardContent>
            </Card>

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep("intro")} data-testid="button-wizard-back-wix-step1">
                <ArrowLeft className="mr-2 h-4 w-4" />
                戻る
              </Button>
              <Button onClick={() => setStep("step2")} data-testid="button-wizard-next-wix-step1">
                完了したので次へ
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {step === "step2" && (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm">2</span>
                  Access Tokenを入力
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                作成したAPIキーのトークンを入力してください
              </CardContent>
            </Card>

            <Form {...tokenForm}>
              <form onSubmit={tokenForm.handleSubmit(handleTokenSubmit)} className="space-y-4">
                <FormField
                  control={tokenForm.control}
                  name="accessToken"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Access Token</FormLabel>
                      <FormControl>
                        <Input 
                          type="password"
                          placeholder="IST.xxx..." 
                          data-testid="input-wizard-wix-token"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-between">
                  <Button variant="outline" type="button" onClick={() => setStep("step1")} data-testid="button-wizard-back-wix-step2">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    戻る
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={saveCredentialsMutation.isPending}
                    data-testid="button-wizard-verify-wix"
                  >
                    {saveCredentialsMutation.isPending ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : null}
                    接続をテスト
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </form>
            </Form>
          </div>
        )}

        {step === "verify" && (
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <p className="text-lg font-medium">接続を確認中...</p>
          </div>
        )}

        {step === "complete" && (
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900">
              <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
            </div>
            <p className="text-lg font-medium">接続が完了しました</p>
            <p className="text-sm text-muted-foreground text-center">
              WIXストアとの連携が正常に設定されました。
            </p>
            <Button onClick={handleClose} data-testid="button-wizard-complete-wix">
              完了
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

const amazonStep1Schema = z.object({
  sellerId: z.string().min(10, "有効なSeller ID（Aで始まる）を入力してください"),
});

const amazonStep2Schema = z.object({
  clientId: z.string().min(1, "Client IDを入力してください"),
  clientSecret: z.string().min(1, "Client Secretを入力してください"),
});

const amazonStep3Schema = z.object({
  awsAccessKeyId: z.string().min(16, "有効なAWS Access Key IDを入力してください"),
  awsSecretAccessKey: z.string().min(1, "AWS Secret Access Keyを入力してください"),
});

const amazonStep4Schema = z.object({
  refreshToken: z.string().min(1, "Refresh Tokenを入力してください"),
});

interface ManualFallbackStep {
  title: string;
  instructions: string[];
  externalUrl?: string;
  externalLabel?: string;
}

interface ManualFallbackField {
  name: string;
  label: string;
  placeholder: string;
  type?: "text" | "password";
  description?: string;
}

interface ManualFallbackConfig {
  steps: ManualFallbackStep[];
  fields: ManualFallbackField[];
  schema: z.ZodObject<any>;
}

function OAuthPlatformWizard({
  store, open, onOpenChange,
  platformName, platformKey, statusEndpoint, oauthInitEndpoint,
  messageType, extraFields, permissionDescription, manualFallback,
}: ConnectionWizardProps & {
  platformName: string;
  platformKey: string;
  statusEndpoint: string;
  oauthInitEndpoint: string;
  messageType: string;
  extraFields?: { name: string; label: string; placeholder: string; }[];
  permissionDescription?: string;
  manualFallback?: ManualFallbackConfig;
}) {
  const [step, setStep] = useState<"intro" | "oauth" | "manual-form" | "verify" | "complete">("intro");
  const [oauthLoading, setOauthLoading] = useState(false);
  const [extraValues, setExtraValues] = useState<Record<string, string>>({});
  const [manualStep, setManualStep] = useState(0);
  const { toast } = useToast();

  const { data: platformStatus } = useQuery<{ systemCredentialsConfigured: boolean; oauthSupported: boolean }>({
    queryKey: [statusEndpoint],
  });

  const manualForm = useForm({
    resolver: manualFallback ? zodResolver(manualFallback.schema) : undefined,
    defaultValues: manualFallback?.fields.reduce((acc, f) => ({ ...acc, [f.name]: "" }), {} as Record<string, string>) ?? {},
  });

  const saveCredentialsMutation = useMutation({
    mutationFn: async (credentials: Record<string, string>) => {
      return apiRequest("PUT", `/api/stores/${store.id}/credentials`, { credentials });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
    },
  });

  const testConnectionMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/stores/${store.id}/test-connection`);
    },
  });

  const handleOAuthStart = async () => {
    setOauthLoading(true);
    try {
      const params = new URLSearchParams({ storeId: store.id });
      if (extraFields) {
        for (const field of extraFields) {
          if (extraValues[field.name]) params.set(field.name, extraValues[field.name]);
        }
      }
      const res = await apiRequest("GET", `${oauthInitEndpoint}?${params.toString()}`);
      const data = await res.json();
      const oauthWindow = window.open(data.authUrl, `${platformKey}-oauth`, "width=600,height=700,scrollbars=yes");

      const handleMessage = (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;
        if (event.data?.type === messageType) {
          window.removeEventListener("message", handleMessage);
          if (event.data.success) {
            queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
            setStep("complete");
            toast({ title: "接続成功", description: `${platformName}との接続が完了しました` });
          } else {
            toast({ title: "接続失敗", description: `${platformName}認可に失敗しました。再度お試しください。`, variant: "destructive" });
          }
          setOauthLoading(false);
        }
      };
      window.addEventListener("message", handleMessage);
      const pollTimer = setInterval(() => {
        if (oauthWindow?.closed) {
          clearInterval(pollTimer);
          window.removeEventListener("message", handleMessage);
          setOauthLoading(false);
        }
      }, 1000);
    } catch (error) {
      toast({ title: "エラー", description: "OAuth認可の開始に失敗しました", variant: "destructive" });
      setOauthLoading(false);
    }
  };

  const handleManualSubmit = async (data: Record<string, string>) => {
    setStep("verify");
    try {
      await saveCredentialsMutation.mutateAsync(data);
      await testConnectionMutation.mutateAsync();
      setStep("complete");
      toast({ title: "接続成功", description: `${platformName}との接続が完了しました` });
    } catch (error) {
      let errorMessage = "認証情報を確認してください";
      if (error instanceof Error) errorMessage = error.message;
      toast({ title: "接続エラー", description: errorMessage, variant: "destructive" });
      setStep("manual-form");
    }
  };

  const handleClose = () => {
    if (oauthLoading) return;
    onOpenChange(false);
    setTimeout(() => { setStep("intro"); setOauthLoading(false); setExtraValues({}); setManualStep(0); manualForm.reset(); }, 300);
  };

  if (!platformStatus?.oauthSupported && manualFallback) {
    const totalSteps = manualFallback.steps.length;
    const currentStepData = manualFallback.steps[manualStep];

    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-xl" data-testid={`dialog-${platformKey}-wizard`}>
          <DialogHeader>
            <DialogTitle>{platformName} 接続設定</DialogTitle>
            <DialogDescription>{platformName}との手動連携設定</DialogDescription>
          </DialogHeader>

          {step === "intro" && manualStep < totalSteps && currentStepData && (
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm">{manualStep + 1}</span>
                    {currentStepData.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <ol className="list-decimal pl-5 space-y-2 text-muted-foreground">
                    {currentStepData.instructions.map((inst, i) => (
                      <li key={i}>{inst}</li>
                    ))}
                  </ol>
                  {currentStepData.externalUrl && (
                    <Button variant="outline" className="w-full" asChild>
                      <a href={currentStepData.externalUrl} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="mr-2 h-4 w-4" />
                        {currentStepData.externalLabel || "外部サイトを開く"}
                      </a>
                    </Button>
                  )}
                </CardContent>
              </Card>

              <div className="flex justify-between gap-2">
                {manualStep > 0 ? (
                  <Button variant="outline" onClick={() => setManualStep(manualStep - 1)} data-testid={`button-${platformKey}-manual-back`}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> 戻る
                  </Button>
                ) : (
                  <Button variant="outline" onClick={() => onOpenChange(false)} data-testid={`button-${platformKey}-manual-cancel`}>
                    キャンセル
                  </Button>
                )}
                {manualStep < totalSteps - 1 ? (
                  <Button onClick={() => setManualStep(manualStep + 1)} data-testid={`button-${platformKey}-manual-next`}>
                    完了したので次へ <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                ) : (
                  <Button onClick={() => setStep("manual-form")} data-testid={`button-${platformKey}-manual-to-form`}>
                    認証情報を入力 <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          )}

          {step === "manual-form" && (
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm">{totalSteps + 1}</span>
                    認証情報を入力
                  </CardTitle>
                </CardHeader>
              </Card>
              <Form {...manualForm}>
                <form onSubmit={manualForm.handleSubmit(handleManualSubmit)} className="space-y-4">
                  {manualFallback.fields.map((field) => (
                    <FormField
                      key={field.name}
                      control={manualForm.control}
                      name={field.name}
                      render={({ field: formField }) => (
                        <FormItem>
                          <FormLabel>{field.label}</FormLabel>
                          <FormControl>
                            <Input
                              type={field.type || "text"}
                              placeholder={field.placeholder}
                              data-testid={`input-wizard-${platformKey}-${field.name}`}
                              {...formField}
                            />
                          </FormControl>
                          {field.description && <FormDescription>{field.description}</FormDescription>}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  ))}
                  <div className="flex justify-between gap-2">
                    <Button variant="outline" type="button" onClick={() => { setStep("intro"); setManualStep(totalSteps - 1); }} data-testid={`button-${platformKey}-form-back`}>
                      <ArrowLeft className="mr-2 h-4 w-4" /> 戻る
                    </Button>
                    <Button type="submit" disabled={saveCredentialsMutation.isPending} data-testid={`button-${platformKey}-manual-submit`}>
                      {saveCredentialsMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      接続をテスト <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </div>
                </form>
              </Form>
            </div>
          )}

          {step === "verify" && (
            <div className="flex flex-col items-center justify-center py-8 space-y-4">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
              <p className="text-lg font-medium">接続を確認中...</p>
            </div>
          )}

          {step === "complete" && (
            <div className="flex flex-col items-center justify-center py-8 space-y-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900">
                <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
              </div>
              <p className="text-lg font-medium">接続が完了しました</p>
              <p className="text-sm text-muted-foreground text-center">
                {platformName}との連携が正常に設定されました。<br />注文の同期を開始できます。
              </p>
              <Button onClick={handleClose} data-testid={`button-${platformKey}-wizard-complete`}>完了</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    );
  }

  if (!platformStatus?.oauthSupported) {
    return <GenericPlatformWizard store={store} open={open} onOpenChange={onOpenChange} />;
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md" data-testid={`dialog-${platformKey}-wizard`}>
        <DialogHeader>
          <DialogTitle>{platformName} 接続設定</DialogTitle>
          <DialogDescription>{platformName}との連携設定</DialogDescription>
        </DialogHeader>

        {step === "intro" && (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">OAuth認可で接続</CardTitle>
                <CardDescription>
                  ボタンをクリックすると{platformName}の認可画面が開きます。アクセスを許可すると自動的に接続が完了します。
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {permissionDescription && (
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>必要な権限</AlertTitle>
                    <AlertDescription>{permissionDescription}</AlertDescription>
                  </Alert>
                )}
                {extraFields && extraFields.map((field) => (
                  <div key={field.name} className="space-y-2">
                    <label className="text-sm font-medium">{field.label}</label>
                    <Input
                      placeholder={field.placeholder}
                      value={extraValues[field.name] || ""}
                      onChange={(e) => setExtraValues(prev => ({ ...prev, [field.name]: e.target.value }))}
                      data-testid={`input-wizard-${platformKey}-${field.name}`}
                    />
                  </div>
                ))}
                <Button
                  className="w-full"
                  onClick={handleOAuthStart}
                  disabled={oauthLoading}
                  data-testid={`button-${platformKey}-oauth-start`}
                >
                  {oauthLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ExternalLink className="mr-2 h-4 w-4" />}
                  {oauthLoading ? "認可中..." : `${platformName}で認可する`}
                </Button>
                {manualFallback && (
                  <Button
                    variant="ghost"
                    className="w-full text-xs text-muted-foreground"
                    onClick={() => setStep("manual-form")}
                    data-testid={`button-${platformKey}-manual-switch`}
                  >
                    手動でAPI認証情報を入力する
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {step === "manual-form" && manualFallback && (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">認証情報を手動入力</CardTitle>
                <CardDescription>
                  OAuth認可が利用できない場合は、API認証情報を直接入力して接続できます。
                </CardDescription>
              </CardHeader>
            </Card>
            <Form {...manualForm}>
              <form onSubmit={manualForm.handleSubmit(handleManualSubmit)} className="space-y-4">
                {manualFallback.fields.map((field) => (
                  <FormField
                    key={field.name}
                    control={manualForm.control}
                    name={field.name}
                    render={({ field: formField }) => (
                      <FormItem>
                        <FormLabel>{field.label}</FormLabel>
                        <FormControl>
                          <Input
                            type={field.type || "text"}
                            placeholder={field.placeholder}
                            data-testid={`input-wizard-${platformKey}-${field.name}`}
                            {...formField}
                          />
                        </FormControl>
                        {field.description && <FormDescription>{field.description}</FormDescription>}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ))}
                <div className="flex justify-between gap-2">
                  <Button variant="outline" type="button" onClick={() => setStep("intro")} data-testid={`button-${platformKey}-oauth-form-back`}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> 戻る
                  </Button>
                  <Button type="submit" disabled={saveCredentialsMutation.isPending} data-testid={`button-${platformKey}-oauth-manual-submit`}>
                    {saveCredentialsMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    接続をテスト <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </form>
            </Form>
          </div>
        )}

        {step === "verify" && (
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <p className="text-lg font-medium">接続を確認中...</p>
          </div>
        )}

        {step === "complete" && (
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900">
              <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
            </div>
            <p className="text-lg font-medium">接続が完了しました</p>
            <p className="text-sm text-muted-foreground text-center">
              {platformName}との連携が正常に設定されました。<br />注文の同期を開始できます。
            </p>
            <Button onClick={handleClose} data-testid={`button-${platformKey}-wizard-complete`}>完了</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

const ebayManualSchema = z.object({
  clientId: z.string().min(1, "Client ID（App ID）を入力してください"),
  clientSecret: z.string().min(1, "Client Secret（Cert ID）を入力してください"),
  refreshToken: z.string().min(1, "Refresh Tokenを入力してください"),
});

function EbayWizard({ store, open, onOpenChange }: ConnectionWizardProps) {
  return (
    <OAuthPlatformWizard
      store={store} open={open} onOpenChange={onOpenChange}
      platformName="eBay"
      platformKey="ebay"
      statusEndpoint="/api/settings/ebay-api/status"
      oauthInitEndpoint="/api/ebay/oauth/initiate"
      messageType="ebay-oauth-result"
      permissionDescription="注文情報の取得、在庫の更新、商品情報の読み取りなど、eBayセラーアカウントの基本的な販売管理権限が必要です。"
      manualFallback={{
        steps: [
          {
            title: "eBay Developer Programに登録",
            instructions: [
              "eBay Developer Program（developer.ebay.com）にアクセス",
              "「Join」からデベロッパーアカウントを作成（eBayアカウントでログイン）",
              "メールアドレスの確認を完了",
            ],
            externalUrl: "https://developer.ebay.com/",
            externalLabel: "eBay Developer Programを開く",
          },
          {
            title: "アプリケーションを作成",
            instructions: [
              "Developer Portalにログイン後「Hi [名前]」→「Application access keys」を選択",
              "「Create a keyset」でProduction Keysetを作成",
              "表示されるApp ID（Client ID）とCert ID（Client Secret）をメモ",
            ],
            externalUrl: "https://developer.ebay.com/my/keys",
            externalLabel: "Application Keysページを開く",
          },
          {
            title: "User Tokenを取得",
            instructions: [
              "Application Keysページで「User Tokens」をクリック",
              "「Get a Token from eBay via Your Application」を選択",
              "eBayアカウントで認可し、表示されるRefresh Tokenをコピー",
              "Refresh Tokenは長期間有効（通常18ヶ月）です",
            ],
          },
        ],
        fields: [
          { name: "clientId", label: "Client ID（App ID）", placeholder: "YourApp-PRD-xxxxxxxxx-xxxxxxxx", description: "eBay Developer Portalで取得したApp ID" },
          { name: "clientSecret", label: "Client Secret（Cert ID）", placeholder: "PRD-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx", type: "password", description: "eBay Developer Portalで取得したCert ID" },
          { name: "refreshToken", label: "Refresh Token", placeholder: "v^1.1#i^1#p^3#...", type: "password", description: "User Token取得で発行されたRefresh Token" },
        ],
        schema: ebayManualSchema,
      }}
    />
  );
}

const etsyManualSchema = z.object({
  apiKey: z.string().min(1, "API Key（Keystring）を入力してください"),
  accessToken: z.string().min(1, "Access Tokenを入力してください"),
  shopId: z.string().min(1, "Shop IDを入力してください"),
});

function EtsyWizard({ store, open, onOpenChange }: ConnectionWizardProps) {
  return (
    <OAuthPlatformWizard
      store={store} open={open} onOpenChange={onOpenChange}
      platformName="Etsy"
      platformKey="etsy"
      statusEndpoint="/api/settings/etsy-api/status"
      oauthInitEndpoint="/api/etsy/oauth/initiate"
      messageType="etsy-oauth-result"
      extraFields={[{ name: "shopId", label: "Shop ID", placeholder: "EtsyのShop IDを入力" }]}
      permissionDescription="ショップの注文情報、在庫、商品リスティングの読み取りおよび更新権限が必要です。transactions_r、listings_r、listings_w スコープを使用します。"
      manualFallback={{
        steps: [
          {
            title: "Etsy Developer Portalに登録",
            instructions: [
              "Etsy Developer Portal（developers.etsy.com）にアクセス",
              "Etsyアカウントでログイン",
              "開発者利用規約に同意してデベロッパー登録を完了",
            ],
            externalUrl: "https://developers.etsy.com/",
            externalLabel: "Etsy Developer Portalを開く",
          },
          {
            title: "アプリケーションを作成しAPI Keyを取得",
            instructions: [
              "Developer Portalで「Create a new app」をクリック",
              "アプリ名と説明を入力して作成",
              "作成後に表示される「Keystring」がAPI Keyです。メモしてください",
              "「Callback URLs」にESCMSのコールバックURLを追加",
            ],
            externalUrl: "https://www.etsy.com/developers/your-apps",
            externalLabel: "Etsy Apps管理画面を開く",
          },
          {
            title: "Access TokenとShop IDを取得",
            instructions: [
              "OAuth2フローまたはEtsy API v3のトークン生成で Access Token を取得",
              "Shop IDはEtsyショップのURL（etsy.com/shop/YourShop）の「YourShop」部分、またはAPI経由で数値IDを取得",
              "Etsy管理画面の「Shop Manager」→「Settings」でもShop IDを確認可能",
            ],
          },
        ],
        fields: [
          { name: "apiKey", label: "API Key（Keystring）", placeholder: "xxxxxxxxxxxxxxxxxxxxxxxx", description: "Etsy Developer Portalで取得したKeystring" },
          { name: "accessToken", label: "Access Token", placeholder: "xxxxxxxx.xxxxxxxxxxxxxxxxxxxxxxxxx", type: "password", description: "OAuth2認証で取得したAccess Token" },
          { name: "shopId", label: "Shop ID", placeholder: "12345678", description: "EtsyショップのIDまたはショップ名" },
        ],
        schema: etsyManualSchema,
      }}
    />
  );
}

const colormeManualSchema = z.object({
  accessToken: z.string().min(1, "Access Tokenを入力してください"),
});

function ColorMeWizard({ store, open, onOpenChange }: ConnectionWizardProps) {
  return (
    <OAuthPlatformWizard
      store={store} open={open} onOpenChange={onOpenChange}
      platformName="カラーミーショップ"
      platformKey="colorme"
      statusEndpoint="/api/settings/colorme-api/status"
      oauthInitEndpoint="/api/colorme/oauth/initiate"
      messageType="colorme-oauth-result"
      permissionDescription="注文情報、商品情報、在庫情報、顧客情報の読み取りおよび更新権限が必要です。read_products、write_products、read_sales、read_customers スコープを使用します。"
      manualFallback={{
        steps: [
          {
            title: "カラーミーデベロッパーに登録",
            instructions: [
              "カラーミーショップ デベロッパーサイト（api.shop-pro.jp）にアクセス",
              "カラーミーショップのアカウントでログイン",
              "デベロッパー登録を完了（未登録の場合）",
            ],
            externalUrl: "https://api.shop-pro.jp/",
            externalLabel: "カラーミーデベロッパーを開く",
          },
          {
            title: "アプリケーションを作成してAccess Tokenを取得",
            instructions: [
              "デベロッパーページで「アプリケーション一覧」→「新規作成」をクリック",
              "アプリ名、リダイレクトURLを入力して作成",
              "OAuth認証を行い、Access Tokenを取得",
              "または管理画面の「アプリストア」→「APIアクセストークン発行」からトークンを直接発行可能",
            ],
            externalUrl: "https://api.shop-pro.jp/developers",
            externalLabel: "アプリケーション管理画面を開く",
          },
        ],
        fields: [
          { name: "accessToken", label: "Access Token", placeholder: "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx", type: "password", description: "カラーミーショップAPIのアクセストークン" },
        ],
        schema: colormeManualSchema,
      }}
    />
  );
}

function AmazonWizard({ store, open, onOpenChange }: ConnectionWizardProps) {
  const [step, setStep] = useState<"intro" | "step1" | "step2" | "step3" | "step4" | "oauth-waiting" | "verify" | "complete">("intro");
  const [credentials, setCredentials] = useState({
    sellerId: "",
    clientId: "",
    clientSecret: "",
    awsAccessKeyId: "",
    awsSecretAccessKey: "",
    refreshToken: "",
  });
  const [oauthLoading, setOauthLoading] = useState(false);
  const [showManualToken, setShowManualToken] = useState(false);
  const { toast } = useToast();

  const platform = store.platform as "amazon_jp" | "amazon_us";
  const marketplaceName = platform === "amazon_jp" ? "Amazon.co.jp" : "Amazon.com";
  const sellerCentralUrl = platform === "amazon_jp" 
    ? "https://sellercentral.amazon.co.jp" 
    : "https://sellercentral.amazon.com";

  const { data: spApiStatus } = useQuery<{ systemCredentialsConfigured: boolean; oauthSupported: boolean }>({
    queryKey: ["/api/settings/amazon-sp-api/status"],
    enabled: open,
  });
  const systemCredsConfigured = spApiStatus?.systemCredentialsConfigured ?? false;
  const oauthSupported = spApiStatus?.oauthSupported ?? false;

  const step1Form = useForm({
    resolver: zodResolver(amazonStep1Schema),
    defaultValues: { sellerId: "" },
  });

  const step2Form = useForm({
    resolver: zodResolver(amazonStep2Schema),
    defaultValues: { clientId: "", clientSecret: "" },
  });

  const step3Form = useForm({
    resolver: zodResolver(amazonStep3Schema),
    defaultValues: { awsAccessKeyId: "", awsSecretAccessKey: "" },
  });

  const step4Form = useForm({
    resolver: zodResolver(amazonStep4Schema),
    defaultValues: { refreshToken: "" },
  });

  const saveCredentialsMutation = useMutation({
    mutationFn: async (creds: typeof credentials) => {
      return apiRequest("PUT", `/api/stores/${store.id}/credentials`, { credentials: creds });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
    },
  });

  const testConnectionMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/stores/${store.id}/test-connection`);
    },
  });

  const oauthInitiateMutation = useMutation({
    mutationFn: async (storeId: string) => {
      const res = await apiRequest("GET", `/api/amazon/oauth/initiate?storeId=${storeId}`);
      return res.json() as Promise<{ authUrl: string }>;
    },
  });

  const handleStep1Submit = (data: { sellerId: string }) => {
    setCredentials(prev => ({ ...prev, sellerId: data.sellerId }));
    if (systemCredsConfigured) {
      if (oauthSupported) {
        handleOAuthFlow(data.sellerId);
      } else {
        setStep("step3");
      }
    } else {
      setStep("step1");
    }
  };

  const handleOAuthFlow = async (sellerId: string) => {
    setOauthLoading(true);
    try {
      const creds = { sellerId };
      await apiRequest("PUT", `/api/stores/${store.id}/credentials`, { credentials: creds });
      
      const result = await oauthInitiateMutation.mutateAsync(store.id);
      
      const oauthWindow = window.open(result.authUrl, "amazon-oauth", "width=800,height=700,scrollbars=yes");

      const handleMessage = (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;
        if (event.data?.type === "amazon-oauth-result") {
          window.removeEventListener("message", handleMessage);
          if (event.data.success) {
            queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
            setStep("complete");
            toast({
              title: "接続成功",
              description: `${marketplaceName}との接続が完了しました`,
            });
          } else {
            setStep("intro");
            toast({
              title: "接続エラー",
              description: "Amazon認可に失敗しました。再度お試しください。",
              variant: "destructive",
            });
          }
          setOauthLoading(false);
        }
      };
      window.addEventListener("message", handleMessage);

      const pollTimer = setInterval(() => {
        if (oauthWindow && oauthWindow.closed) {
          clearInterval(pollTimer);
          setTimeout(() => {
            setOauthLoading(false);
            window.removeEventListener("message", handleMessage);
            queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
          }, 1000);
        }
      }, 500);
    } catch (error) {
      setOauthLoading(false);
      toast({
        title: "エラー",
        description: "OAuth認可URLの生成に失敗しました",
        variant: "destructive",
      });
    }
  };

  const handleStep2Submit = (data: { clientId: string; clientSecret: string }) => {
    setCredentials(prev => ({ ...prev, ...data }));
    setStep("step2");
  };

  const handleStep3Submit = (data: { awsAccessKeyId: string; awsSecretAccessKey: string }) => {
    setCredentials(prev => ({ ...prev, ...data }));
    setStep("step3");
  };

  const handleStep4Submit = async (data: { refreshToken: string }) => {
    const finalCredentials = { ...credentials, refreshToken: data.refreshToken };
    setCredentials(finalCredentials);
    setStep("verify");

    try {
      await saveCredentialsMutation.mutateAsync(finalCredentials);
      await testConnectionMutation.mutateAsync();
      setStep("complete");
      
      toast({
        title: "接続成功",
        description: `${marketplaceName}との接続が完了しました`,
      });
    } catch (error) {
      setStep("step3");
      let errorMessage = "認証情報を確認してください";
      if (error instanceof Error) {
        errorMessage = error.message;
      }
      toast({
        title: "接続エラー",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  const getProgress = () => {
    if (systemCredsConfigured) {
      switch (step) {
        case "intro": return 0;
        case "step3": return 50;
        case "verify": return 85;
        case "complete": return 100;
        default: return 0;
      }
    }
    switch (step) {
      case "intro": return 0;
      case "step1": return 20;
      case "step2": return 40;
      case "step3": return 60;
      case "verify": return 85;
      case "complete": return 100;
      default: return 0;
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    setTimeout(() => {
      setStep("intro");
      setOauthLoading(false);
      setShowManualToken(false);
      setCredentials({
        sellerId: "",
        clientId: "",
        clientSecret: "",
        awsAccessKeyId: "",
        awsSecretAccessKey: "",
        refreshToken: "",
      });
      step1Form.reset();
      step2Form.reset();
      step3Form.reset();
      step4Form.reset();
    }, 300);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <SiAmazon className={`h-5 w-5 ${platform === "amazon_jp" ? "text-orange-500" : "text-blue-500"}`} />
            {marketplaceName} 接続ウィザード
          </DialogTitle>
          <DialogDescription>
            {systemCredsConfigured && oauthSupported
              ? "Seller IDを入力してAmazonで認可するだけで接続できます"
              : systemCredsConfigured
              ? "Seller IDとRefresh Tokenの2ステップで接続できます"
              : "ステップに沿って設定を進めてください（約30分〜1時間）"}
          </DialogDescription>
        </DialogHeader>

        <Progress value={getProgress()} className="mb-4" />

        {oauthLoading && (
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <p className="text-lg font-medium">Amazonで認可中...</p>
            <p className="text-sm text-muted-foreground text-center">
              別ウィンドウでAmazonの認可画面が開いています。<br />
              認可が完了すると自動的にこの画面に戻ります。
            </p>
          </div>
        )}

        {!oauthLoading && step === "intro" && (
          <div className="space-y-4">
            {systemCredsConfigured && oauthSupported && (
              <Alert>
                <Check className="h-4 w-4" />
                <AlertTitle>かんたん接続モード</AlertTitle>
                <AlertDescription>
                  Seller IDを入力して「Amazonで認可する」をクリックするだけで接続できます。
                </AlertDescription>
              </Alert>
            )}
            {systemCredsConfigured && !oauthSupported && (
              <Alert>
                <Check className="h-4 w-4" />
                <AlertTitle>簡易接続モード</AlertTitle>
                <AlertDescription>
                  ESCMSアプリの認証情報はシステム側で設定済みです。Seller IDとRefresh Tokenのみで接続できます。
                </AlertDescription>
              </Alert>
            )}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Seller IDを確認</CardTitle>
                <CardDescription>
                  まずSeller CentralでSeller IDを確認します
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <ol className="list-decimal pl-5 space-y-2 text-muted-foreground">
                  <li>Seller Centralにログイン</li>
                  <li>右上のアカウント名をクリック</li>
                  <li>「出品用アカウント情報」を選択</li>
                  <li>「出品者トークン」がSeller ID</li>
                </ol>
                <Button variant="outline" className="w-full" asChild>
                  <a href={sellerCentralUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Seller Centralを開く
                  </a>
                </Button>
              </CardContent>
            </Card>

            <Form {...step1Form}>
              <form onSubmit={step1Form.handleSubmit(handleStep1Submit)} className="space-y-4">
                <FormField
                  control={step1Form.control}
                  name="sellerId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Seller ID</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="A1BC2DEF3GH..." 
                          data-testid="input-wizard-amazon-sellerid"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end">
                  <Button type="submit" disabled={oauthLoading} data-testid="button-wizard-next-amazon-intro">
                    {oauthLoading ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : null}
                    {systemCredsConfigured && oauthSupported ? (
                      <>
                        <SiAmazon className="mr-2 h-4 w-4" />
                        Amazonで認可する
                      </>
                    ) : (
                      <>
                        次へ
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          </div>
        )}

        {!oauthLoading && step === "step1" && (
          <div className="space-y-4">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>開発者登録が必要です</AlertTitle>
              <AlertDescription>
                Amazon SP-APIを使用するには、Seller Centralで開発者登録とアプリ作成が必要です。
                初回は審査に5〜10営業日かかる場合があります。
              </AlertDescription>
            </Alert>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm">1</span>
                  LWA認証情報を取得
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <ol className="list-decimal pl-5 space-y-2 text-muted-foreground">
                  <li>Seller Central→「アプリとサービス」→「アプリ開発」</li>
                  <li>開発者として登録（未登録の場合）</li>
                  <li>「アプリを追加」でSP APIアプリを作成</li>
                  <li>作成後、「LWA認証情報を表示」でClient ID/Secretを確認</li>
                </ol>
                <Button variant="outline" className="w-full" asChild>
                  <a href={`${sellerCentralUrl}/apps/manage`} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    アプリ管理画面を開く
                  </a>
                </Button>
              </CardContent>
            </Card>

            <Form {...step2Form}>
              <form onSubmit={step2Form.handleSubmit(handleStep2Submit)} className="space-y-4">
                <FormField
                  control={step2Form.control}
                  name="clientId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>LWA Client ID</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="amzn1.application-oa2-client.xxx" 
                          data-testid="input-wizard-amazon-clientid"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={step2Form.control}
                  name="clientSecret"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>LWA Client Secret</FormLabel>
                      <FormControl>
                        <Input 
                          type="password"
                          placeholder="xxxxxxxxxx" 
                          data-testid="input-wizard-amazon-clientsecret"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-between">
                  <Button variant="outline" type="button" onClick={() => setStep("intro")} data-testid="button-wizard-back-amazon-step1">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    戻る
                  </Button>
                  <Button type="submit" data-testid="button-wizard-next-amazon-step1">
                    次へ
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </form>
            </Form>
          </div>
        )}

        {!oauthLoading && step === "step2" && (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm">2</span>
                  AWS認証情報を取得
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <ol className="list-decimal pl-5 space-y-2 text-muted-foreground">
                  <li>AWSコンソールにログイン</li>
                  <li>IAM→ユーザー→ユーザーを作成</li>
                  <li>「アクセスキー」を作成してKey ID/Secret Keyを保存</li>
                  <li>SP-API用のポリシーをアタッチ</li>
                </ol>
                <Button variant="outline" className="w-full" asChild>
                  <a href="https://console.aws.amazon.com/iam" target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    AWS IAMコンソールを開く
                  </a>
                </Button>
              </CardContent>
            </Card>

            <Form {...step3Form}>
              <form onSubmit={step3Form.handleSubmit(handleStep3Submit)} className="space-y-4">
                <FormField
                  control={step3Form.control}
                  name="awsAccessKeyId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>AWS Access Key ID</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="AKIAxxxxxxxx" 
                          data-testid="input-wizard-amazon-awskey"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={step3Form.control}
                  name="awsSecretAccessKey"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>AWS Secret Access Key</FormLabel>
                      <FormControl>
                        <Input 
                          type="password"
                          placeholder="xxxxxxxxxx" 
                          data-testid="input-wizard-amazon-awssecret"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-between">
                  <Button variant="outline" type="button" onClick={() => setStep("step1")} data-testid="button-wizard-back-amazon-step2">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    戻る
                  </Button>
                  <Button type="submit" data-testid="button-wizard-next-amazon-step2">
                    次へ
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </form>
            </Form>
          </div>
        )}

        {!oauthLoading && step === "step3" && (
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm">{systemCredsConfigured ? "2" : "3"}</span>
                  Refresh Tokenを取得
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <ol className="list-decimal pl-5 space-y-2 text-muted-foreground">
                  <li>Seller Centralの「アプリ開発」でESCMSアプリを選択</li>
                  <li>「アプリを承認」をクリック</li>
                  <li>権限を確認して「承認」</li>
                  <li>表示されるRefresh Tokenをコピー</li>
                </ol>
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Refresh Tokenは一度しか表示されません。必ずコピーしてください。
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>

            <Form {...step4Form}>
              <form onSubmit={step4Form.handleSubmit(handleStep4Submit)} className="space-y-4">
                <FormField
                  control={step4Form.control}
                  name="refreshToken"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Refresh Token</FormLabel>
                      <FormControl>
                        <Input 
                          type="password"
                          placeholder="Atzr|xxx..." 
                          data-testid="input-wizard-amazon-refreshtoken"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-between">
                  <Button variant="outline" type="button" onClick={() => setStep(systemCredsConfigured ? "intro" : "step2")} data-testid="button-wizard-back-amazon-step3">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    戻る
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={saveCredentialsMutation.isPending}
                    data-testid="button-wizard-verify-amazon"
                  >
                    {saveCredentialsMutation.isPending ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : null}
                    接続をテスト
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </form>
            </Form>
          </div>
        )}

        {!oauthLoading && step === "verify" && (
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <p className="text-lg font-medium">接続を確認中...</p>
          </div>
        )}

        {!oauthLoading && step === "complete" && (
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900">
              <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
            </div>
            <p className="text-lg font-medium">接続が完了しました</p>
            <p className="text-sm text-muted-foreground text-center">
              {marketplaceName}との連携が正常に設定されました。
            </p>
            <Button onClick={handleClose} data-testid="button-wizard-complete-amazon">
              完了
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
