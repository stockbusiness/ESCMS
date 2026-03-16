import { useState } from "react";
import { Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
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
  CheckCircle,
  Send,
  Handshake,
  TrendingUp,
  Users,
  MessageSquare,
  Lightbulb,
  ChevronRight,
  Building2,
  Target,
  RefreshCw,
  ArrowRight,
  Star,
  CircleCheck,
  FileText,
  Phone,
  Menu,
  X,
} from "lucide-react";

const formSchema = z.object({
  type: z.enum(["inquiry", "document_request"]),
  companyName: z.string().min(1, "会社名を入力してください"),
  contactName: z.string().min(1, "担当者名を入力してください"),
  email: z.string().email("有効なメールアドレスを入力してください"),
  phone: z.string().optional(),
  message: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export default function Partner() {
  const [submitted, setSubmitted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      type: "document_request",
      companyName: "",
      contactName: "",
      email: "",
      phone: "",
      message: "",
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: FormValues) => {
      const response = await apiRequest("POST", "/api/inquiries", {
        ...data,
        source: "partner_lp",
      });
      return response.json();
    },
    onSuccess: () => {
      setSubmitted(true);
      toast({ title: "送信完了", description: "お問い合わせを受け付けました。担当者よりご連絡いたします。" });
    },
    onError: () => {
      toast({ title: "送信失敗", description: "送信に失敗しました。時間をおいて再度お試しください。", variant: "destructive" });
    },
  });

  const onSubmit = (data: FormValues) => mutation.mutate(data);

  const challenges = [
    "既存顧客に提案できる新しい商材を探している",
    "単発の紹介料だけではなく、継続収益につながる仕組みを持ちたい",
    "EC事業者向けに相性の良いサービスを扱いたい",
    "高額・高難度の商材は商談化しにくいと感じている",
    "自社サービスと組み合わせて提案できる商材がほしい",
    "制作、広告、運用、コンサルの次につながる入口がほしい",
  ];

  const reasons = [
    {
      icon: Target,
      title: "提案の入口にしやすい",
      desc: "最初から重い提案ではなく、比較的入りやすいテーマで案内しやすいため、商談のきっかけをつくりやすくなります。",
    },
    {
      icon: MessageSquare,
      title: "顧客に説明しやすい",
      desc: "EC運営の効率化や整理というテーマは顧客にも伝わりやすく、初回提案時のハードルを下げやすいのが特徴です。",
    },
    {
      icon: TrendingUp,
      title: "継続提案につなげやすい",
      desc: "導入して終わりではなく、運用支援・広告支援・分析支援・制作改善・CRM支援・業務改善提案などへ広げやすい余地があります。",
    },
    {
      icon: Handshake,
      title: "既存事業と組み合わせやすい",
      desc: "Web制作、広告運用、EC支援、営業代行、コンサルティングなど、既に法人顧客を持つ企業様にとって親和性が高い設計です。",
    },
    {
      icon: Star,
      title: "顧客との関係を深めやすい",
      desc: "価格だけで押す商材ではなく、顧客課題に沿って提案しやすいため、信頼関係を崩さずに追加提案へ進みやすくなります。",
    },
  ];

  const partnerTypes = [
    { type: "EC事業者との接点がある企業様", usage: "既存ネットワークを活かした紹介・提案" },
    { type: "Web制作会社様", usage: "制作提案とあわせた運用改善の入口商材" },
    { type: "広告運用会社様", usage: "集客後の運営改善・継続支援提案" },
    { type: "ECコンサルティング会社様", usage: "改善支援の初期導入・関係構築" },
    { type: "IT導入支援会社様", usage: "業務改善商材としての提案・同席営業" },
    { type: "営業代行会社様", usage: "法人向け提案の入口商材として活用" },
  ];

  const steps = [
    { num: "1", title: "資料請求", desc: "制度概要やサービス内容をご確認ください。" },
    { num: "2", title: "個別相談", desc: "顧客層や営業スタイルとの相性を確認します。" },
    { num: "3", title: "条件確認・登録", desc: "双方の方向性が合えば、パートナー登録へ進みます。" },
    { num: "4", title: "提案開始", desc: "既存顧客や見込み先へESCMSのご紹介・ご提案を開始いただきます。" },
    { num: "5", title: "継続連携", desc: "導入後の支援や追加提案も含めて連携します。" },
  ];

  const faqs = [
    {
      q: "本当に提案しやすいのか不安",
      a: "実際に重要なのは、売りやすさよりも「話しやすさ」です。ESCMSは、顧客課題に沿って提案しやすいテーマ設計を重視しています。",
    },
    {
      q: "紹介して終わりにならないか心配",
      a: "ESCMSは、導入後の改善提案や周辺支援にもつなげやすいため、継続的な関係構築を前提に動きやすい商材です。",
    },
    {
      q: "自社の顧客に合うかわからない",
      a: "まずは個別相談で、顧客層や提案先との相性を確認いただけます。合うかどうかを見極めた上で進められます。",
    },
    {
      q: "まず話だけ聞いてみたい",
      a: "情報収集段階でも問題ありません。制度概要の確認だけでも歓迎しています。",
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground" data-testid="partner-page">

      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" data-testid="link-logo">
              <div className="flex items-center gap-2 cursor-pointer">
                <ShoppingBag className="h-6 w-6 text-primary" />
                <span className="text-xl font-bold" data-testid="text-logo">ESCMS</span>
              </div>
            </Link>
            <Badge variant="secondary" className="hidden sm:flex text-xs">パートナー募集</Badge>
          </div>
          <div className="flex items-center gap-3">
            <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
              <a href="#about" className="hover:text-foreground transition-colors" data-testid="link-nav-about">ESCMSとは</a>
              <a href="#reasons" className="hover:text-foreground transition-colors" data-testid="link-nav-reasons">特徴</a>
              <a href="#partners" className="hover:text-foreground transition-colors" data-testid="link-nav-partners">相性の良い企業</a>
              <a href="#flow" className="hover:text-foreground transition-colors" data-testid="link-nav-flow">参加の流れ</a>
            </nav>
            <ThemeToggle />
            <a href="#contact">
              <Button size="sm" data-testid="button-header-contact">
                無料相談
              </Button>
            </a>
            <button
              className="md:hidden p-2 rounded-md hover:bg-muted transition-colors"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              data-testid="button-mobile-menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        {mobileMenuOpen && (
          <div className="md:hidden border-t bg-background px-4 pb-4 space-y-1" data-testid="mobile-nav-menu">
            {[
              { href: "#about", label: "ESCMSとは" },
              { href: "#reasons", label: "特徴" },
              { href: "#partners", label: "相性の良い企業" },
              { href: "#flow", label: "参加の流れ" },
              { href: "#contact", label: "お問い合わせ" },
            ].map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="block text-sm py-2 px-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                onClick={() => setMobileMenuOpen(false)}
              >
                {link.label}
              </a>
            ))}
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden py-20 sm:py-28 bg-gradient-to-br from-primary/5 via-background to-primary/10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl">
            <Badge className="mb-4 bg-primary/10 text-primary border-primary/20 hover:bg-primary/10" data-testid="badge-hero-tag">
              パートナー企業様募集中
            </Badge>
            <p className="text-base sm:text-lg text-muted-foreground mb-3 font-medium" data-testid="text-hero-sub">
              EC事業者への提案商材をお探しの企業様へ
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-6 leading-tight" data-testid="text-hero-title">
              提案しやすく、<br className="hidden sm:block" />
              継続支援にもつなげやすい。<br />
              <span className="text-primary">ESCMSパートナー募集</span>
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground mb-8 leading-relaxed max-w-2xl" data-testid="text-hero-desc">
              既存顧客への追加提案を増やしたい。新規開拓の入口になる商材を持ちたい。
              単発紹介で終わらず、継続的な支援につなげたい。そのような企業様に向けて、ESCMSではパートナー企業様を募集しています。
            </p>
            <div className="flex flex-wrap gap-3" data-testid="hero-cta-group">
              <a href="#contact">
                <Button size="lg" className="gap-2" data-testid="button-hero-document">
                  <FileText className="h-4 w-4" />
                  無料で資料請求する
                </Button>
              </a>
              <a href="#contact">
                <Button size="lg" variant="outline" className="gap-2" data-testid="button-hero-consult">
                  <Phone className="h-4 w-4" />
                  個別相談を申し込む
                </Button>
              </a>
            </div>
            <p className="mt-4 text-xs text-muted-foreground" data-testid="text-hero-note">
              法人様向けにご案内しています。情報収集段階でのお問い合わせも歓迎しております。
            </p>
          </div>
        </div>
      </section>

      {/* Why sales needs good materials */}
      <section className="py-16 sm:py-20 border-b" data-testid="section-why">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl">
            <h2 className="text-2xl sm:text-3xl font-bold mb-4" data-testid="text-why-title">
              提案しやすい商材があると、営業は動きやすくなります
            </h2>
            <p className="text-muted-foreground leading-relaxed mb-6" data-testid="text-why-desc">
              法人営業や既存顧客への提案において、重要なのは「良い商材かどうか」だけではありません。
              実際には、顧客に説明しやすいか、初回提案のハードルが高すぎないか、導入後に追加提案へつなげやすいか、
              単発で終わらず関係を深められるかといった点が成果に大きく影響します。
            </p>
            <p className="text-muted-foreground leading-relaxed" data-testid="text-why-desc2">
              ESCMSは、そうした観点から、提案の入口として扱いやすく、その後の展開も作りやすいサービスとして、
              パートナー企業様との連携を進めています。
            </p>
          </div>
        </div>
      </section>

      {/* Challenges / Pain Points */}
      <section className="py-16 sm:py-20 bg-muted/30" data-testid="section-challenges">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3" data-testid="text-challenges-title">
              このような課題をお持ちではありませんか？
            </h2>
            <p className="text-muted-foreground" data-testid="text-challenges-sub">
              ひとつでも当てはまる場合、ESCMSは検討対象になりやすいサービスです
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-4xl mx-auto">
            {challenges.map((text, i) => (
              <div
                key={i}
                className="flex items-start gap-3 p-4 rounded-lg border bg-background"
                data-testid={`card-challenge-${i}`}
              >
                <CheckCircle className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                <p className="text-sm leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About ESCMS */}
      <section id="about" className="py-16 sm:py-20 border-b" data-testid="section-about">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <Badge variant="secondary" className="mb-4" data-testid="badge-about">ESCMSとは何か</Badge>
              <h2 className="text-2xl sm:text-3xl font-bold mb-4" data-testid="text-about-title">
                EC事業者の運営業務を<br />整理・効率化・改善する
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-4" data-testid="text-about-desc1">
                ESCMSは、EC事業者向けに、運営業務の整理・効率化・改善提案の土台づくりを支援するサービスです。
              </p>
              <p className="text-muted-foreground leading-relaxed" data-testid="text-about-desc2">
                EC事業者の現場では、日々の運営に追われて改善まで手が回らない、データや業務が分散していて整理しづらい、
                今後の改善余地はあるが着手の順番が見えにくい、外部パートナーに相談したいが何から依頼すべきかわからない、
                という状態が起こりがちです。ESCMSはそうした状況に対して、まずは導入しやすい形で接点をつくり、
                その後の支援提案にもつなげやすい立ち位置を目指しています。
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: ShoppingBag, label: "16 EC プラットフォーム対応", color: "text-blue-500" },
                { icon: RefreshCw, label: "注文・在庫の一元管理", color: "text-green-500" },
                { icon: TrendingUp, label: "売上・利益分析", color: "text-amber-500" },
                { icon: Users, label: "顧客管理・LTV分析", color: "text-purple-500" },
              ].map((item, i) => (
                <Card key={i} className="border" data-testid={`card-feature-${i}`}>
                  <CardContent className="p-4 flex flex-col items-center text-center gap-2">
                    <item.icon className={`h-8 w-8 ${item.color}`} />
                    <p className="text-xs font-medium leading-tight">{item.label}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5 Reasons */}
      <section id="reasons" className="py-16 sm:py-20 bg-muted/30" data-testid="section-reasons">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <Badge variant="secondary" className="mb-4" data-testid="badge-reasons">パートナー商材として選ばれる理由</Badge>
            <h2 className="text-2xl sm:text-3xl font-bold" data-testid="text-reasons-title">
              ESCMSがパートナー商材として扱いやすい5つの理由
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {reasons.map((r, i) => (
              <Card key={i} className="border bg-background" data-testid={`card-reason-${i}`}>
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-bold text-primary">{i + 1}</span>
                    </div>
                    <r.icon className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold text-sm">{r.title}</h3>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{r.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Revenue Model */}
      <section className="py-16 sm:py-20 border-b" data-testid="section-revenue">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl mx-auto text-center">
            <Badge variant="secondary" className="mb-4" data-testid="badge-revenue">収益モデル</Badge>
            <h2 className="text-2xl sm:text-3xl font-bold mb-4" data-testid="text-revenue-title">
              紹介で終わらない、広がりのある収益モデルへ
            </h2>
            <p className="text-muted-foreground leading-relaxed mb-8" data-testid="text-revenue-desc">
              ESCMSパートナー制度は、単なる一回限りの紹介報酬だけでなく、その後の支援機会まで含めて事業化しやすいのが特徴です。
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-4xl mx-auto">
            {[
              { label: "ESCMSのご紹介による成果", icon: ArrowRight },
              { label: "有料プラン転換時の成果", icon: TrendingUp },
              { label: "導入後の運用支援", icon: RefreshCw },
              { label: "周辺サービスの追加提案", icon: ChevronRight },
              { label: "自社サービスとのセット提案", icon: Handshake },
              { label: "継続的な関係構築", icon: Star },
            ].map((item, i) => (
              <div
                key={i}
                className="flex items-center gap-3 p-4 rounded-lg border bg-background"
                data-testid={`card-revenue-${i}`}
              >
                <item.icon className="h-4 w-4 text-primary flex-shrink-0" />
                <span className="text-sm font-medium">{item.label}</span>
              </div>
            ))}
          </div>
          <p className="text-center mt-6 text-sm text-muted-foreground" data-testid="text-revenue-summary">
            入口商材として使いやすく、後続提案で利益を伸ばしやすい。それがESCMSを扱うメリットです。
          </p>
        </div>
      </section>

      {/* Compatible Partner Types */}
      <section id="partners" className="py-16 sm:py-20 bg-muted/30" data-testid="section-partners">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <Badge variant="secondary" className="mb-4" data-testid="badge-partners">相性の良い企業様</Badge>
            <h2 className="text-2xl sm:text-3xl font-bold mb-2" data-testid="text-partners-title">
              特に相性の良い企業様
            </h2>
            <p className="text-muted-foreground text-sm" data-testid="text-partners-sub">
              貴社の営業スタイルに合わせて連携しやすい形を想定しています
            </p>
          </div>
          <div className="max-w-3xl mx-auto">
            <div className="rounded-lg border bg-background overflow-hidden">
              <div className="grid grid-cols-2 bg-muted/50 px-6 py-3">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">対象企業・事業者</span>
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">想定される活用イメージ</span>
              </div>
              {partnerTypes.map((row, i) => (
                <div
                  key={i}
                  className={`grid grid-cols-2 px-6 py-4 gap-4 ${i < partnerTypes.length - 1 ? "border-b" : ""}`}
                  data-testid={`row-partner-${i}`}
                >
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-primary flex-shrink-0" />
                    <span className="text-sm font-medium">{row.type}</span>
                  </div>
                  <span className="text-sm text-muted-foreground">{row.usage}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Flexible Collaboration Styles */}
      <section className="py-16 sm:py-20 border-b" data-testid="section-styles">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold mb-4" data-testid="text-styles-title">
              貴社の営業スタイルに合わせて連携できます
            </h2>
            <p className="text-muted-foreground leading-relaxed mb-8" data-testid="text-styles-desc">
              パートナー企業様によって、得意な営業方法や提案範囲は異なります。
              そのため、ESCMSでは一律ではなく、貴社の事業モデルに応じた連携を想定しています。
            </p>
            <div className="grid sm:grid-cols-2 gap-4">
              {[
                "紹介中心で関わる形",
                "商談同席を前提に進める形",
                "導入後の支援まで含めて関わる形",
                "自社サービスとセット提案する形",
              ].map((style, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 p-4 rounded-lg border bg-background"
                  data-testid={`card-style-${i}`}
                >
                  <CircleCheck className="h-5 w-5 text-primary flex-shrink-0" />
                  <span className="text-sm font-medium">{style}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 sm:py-20 bg-muted/30" data-testid="section-faq">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <Badge variant="secondary" className="mb-4" data-testid="badge-faq">よくある不安</Badge>
            <h2 className="text-2xl sm:text-3xl font-bold" data-testid="text-faq-title">
              こんな不安をお持ちの企業様にもご相談いただいています
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-5 max-w-4xl mx-auto">
            {faqs.map((faq, i) => (
              <Card key={i} className="border bg-background" data-testid={`card-faq-${i}`}>
                <CardContent className="p-6">
                  <div className="flex items-start gap-3 mb-3">
                    <Lightbulb className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
                    <p className="font-semibold text-sm">「{faq.q}」</p>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed pl-8">{faq.a}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Partner Flow */}
      <section id="flow" className="py-16 sm:py-20 border-b" data-testid="section-flow">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <Badge variant="secondary" className="mb-4" data-testid="badge-flow">参加の流れ</Badge>
            <h2 className="text-2xl sm:text-3xl font-bold" data-testid="text-flow-title">パートナー参加の流れ</h2>
          </div>
          <div className="relative max-w-3xl mx-auto">
            <div className="hidden sm:block absolute left-8 top-8 bottom-8 w-0.5 bg-border" />
            <div className="space-y-4">
              {steps.map((step, i) => (
                <div
                  key={i}
                  className="relative flex items-start gap-5 p-5 rounded-lg border bg-background"
                  data-testid={`card-step-${i}`}
                >
                  <div className="relative z-10 w-10 h-10 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                    <span className="text-primary-foreground font-bold text-sm">{step.num}</span>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">{step.title}</h3>
                    <p className="text-sm text-muted-foreground">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Pre-CTA Banner */}
      <section className="py-12 bg-primary/5 border-b" data-testid="section-pre-cta">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-xl sm:text-2xl font-bold mb-3" data-testid="text-pre-cta-title">
            まずは、資料確認からで構いません
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-sm leading-relaxed mb-6" data-testid="text-pre-cta-desc">
            いきなり提携を決める必要はありません。どのようなサービスか、自社の顧客層に合いそうか、
            どのような連携が可能かを確認いただくところからで問題ありません。
            無理な営業前提ではなく、貴社にとって提案しやすいかどうかを見極めていただけます。
          </p>
          <a href="#contact">
            <Button size="lg" className="gap-2" data-testid="button-pre-cta">
              <FileText className="h-4 w-4" />
              資料を無料でリクエストする
            </Button>
          </a>
        </div>
      </section>

      {/* Contact Form */}
      <section id="contact" className="py-16 sm:py-24" data-testid="section-contact">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid lg:grid-cols-2 gap-12 items-start">
            <div>
              <Badge variant="secondary" className="mb-4" data-testid="badge-contact">お問い合わせ</Badge>
              <h2 className="text-2xl sm:text-3xl font-bold mb-4" data-testid="text-contact-title">
                提案しやすい入口商材を、<br />次の事業機会に
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-6" data-testid="text-contact-desc">
                既存顧客への追加提案を増やしたい。EC事業者との接点を広げたい。
                単発ではなく、継続的な支援機会につなげたい。そのような企業様にとって、
                ESCMSは有力な選択肢になり得ます。
              </p>
              <div className="space-y-3">
                {[
                  "情報収集段階でのお問い合わせ歓迎",
                  "まず話だけでもOK",
                  "制度の詳細・連携イメージは個別にご案内",
                  "法人様向けのご案内",
                ].map((point, i) => (
                  <div key={i} className="flex items-center gap-2" data-testid={`text-contact-point-${i}`}>
                    <CheckCircle className="h-4 w-4 text-primary flex-shrink-0" />
                    <span className="text-sm text-muted-foreground">{point}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border bg-card p-6 sm:p-8" data-testid="card-contact-form">
              {submitted ? (
                <div className="text-center py-8" data-testid="contact-success">
                  <CheckCircle className="h-14 w-14 text-green-500 mx-auto mb-4" />
                  <h3 className="text-xl font-bold mb-2">送信完了しました</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    お問い合わせありがとうございます。<br />
                    担当者より改めてご連絡いたします。
                  </p>
                </div>
              ) : (
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" data-testid="form-contact">
                    <div>
                      <h3 className="font-semibold text-lg mb-1">資料請求・個別相談のお申し込み</h3>
                      <p className="text-xs text-muted-foreground">
                        必要事項をご入力のうえ送信してください。担当者よりご連絡いたします。
                      </p>
                    </div>

                    <FormField
                      control={form.control}
                      name="type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>お問い合わせ種別</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-inquiry-type">
                                <SelectValue placeholder="選択してください" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="document_request">無料資料請求</SelectItem>
                              <SelectItem value="inquiry">個別相談のお申し込み</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid sm:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="companyName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>会社名 <span className="text-destructive">*</span></FormLabel>
                            <FormControl>
                              <Input placeholder="株式会社○○" data-testid="input-company-name" {...field} />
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
                              <Input placeholder="山田 太郎" data-testid="input-contact-name" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>メールアドレス <span className="text-destructive">*</span></FormLabel>
                            <FormControl>
                              <Input type="email" placeholder="info@company.com" data-testid="input-email" {...field} />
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
                            <FormLabel>電話番号（任意）</FormLabel>
                            <FormControl>
                              <Input type="tel" placeholder="06-0000-0000" data-testid="input-phone" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="message"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>ご質問・ご要望（任意）</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="自社の顧客層や現在の提案課題など、お気軽にご記入ください"
                              rows={3}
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
                      size="lg"
                      className="w-full gap-2"
                      disabled={mutation.isPending}
                      data-testid="button-submit"
                    >
                      {mutation.isPending ? (
                        <span className="flex items-center gap-2">
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                          送信中...
                        </span>
                      ) : (
                        <>
                          <Send className="h-4 w-4" />
                          送信する
                        </>
                      )}
                    </Button>
                    <p className="text-xs text-muted-foreground text-center">
                      送信いただいた情報は、パートナー制度のご案内以外には使用しません
                    </p>
                  </form>
                </Form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8 bg-muted/30" data-testid="footer">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-primary" />
            <span className="font-semibold">ESCMS</span>
            <span className="text-muted-foreground text-sm">by Lumiq Brain</span>
          </div>
          <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap justify-center">
            <Link href="/" data-testid="footer-link-home" className="hover:text-foreground transition-colors">トップ</Link>
            <Link href="/company" data-testid="footer-link-company" className="hover:text-foreground transition-colors">会社概要</Link>
            <Link href="/privacy" data-testid="footer-link-privacy" className="hover:text-foreground transition-colors">プライバシーポリシー</Link>
            <Link href="/terms" data-testid="footer-link-terms" className="hover:text-foreground transition-colors">利用規約</Link>
            <Link href="/tokusho" data-testid="footer-link-tokusho" className="hover:text-foreground transition-colors">特定商取引法</Link>
          </div>
          <p className="text-xs text-muted-foreground">© 2025 Lumiq Brain LLC. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
