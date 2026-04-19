import { useSeoMeta } from "@/hooks/use-seo-meta";
import { useState } from "react";
import { Link, useSearch } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { apiRequest } from "@/lib/queryClient";
import {
  ArrowLeft,
  Send,
  CheckCircle,
  Calendar,
  Building2,
  User,
  Mail,
  Phone,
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

const MONTHLY_VOLUMES = [
  { value: "under_100", label: "〜100件" },
  { value: "100_500", label: "100〜500件" },
  { value: "500_1000", label: "500〜1,000件" },
  { value: "1000_5000", label: "1,000〜5,000件" },
  { value: "over_5000", label: "5,000件〜" },
];

const applyFormSchema = z.object({
  companyName: z.string().min(1, "会社名を入力してください"),
  contactName: z.string().min(1, "担当者名を入力してください"),
  email: z.string().email("有効なメールアドレスを入力してください"),
  phone: z.string().optional(),
  platforms: z.array(z.string()).optional(),
  monthlyOrderVolume: z.string().optional(),
  message: z.string().optional(),
});

type ApplyFormValues = z.infer<typeof applyFormSchema>;

const MEETING_BOOKING_URL = import.meta.env.VITE_MEETING_BOOKING_URL;

export default function ApplyPage() {
  useSeoMeta({
    title: "無料トライアル申し込み・個別相談 | ESCMS",
    description: "ESCMSの無料トライアル申し込みまたは個別相談のお申し込みフォーム。Amazon・楽天・Shopifyなど16ECプラットフォームの受注一元管理を無料でお試しいただけます。",
    canonical: "https://escms.work/apply",
    ogType: "website",
    keywords: "ESCMS,無料トライアル,申し込み,個別相談,EC管理システム,受注管理",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: "ESCMS 無料トライアル申し込み",
        url: "https://escms.work/apply",
        description: "ESCMSの無料トライアル申し込みページ。16ECプラットフォームの受注一元管理SaaSをクレジットカード不要で今すぐ始められます。",
        breadcrumb: {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "ホーム", item: "https://escms.work" },
            { "@type": "ListItem", position: 2, name: "申し込み", item: "https://escms.work/apply" },
          ],
        },
      },
      {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: "ESCMS",
        applicationCategory: "BusinessApplication",
        offers: {
          "@type": "Offer",
          name: "Freeプラン",
          price: "0",
          priceCurrency: "JPY",
          description: "クレジットカード不要。Amazon・楽天・Shopifyなど16ECプラットフォームの受注管理が永久無料。",
        },
      },
    ],
  });

  const [isSubmitted, setIsSubmitted] = useState(false);
  const { toast } = useToast();
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const isConsultation = params.get("type") === "consultation";

  const form = useForm<ApplyFormValues>({
    resolver: zodResolver(applyFormSchema),
    defaultValues: {
      companyName: "",
      contactName: "",
      email: "",
      phone: "",
      platforms: [],
      monthlyOrderVolume: "",
      message: "",
    },
  });

  const submitMutation = useMutation({
    mutationFn: async (data: ApplyFormValues) => {
      const res = await apiRequest("POST", "/api/applications", {
        ...data,
        inquiryType: isConsultation ? "consultation" : "application",
      });
      return res.json();
    },
    onSuccess: () => {
      setIsSubmitted(true);
    },
    onError: () => {
      toast({
        title: "送信に失敗しました",
        description: "しばらく経ってからもう一度お試しください。",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ApplyFormValues) => {
    submitMutation.mutate(data);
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
            {isSubmitted ? (
              <Card data-testid="card-submit-success">
                <CardContent className="p-8 text-center">
                  <CheckCircle className="h-16 w-16 text-green-600 mx-auto mb-6" />
                  <h2 className="text-2xl font-bold mb-3" data-testid="text-success-title">
                    {isConsultation ? "ご相談ありがとうございます" : "お申し込みありがとうございます"}
                  </h2>
                  <p className="text-muted-foreground mb-6 leading-relaxed">
                    内容を確認の上、担当者よりご連絡いたします。<br />
                    {isConsultation
                      ? "貴社のEC運用の課題についてお伺いし、最適なご提案をいたします。"
                      : <>面談にて貴社のEC運用についてお伺いし、<br />ESCMSの最適な活用方法をご提案いたします。</>
                    }
                  </p>

                  {MEETING_BOOKING_URL ? (
                    <div className="space-y-4">
                      <div className="p-4 rounded-lg bg-muted/50 border">
                        <p className="text-sm font-medium mb-3">
                          面談のご予約はこちらからも可能です
                        </p>
                        <a
                          href={MEETING_BOOKING_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button className="gap-2" data-testid="button-book-meeting">
                            <Calendar className="h-4 w-4" />
                            面談を予約する
                          </Button>
                        </a>
                      </div>
                      <Link href="/">
                        <Button variant="outline" data-testid="button-back-to-top">
                          トップページに戻る
                        </Button>
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="p-4 rounded-lg bg-muted/50 border">
                        <p className="text-sm text-muted-foreground">
                          担当よりメールまたはお電話にてご連絡いたします。<br />
                          通常1〜2営業日以内にご連絡差し上げます。
                        </p>
                      </div>
                      <Link href="/">
                        <Button variant="outline" data-testid="button-back-to-top">
                          トップページに戻る
                        </Button>
                      </Link>
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              <Card data-testid="card-apply-form">
                <CardHeader>
                  <CardTitle className="text-2xl" data-testid="text-form-title">
                    {isConsultation ? "導入相談" : "無料お申し込み"}
                  </CardTitle>
                  <CardDescription>
                    {isConsultation
                      ? "EC運営のお悩みやESCMSの活用方法についてご相談ください。担当者よりご連絡いたします。"
                      : "ESCMSの無料利用をご希望の方は、以下のフォームにご記入ください。面談にてEC運用の課題をお伺いし、最適なご提案をいたします。"}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                      <FormField
                        control={form.control}
                        name="companyName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              <Building2 className="h-4 w-4 inline mr-1.5" />
                              会社名 <span className="text-destructive">*</span>
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder="株式会社サンプル"
                                data-testid="input-company-name"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="contactName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              <User className="h-4 w-4 inline mr-1.5" />
                              担当者名 <span className="text-destructive">*</span>
                            </FormLabel>
                            <FormControl>
                              <Input
                                placeholder="山田 太郎"
                                data-testid="input-contact-name"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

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

                      <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>
                              <Phone className="h-4 w-4 inline mr-1.5" />
                              電話番号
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
                            <FormLabel>利用中のECプラットフォーム</FormLabel>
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
                        name="monthlyOrderVolume"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>月間注文件数</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-monthly-volume">
                                  <SelectValue placeholder="選択してください" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {MONTHLY_VOLUMES.map((vol) => (
                                  <SelectItem key={vol.value} value={vol.value}>
                                    {vol.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="message"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>現在の課題・ご要望</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="現在のEC運用で困っていること、ESCMSに期待することなどをご記入ください"
                                rows={4}
                                data-testid="textarea-message"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <Button
                        type="submit"
                        className="w-full gap-2"
                        disabled={submitMutation.isPending}
                        data-testid="button-submit-apply"
                      >
                        {submitMutation.isPending ? (
                          "送信中..."
                        ) : (
                          <>
                            <Send className="h-4 w-4" />
                            {isConsultation ? "相談する" : "無料で申し込む"}
                          </>
                        )}
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            )}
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
