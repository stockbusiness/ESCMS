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
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import {
  ShoppingBag, CheckCircle, ChevronRight, ArrowRight, Star, Trophy,
  Users, Banknote, ClipboardCheck, Handshake, Gift, Mail, Loader2,
  BarChart3, Zap, Shield, CircleCheckBig, Info, ChevronDown, RefreshCw,
  Link2, FileText, LineChart, ImageIcon, Lock,
} from "lucide-react";

const formSchema = z.object({
  companyName: z.string().min(1, "お名前・屋号を入力してください"),
  contactName: z.string().min(1, "担当者名を入力してください"),
  email: z.string().email("有効なメールアドレスを入力してください"),
  phone: z.string().optional(),
  message: z.string().optional(),
});
type FormValues = z.infer<typeof formSchema>;

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-center mb-2.5">
      <span className="inline-block text-xs font-semibold tracking-widest text-primary uppercase border border-primary/30 rounded-full px-4 py-1 bg-primary/5">
        {children}
      </span>
    </div>
  );
}

export default function Affiliate() {
  useSeoMeta({
    title: "パートナープログラム - 紹介報酬¥10,000 + 継続報酬 | ESCMS",
    description: "ESCMSのパートナープログラム。EC事業者を紹介するだけで1件¥10,000の成果報酬＋毎月の継続報酬（Standard ¥1,960/月・Pro ¥5,960/月）。無料ツールの紹介なので案内しやすく、3件達成ボーナスあり。",
    canonical: "https://escms.work/partner",
    ogType: "website",
    keywords: "ESCMS,パートナープログラム,アフィリエイト,紹介報酬,EC管理,副業,継続報酬",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "ESCMSは本当に無料ですか？",
            acceptedAnswer: { "@type": "Answer", text: "はい。受注管理・出荷管理・在庫管理・マルチチャネル接続・売上分析・送り状連携など24の機能すべてを無料でご利用いただけます。有料プランはSKU別利益分析・AI分析・経営判断支援など高度な機能が必要な方向けで、移行は任意です。" },
          },
          {
            "@type": "Question",
            name: "紹介先に費用負担をかけますか？",
            acceptedAnswer: { "@type": "Answer", text: "基本的にかかりません。ESCMSの基本機能はすべて無料です。「無料で試してみて」と気軽に声をかけていただけます。" },
          },
          {
            "@type": "Question",
            name: "自分で商談しないといけませんか？",
            acceptedAnswer: { "@type": "Answer", text: "いいえ。ご紹介者様には、無料登録または資料請求につながるご案内までをお願いしています。専用紹介リンク経由であればどちらのルートでも紹介実績として紐づきます。登録以降の対応は弊社がサポートします。" },
          },
          {
            "@type": "Question",
            name: "継続報酬とはどのような仕組みですか？",
            acceptedAnswer: { "@type": "Answer", text: "紹介先が有料プランを契約している間、毎月末締めで継続報酬が発生します。Standard（¥9,800/月）なら¥1,960/月、Pro（¥29,800/月）なら¥5,960/月です。紹介先がFreeプランに戻るか解約するまで毎月受け取り続けられます。" },
          },
          {
            "@type": "Question",
            name: "登録だけで報酬は発生しますか？",
            acceptedAnswer: { "@type": "Answer", text: "発生しません。ASP接続完了が確認できた時点で報酬が発生します。" },
          },
          {
            "@type": "Question",
            name: "支払いはいつですか？",
            acceptedAnswer: { "@type": "Answer", text: "毎月末日締め、翌々月10日のお支払いです。例：1月中の承認成果は3月10日のお支払いとなります。累計承認報酬が15,000円以上になった時点で支払い対象となります。" },
          },
          {
            "@type": "Question",
            name: "個人でも参加できますか？",
            acceptedAnswer: { "@type": "Answer", text: "はい。個人・法人問わずご参加いただけます。ただし未成年の方は法定代理人の同意が必要です。" },
          },
        ],
      },
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: "ESCMSパートナープログラム",
        url: "https://escms.work/partner",
        description: "EC管理SaaS ESCMSの紹介パートナープログラム。成果報酬1件¥10,000＋継続報酬で長期収益を実現。",
        breadcrumb: {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "ホーム", item: "https://escms.work" },
            { "@type": "ListItem", position: 2, name: "パートナープログラム", item: "https://escms.work/partner" },
          ],
        },
      },
    ],
  });

  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      companyName: "", contactName: "", email: "", phone: "", message: "",
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: FormValues) => {
      const res = await apiRequest("POST", "/api/inquiries", {
        type: "inquiry",
        source: "affiliate_lp",
        ...data,
      });
      return res.json();
    },
    onSuccess: () => setSubmitted(true),
    onError: () => {
      toast({ title: "送信に失敗しました", description: "しばらくしてから再度お試しください。", variant: "destructive" });
    },
  });

  const onSubmit = (data: FormValues) => mutation.mutate(data);

  const scrollToForm = () => {
    document.getElementById("apply-form")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* ─── ヘッダー ─── */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary">
                <ShoppingBag className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="font-bold text-sm">ESCMS</span>
            </div>
          </Link>
          <Button size="sm" asChild data-testid="button-header-cta">
            <a href="https://commitrev.com/apply/leadmark" target="_blank" rel="noopener noreferrer">
              申し込む
            </a>
          </Button>
        </div>
      </header>

      {/* ─── HERO ─── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/8 via-background to-background pt-10 pb-12 sm:pt-16 sm:pb-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <Badge className="mb-4 bg-primary/10 text-primary border-primary/20 hover:bg-primary/10 text-xs font-semibold tracking-wide px-3 py-1" data-testid="badge-campaign-label">
            パートナープログラム 実施中
          </Badge>
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold leading-tight mb-4" data-testid="text-hero-title">
            24機能すべて無料で使える<br />
            EC運営管理システムを、<br />
            <span className="text-primary">ご紹介ください。</span>
          </h1>
          <p className="text-muted-foreground text-sm sm:text-lg max-w-2xl mx-auto mb-2.5 leading-relaxed">
            無料登録または資料請求のご案内だけでOK。専用リンク経由であればどちらのルートでも紹介実績として紐づきます。
          </p>
          <p className="text-foreground font-semibold text-sm sm:text-lg mb-2">
            ASP接続完了で<span className="text-primary text-lg sm:text-xl font-bold mx-1">1件あたり1万円</span>。
            さらに紹介先が有料プランを継続する限り、<span className="text-primary font-bold">Standard ¥1,960/月・Pro ¥5,960/月</span>の継続報酬を毎月受け取れます。
          </p>
          <p className="text-xs sm:text-sm text-muted-foreground mb-5">
            累計3件から達成ボーナス発生。3件¥5,000・5件¥10,000・10件¥30,000・20件¥100,000。
          </p>

          {/* 報酬サマリーカード */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 max-w-sm sm:max-w-2xl mx-auto mb-6">
            {[
              { icon: Banknote, label: "成果報酬", value: "¥10,000/件" },
              { icon: RefreshCw, label: "継続報酬", value: "¥1,960〜/月" },
              { icon: Gift, label: "累計ボーナス", value: "最大+¥145,000" },
              { icon: ClipboardCheck, label: "最低支払額", value: "¥15,000〜" },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="bg-card border rounded-xl py-3 px-2 sm:py-4 sm:px-3 text-center shadow-sm" data-testid={`card-hero-stat-${label}`}>
                <Icon className="h-4 w-4 sm:h-5 sm:w-5 text-primary mx-auto mb-1" />
                <p className="text-[9px] sm:text-[10px] text-muted-foreground mb-0.5 leading-tight">{label}</p>
                <p className="text-xs sm:text-sm font-bold">{value}</p>
              </div>
            ))}
          </div>

          <Button size="lg" asChild className="w-full sm:w-auto text-sm sm:text-base px-6 sm:px-8 py-4 sm:py-5 shadow-md hover:shadow-lg transition-shadow" data-testid="button-hero-cta">
            <a href="https://commitrev.com/apply/leadmark" target="_blank" rel="noopener noreferrer">
              パートナープログラムに申し込む
              <ArrowRight className="ml-2 h-4 w-4" />
            </a>
          </Button>
          <p className="text-xs text-muted-foreground mt-2">無料・すぐに参加できます</p>
        </div>
      </section>

      {/* ─── こんな方におすすめ ─── */}
      <section className="py-10 sm:py-16 border-t">
        <div className="max-w-4xl mx-auto px-4">
          <SectionLabel>こんな方におすすめ</SectionLabel>
          <h2 className="text-xl sm:text-2xl font-bold text-center mb-6 sm:mb-10">あなたのネットワークを活かして<br className="hidden sm:block" />副収入を得られます</h2>
          <div className="grid sm:grid-cols-2 gap-2 sm:gap-3">
            {[
              "EC事業者とのつながりがある方",
              "取引先や知人にEC運営企業がいる方",
              "EC制作会社・運用代行会社・広告代理店の方",
              "クライアントからEC運営の効率化について相談を受ける方",
              "自分で商談せず、紹介に集中したい方",
              "LP・ブログ・メルマガ・既存ネットワークを活かして送客したい方",
            ].map((item) => (
              <div key={item} className="flex items-start gap-3 p-3.5 rounded-xl border bg-card" data-testid="item-target-user">
                <CircleCheckBig className="h-4 w-4 sm:h-5 sm:w-5 text-primary shrink-0 mt-0.5" />
                <span className="text-sm leading-relaxed">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── パートナープログラムの特徴 ─── */}
      <section className="py-10 sm:py-16 bg-muted/30 border-t">
        <div className="max-w-4xl mx-auto px-4">
          <SectionLabel>パートナープログラムの特徴</SectionLabel>
          <h2 className="text-xl sm:text-2xl font-bold text-center mb-6 sm:mb-10">動きやすい4つのポイント</h2>
          <div className="grid sm:grid-cols-2 gap-3 sm:gap-5">
            {[
              {
                icon: ClipboardCheck, num: "01",
                title: "ご紹介は「無料登録または資料請求案内」まででOK",
                desc: "詳しいサービス説明や個別提案・商談対応は必要ありません。専用リンク経由の無料登録・資料請求どちらも紹介実績として紐づきます。",
              },
              {
                icon: Handshake, num: "02",
                title: "登録以降はすべて弊社が担当",
                desc: "初期設定サポート・オンボーディング・ASP接続支援まで、ご紹介者様の負担はありません。",
              },
              {
                icon: Shield, num: "03",
                title: "成果条件が明確",
                desc: "報酬はご紹介先がASP接続完了まで進んだ場合に発生。問い合わせ数ではなく実導入ベースで判断するシンプルな設計です。",
              },
              {
                icon: Trophy, num: "04",
                title: "2種類の報酬で長期収益につながる",
                desc: "ASP接続完了で1件¥10,000の成果報酬＋毎月の継続報酬（Standard ¥1,960/月・Pro ¥5,960/月）。3件・5件・10件・20件の累計達成ボーナス（最大+¥145,000）もあり、紹介件数が増えるほど報酬が伸びます。",
              },
            ].map(({ icon: Icon, num, title, desc }) => (
              <Card key={num} className="overflow-hidden" data-testid={`card-feature-${num}`}>
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-start gap-3 sm:gap-4">
                    <div className="flex-shrink-0 w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                      <Icon className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-primary tracking-widest mb-1">POINT {num}</p>
                      <h3 className="font-bold text-sm mb-1.5">{title}</h3>
                      <p className="text-muted-foreground text-xs leading-relaxed">{desc}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ─── 紹介サポートツール ─── */}
      <section className="py-10 sm:py-16 border-t bg-gradient-to-br from-primary/5 via-background to-primary/5">
        <div className="max-w-4xl mx-auto px-4">
          <SectionLabel>登録者専用</SectionLabel>
          <h2 className="text-xl sm:text-2xl font-bold text-center mb-2">紹介活動をサポートする専用ツールをご用意</h2>
          <p className="text-center text-xs sm:text-sm text-muted-foreground mb-6 sm:mb-10 max-w-2xl mx-auto leading-relaxed">
            参加登録後から利用できる専用ツールで、紹介リンクの発行・SNSテンプレートの取得・紹介状況の確認など、紹介活動に必要な機能が一式揃っています。
          </p>

          <div className="grid sm:grid-cols-2 gap-3 sm:gap-4 mb-6 sm:mb-8">
            {[
              {
                icon: Link2,
                title: "専用紹介リンクの発行",
                desc: "登録後すぐに自分専用の紹介URLを取得できます。リンクを共有するだけで紹介活動を開始できます。",
              },
              {
                icon: FileText,
                title: "SNS・メール用テンプレート",
                desc: "X・Instagram・メール向けに使えるテキストテンプレートを収録。コピーしてそのまま使えます。",
              },
              {
                icon: LineChart,
                title: "紹介状況のリアルタイム確認",
                desc: "紹介数・承認件数・累計報酬額をダッシュボードで確認。進捗をいつでも把握できます。",
              },
              {
                icon: ImageIcon,
                title: "宣材・バナー素材の提供",
                desc: "ブログやSNSに貼れるバナー画像・説明テキストをまとめて取得。加工なしですぐ使えます。",
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-3 p-4 rounded-xl border bg-card shadow-sm" data-testid={`card-tool-feature-${title}`}>
                <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center mt-0.5">
                  <Icon className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm mb-1">{title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground bg-muted/40 rounded-xl px-4 py-3 max-w-md mx-auto" data-testid="block-tool-access-note">
            <Lock className="h-3.5 w-3.5 flex-shrink-0" />
            <p>ツールは参加登録（無料）後にアクセスできます。登録完了後にご案内します。</p>
          </div>
        </div>
      </section>

      {/* ─── ESCMSとは ─── */}
      <section className="py-10 sm:py-16 border-t">
        <div className="max-w-4xl mx-auto px-4">
          <SectionLabel>ESCMSとは</SectionLabel>
          <h2 className="text-xl sm:text-2xl font-bold text-center mb-3 sm:mb-4">
            16のECモールに対応した<br className="hidden sm:block" />EC運営管理システム。<span className="text-primary">24機能すべて無料。</span>
          </h2>
          <p className="text-center text-muted-foreground text-xs sm:text-sm mb-6 sm:mb-10 max-w-2xl mx-auto leading-relaxed">
            受注管理・出荷管理・在庫管理・マルチチャネル接続・売上分析など24機能を無料で提供。<br className="hidden sm:block" />
            「データを貯める・見るのは無料。データを活かす・判断するのが有料。」
          </p>

          <div className="grid grid-cols-3 gap-2 sm:gap-4 mb-6 sm:mb-10">
            {[
              { icon: BarChart3, label: "対応\nプラットフォーム", value: "16モール", desc: "Amazon・楽天・Yahoo!・Shopify・BASE など" },
              { icon: Zap, label: "無料機能数", value: "24機能", desc: "登録直後から使える9機能＋段階的アンロック15機能" },
              { icon: Star, label: "競合との違い", value: "完全無料", desc: "競合月額10,000円〜と同等以上の機能を無料提供" },
            ].map(({ icon: Icon, label, value, desc }) => (
              <div key={value} className="text-center p-3 sm:p-5 rounded-xl border bg-card" data-testid={`card-escms-stat-${value}`}>
                <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-primary mx-auto mb-1.5" />
                <p className="text-[9px] sm:text-xs text-muted-foreground mb-0.5 leading-tight whitespace-pre-line">{label}</p>
                <p className="text-base sm:text-xl font-bold mb-0.5 sm:mb-1">{value}</p>
                <p className="text-[9px] sm:text-xs text-muted-foreground leading-relaxed hidden sm:block">{desc}</p>
              </div>
            ))}
          </div>

          <div className="bg-muted/40 rounded-2xl p-4 sm:p-5 border">
            <p className="text-xs font-semibold text-muted-foreground mb-2.5">対応プラットフォーム（16）</p>
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {["Amazon JP", "楽天市場", "Yahoo!ショッピング", "Shopify", "BASE", "STORES", "カラーミーショップ", "メルカリShops", "au PAYマーケット", "MakeShop", "futureshop", "Qoo10", "WIX", "eBay", "Etsy", "Amazon US"].map((p) => (
                <Badge key={p} variant="secondary" className="text-[10px] sm:text-xs font-normal">{p}</Badge>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── 無料で案内しやすい理由 ─── */}
      <section className="py-10 sm:py-16 bg-primary text-primary-foreground border-t">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-6 sm:mb-10">
            <p className="text-xs font-semibold tracking-widest uppercase opacity-80 mb-2">なぜ無料のシステム紹介で1万円なのか</p>
            <h2 className="text-xl sm:text-2xl font-bold mb-2">無料で案内しやすい理由</h2>
            <p className="opacity-80 text-xs sm:text-sm max-w-xl mx-auto leading-relaxed">
              「無料ツールを紹介するだけで1万円」—— これがパートナーにとって最も動きやすい案件設計です。
            </p>
          </div>
          <div className="grid sm:grid-cols-3 gap-3 sm:gap-4">
            {[
              {
                title: "導入ハードルが低い",
                desc: "月額費用が不要なため、紹介先が検討に時間をかけず動きやすい。「とりあえず試してみよう」と動きやすい構造です。",
              },
              {
                title: "紹介導線がつくりやすい",
                desc: "「まずは無料で使ってみませんか」と案内しやすく、記事・LP・メルマガ・既存顧客へのご案内などに展開しやすい。",
              },
              {
                title: "営業負担がかからない",
                desc: "ご紹介者様は無料登録の案内まで。登録後のASP接続対応はすべて弊社が担当します。",
              },
            ].map(({ title, desc }) => (
              <div key={title} className="bg-white/10 rounded-xl p-4 sm:p-5" data-testid={`card-reason-${title}`}>
                <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 mb-2.5 opacity-80" />
                <h3 className="font-bold text-sm mb-1.5">{title}</h3>
                <p className="text-xs opacity-80 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── 紹介先のターゲット ─── */}
      <section className="py-10 sm:py-16 border-t">
        <div className="max-w-4xl mx-auto px-4">
          <SectionLabel>こんな紹介先に特に相性があります</SectionLabel>
          <h2 className="text-xl sm:text-2xl font-bold text-center mb-6 sm:mb-8">「無料で使えるツールがあります」<br className="hidden sm:block" />の一言で声をかけられます</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
            {[
              "ECサイトを運営している企業（複数モール運営が多いほど相性◎）",
              "複数チャネル管理に悩んでいる企業",
              "EC業務の効率化・属人化解消に課題がある企業",
              "運営負荷が増えてきた成長中のEC事業者",
              "業務整理や運営改善を検討している企業",
            ].map((item) => (
              <div key={item} className="flex items-start gap-2.5 p-3.5 rounded-xl border bg-card" data-testid="item-target-referral">
                <ChevronRight className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <span className="text-sm leading-relaxed">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── 流れ ─── */}
      <section className="py-10 sm:py-16 bg-muted/30 border-t">
        <div className="max-w-4xl mx-auto px-4">
          <SectionLabel>ご紹介から報酬発生までの流れ</SectionLabel>
          <h2 className="text-xl sm:text-2xl font-bold text-center mb-6 sm:mb-10">ステップで確認</h2>
          <div className="space-y-2.5 sm:space-y-3 max-w-2xl mx-auto">
            {[
              { step: "STEP 1", title: "一般紹介キャンペーンに申し込む", note: "", you: true, actor: null },
              { step: "STEP 2", title: "EC事業者様へESCMSをご案内し、無料登録または資料請求へつなぐ", note: "専用紹介リンク経由であれば、無料登録・資料請求どちらのルートでも紹介実績として紐づきます", you: true, actor: null },
              { step: "STEP 3", title: "紹介先のEC事業者様が直接無料登録・メール認証", note: "約2分で登録完了。面談・審査は一切不要", you: false, actor: "紹介先が対応" },
              { step: "STEP 4", title: "弊社がASP接続・初期設定をサポート", note: "", you: false, actor: "弊社が対応" },
              { step: "STEP 5", title: "ASP接続完了 → 成果報酬確定", note: "", you: false, actor: "弊社が確認" },
              { step: "STEP 6", title: "毎月末締め、翌々月10日に成果報酬・ボーナスをお支払い", note: "累計15,000円以上で支払い対象", you: true, actor: null },
            ].map(({ step, title, note, you, actor }, i) => (
              <div key={step} className="flex gap-2.5 sm:gap-4 items-start" data-testid={`item-step-${i + 1}`}>
                <div className={`flex-shrink-0 w-16 sm:w-20 text-center rounded-lg py-2 text-[10px] sm:text-xs font-bold ${you ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground border"}`}>
                  {step}
                </div>
                <div className="flex-1 bg-card border rounded-xl p-3 sm:p-4">
                  <p className="text-xs sm:text-sm font-medium leading-relaxed">{title}</p>
                  {note && <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">{note}</p>}
                  {!you && actor && <p className="text-[10px] text-primary mt-1 font-medium">{actor}</p>}
                </div>
              </div>
            ))}
          </div>
          <p className="text-center text-xs text-muted-foreground mt-4 sm:mt-6">
            <Info className="h-3.5 w-3.5 inline mr-1 align-middle" />
            紹介者様は送客まで。登録・ASP接続対応はすべて弊社または紹介先が行います。
          </p>
        </div>
      </section>

      {/* ─── 報酬テーブル ─── */}
      <section className="py-10 sm:py-16 border-t">
        <div className="max-w-4xl mx-auto px-4">
          <SectionLabel>報酬について</SectionLabel>
          <h2 className="text-xl sm:text-2xl font-bold text-center mb-2">2種類の報酬で収益が積み上がります</h2>
          <p className="text-center text-xs sm:text-sm text-muted-foreground mb-6 sm:mb-8">成果報酬（一回限り）＋継続報酬（毎月）の組み合わせで、長期収益につながります</p>

          {/* 継続報酬テーブル */}
          <div className="mb-6 sm:mb-10 rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:p-6" data-testid="block-recurring-reward">
            <div className="flex items-center gap-2 mb-3">
              <RefreshCw className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
              <h3 className="text-sm sm:text-base font-bold text-primary">継続報酬 — Standard ¥1,960/月 / Pro ¥5,960/月</h3>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mb-4 leading-relaxed">
              紹介先が有料プランを契約し続けている間、毎月末締めで継続報酬が発生します。紹介先がプランを解約するまで毎月受け取り続けられます。
            </p>
            <div className="rounded-xl border overflow-hidden bg-background" data-testid="table-recurring-reward">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/50 border-b">
                    <th className="text-left py-2.5 px-4 font-semibold">プラン</th>
                    <th className="text-right py-2.5 px-4 font-semibold">月額</th>
                    <th className="text-right py-2.5 px-4 font-semibold text-primary">継続報酬（月）</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { plan: "Standardプラン", monthly: "¥9,800", reward: "¥1,960" },
                    { plan: "Proプラン", monthly: "¥29,800", reward: "¥5,960" },
                  ].map(({ plan, monthly, reward }) => (
                    <tr key={plan} className="border-b last:border-0" data-testid={`row-recurring-${plan}`}>
                      <td className="py-3 px-4 font-medium">{plan}</td>
                      <td className="py-3 px-4 text-right tabular-nums text-muted-foreground">{monthly}/月</td>
                      <td className="py-3 px-4 text-right tabular-nums font-bold text-primary">{reward}/月</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-muted-foreground mt-3">
              ※ 継続報酬は毎月末締め・翌々月10日払い。紹介先がFreeプランに戻った・解約した時点で終了します。継続報酬は成果報酬と合算して支払われます。
            </p>

            {/* キャンペーン特典 */}
            <div className="mt-4 rounded-xl border border-amber-300/60 bg-amber-50 dark:bg-amber-500/10 dark:border-amber-500/30 p-3 sm:p-4" data-testid="block-campaign-notice">
              <div className="flex items-start gap-2.5">
                <Gift className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-amber-700 dark:text-amber-400 mb-0.5">キャンペーン特典 — 初年度継続報酬 50%上乗せ</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    キャンペーン期間中に初回無料登録が完了した案件は、初年度の継続報酬が50%増しで適用されます。新規・既存パートナーのいずれも対象です。2年目以降は通常継続報酬（上記の固定額）に移行します。
                  </p>
                </div>
              </div>
            </div>
          </div>

          <h3 className="text-base sm:text-lg font-bold text-center mb-4 sm:mb-6">成果報酬＋達成ボーナス（累計件数）</h3>

          {/* モバイル: カード表示 / デスクトップ: テーブル表示 */}
          <div className="sm:hidden space-y-2 mb-4">
            {[
              { label: "3件 ★", reward: "¥30,000", bonus: "¥5,000", total: "¥35,000", note: "", highlight: true },
              { label: "5件 ★★", reward: "¥50,000", bonus: "¥10,000", total: "¥65,000", note: "", highlight: true },
              { label: "10件 ★★★", reward: "¥100,000", bonus: "¥30,000", total: "¥145,000", note: "", highlight: true },
              { label: "20件 ★★★★", reward: "¥200,000", bonus: "¥100,000", total: "¥345,000", note: "", highlight: true },
            ].map(({ label, reward, bonus, total, note, highlight }) => (
              <div key={label} className={`rounded-xl border p-4 ${highlight ? "bg-primary/5 border-primary/30" : "bg-card"}`} data-testid={`row-reward-${label}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-sm">累計 {label}</span>
                  {highlight && <Badge className="text-[10px] bg-primary/10 text-primary border-primary/20 hover:bg-primary/10">ボーナス</Badge>}
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="text-[9px] text-muted-foreground mb-0.5">通常報酬</p>
                    <p className="text-xs font-semibold tabular-nums">{reward}</p>
                  </div>
                  <div>
                    <p className="text-[9px] text-muted-foreground mb-0.5">ボーナス</p>
                    <p className={`text-xs font-semibold tabular-nums ${bonus !== "—" ? "text-primary" : "text-muted-foreground"}`}>{bonus}</p>
                  </div>
                  <div>
                    <p className="text-[9px] text-muted-foreground mb-0.5">合計</p>
                    <p className="text-sm font-bold text-primary tabular-nums">{total}</p>
                    {note && <p className="text-[9px] text-muted-foreground">（{note}）</p>}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden sm:block overflow-x-auto rounded-xl border mb-4">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/50 border-b">
                  <th className="text-left py-3 px-4 font-semibold">累計承認件数</th>
                  <th className="text-right py-3 px-4 font-semibold">通常報酬</th>
                  <th className="text-right py-3 px-4 font-semibold">ボーナス</th>
                  <th className="text-right py-3 px-4 font-semibold text-primary">合計</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { label: "3件 ★", reward: "¥30,000", bonus: "¥5,000", total: "¥35,000", note: "", highlight: true },
                  { label: "5件 ★★", reward: "¥50,000", bonus: "¥10,000", total: "¥65,000", note: "", highlight: true },
                  { label: "10件 ★★★", reward: "¥100,000", bonus: "¥30,000", total: "¥145,000", note: "", highlight: true },
                  { label: "20件 ★★★★", reward: "¥200,000", bonus: "¥100,000", total: "¥345,000", note: "", highlight: true },
                ].map(({ label, reward, bonus, total, note, highlight }) => (
                  <tr key={label} className={`border-b last:border-0 ${highlight ? "bg-primary/5" : ""}`} data-testid={`row-reward-${label}-desktop`}>
                    <td className="py-3.5 px-4 font-medium">
                      {label}
                      {highlight && <Badge className="ml-2 text-[10px] bg-primary/10 text-primary border-primary/20 hover:bg-primary/10">ボーナス</Badge>}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums">{reward}</td>
                    <td className={`py-3.5 px-4 text-right tabular-nums font-medium ${bonus !== "—" ? "text-primary" : "text-muted-foreground"}`}>{bonus}</td>
                    <td className="py-3.5 px-4 text-right tabular-nums font-bold text-primary">{total}{note && <span className="text-[10px] text-muted-foreground font-normal ml-1">({note})</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-muted-foreground mt-2 sm:mt-4 text-center">
            ボーナスは累計承認件数ベースで発生します（月間リセットなし）。各ボーナスは1回限りです。
          </p>

          {/* 報酬条件 */}
          <div className="mt-5 sm:mt-8 grid sm:grid-cols-2 gap-2 sm:gap-4">
            {[
              { label: "成果報酬の発生条件", value: "ご紹介先が無料登録→ASP接続完了が確認できた時点" },
              { label: "継続報酬の発生条件", value: "紹介先が有料プランを契約している毎月末締め。Standard ¥1,960/月・Pro ¥5,960/月を翌々月10日払い" },
              { label: "継続報酬の終了", value: "紹介先がFreeプランへの変更または解約・退会した時点で終了。一度終了した継続報酬は復活しません" },
              { label: "紹介者様の対応範囲", value: "無料登録または資料請求につながるご案内まで（専用リンク経由でどちらも紐づきます）" },
              { label: "支払いサイクル", value: "毎月末締め、翌々月10日払い（例：1月承認→3月10日払い）" },
              { label: "最低支払額", value: "累計15,000円以上で支払い対象。未達分は翌月以降へ繰越" },
              { label: "失効条件", value: "最終成果発生日から12か月間、新たな承認成果が発生しない場合、未払い報酬は失効" },
              { label: "対象外", value: "既存利用企業・すでに弊社と接点のある企業・同一企業の重複紹介・不正行為と判断した場合" },
            ].map(({ label, value }) => (
              <div key={label} className="p-3.5 sm:p-4 rounded-xl border bg-card" data-testid={`item-condition-${label}`}>
                <p className="text-xs font-semibold text-muted-foreground mb-1">{label}</p>
                <p className="text-xs sm:text-sm leading-relaxed">{value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── パートナー紹介特典 ─── */}
      <section className="py-8 sm:py-10 border-t bg-muted/20">
        <div className="max-w-4xl mx-auto px-4">
          <div className="max-w-2xl mx-auto rounded-2xl border border-dashed border-muted-foreground/30 bg-card p-4 sm:p-6" data-testid="block-tier2-notice">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 mt-0.5">
                <Users className="h-5 w-5 text-muted-foreground" />
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-foreground">パートナー紹介特典について</h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  ESCMSでは、EC事業者のご紹介に加えて、新しいパートナーをご紹介いただいた方向けの特典もご用意しています。ご紹介いただいた新規パートナーが、登録後に初回の承認成果を達成した場合、紹介元の方へ<span className="font-semibold text-foreground">5,000円の特典報酬</span>をお支払いします。
                </p>
                <div className="space-y-1 pt-0.5">
                  <p className="text-[11px] text-muted-foreground">※ 本制度は1階層のみ対象です。</p>
                  <p className="text-[11px] text-muted-foreground">※ 登録のみでは報酬は発生しません。</p>
                </div>
                <Link href="/partner-tier2">
                  <span className="inline-flex items-center gap-1 text-xs text-primary hover:underline cursor-pointer mt-1">
                    制度の詳細はこちら
                    <ChevronRight className="h-3 w-3" />
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── FAQ ─── */}
      <section className="py-10 sm:py-16 bg-muted/30 border-t">
        <div className="max-w-3xl mx-auto px-4">
          <SectionLabel>よくある質問</SectionLabel>
          <h2 className="text-xl sm:text-2xl font-bold text-center mb-5 sm:mb-8">FAQ</h2>
          <Accordion type="single" collapsible className="space-y-2">
            {[
              {
                q: "ESCMSは本当に無料ですか？",
                a: "はい。受注管理・出荷管理・在庫管理・マルチチャネル接続・売上分析・送り状連携など24の機能すべてを無料でご利用いただけます。有料プランはSKU別利益分析・AI分析・経営判断支援など高度な機能が必要な方向けで、移行は任意です。",
              },
              {
                q: "紹介先に費用負担をかけますか？",
                a: "基本的にかかりません。ESCMSの基本機能はすべて無料です。「無料で試してみて」と気軽に声をかけていただけます。",
              },
              {
                q: "自分で商談しないといけませんか？",
                a: "いいえ。ご紹介者様には、無料登録または資料請求につながるご案内までをお願いしています。専用紹介リンク経由であればどちらのルートでも紹介実績として紐づきます。登録以降の対応は弊社がサポートします。",
              },
              {
                q: "登録だけで報酬は発生しますか？",
                a: "発生しません。ASP接続完了が確認できた時点で報酬が発生します。",
              },
              {
                q: "継続報酬とはどのような仕組みですか？",
                a: "紹介先が有料プランを契約している間、毎月末締めで継続報酬が発生します。Standard（¥9,800/月）なら¥1,960/月、Pro（¥29,800/月）なら¥5,960/月です。紹介先がFreeプランに戻るか解約するまで毎月受け取り続けられます。",
              },
              {
                q: "継続報酬はいつ終了しますか？",
                a: "紹介先がFreeプランへ変更または解約・退会した時点で終了します。一度終了した継続報酬は、同じ紹介先が再度有料プランに加入しても復活しません。",
              },
              {
                q: "1件成果が出たらすぐ支払われますか？",
                a: "支払いは毎月末締め・翌々月10日払いです。また、累計承認報酬が15,000円以上になった時点で支払い対象となります。継続報酬も同じサイクルで合算して支払われます。",
              },
              {
                q: "支払いはいつですか？",
                a: "毎月末日締め、翌々月10日のお支払いです。例：1月中の承認成果は3月10日のお支払いとなります。",
              },
              {
                q: "個人でも参加できますか？",
                a: "はい。個人・法人問わずご参加いただけます。ただし未成年の方は法定代理人の同意が必要です。",
              },
              {
                q: "知人を複数人紹介してもいいですか？",
                a: "はい、何人でもご紹介いただけます。累計件数が増えるほどボーナスも増えるため、積極的にご紹介ください。",
              },
              {
                q: "既にESCMSを使っている企業を紹介できますか？",
                a: "残念ながら、申込時点でESCMSをご利用中の企業、または弊社との接触履歴がある企業は対象外となります。",
              },
              {
                q: "パートナーを紹介した場合の特典はありますか？",
                a: "はい。新しいパートナーをご紹介いただき、その方が登録後に初回の承認成果を達成した場合、紹介元の方へ5,000円をお支払いします。なお、本制度は1階層のみを対象としており、登録のみでは報酬は発生しません。",
                link: { href: "/partner-tier2", label: "2ティア報酬制度の詳細はこちら" },
              },
              {
                q: "紹介パートナー規約を確認したい",
                a: "",
                link: { href: "/partner-terms", label: "紹介パートナー規約はこちらからご確認いただけます" },
              },
            ].map(({ q, a, link }, i) => (
              <AccordionItem key={i} value={`item-${i}`} className="bg-card border rounded-xl px-1 overflow-hidden" data-testid={`faq-item-${i}`}>
                <AccordionTrigger className="px-4 py-3.5 sm:py-4 text-sm font-medium text-left hover:no-underline [&>svg]:shrink-0">
                  <span className="text-primary font-bold mr-2 shrink-0">Q.</span>
                  <span className="flex-1 text-left leading-relaxed">{q}</span>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-3.5 sm:pb-4">
                  <div className="flex gap-2">
                    <span className="text-muted-foreground font-bold shrink-0 text-sm">A.</span>
                    <div className="text-sm text-muted-foreground leading-relaxed">
                      {a && <p>{a}</p>}
                      {link && (
                        <Link href={link.href}>
                          <span className="text-primary underline underline-offset-2 cursor-pointer hover:opacity-80 transition-opacity">{link.label}</span>
                        </Link>
                      )}
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* ─── 申し込みフォーム ─── */}
      <section id="apply-form" className="py-10 sm:py-16 border-t">
        <div className="max-w-xl mx-auto px-4">
          <SectionLabel>無料参加申し込み</SectionLabel>
          <h2 className="text-xl sm:text-2xl font-bold text-center mb-2">パートナープログラムに申し込む</h2>
          <p className="text-center text-xs sm:text-sm text-muted-foreground mb-6 sm:mb-8">
            ご入力後、弊社よりご連絡いたします。参加は無料、いつでも退会できます。
          </p>

          {submitted ? (
            <div className="text-center py-10 sm:py-16">
              <div className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full bg-primary/10 mx-auto mb-4">
                <CheckCircle className="h-7 w-7 sm:h-8 sm:w-8 text-primary" />
              </div>
              <h3 className="text-lg font-bold mb-2">お申し込みありがとうございます</h3>
              <p className="text-sm text-muted-foreground">担当者より3営業日以内にご連絡いたします。</p>
            </div>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" data-testid="form-apply">
                <FormField
                  control={form.control}
                  name="companyName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm">お名前・屋号 <span className="text-destructive">*</span></FormLabel>
                      <FormControl>
                        <Input placeholder="山田 太郎 / 株式会社〇〇" {...field} data-testid="input-company-name" />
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
                      <FormLabel className="text-sm">担当者名 <span className="text-destructive">*</span></FormLabel>
                      <FormControl>
                        <Input placeholder="山田 太郎" {...field} data-testid="input-contact-name" />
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
                      <FormLabel className="text-sm">メールアドレス <span className="text-destructive">*</span></FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="your@email.com" {...field} data-testid="input-email" />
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
                      <FormLabel className="text-sm">電話番号（任意）</FormLabel>
                      <FormControl>
                        <Input type="tel" placeholder="090-0000-0000" {...field} data-testid="input-phone" />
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
                      <FormLabel className="text-sm">ご紹介の背景・メッセージ（任意）</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="EC事業者様とのつながりや、ご紹介の背景などをお聞かせください。"
                          rows={4}
                          {...field}
                          data-testid="textarea-message"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <p className="text-xs text-muted-foreground text-center leading-relaxed">
                  申し込みをもって
                  <Link href="/partner-terms">
                    <span className="text-primary underline underline-offset-2 cursor-pointer mx-1 hover:opacity-80 transition-opacity">紹介パートナー規約</span>
                  </Link>
                  および
                  <Link href="/privacy">
                    <span className="text-primary underline underline-offset-2 cursor-pointer ml-1 hover:opacity-80 transition-opacity">プライバシーポリシー</span>
                  </Link>
                  に同意したものとみなします。
                </p>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full text-sm sm:text-base"
                  disabled={mutation.isPending}
                  data-testid="button-submit"
                >
                  {mutation.isPending ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" />送信中...</>
                  ) : (
                    <><Mail className="mr-2 h-4 w-4" />申し込みを送信する</>
                  )}
                </Button>
              </form>
            </Form>
          )}
        </div>
      </section>

      {/* ─── フッター ─── */}
      <footer className="border-t py-6 sm:py-8 bg-muted/20">
        <div className="max-w-5xl mx-auto px-4 flex flex-col items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary">
              <ShoppingBag className="h-3.5 w-3.5 text-primary-foreground" />
            </div>
            <span className="font-bold text-sm">ESCMS</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
            <Link href="/partner-terms"><span className="hover:text-foreground cursor-pointer transition-colors font-medium">紹介パートナー規約</span></Link>
            <Link href="/privacy"><span className="hover:text-foreground cursor-pointer transition-colors">プライバシーポリシー</span></Link>
            <Link href="/terms"><span className="hover:text-foreground cursor-pointer transition-colors">利用規約</span></Link>
            <Link href="/tokusho"><span className="hover:text-foreground cursor-pointer transition-colors">特定商取引法</span></Link>
            <Link href="/contact"><span className="hover:text-foreground cursor-pointer transition-colors">お問い合わせ</span></Link>
          </div>
          <p className="text-xs text-muted-foreground">© 2025 ESCMS. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
