import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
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
import { Loader2, AlertCircle, Key, ExternalLink } from "lucide-react";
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

type AmazonCredentials = z.infer<typeof amazonCredentialsSchema>;
type ShopifyCredentials = z.infer<typeof shopifyCredentialsSchema>;
type WixCredentials = z.infer<typeof wixCredentialsSchema>;

export function StoreSettingsDialog({ store, open, onOpenChange }: StoreSettingsDialogProps) {
  const { toast } = useToast();
  const isAmazon = store.platform === "amazon_jp" || store.platform === "amazon_us";
  const isShopify = store.platform === "shopify";
  const isWix = store.platform === "wix";

  const existingCredentials = store.connection?.additionalData as Record<string, string> | null;

  const updateCredentialsMutation = useMutation({
    mutationFn: async (credentials: AmazonCredentials | ShopifyCredentials | WixCredentials) => {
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
          <DialogTitle>店舗設定: {store.name}</DialogTitle>
          <DialogDescription>
            {isAmazon && "Amazon SP-APIの認証情報を設定してください"}
            {isShopify && "Shopify Admin APIの認証情報を設定してください"}
            {isWix && "WIX eCommerce APIの認証情報を設定してください"}
          </DialogDescription>
        </DialogHeader>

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
}: {
  storeId: string;
  existingCredentials: Record<string, string> | null;
  onSubmit: (data: ShopifyCredentials) => void;
  onTestConnection: () => void;
  isSubmitting: boolean;
  isTesting: boolean;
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
            Shopify Admin APIを利用するには、Shopify管理画面でカスタムアプリを作成し、
            Admin API Access Tokenを取得してください。
            <a
              href="https://help.shopify.com/en/manual/apps/app-types/custom-apps"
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
