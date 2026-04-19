import { useSeoMeta } from "@/hooks/use-seo-meta";
import { useState } from "react";
import { Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ThemeToggle } from "@/components/theme-toggle";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import {
  ShoppingBag,
  ArrowLeft,
  Building2,
  MapPin,
  User,
  Briefcase,
  Send,
  CheckCircle,
} from "lucide-react";

const contactFormSchema = z.object({
  type: z.enum(["inquiry", "document_request"]),
  companyName: z.string().min(1, "会社名を入力してください"),
  contactName: z.string().min(1, "担当者名を入力してください"),
  email: z.string().email("有効なメールアドレスを入力してください"),
  phone: z.string().optional(),
  message: z.string().optional(),
});

type ContactFormValues = z.infer<typeof contactFormSchema>;

export default function Company() {
  useSeoMeta({
    title: "会社概要・お問い合わせ | ESCMS",
    description: "ESCMSを運営する株式会社LEADMARKの会社概要とお問い合わせフォーム。EC一元管理SaaSの導入相談・資料請求はこちらから。",
    canonical: "https://escms.work/company",
    ogType: "website",
    keywords: "ESCMS,株式会社LEADMARK,会社概要,お問い合わせ,EC管理システム,Lumiq Brain",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Organization",
        name: "株式会社LEADMARK",
        url: "https://escms.work",
        description: "ESCMS（16ECプラットフォーム対応の受注一元管理SaaS）の販売・運営会社。SaaSプロダクトの販売・運営・営業支援を事業とする。",
        address: {
          "@type": "PostalAddress",
          addressCountry: "JP",
          addressRegion: "大阪府",
          addressLocality: "大阪市中央区",
          streetAddress: "南本町2丁目3番12号 EDGE本町 THE HUB 大阪本町3F",
        },
        founder: { "@type": "Person", name: "眞先健太郎", jobTitle: "代表取締役" },
        knowsAbout: ["EC一元管理", "受注管理システム", "マルチチャネルEC", "SaaS"],
        sameAs: ["https://escms.work"],
      },
      {
        "@context": "https://schema.org",
        "@type": "ContactPage",
        name: "ESCMSお問い合わせ・資料請求",
        url: "https://escms.work/company",
        description: "ESCMSへの導入相談・資料請求・お問い合わせフォーム。担当者が対応いたします。",
        breadcrumb: {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "ホーム", item: "https://escms.work" },
            { "@type": "ListItem", position: 2, name: "会社概要・お問い合わせ", item: "https://escms.work/company" },
          ],
        },
      },
    ],
  });

  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      type: "inquiry",
      companyName: "",
      contactName: "",
      email: "",
      phone: "",
      message: "",
    },
  });

  const submitMutation = useMutation({
    mutationFn: async (data: ContactFormValues) => {
      const res = await apiRequest("POST", "/api/inquiries", data);
      return res.json();
    },
    onSuccess: () => setSubmitted(true),
    onError: () => {
      toast({
        title: "送信に失敗しました",
        description: "しばらく経ってからもう一度お試しください。",
        variant: "destructive",
      });
    },
  });

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* ヘッダー */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer">
              <ShoppingBag className="h-7 w-7 text-primary" />
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-bold">ESCMS</span>
                <span className="text-xs text-muted-foreground font-medium">by Lumiq Brain</span>
              </div>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link href="/auth">
              <Button size="sm" data-testid="button-login">ログイン</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <div className="container mx-auto px-4 max-w-4xl py-10">
          <Link href="/">
            <Button variant="ghost" size="sm" className="mb-8 gap-2 -ml-2" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
              トップページに戻る
            </Button>
          </Link>

          {/* ① 開発ストーリー */}
          <section className="mb-14" data-testid="section-story">
            <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase mb-3">Development Story</p>
            <h1 className="text-3xl md:text-4xl font-bold mb-6 leading-tight" data-testid="text-story-heading">
              開発ストーリー
            </h1>
            <div className="rounded-2xl border bg-muted/30 p-6 md:p-8 space-y-4 text-base md:text-lg leading-relaxed text-muted-foreground" data-testid="card-story">
              <p className="text-foreground font-medium text-lg">
                私たちLEADMARKはEC支援コンサルとして、複数のモールを横断的に運営してきました。
              </p>
              <p>
                Amazon・楽天・Shopifyなど、モールが増えるたびに管理ツールも増え、受注・在庫・売上をまたいで一元把握することが年々困難になっていきました。Nextengineなど既存の一元管理ツールも試しましたが、使用量に比例する課金モデルの費用負担と、現場の運用感覚とのズレに限界を感じていました。
              </p>
              <p>
                「本当に使いやすいものを、自分たちで作ろう」——そう決断し、Lumiq Brain合同会社と協力して開発したのがESCMSです。16モール対応・フリーミアムモデルという独自の設計思想のもと、現場目線で作り込んでいます。
              </p>
              <p className="text-foreground font-medium">
                自社が毎日使うツールだから、現場で本当に使えるものになっています。
              </p>
            </div>
          </section>

          {/* ② 会社概要 */}
          <section className="mb-14" data-testid="section-company">
            <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase mb-3">Company Information</p>
            <h2 className="text-3xl md:text-4xl font-bold mb-6 leading-tight" data-testid="text-company-heading">
              会社概要
            </h2>
            <div className="grid md:grid-cols-2 gap-6">
              {/* 販売会社 */}
              <div className="rounded-2xl border bg-background p-6 space-y-5" data-testid="card-seller">
                <div>
                  <span className="inline-block text-xs font-semibold tracking-widest text-primary bg-primary/10 rounded-full px-3 py-1 mb-3">販売会社</span>
                  <h3 className="text-lg font-bold" data-testid="text-seller-name">株式会社LEADMARK</h3>
                </div>
                <div className="space-y-4 text-sm">
                  <div className="flex items-start gap-3">
                    <User className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">代表取締役</p>
                      <p className="font-medium" data-testid="text-seller-ceo">眞先健太郎</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">所在地</p>
                      <p className="font-medium leading-relaxed" data-testid="text-seller-address">
                        大阪府大阪市中央区南本町2丁目3番12号<br />
                        EDGE本町 THE HUB 大阪本町3F
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Briefcase className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">事業内容</p>
                      <p className="font-medium" data-testid="text-seller-business">SaaSプロダクトの販売・運営・営業支援</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 開発会社 */}
              <div className="rounded-2xl border bg-background p-6 space-y-5" data-testid="card-developer">
                <div>
                  <span className="inline-block text-xs font-semibold tracking-widest text-primary bg-primary/10 rounded-full px-3 py-1 mb-3">開発会社</span>
                  <h3 className="text-lg font-bold" data-testid="text-developer-name">Lumiq Brain合同会社</h3>
                </div>
                <div className="space-y-4 text-sm">
                  <div className="flex items-start gap-3">
                    <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">所在地</p>
                      <p className="font-medium" data-testid="text-developer-address">兵庫県姫路市</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Briefcase className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">事業内容</p>
                      <p className="font-medium" data-testid="text-developer-business">SaaSプロダクトの企画・開発・データ分析基盤の構築</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ③ お問い合わせフォーム */}
          <section data-testid="section-contact">
            <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase mb-3">Contact</p>
            <h2 className="text-3xl md:text-4xl font-bold mb-6 leading-tight" data-testid="text-contact-heading">
              お問い合わせ
            </h2>

            {submitted ? (
              <div className="rounded-2xl border bg-muted/30 p-10 flex flex-col items-center text-center gap-4" data-testid="card-submit-success">
                <CheckCircle className="h-14 w-14 text-primary" />
                <h3 className="text-xl font-bold" data-testid="text-success-title">送信完了しました</h3>
                <p className="text-muted-foreground leading-relaxed">
                  お問い合わせいただきありがとうございます。<br />
                  内容を確認の上、担当者よりご連絡いたします。
                </p>
                <Button variant="outline" onClick={() => { setSubmitted(false); form.reset(); }} data-testid="button-reset-form">
                  別のお問い合わせをする
                </Button>
              </div>
            ) : (
              <div className="rounded-2xl border bg-background p-6 md:p-8" data-testid="card-contact-form">
                <Form {...form}>
                  <form onSubmit={form.handleSubmit((d) => submitMutation.mutate(d))} className="space-y-5">
                    <div className="grid md:grid-cols-2 gap-5">
                      <FormField
                        control={form.control}
                        name="type"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>お問い合わせ種別</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-type">
                                  <SelectValue placeholder="種別を選択" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="inquiry">お問い合わせ</SelectItem>
                                <SelectItem value="document_request">資料請求</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>電話番号（任意）</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="03-1234-5678" data-testid="input-phone" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid md:grid-cols-2 gap-5">
                      <FormField
                        control={form.control}
                        name="companyName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>会社名 <span className="text-destructive">*</span></FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="株式会社〇〇" data-testid="input-company" />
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
                            <FormLabel>担当者名 <span className="text-destructive">*</span></FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="山田 太郎" data-testid="input-name" />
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
                          <FormLabel>メールアドレス <span className="text-destructive">*</span></FormLabel>
                          <FormControl>
                            <Input {...field} type="email" placeholder="example@company.co.jp" data-testid="input-email" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="message"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>お問い合わせ内容</FormLabel>
                          <FormControl>
                            <Textarea
                              {...field}
                              placeholder="ご質問やご要望をご記入ください"
                              rows={5}
                              data-testid="input-message"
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
                      data-testid="button-submit"
                    >
                      {submitMutation.isPending ? "送信中..." : (
                        <>
                          <Send className="h-4 w-4" />
                          送信する
                        </>
                      )}
                    </Button>
                  </form>
                </Form>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* フッター */}
      <footer className="border-t py-8 mt-10">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-primary" />
              <span className="font-bold">ESCMS</span>
              <span className="text-xs text-muted-foreground">by Lumiq Brain</span>
            </div>
            <div className="flex flex-wrap justify-center gap-4 text-sm">
              <Link href="/company" className="text-muted-foreground hover:text-foreground transition-colors">会社概要</Link>
              <Link href="/privacy" className="text-muted-foreground hover:text-foreground transition-colors">プライバシーポリシー</Link>
              <Link href="/terms" className="text-muted-foreground hover:text-foreground transition-colors">利用規約</Link>
              <Link href="/tokusho" className="text-muted-foreground hover:text-foreground transition-colors">特定商取引法に基づく表記</Link>
              <Link href="/contact" className="text-muted-foreground hover:text-foreground transition-colors">お問い合わせ</Link>
            </div>
            <p className="text-sm text-muted-foreground">
              © 2026 LEADMARK / Lumiq Brain. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
