import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Loader2, AlertCircle, Key, ExternalLink, HelpCircle, ChevronRight, CheckCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { StoreWithConnection, PlatformType } from "@shared/schema";

interface StoreSettingsDialogProps {
  store: StoreWithConnection;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const amazonCredentialsSchema = z.object({
  clientId: z.string().min(1, "Client IDは必須です"),
  clientSecret: z.string().min(1, "Client Secretは必須です"),
  refreshToken: z.string().min(1, "Refresh Tokenは必須です"),
  awsAccessKeyId: z.string().min(1, "AWS Access Key IDは必須です"),
  awsSecretAccessKey: z.string().min(1, "AWS Secret Access Keyは必須です"),
  sellerId: z.string().min(1, "Seller IDは必須です"),
});

const shopifyCredentialsSchema = z.object({
  shopDomain: z.string().min(1, "Shop Domainは必須です").regex(
    /^[a-zA-Z0-9-]+\.myshopify\.com$/,
    "有効なShopify Domain (例: your-store.myshopify.com) を入力してください"
  ),
  accessToken: z.string().min(1, "Access Tokenは必須です"),
});

const wixCredentialsSchema = z.object({
  siteId: z.string().min(1, "Site IDは必須です"),
  accessToken: z.string().min(1, "Access Tokenは必須です"),
});

const rakutenCredentialsSchema = z.object({
  serviceSecret: z.string().min(1, "Service Secretは必須です"),
  licenseKey: z.string().min(1, "License Keyは必須です"),
});

const yahooShoppingCredentialsSchema = z.object({
  accessToken: z.string().min(1, "Access Tokenは必須です"),
  sellerId: z.string().min(1, "Seller IDは必須です"),
});

const baseCredentialsSchema = z.object({
  clientId: z.string().min(1, "Client IDは必須です"),
  clientSecret: z.string().min(1, "Client Secretは必須です"),
  accessToken: z.string().min(1, "Access Tokenは必須です"),
  refreshToken: z.string().min(1, "Refresh Tokenは必須です"),
});

const colorMeCredentialsSchema = z.object({
  accessToken: z.string().min(1, "Access Tokenは必須です"),
});

const qoo10CredentialsSchema = z.object({
  apiKey: z.string().min(1, "API Keyは必須です"),
  userInfo: z.string().optional(),
});

const ebayCredentialsSchema = z.object({
  clientId: z.string().min(1, "Client IDは必須です"),
  clientSecret: z.string().min(1, "Client Secretは必須です"),
  refreshToken: z.string().min(1, "Refresh Tokenは必須です"),
});

const etsyCredentialsSchema = z.object({
  apiKey: z.string().min(1, "API Keyは必須です"),
  accessToken: z.string().min(1, "Access Tokenは必須です"),
  shopId: z.string().min(1, "Shop IDは必須です"),
});

const makeShopCredentialsSchema = z.object({
  shopId: z.string().min(1, "Shop IDは必須です"),
  authToken: z.string().min(1, "認証トークンは必須です"),
});

const auPayCredentialsSchema = z.object({
  shopId: z.string().min(1, "Shop IDは必須です"),
  accessToken: z.string().min(1, "Access Tokenは必須です"),
  apiKey: z.string().optional(),
});

const mercariCredentialsSchema = z.object({
  shopId: z.string().min(1, "Shop IDは必須です"),
  accessToken: z.string().min(1, "Access Tokenは必須です"),
});

const storesCredentialsSchema = z.object({
  accessToken: z.string().min(1, "Access Tokenは必須です"),
  storeId: z.string().min(1, "Store IDは必須です"),
});

const futureshopCredentialsSchema = z.object({
  shopId: z.string().min(1, "Shop IDは必須です"),
  apiKey: z.string().min(1, "API Keyは必須です"),
});

type AmazonCredentials = z.infer<typeof amazonCredentialsSchema>;
type ShopifyCredentials = z.infer<typeof shopifyCredentialsSchema>;
type WixCredentials = z.infer<typeof wixCredentialsSchema>;

export function StoreSettingsDialog({ store, open, onOpenChange }: StoreSettingsDialogProps) {
  const { toast } = useToast();
  const [showGuide, setShowGuide] = useState(false);
  const isAmazon = store.platform === "amazon_jp" || store.platform === "amazon_us";
  const isShopify = store.platform === "shopify";
  const isWix = store.platform === "wix";
  const isRakuten = store.platform === "rakuten";
  const isYahooShopping = store.platform === "yahoo_shopping";
  const isBase = store.platform === "base";
  const isColorMe = store.platform === "color_me";
  const isQoo10 = store.platform === "qoo10";
  const isEbay = store.platform === "ebay";
  const isEtsy = store.platform === "etsy";
  const { data: baseApiStatus } = useQuery<{ systemCredentialsConfigured: boolean; oauthSupported: boolean }>({
    queryKey: ["/api/settings/base-api/status"],
    enabled: open && isBase,
  });
  const baseSystemConfigured = baseApiStatus?.systemCredentialsConfigured ?? false;
  const { data: shopifyApiStatus } = useQuery<{ systemCredentialsConfigured: boolean; oauthSupported: boolean }>({
    queryKey: ["/api/settings/shopify-api/status"],
    enabled: open && isShopify,
  });
  const shopifySystemConfigured = shopifyApiStatus?.oauthSupported ?? false;
  const { data: ebayApiStatus } = useQuery<{ systemCredentialsConfigured: boolean; oauthSupported: boolean }>({
    queryKey: ["/api/settings/ebay-api/status"],
    enabled: open && isEbay,
  });
  const ebaySystemConfigured = ebayApiStatus?.oauthSupported ?? false;
  const { data: etsyApiStatus } = useQuery<{ systemCredentialsConfigured: boolean; oauthSupported: boolean }>({
    queryKey: ["/api/settings/etsy-api/status"],
    enabled: open && isEtsy,
  });
  const etsySystemConfigured = etsyApiStatus?.oauthSupported ?? false;
  const { data: colormeApiStatus } = useQuery<{ systemCredentialsConfigured: boolean; oauthSupported: boolean }>({
    queryKey: ["/api/settings/colorme-api/status"],
    enabled: open && isColorMe,
  });
  const colormeSystemConfigured = colormeApiStatus?.oauthSupported ?? false;
  const isMakeShop = store.platform === "makeshop";
  const isAuPay = store.platform === "au_pay";
  const isMercari = store.platform === "mercari_shops";
  const isStores = store.platform === "stores_jp";
  const isFutureshop = store.platform === "futureshop";

  const existingCredentials = store.connection?.additionalData as Record<string, string> | null;

  const updateCredentialsMutation = useMutation({
    mutationFn: async (credentials: Record<string, string>) => {
      return apiRequest("PUT", `/api/stores/${store.id}/credentials`, { credentials });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stores"] });
      toast({
        title: "設定を保存しました",
        description: "API認証情報が更新されました",
      });
      onOpenChange(false);
    },
    onError: () => {
      toast({
        title: "エラー",
        description: "設定の保存に失敗しました",
        variant: "destructive",
      });
    },
  });

  const testConnectionMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/stores/${store.id}/test-connection`);
    },
    onSuccess: () => {
      toast({
        title: "接続成功",
        description: "APIへの接続が確認できました",
      });
    },
    onError: () => {
      toast({
        title: "接続失敗",
        description: "APIへの接続に失敗しました。認証情報を確認してください。",
        variant: "destructive",
      });
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between gap-2">
            <span>店舗設定: {store.name}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowGuide(!showGuide)}
              className="text-muted-foreground"
              data-testid="button-toggle-guide"
            >
              <HelpCircle className="mr-1 h-4 w-4" />
              {showGuide ? "ガイドを閉じる" : "取得ガイド"}
            </Button>
          </DialogTitle>
          <DialogDescription>
            {isAmazon && "Amazon SP-APIの認証情報を設定してください"}
            {isShopify && "Shopify Admin APIの認証情報を設定してください"}
            {isWix && "WIX eCommerce APIの認証情報を設定してください"}
            {isRakuten && "楽天市場 RMS APIの認証情報を設定してください"}
            {isYahooShopping && "Yahoo!ショッピングのAPI認証情報を設定してください"}
            {isBase && "BASE APIの認証情報を設定してください"}
            {isColorMe && "カラーミーショップのAPI認証情報を設定してください"}
            {isQoo10 && "Qoo10のAPI認証情報を設定してください"}
            {isEbay && "eBay APIの認証情報を設定してください"}
            {isEtsy && "Etsy Open APIの認証情報を設定してください"}
            {isMakeShop && "MakeShopのAPI認証情報を設定してください"}
            {isAuPay && "au PAY マーケットのAPI認証情報を設定してください"}
            {isMercari && "メルカリShopsのAPI認証情報を設定してください"}
            {isStores && "STORESのAPI認証情報を設定してください"}
            {isFutureshop && "futureshopのAPI認証情報を設定してください"}
          </DialogDescription>
        </DialogHeader>

        {showGuide && (
          <div className="mb-4">
            {isAmazon && <AmazonSetupGuide platform={store.platform as "amazon_jp" | "amazon_us"} />}
            {isShopify && <ShopifySetupGuide />}
            {isWix && <WixSetupGuide />}
          </div>
        )}

        {isAmazon && (
          <AmazonCredentialsForm
            storeId={store.id}
            platform={store.platform as "amazon_jp" | "amazon_us"}
            existingCredentials={existingCredentials}
            onSubmit={(data) => updateCredentialsMutation.mutate(data)}
            onTestConnection={() => testConnectionMutation.mutate()}
            isSubmitting={updateCredentialsMutation.isPending}
            isTesting={testConnectionMutation.isPending}
          />
        )}

        {isShopify && (
          <ShopifyCredentialsForm
            storeId={store.id}
            existingCredentials={existingCredentials}
            onSubmit={(data) => updateCredentialsMutation.mutate(data)}
            onTestConnection={() => testConnectionMutation.mutate()}
            isSubmitting={updateCredentialsMutation.isPending}
            isTesting={testConnectionMutation.isPending}
            systemConfigured={shopifySystemConfigured}
          />
        )}

        {isWix && (
          <WixCredentialsForm
            storeId={store.id}
            existingCredentials={existingCredentials}
            onSubmit={(data) => updateCredentialsMutation.mutate(data)}
            onTestConnection={() => testConnectionMutation.mutate()}
            isSubmitting={updateCredentialsMutation.isPending}
            isTesting={testConnectionMutation.isPending}
          />
        )}

        {isRakuten && (
          <GenericCredentialsForm
            schema={rakutenCredentialsSchema}
            fields={[
              { name: "serviceSecret", label: "Service Secret", placeholder: "xxxxx", type: "password", description: "RMSで発行されたService Secret" },
              { name: "licenseKey", label: "License Key", placeholder: "xxxxx", type: "password", description: "RMSで発行されたライセンスキー" },
            ]}
            existingCredentials={existingCredentials}
            onSubmit={(data) => updateCredentialsMutation.mutate(data)}
            onTestConnection={() => testConnectionMutation.mutate()}
            isSubmitting={updateCredentialsMutation.isPending}
            isTesting={testConnectionMutation.isPending}
            infoText="楽天市場 RMS APIを利用するには、RMS管理画面からService SecretとLicense Keyを取得してください。"
          />
        )}

        {isYahooShopping && (
          <GenericCredentialsForm
            schema={yahooShoppingCredentialsSchema}
            fields={[
              { name: "accessToken", label: "Access Token", placeholder: "xxxxx", type: "password", description: "Yahoo!デベロッパーネットワークで取得" },
              { name: "sellerId", label: "Seller ID", placeholder: "your-store-id", description: "Yahoo!ショッピングのストアアカウントID" },
            ]}
            existingCredentials={existingCredentials}
            onSubmit={(data) => updateCredentialsMutation.mutate(data)}
            onTestConnection={() => testConnectionMutation.mutate()}
            isSubmitting={updateCredentialsMutation.isPending}
            isTesting={testConnectionMutation.isPending}
            infoText="Yahoo!ショッピングAPIを利用するには、Yahoo!デベロッパーネットワークでアプリケーションを作成してください。"
          />
        )}

        {isBase && (
          <GenericCredentialsForm
            schema={baseSystemConfigured
              ? z.object({
                  accessToken: z.string().min(1, "Access Tokenは必須です"),
                  refreshToken: z.string().min(1, "Refresh Tokenは必須です"),
                })
              : baseCredentialsSchema
            }
            fields={baseSystemConfigured
              ? [
                  { name: "accessToken", label: "Access Token", placeholder: "xxxxx", type: "password", description: "OAuth認証で取得（システム設定済みの場合は接続ウィザードからOAuth認可推奨）" },
                  { name: "refreshToken", label: "Refresh Token", placeholder: "xxxxx", type: "password" },
                ]
              : [
                  { name: "clientId", label: "Client ID", placeholder: "xxxxx", description: "BASEデベロッパーで取得したClient ID" },
                  { name: "clientSecret", label: "Client Secret", placeholder: "xxxxx", type: "password" },
                  { name: "accessToken", label: "Access Token", placeholder: "xxxxx", type: "password", description: "OAuth認証で取得" },
                  { name: "refreshToken", label: "Refresh Token", placeholder: "xxxxx", type: "password" },
                ]
            }
            existingCredentials={existingCredentials}
            onSubmit={(data) => updateCredentialsMutation.mutate(data)}
            onTestConnection={() => testConnectionMutation.mutate()}
            isSubmitting={updateCredentialsMutation.isPending}
            isTesting={testConnectionMutation.isPending}
            infoText={baseSystemConfigured
              ? "システムにBASE API認証情報が設定済みです。接続ウィザードからOAuth認可で接続するか、手動でトークンを入力できます。"
              : "BASE APIを利用するには、BASE Developersでアプリケーションを作成し、OAuth認証を完了してください。"
            }
          />
        )}

        {isColorMe && (
          <GenericCredentialsForm
            schema={colorMeCredentialsSchema}
            fields={[
              { name: "accessToken", label: "Access Token", placeholder: "xxxxx", type: "password", description: "カラーミーショップAPIのアクセストークン" },
            ]}
            existingCredentials={existingCredentials}
            onSubmit={(data) => updateCredentialsMutation.mutate(data)}
            onTestConnection={() => testConnectionMutation.mutate()}
            isSubmitting={updateCredentialsMutation.isPending}
            isTesting={testConnectionMutation.isPending}
            infoText={colormeSystemConfigured
              ? "システムにカラーミーショップAPI認証情報が設定済みです。接続ウィザードからOAuth認可で接続するか、手動でトークンを入力できます。"
              : "カラーミーショップAPIを利用するには、管理画面からAPIアクセストークンを発行してください。"
            }
          />
        )}

        {isQoo10 && (
          <GenericCredentialsForm
            schema={qoo10CredentialsSchema}
            fields={[
              { name: "apiKey", label: "API Key", placeholder: "xxxxx", type: "password", description: "Qoo10 QSMで発行されたAPIキー" },
              { name: "userInfo", label: "User ID（任意）", placeholder: "your-seller-id", description: "販売者ユーザーID" },
            ]}
            existingCredentials={existingCredentials}
            onSubmit={(data) => updateCredentialsMutation.mutate(data)}
            onTestConnection={() => testConnectionMutation.mutate()}
            isSubmitting={updateCredentialsMutation.isPending}
            isTesting={testConnectionMutation.isPending}
            infoText="Qoo10 APIを利用するには、QSM管理画面からAPIキーを取得してください。"
          />
        )}

        {isEbay && (
          <GenericCredentialsForm
            schema={ebaySystemConfigured
              ? z.object({ refreshToken: z.string().min(1, "Refresh Tokenは必須です") })
              : ebayCredentialsSchema
            }
            fields={ebaySystemConfigured
              ? [
                  { name: "refreshToken", label: "Refresh Token", placeholder: "xxxxx", type: "password", description: "OAuth認証で取得（システム設定済みの場合は接続ウィザードからOAuth認可推奨）" },
                ]
              : [
                  { name: "clientId", label: "Client ID (App ID)", placeholder: "xxxxx", description: "eBay Developer Programで取得" },
                  { name: "clientSecret", label: "Client Secret (Cert ID)", placeholder: "xxxxx", type: "password" },
                  { name: "refreshToken", label: "Refresh Token", placeholder: "xxxxx", type: "password", description: "OAuth認証で取得したRefresh Token" },
                ]
            }
            existingCredentials={existingCredentials}
            onSubmit={(data) => updateCredentialsMutation.mutate(data)}
            onTestConnection={() => testConnectionMutation.mutate()}
            isSubmitting={updateCredentialsMutation.isPending}
            isTesting={testConnectionMutation.isPending}
            infoText={ebaySystemConfigured
              ? "システムにeBay API認証情報が設定済みです。接続ウィザードからOAuth認可で接続するか、手動でRefresh Tokenを入力できます。"
              : "eBay APIを利用するには、eBay Developer Programでアプリケーションを作成し、OAuth認証を完了してください。"
            }
          />
        )}

        {isEtsy && (
          <GenericCredentialsForm
            schema={etsySystemConfigured
              ? z.object({
                  accessToken: z.string().min(1, "Access Tokenは必須です"),
                  shopId: z.string().min(1, "Shop IDは必須です"),
                })
              : etsyCredentialsSchema
            }
            fields={etsySystemConfigured
              ? [
                  { name: "accessToken", label: "Access Token", placeholder: "xxxxx", type: "password", description: "OAuth認証で取得（システム設定済みの場合は接続ウィザードからOAuth認可推奨）" },
                  { name: "shopId", label: "Shop ID", placeholder: "12345678", description: "EtsyショップのID" },
                ]
              : [
                  { name: "apiKey", label: "API Key (Keystring)", placeholder: "xxxxx", description: "Etsy Developer Portalで取得" },
                  { name: "accessToken", label: "Access Token", placeholder: "xxxxx", type: "password", description: "OAuth2認証で取得" },
                  { name: "shopId", label: "Shop ID", placeholder: "12345678", description: "EtsyショップのID" },
                ]
            }
            existingCredentials={existingCredentials}
            onSubmit={(data) => updateCredentialsMutation.mutate(data)}
            onTestConnection={() => testConnectionMutation.mutate()}
            isSubmitting={updateCredentialsMutation.isPending}
            isTesting={testConnectionMutation.isPending}
            infoText={etsySystemConfigured
              ? "システムにEtsy API認証情報が設定済みです。接続ウィザードからOAuth認可で接続するか、手動でトークンを入力できます。"
              : "Etsy Open APIを利用するには、Etsy Developer Portalでアプリケーションを作成してください。"
            }
          />
        )}

        {isMakeShop && (
          <GenericCredentialsForm
            schema={makeShopCredentialsSchema}
            fields={[
              { name: "shopId", label: "Shop ID", placeholder: "your-shop-id", description: "MakeShopの店舗ID" },
              { name: "authToken", label: "認証トークン", placeholder: "xxxxx", type: "password", description: "MakeShop管理画面で発行" },
            ]}
            existingCredentials={existingCredentials}
            onSubmit={(data) => updateCredentialsMutation.mutate(data)}
            onTestConnection={() => testConnectionMutation.mutate()}
            isSubmitting={updateCredentialsMutation.isPending}
            isTesting={testConnectionMutation.isPending}
            infoText="MakeShop APIを利用するには、MakeShop管理画面からAPI認証トークンを取得してください。"
          />
        )}

        {isAuPay && (
          <GenericCredentialsForm
            schema={auPayCredentialsSchema}
            fields={[
              { name: "shopId", label: "Shop ID", placeholder: "your-shop-id", description: "au PAY マーケットの店舗ID" },
              { name: "accessToken", label: "Access Token", placeholder: "xxxxx", type: "password", description: "au PAY マーケット管理画面で取得" },
              { name: "apiKey", label: "API Key（任意）", placeholder: "xxxxx", type: "password" },
            ]}
            existingCredentials={existingCredentials}
            onSubmit={(data) => updateCredentialsMutation.mutate(data)}
            onTestConnection={() => testConnectionMutation.mutate()}
            isSubmitting={updateCredentialsMutation.isPending}
            isTesting={testConnectionMutation.isPending}
            infoText="au PAY マーケット（Wowma）APIを利用するには、出店者管理画面からAPI認証情報を取得してください。"
          />
        )}

        {isMercari && (
          <GenericCredentialsForm
            schema={mercariCredentialsSchema}
            fields={[
              { name: "shopId", label: "Shop ID", placeholder: "your-shop-id", description: "メルカリShopsの店舗ID" },
              { name: "accessToken", label: "Access Token", placeholder: "xxxxx", type: "password", description: "メルカリShops管理画面で取得" },
            ]}
            existingCredentials={existingCredentials}
            onSubmit={(data) => updateCredentialsMutation.mutate(data)}
            onTestConnection={() => testConnectionMutation.mutate()}
            isSubmitting={updateCredentialsMutation.isPending}
            isTesting={testConnectionMutation.isPending}
            infoText="メルカリShops APIを利用するには、メルカリShops管理画面からAPI認証情報を取得してください。"
          />
        )}

        {isStores && (
          <GenericCredentialsForm
            schema={storesCredentialsSchema}
            fields={[
              { name: "storeId", label: "Store ID", placeholder: "your-store-id", description: "STORESの店舗ID" },
              { name: "accessToken", label: "Access Token", placeholder: "xxxxx", type: "password", description: "STORES管理画面で取得" },
            ]}
            existingCredentials={existingCredentials}
            onSubmit={(data) => updateCredentialsMutation.mutate(data)}
            onTestConnection={() => testConnectionMutation.mutate()}
            isSubmitting={updateCredentialsMutation.isPending}
            isTesting={testConnectionMutation.isPending}
            infoText="STORES APIを利用するには、STORES管理画面からAPI認証情報を取得してください。"
          />
        )}

        {isFutureshop && (
          <GenericCredentialsForm
            schema={futureshopCredentialsSchema}
            fields={[
              { name: "shopId", label: "Shop ID", placeholder: "your-shop-id", description: "futureshopの店舗ID" },
              { name: "apiKey", label: "API Key", placeholder: "xxxxx", type: "password", description: "futureshop管理画面で発行されたAPIキー" },
            ]}
            existingCredentials={existingCredentials}
            onSubmit={(data) => updateCredentialsMutation.mutate(data)}
            onTestConnection={() => testConnectionMutation.mutate()}
            isSubmitting={updateCredentialsMutation.isPending}
            isTesting={testConnectionMutation.isPending}
            infoText="futureshop APIを利用するには、futureshop管理画面からAPI認証情報を取得してください。"
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function AmazonCredentialsForm({
  storeId,
  platform,
  existingCredentials,
  onSubmit,
  onTestConnection,
  isSubmitting,
  isTesting,
}: {
  storeId: string;
  platform: "amazon_jp" | "amazon_us";
  existingCredentials: Record<string, string> | null;
  onSubmit: (data: AmazonCredentials) => void;
  onTestConnection: () => void;
  isSubmitting: boolean;
  isTesting: boolean;
}) {
  const form = useForm<AmazonCredentials>({
    resolver: zodResolver(amazonCredentialsSchema),
    defaultValues: {
      clientId: existingCredentials?.clientId || "",
      clientSecret: existingCredentials?.clientSecret || "",
      refreshToken: existingCredentials?.refreshToken || "",
      awsAccessKeyId: existingCredentials?.awsAccessKeyId || "",
      awsSecretAccessKey: existingCredentials?.awsSecretAccessKey || "",
      sellerId: existingCredentials?.sellerId || "",
    },
  });

  const marketplaceName = platform === "amazon_jp" ? "Amazon.co.jp" : "Amazon.com";

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Amazon SP-APIを利用するには、Seller Centralでアプリを登録し、
            IAMユーザーを作成する必要があります。
            <a
              href="https://developer-docs.amazon.com/sp-api/docs/registering-your-application"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 ml-1 text-primary hover:underline"
            >
              詳細を見る
              <ExternalLink className="h-3 w-3" />
            </a>
          </AlertDescription>
        </Alert>

        <Tabs defaultValue="lwa" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="lwa">LWA認証</TabsTrigger>
            <TabsTrigger value="aws">AWS認証</TabsTrigger>
          </TabsList>

          <TabsContent value="lwa" className="space-y-4 mt-4">
            <FormField
              control={form.control}
              name="clientId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>LWA Client ID</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="amzn1.application-oa2-client.xxx"
                      data-testid="input-amazon-client-id"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Seller Centralのアプリ設定から取得
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="clientSecret"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>LWA Client Secret</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      placeholder="xxxxxxxxxx"
                      data-testid="input-amazon-client-secret"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="refreshToken"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>LWA Refresh Token</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      placeholder="Atzr|xxx"
                      data-testid="input-amazon-refresh-token"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    アプリ承認後に発行されるトークン
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="sellerId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Seller ID</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Axxxxxxxxxx"
                      data-testid="input-amazon-seller-id"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    {marketplaceName}のセラーID
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </TabsContent>

          <TabsContent value="aws" className="space-y-4 mt-4">
            <FormField
              control={form.control}
              name="awsAccessKeyId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>AWS Access Key ID</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="AKIAxxxxxxxxxx"
                      data-testid="input-aws-access-key"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    SP-API用IAMユーザーのアクセスキー
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="awsSecretAccessKey"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>AWS Secret Access Key</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      placeholder="xxxxxxxxxx"
                      data-testid="input-aws-secret-key"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </TabsContent>
        </Tabs>

        <DialogFooter className="flex flex-col sm:flex-row gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onTestConnection}
            disabled={isTesting || !form.formState.isValid}
            data-testid="button-test-connection"
          >
            {isTesting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            接続テスト
          </Button>
          <Button type="submit" disabled={isSubmitting} data-testid="button-save-credentials">
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            保存
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}

function ShopifyCredentialsForm({
  storeId,
  existingCredentials,
  onSubmit,
  onTestConnection,
  isSubmitting,
  isTesting,
  systemConfigured,
}: {
  storeId: string;
  existingCredentials: Record<string, string> | null;
  onSubmit: (data: ShopifyCredentials) => void;
  onTestConnection: () => void;
  isSubmitting: boolean;
  isTesting: boolean;
  systemConfigured?: boolean;
}) {
  const form = useForm<ShopifyCredentials>({
    resolver: zodResolver(shopifyCredentialsSchema),
    defaultValues: {
      shopDomain: existingCredentials?.shopDomain || "",
      accessToken: existingCredentials?.accessToken || "",
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {systemConfigured
              ? "システムにShopify API認証情報が設定済みです。接続ウィザードからOAuth認可で接続するか、手動でトークンを入力できます。"
              : <>Shopify Admin APIを利用するには、Shopify管理画面でカスタムアプリを作成し、Admin API Access Tokenを取得してください。
            <a
              href="https://help.shopify.com/en/manual/apps/app-types/custom-apps"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 ml-1 text-primary hover:underline"
            >
              詳細を見る
              <ExternalLink className="h-3 w-3" />
            </a></>}
          </AlertDescription>
        </Alert>

        <FormField
          control={form.control}
          name="shopDomain"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Shop Domain</FormLabel>
              <FormControl>
                <Input
                  placeholder="your-store.myshopify.com"
                  data-testid="input-shopify-domain"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Shopifyストアのドメイン（例: your-store.myshopify.com）
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="accessToken"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Admin API Access Token</FormLabel>
              <FormControl>
                <Input
                  type="password"
                  placeholder="shpat_xxxxx"
                  data-testid="input-shopify-token"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                カスタムアプリのAdmin API Access Token
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <DialogFooter className="flex flex-col sm:flex-row gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onTestConnection}
            disabled={isTesting || !form.formState.isValid}
            data-testid="button-test-connection"
          >
            {isTesting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            接続テスト
          </Button>
          <Button type="submit" disabled={isSubmitting} data-testid="button-save-credentials">
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            保存
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}

function WixCredentialsForm({
  storeId,
  existingCredentials,
  onSubmit,
  onTestConnection,
  isSubmitting,
  isTesting,
}: {
  storeId: string;
  existingCredentials: Record<string, string> | null;
  onSubmit: (data: WixCredentials) => void;
  onTestConnection: () => void;
  isSubmitting: boolean;
  isTesting: boolean;
}) {
  const form = useForm<WixCredentials>({
    resolver: zodResolver(wixCredentialsSchema),
    defaultValues: {
      siteId: existingCredentials?.siteId || "",
      accessToken: existingCredentials?.accessToken || "",
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            WIX eCommerce APIを利用するには、WIX開発者センターでアプリを作成し、
            OAuth認証を通じてAccess Tokenを取得してください。
            <a
              href="https://dev.wix.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 ml-1 text-primary hover:underline"
            >
              詳細を見る
              <ExternalLink className="h-3 w-3" />
            </a>
          </AlertDescription>
        </Alert>

        <FormField
          control={form.control}
          name="siteId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Site ID</FormLabel>
              <FormControl>
                <Input
                  placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                  data-testid="input-wix-site-id"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                WIXサイトのID（ダッシュボードのURLから確認できます）
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="accessToken"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Access Token</FormLabel>
              <FormControl>
                <Input
                  type="password"
                  placeholder="xxxxx"
                  data-testid="input-wix-token"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                OAuth認証で取得したAccess Token
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <DialogFooter className="flex flex-col sm:flex-row gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onTestConnection}
            disabled={isTesting || !form.formState.isValid}
            data-testid="button-test-connection-wix"
          >
            {isTesting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            接続テスト
          </Button>
          <Button type="submit" disabled={isSubmitting} data-testid="button-save-credentials-wix">
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            保存
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}

interface CredentialFieldConfig {
  name: string;
  label: string;
  placeholder: string;
  description?: string;
  type?: "text" | "password";
}

function GenericCredentialsForm({
  schema,
  fields,
  existingCredentials,
  onSubmit,
  onTestConnection,
  isSubmitting,
  isTesting,
  infoText,
}: {
  schema: z.ZodObject<any>;
  fields: CredentialFieldConfig[];
  existingCredentials: Record<string, string> | null;
  onSubmit: (data: Record<string, string>) => void;
  onTestConnection: () => void;
  isSubmitting: boolean;
  isTesting: boolean;
  infoText?: string;
}) {
  const defaults: Record<string, string> = {};
  for (const f of fields) {
    defaults[f.name] = existingCredentials?.[f.name] || "";
  }

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: defaults,
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {infoText && (
          <Alert>
            <Key className="h-4 w-4" />
            <AlertDescription>{infoText}</AlertDescription>
          </Alert>
        )}

        {fields.map((fieldConfig) => (
          <FormField
            key={fieldConfig.name}
            control={form.control}
            name={fieldConfig.name}
            render={({ field }) => (
              <FormItem>
                <FormLabel>{fieldConfig.label}</FormLabel>
                <FormControl>
                  <Input
                    type={fieldConfig.type || "text"}
                    placeholder={fieldConfig.placeholder}
                    data-testid={`input-${fieldConfig.name}`}
                    {...field}
                  />
                </FormControl>
                {fieldConfig.description && (
                  <FormDescription>{fieldConfig.description}</FormDescription>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
        ))}

        <DialogFooter className="flex flex-col sm:flex-row gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onTestConnection}
            disabled={isTesting}
            data-testid="button-test-connection"
          >
            {isTesting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            接続テスト
          </Button>
          <Button type="submit" disabled={isSubmitting} data-testid="button-save-credentials">
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            保存
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}

function SetupStep({ step, title, children }: { step: number; title: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-medium">
        {step}
      </div>
      <div className="space-y-1">
        <p className="font-medium text-sm">{title}</p>
        <div className="text-sm text-muted-foreground">{children}</div>
      </div>
    </div>
  );
}

function AmazonSetupGuide({ platform }: { platform: "amazon_jp" | "amazon_us" }) {
  const sellerCentralUrl = platform === "amazon_jp" 
    ? "https://sellercentral.amazon.co.jp" 
    : "https://sellercentral.amazon.com";
  const marketplaceName = platform === "amazon_jp" ? "Amazon.co.jp" : "Amazon.com";

  return (
    <Card className="bg-muted/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <HelpCircle className="h-4 w-4" />
          {marketplaceName} SP-API セットアップガイド
        </CardTitle>
        <CardDescription>
          API認証情報を取得するための手順です。約30分〜1時間かかります。
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Accordion type="single" collapsible className="w-full">
          <AccordionItem value="step1">
            <AccordionTrigger className="text-sm">
              <span className="flex items-center gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs">1</span>
                Seller ID を確認する
              </span>
            </AccordionTrigger>
            <AccordionContent className="text-sm space-y-2 pl-7">
              <p>Seller Centralにログインして確認します。</p>
              <ol className="list-decimal pl-4 space-y-1">
                <li>
                  <a href={sellerCentralUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
                    Seller Central <ExternalLink className="h-3 w-3" />
                  </a>
                  にログイン
                </li>
                <li>右上のアカウント名をクリック</li>
                <li>「出品用アカウント情報」を選択</li>
                <li>「出品者トークン」がSeller ID（例: A1BC2DEF3GH）</li>
              </ol>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="step2">
            <AccordionTrigger className="text-sm">
              <span className="flex items-center gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs">2</span>
                開発者として登録する
              </span>
            </AccordionTrigger>
            <AccordionContent className="text-sm space-y-2 pl-7">
              <p>SP-APIを使用するには開発者登録が必要です。</p>
              <ol className="list-decimal pl-4 space-y-1">
                <li>Seller Centralで「アプリとサービス」→「アプリ開発」</li>
                <li>「開発者として登録」をクリック</li>
                <li>「Private developer（自社開発者）」を選択</li>
                <li>必要な情報を入力して申請</li>
              </ol>
              <Alert className="mt-2">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-xs">
                  審査には5〜10営業日かかる場合があります
                </AlertDescription>
              </Alert>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="step3">
            <AccordionTrigger className="text-sm">
              <span className="flex items-center gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs">3</span>
                アプリを登録してClient ID/Secretを取得
              </span>
            </AccordionTrigger>
            <AccordionContent className="text-sm space-y-2 pl-7">
              <p>開発者登録が完了したらアプリを作成します。</p>
              <ol className="list-decimal pl-4 space-y-1">
                <li>「アプリ開発」→「アプリを追加」</li>
                <li>アプリ名と説明を入力</li>
                <li>APIタイプで「SP API」を選択</li>
                <li>IAMロールARN（次のステップで作成）を入力</li>
                <li>作成後、「LWA認証情報を表示」でClient IDとClient Secretを確認</li>
              </ol>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="step4">
            <AccordionTrigger className="text-sm">
              <span className="flex items-center gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs">4</span>
                AWS IAMユーザーを作成
              </span>
            </AccordionTrigger>
            <AccordionContent className="text-sm space-y-2 pl-7">
              <p>AWSコンソールでIAMユーザーを作成します。</p>
              <ol className="list-decimal pl-4 space-y-1">
                <li>
                  <a href="https://console.aws.amazon.com/iam" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
                    AWS IAMコンソール <ExternalLink className="h-3 w-3" />
                  </a>
                  にアクセス
                </li>
                <li>「ユーザー」→「ユーザーを作成」</li>
                <li>「アクセスキー - プログラムによるアクセス」を選択</li>
                <li>ポリシーで「execute-api:Invoke」権限を付与</li>
                <li>Access Key IDとSecret Access Keyを保存</li>
              </ol>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="step5">
            <AccordionTrigger className="text-sm">
              <span className="flex items-center gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs">5</span>
                Refresh Tokenを取得
              </span>
            </AccordionTrigger>
            <AccordionContent className="text-sm space-y-2 pl-7">
              <p>アプリを承認してRefresh Tokenを取得します。</p>
              <ol className="list-decimal pl-4 space-y-1">
                <li>Seller Centralの「アプリ開発」でアプリを選択</li>
                <li>「アプリを承認」をクリック</li>
                <li>権限を確認して「承認」</li>
                <li>表示されるRefresh Tokenをコピー（一度しか表示されません）</li>
              </ol>
              <Alert className="mt-2">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-xs">
                  Refresh Tokenは必ず安全に保存してください
                </AlertDescription>
              </Alert>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  );
}

function ShopifySetupGuide() {
  return (
    <Card className="bg-muted/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <HelpCircle className="h-4 w-4" />
          Shopify Admin API セットアップガイド
        </CardTitle>
        <CardDescription>
          カスタムアプリを作成してAPI認証情報を取得します。約10分で完了します。
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <SetupStep step={1} title="カスタムアプリ開発を有効化">
          <ol className="list-decimal pl-4 space-y-1">
            <li>Shopify管理画面で「設定」→「アプリと販売チャネル」</li>
            <li>「アプリを開発」をクリック</li>
            <li>「カスタムアプリ開発を許可する」を選択</li>
          </ol>
        </SetupStep>

        <SetupStep step={2} title="カスタムアプリを作成">
          <ol className="list-decimal pl-4 space-y-1">
            <li>「アプリを作成」をクリック</li>
            <li>アプリ名を入力（例: 受注管理連携）</li>
            <li>「Admin APIスコープを設定する」をクリック</li>
            <li>以下のスコープを選択:
              <ul className="list-disc pl-4 mt-1">
                <li>read_orders（注文の読み取り）</li>
                <li>write_orders（注文の書き込み）</li>
                <li>read_fulfillments（配送の読み取り）</li>
                <li>write_fulfillments（配送の書き込み）</li>
              </ul>
            </li>
          </ol>
        </SetupStep>

        <SetupStep step={3} title="Access Tokenを取得">
          <ol className="list-decimal pl-4 space-y-1">
            <li>「アプリをインストール」をクリック</li>
            <li>「Admin API Access Token」を「表示」してコピー</li>
            <li>Shop Domain（your-store.myshopify.com）を確認</li>
          </ol>
          <Alert className="mt-2">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs">
              Access Tokenは一度しか表示されません。安全に保存してください。
            </AlertDescription>
          </Alert>
        </SetupStep>
      </CardContent>
    </Card>
  );
}

function WixSetupGuide() {
  return (
    <Card className="bg-muted/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <HelpCircle className="h-4 w-4" />
          WIX eCommerce API セットアップガイド
        </CardTitle>
        <CardDescription>
          WIX開発者センターでアプリを作成し、認証情報を取得します。約15分で完了します。
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <SetupStep step={1} title="Site IDを確認">
          <ol className="list-decimal pl-4 space-y-1">
            <li>WIXダッシュボードにログイン</li>
            <li>サイトを選択</li>
            <li>URLを確認: wix.com/dashboard/[Site ID]/...</li>
            <li>Site IDをコピー（UUID形式）</li>
          </ol>
        </SetupStep>

        <SetupStep step={2} title="開発者アプリを作成">
          <ol className="list-decimal pl-4 space-y-1">
            <li>
              <a href="https://dev.wix.com/apps" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
                WIX開発者センター <ExternalLink className="h-3 w-3" />
              </a>
              にアクセス
            </li>
            <li>「Create New App」をクリック</li>
            <li>アプリ名を入力して作成</li>
            <li>「OAuth」タブで「App ID」と「App Secret Key」を確認</li>
          </ol>
        </SetupStep>

        <SetupStep step={3} title="Access Tokenを取得">
          <ol className="list-decimal pl-4 space-y-1">
            <li>「Permissions」で必要な権限を追加:
              <ul className="list-disc pl-4 mt-1">
                <li>Wix Stores - Read Orders</li>
                <li>Wix Stores - Manage Orders</li>
                <li>Wix eCommerce - Read Fulfillments</li>
              </ul>
            </li>
            <li>アプリをサイトにインストール</li>
            <li>OAuth認証フローを完了</li>
            <li>取得したAccess Tokenを保存</li>
          </ol>
          <Alert className="mt-2">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs">
              詳細な手順は
              <a href="https://dev.wix.com/docs/rest/getting-started/authentication" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline mx-1">
                WIX認証ドキュメント
              </a>
              をご確認ください。
            </AlertDescription>
          </Alert>
        </SetupStep>
      </CardContent>
    </Card>
  );
}
