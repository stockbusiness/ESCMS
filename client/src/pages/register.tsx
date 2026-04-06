import { Link, useLocation, useSearch } from "wouter";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { ThemeToggle } from "@/components/theme-toggle";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  ArrowLeft,
  Building2,
  User,
  Mail,
  Phone,
  Lock,
  Globe,
  Plus,
  Trash2,
  CheckCircle,
  ShoppingBag,
} from "lucide-react";

const EC_PLATFORMS = [
  "Amazon JP",
  "Amazon US",
  "Shopify",
  "楽天市場",
  "Yahoo!ショッピング",
  "BASE",
  "カラーミーショップ",
  "Qoo10",
  "eBay",
  "Etsy",
  "MakeShop",
  "WIX",
  "au PAY マーケット",
  "メルカリShops",
  "STORES",
  "futureshop",
];

const MONTHLY_REVENUES = [
  { value: "under_1m", label: "〜100万円" },
  { value: "1m_5m", label: "100万〜500万円" },
  { value: "5m_10m", label: "500万〜1,000万円" },
  { value: "10m_50m", label: "1,000万〜5,000万円" },
  { value: "50m_100m", label: "5,000万〜1億円" },
  { value: "over_100m", label: "1億円以上" },
];

const registerFormSchema = z.object({
  businessType: z.enum(["corporation", "individual"], {
    required_error: "事業形態を選択してください",
  }),
  companyName: z.string().min(1, "会社名・屋号を入力してください"),
  lastName: z.string().min(1, "姓を入力してください"),
  firstName: z.string().min(1, "名を入力してください"),
  email: z.string().email("有効なメールアドレスを入力してください"),
  password: z.string().min(8, "パスワードは8文字以上で入力してください"),
  passwordConfirm: z.string().min(1, "パスワード（確認）を入力してください"),
  phone: z.string().min(1, "電話番号を入力してください"),
  platforms: z.array(z.string()).min(1, "ECプラットフォームを1つ以上選択してください"),
  storeUrls: z
    .array(z.object({ value: z.string().url("有効なURLを入力してください") }))
    .min(1, "店舗URLを1件以上入力してください"),
  monthlyRevenue: z.string().min(1, "月商規模を選択してください"),
  isEcOperator: z.boolean().refine((v) => v === true, {
    message: "ECサイトを運営している事業者であることを確認してください",
  }),
  agreeToTerms: z.boolean().refine((v) => v === true, {
    message: "利用規約・プライバシーポリシーへの同意が必要です",
  }),
}).refine((data) => data.password === data.passwordConfirm, {
  message: "パスワードが一致しません",
  path: ["passwordConfirm"],
});

type RegisterFormValues = z.infer<typeof registerFormSchema>;

export default function RegisterPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const ref = params.get("ref") || undefined;

  useEffect(() => {
    if (!ref) return;
    fetch("/api/public/commitrev-track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: ref, landing_url: window.location.href }),
    }).catch(() => {});
  }, [ref]);

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      businessType: undefined,
      companyName: "",
      lastName: "",
      firstName: "",
      email: "",
      password: "",
      passwordConfirm: "",
      phone: "",
      platforms: [],
      storeUrls: [{ value: "" }],
      monthlyRevenue: "",
      isEcOperator: false,
      agreeToTerms: false,
    },
  });

  const { fields: storeUrlFields, append: appendStoreUrl, remove: removeStoreUrl } = useFieldArray({
    control: form.control,
    name: "storeUrls",
  });

  const registerMutation = useMutation({
    mutationFn: async (data: RegisterFormValues) => {
      const res = await apiRequest("POST", "/api/public/register", {
        businessType: data.businessType,
        companyName: data.companyName,
        lastName: data.lastName,
        firstName: data.firstName,
        email: data.email,
        password: data.password,
        phone: data.phone,
        platforms: data.platforms,
        storeUrls: data.storeUrls.map((u) => u.value),
        monthlyRevenue: data.monthlyRevenue,
        isEcOperator: data.isEcOperator,
        agreeToTerms: data.agreeToTerms,
        ref,
      });
      return res.json();
    },
    onSuccess: (userData) => {
      queryClient.setQueryData(["/api/auth/user"], userData);
      const dest = userData.emailSendFailed
        ? "/verify-email-sent?smtp=error"
        : "/verify-email-sent";
      setLocation(dest);
    },
    onError: (error: Error) => {
      toast({
        title: "登録に失敗しました",
        description: error.message || "しばらく経ってからお試しください",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: RegisterFormValues) => {
    registerMutation.mutate(data);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon" data-testid="button-back-home">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <img src="/escms-logo.png" alt="ESCMS" className="h-7 w-auto" />
              <span className="text-lg font-bold">ESCMS</span>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 py-12">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto">
            <div className="mb-8 text-center">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 text-sm font-medium mb-4">
                <CheckCircle className="h-4 w-4" />
                EC事業者限定・完全無料
              </div>
              <h1 className="text-3xl font-bold mb-2" data-testid="text-page-title">無料アカウント登録</h1>
              <p className="text-muted-foreground">
                登録直後から9機能がすぐ使えます。クレジットカード不要。
              </p>
            </div>

            <Card data-testid="card-register-form">
              <CardHeader>
                <CardTitle>事業者情報の入力</CardTitle>
                <CardDescription>
                  ECサイトを運営されている事業者の方のみご登録いただけます。
                  すべての項目が必須です。
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">

                    <FormField
                      control={form.control}
                      name="businessType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            事業形態 <span className="text-destructive">*</span>
                          </FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-business-type">
                                <SelectValue placeholder="選択してください" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="corporation">法人</SelectItem>
                              <SelectItem value="individual">個人事業主</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="companyName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            <Building2 className="h-4 w-4 inline mr-1.5" />
                            会社名・屋号 <span className="text-destructive">*</span>
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="株式会社サンプル / サンプル商店"
                              data-testid="input-company-name"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="lastName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              <User className="h-4 w-4 inline mr-1.5" />
                              姓 <span className="text-destructive">*</span>
                            </FormLabel>
                            <FormControl>
                              <Input placeholder="山田" data-testid="input-last-name" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="firstName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              名 <span className="text-destructive">*</span>
                            </FormLabel>
                            <FormControl>
                              <Input placeholder="太郎" data-testid="input-first-name" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            <Mail className="h-4 w-4 inline mr-1.5" />
                            メールアドレス <span className="text-destructive">*</span>
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              placeholder="info@example.com"
                              data-testid="input-email"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              <Lock className="h-4 w-4 inline mr-1.5" />
                              パスワード <span className="text-destructive">*</span>
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="password"
                                placeholder="8文字以上"
                                data-testid="input-password"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="passwordConfirm"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              パスワード（確認） <span className="text-destructive">*</span>
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="password"
                                placeholder="もう一度入力"
                                data-testid="input-password-confirm"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            <Phone className="h-4 w-4 inline mr-1.5" />
                            電話番号 <span className="text-destructive">*</span>
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder="03-1234-5678"
                              data-testid="input-phone"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="platforms"
                      render={() => (
                        <FormItem>
                          <FormLabel>
                            <ShoppingBag className="h-4 w-4 inline mr-1.5" />
                            運営中のECプラットフォーム <span className="text-destructive">*</span>
                          </FormLabel>
                          <p className="text-xs text-muted-foreground">1つ以上選択してください</p>
                          <div className="grid grid-cols-2 gap-2 mt-2">
                            {EC_PLATFORMS.map((platform) => (
                              <FormField
                                key={platform}
                                control={form.control}
                                name="platforms"
                                render={({ field }) => (
                                  <FormItem className="flex items-center space-x-2 space-y-0">
                                    <FormControl>
                                      <Checkbox
                                        data-testid={`checkbox-platform-${platform.replace(/[^a-zA-Z0-9]/g, "-")}`}
                                        checked={field.value?.includes(platform)}
                                        onCheckedChange={(checked) => {
                                          const current = field.value || [];
                                          if (checked) {
                                            field.onChange([...current, platform]);
                                          } else {
                                            field.onChange(current.filter((v) => v !== platform));
                                          }
                                        }}
                                      />
                                    </FormControl>
                                    <span className="text-sm">{platform}</span>
                                  </FormItem>
                                )}
                              />
                            ))}
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="storeUrls"
                      render={() => (
                        <FormItem>
                          <div className="flex items-center justify-between">
                            <FormLabel>
                              <Globe className="h-4 w-4 inline mr-1.5" />
                              店舗URL <span className="text-destructive">*</span>
                              <span className="text-xs text-muted-foreground ml-2">（1件以上）</span>
                            </FormLabel>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => appendStoreUrl({ value: "" })}
                              data-testid="button-add-store-url"
                            >
                              <Plus className="h-3.5 w-3.5 mr-1" />
                              追加
                            </Button>
                          </div>
                          <div className="space-y-2 mt-2">
                            {storeUrlFields.map((field, idx) => (
                              <FormField
                                key={field.id}
                                control={form.control}
                                name={`storeUrls.${idx}.value`}
                                render={({ field: inputField }) => (
                                  <FormItem>
                                    <div className="flex gap-2">
                                      <FormControl>
                                        <Input
                                          placeholder="https://example.myshopify.com"
                                          data-testid={`input-store-url-${idx}`}
                                          {...inputField}
                                        />
                                      </FormControl>
                                      {storeUrlFields.length > 1 && (
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          onClick={() => removeStoreUrl(idx)}
                                          data-testid={`button-remove-store-url-${idx}`}
                                        >
                                          <Trash2 className="h-4 w-4 text-destructive" />
                                        </Button>
                                      )}
                                    </div>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            ))}
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="monthlyRevenue"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            月商規模（概算） <span className="text-destructive">*</span>
                          </FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-monthly-revenue">
                                <SelectValue placeholder="選択してください" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {MONTHLY_REVENUES.map((rev) => (
                                <SelectItem key={rev.value} value={rev.value}>
                                  {rev.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="space-y-3 pt-2 border-t">
                      <FormField
                        control={form.control}
                        name="isEcOperator"
                        render={({ field }) => (
                          <FormItem className="flex items-start space-x-3 space-y-0">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                data-testid="checkbox-ec-operator"
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel className="font-normal cursor-pointer">
                                私はECサイトを運営している事業者です <span className="text-destructive">*</span>
                              </FormLabel>
                              <p className="text-xs text-muted-foreground">
                                ESCMSはEC事業者専用のシステムです。ECサイトを運営されていない方はご利用いただけません。
                              </p>
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="agreeToTerms"
                        render={({ field }) => (
                          <FormItem className="flex items-start space-x-3 space-y-0">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                data-testid="checkbox-agree-terms"
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel className="font-normal cursor-pointer">
                                <Link href="/terms" className="text-primary underline" target="_blank">利用規約</Link>
                                {" "}および{" "}
                                <Link href="/privacy" className="text-primary underline" target="_blank">プライバシーポリシー</Link>
                                に同意します <span className="text-destructive">*</span>
                              </FormLabel>
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <Button
                      type="submit"
                      className="w-full"
                      size="lg"
                      disabled={registerMutation.isPending}
                      data-testid="button-submit-register"
                    >
                      {registerMutation.isPending ? "登録中..." : "無料アカウントを作成する"}
                    </Button>

                    <p className="text-center text-sm text-muted-foreground">
                      すでにアカウントをお持ちの方は{" "}
                      <Link href="/auth" className="text-primary underline" data-testid="link-to-login">
                        ログイン
                      </Link>
                    </p>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <footer className="border-t py-6">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          &copy; 2026 ESCMS. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
