import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useSeoMeta } from "@/hooks/use-seo-meta";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  ShoppingBag,
  Package,
  RefreshCw,
  Shield,
  BarChart3,
  CheckCircle,
  ArrowRight,
  Users,
  ClipboardList,
  Truck,
  LayoutDashboard,
  Boxes,
  Zap,
  Mail,
  TrendingUp,
  BookOpen,
  Infinity,
  Bell,
  Brain,
  Activity,
  Webhook,
  Key,
  LifeBuoy,
  Star,
  Crown,
  Sparkles,
  ArrowUpDown,
  Upload,
  DollarSign,
  MessageSquare,
  RotateCcw,
  Printer,
  XCircle,
  Minus,
  FileText,
  Calendar,
  Handshake,
  Rocket,
  Warehouse,
  Tag,
  Lock,
  Unlock,
  ChevronRight,
  Gift,
  Target,
  Globe,
  Menu,
  Bot,
  ClipboardCheck,
  HelpCircle,
  Lightbulb,
  GitCompare,
  Search,
  ChevronDown,
} from "lucide-react";
import { SiAmazon, SiShopify, SiWix } from "react-icons/si";
import heroImage from "../assets/images/hero-ecommerce.png";
import { Progress } from "@/components/ui/progress";

export default function Landing() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileNavGroup, setMobileNavGroup] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  useSeoMeta({
    title: "ESCMS - 16ECプラットフォーム受注一元管理 + AIO（AI検索最適化）",
    description:
      "Amazon・楽天・Shopifyなど16ECプラットフォームの受注を無料で一元管理。AIO（AI Indexing Optimization）でChatGPT・GeminiにあなたのEC商品を選ばせる。無料から始められるマルチチャネルEC管理SaaS。",
    canonical: "https://escms.work/",
    keywords:
      "EC一元管理,受注管理,Amazon,楽天,Shopify,AIO,AI検索最適化,AI Indexing Optimization,ChatGPT,EC SaaS,マルチチャネル",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: "ESCMS",
        alternateName: "Ecommerce Strategic Control Management System",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: "https://escms.work",
        offers: [
          { "@type": "Offer", name: "Freeプラン", price: "0", priceCurrency: "JPY", description: "受注・出荷・在庫・顧客管理など24機能が永久無料。クレジットカード不要。" },
          { "@type": "Offer", name: "Standardプラン", price: "9800", priceCurrency: "JPY", description: "SKU利益分析・AIO・自動化ルール・価格自動ルール・広告費管理など" },
          { "@type": "Offer", name: "Proプラン", price: "29800", priceCurrency: "JPY", description: "経営判断OS・AI分析（GPT-4o）・シミュレーター・月次自動レポートなど" },
        ],
        description: "Amazon・楽天・Shopifyなど16のECプラットフォームの受注を一元管理するSaaS。AIO（AI Indexing Optimization）でChatGPT・Gemini・ClaudeにEC商品を推薦させる機能も搭載。",
        featureList: [
          "16ECプラットフォーム対応（Amazon JP/US・楽天・Shopify・Yahoo!・BASE・カラーミー・Qoo10・eBay・Etsy・MakeShop・WIX・auPAY・メルカリShops・STORES・futureshop）",
          "受注一元管理・自動15分同期",
          "出荷管理・送り状連携（ヤマト/佐川/日本郵便）",
          "在庫管理・低在庫アラート・CSV取込",
          "AIO（AI Indexing Optimization）- ChatGPT/Gemini/Claudeへの商品最適化",
          "SKU別利益分析・LTV分析（Standard以上）",
          "自動化ルール（ノーコード）・価格自動ルール（Standard以上）",
          "経営判断OS・AI分析 GPT-4o搭載（Pro）",
        ],
        provider: { "@type": "Organization", name: "株式会社LEADMARK", url: "https://escms.work" },
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "無料プランで何ができますか？",
            acceptedAnswer: { "@type": "Answer", text: "受注管理・出荷登録・在庫管理・16プラットフォームとのAPI接続など9つのコア機能がずっと無料で使えます。さらに使い込むほど顧客管理・分析・SKUマッピングなど15の追加機能が条件達成で自動アンロックされます。クレジットカード不要です。" },
          },
          {
            "@type": "Question",
            name: "AIOとSEOの違いは何ですか？",
            acceptedAnswer: { "@type": "Answer", text: "SEOはGoogleやYahoo!などの検索エンジン向けの最適化です。AIO（AI Indexing Optimization）はChatGPT・Gemini・Claudeなど生成AIチャットボット向けの最適化で、「〇〇に最適な商品を教えて」という質問に対してAIがあなたの商品を推薦しやすくする新しい施策です。" },
          },
          {
            "@type": "Question",
            name: "Amazon（または楽天）だけでも使えますか？",
            acceptedAnswer: { "@type": "Answer", text: "はい、1プラットフォームからでも利用できます。複数プラットフォームを追加するほど一元管理の効果が高まりますが、まず1チャネルで試してみてください。" },
          },
          {
            "@type": "Question",
            name: "既存のOMS・基幹システムと併用できますか？",
            acceptedAnswer: { "@type": "Answer", text: "Standard以上のプランではWebhookと公開REST APIを提供しています。既存システムへのデータ連携・イベント通知が可能です。詳細はお問い合わせください。" },
          },
          {
            "@type": "Question",
            name: "データはどのくらい安全ですか？",
            acceptedAnswer: { "@type": "Answer", text: "EC APIキーはAES暗号化して保存。通信はTLS/HTTPS。セッション認証＋TOTP二要素認証に対応。マルチテナント分離でデータは組織ごとに完全隔離されます。" },
          },
          {
            "@type": "Question",
            name: "いつでも解約できますか？",
            acceptedAnswer: { "@type": "Answer", text: "はい、いつでも解約できます。有料プランは月単位の契約で、解約後も当月末まで利用可能。データはエクスポートしてから解約できます。" },
          },
          {
            "@type": "Question",
            name: "Standardプランに上げると何が変わりますか？",
            acceptedAnswer: { "@type": "Answer", text: "SKU別利益分析・LTV分析・自動化ルール・AIO（商品データ診断・FAQ生成・ヘルススコア・改善提案）・価格自動ルールなどが使えるようになります。月額¥9,800（SKU 3,000まで）、Proは¥29,800（SKU無制限）です。" },
          },
        ],
      },
    ],
  });

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("revealed");
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -50px 0px" }
    );
    document.querySelectorAll(".scroll-reveal").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const faqItems = [
    {
      q: "無料プランで何ができますか？",
      a: "受注管理・出荷登録・在庫管理・16プラットフォームとのAPI接続など9つのコア機能がずっと無料で使えます。さらに使い込むほど顧客管理・分析・SKUマッピングなど15の追加機能が条件達成で自動アンロックされます。クレジットカード不要です。",
    },
    {
      q: "AIOとSEOの違いは何ですか？",
      a: "SEOはGoogleやYahoo!などの検索エンジン向けの最適化です。AIO（AI Indexing Optimization）はChatGPT・Gemini・Claudeなど生成AIチャットボット向けの最適化で、「〇〇に最適な商品を教えて」という質問に対してAIがあなたの商品を推薦しやすくする新しい施策です。",
    },
    {
      q: "Amazon（または楽天）だけでも使えますか？",
      a: "はい、1プラットフォームからでも利用できます。複数プラットフォームを追加するほど一元管理の効果が高まりますが、まず1チャネルで試してみてください。",
    },
    {
      q: "既存のOMS・基幹システムと併用できますか？",
      a: "Standard以上のプランではWebhookと公開REST APIを提供しています。既存システムへのデータ連携・イベント通知が可能です。詳細はお問い合わせください。",
    },
    {
      q: "データはどのくらい安全ですか？",
      a: "EC APIキーはAES暗号化して保存。通信はTLS/HTTPS。セッション認証＋TOTP二要素認証に対応。マルチテナント分離でデータは組織ごとに完全隔離されます。",
    },
    {
      q: "いつでも解約できますか？",
      a: "はい、いつでも解約できます。有料プランは月単位の契約で、解約後も当月末まで利用可能。データはエクスポートしてから解約できます。",
    },
    {
      q: "Standardプランに上げると何が変わりますか？",
      a: "SKU別利益分析・LTV分析・自動化ルール・AIO（商品データ診断・FAQ生成・ヘルススコア・改善提案）・価格自動ルールなどが使えるようになります。月額¥9,800（SKU 3,000まで）、Proは¥29,800（SKU無制限）です。",
    },
  ];

  const navLinks = [
    { href: "#how-it-works", label: "仕組み", testId: "link-nav-how" },
    { href: "#phase1", label: "すぐ使える機能", testId: "link-nav-phase1" },
    { href: "#phase2", label: "アンロック機能", testId: "link-nav-phase2" },
    { href: "#phase3", label: "みんなで解放", testId: "link-nav-phase3" },
    { href: "#platforms", label: "対応プラットフォーム", testId: "link-nav-platforms" },
    { href: "#aio", label: "AIO", testId: "link-nav-aio" },
    { href: "#comparison", label: "比較表", testId: "link-nav-comparison" },
  ];

  const platforms = [
    { icon: SiAmazon, name: "Amazon JP", color: "text-orange-500" },
    { icon: SiAmazon, name: "Amazon US", color: "text-orange-500" },
    { icon: SiShopify, name: "Shopify", color: "text-green-500" },
    { icon: SiWix, name: "WIX", color: "text-blue-500" },
    { icon: ShoppingBag, name: "楽天市場", color: "text-red-500" },
    { icon: ShoppingBag, name: "Yahoo!ショッピング", color: "text-yellow-600" },
    { icon: ShoppingBag, name: "au PAY マーケット", color: "text-orange-600" },
    { icon: ShoppingBag, name: "メルカリShops", color: "text-red-500" },
    { icon: ShoppingBag, name: "BASE", color: "text-yellow-500" },
    { icon: ShoppingBag, name: "STORES", color: "text-emerald-500" },
    { icon: ShoppingBag, name: "カラーミーショップ", color: "text-pink-500" },
    { icon: ShoppingBag, name: "MakeShop", color: "text-indigo-600" },
    { icon: ShoppingBag, name: "futureshop", color: "text-cyan-500" },
    { icon: ShoppingBag, name: "Qoo10", color: "text-rose-500" },
    { icon: ShoppingBag, name: "eBay", color: "text-blue-600" },
    { icon: ShoppingBag, name: "Etsy", color: "text-orange-500" },
  ];

  const phase1Features = [
    { icon: LayoutDashboard, title: "ダッシュボード", description: "売上推移・注文数・在庫状況をリアルタイム表示" },
    { icon: ShoppingBag, title: "受注管理", description: "16プラットフォームの注文を一元管理" },
    { icon: RefreshCw, title: "マルチチャネル接続", description: "各ECプラットフォームとのAPI接続・データ同期" },
    { icon: Package, title: "出荷管理・一括出荷登録", description: "個別・一括で出荷登録、ECへ自動通知" },
    { icon: Boxes, title: "在庫管理・CSV取込", description: "商品マスター・在庫追跡・CSV一括取込" },
    { icon: Users, title: "メンバー管理", description: "4段階ロールでアクセス権限を最適化" },
    { icon: LifeBuoy, title: "サポートチケット", description: "アプリ内からサポートに問い合わせ" },
    { icon: BookOpen, title: "マニュアル・FAQ", description: "6カテゴリ50セクション超・29件のFAQ" },
    { icon: Activity, title: "同期ログ", description: "データ同期の実行履歴・エラーを確認" },
  ];

  const phase2Features = [
    {
      icon: Users,
      title: "顧客管理・名寄せ",
      featureKey: "customers",
      condition: "注文データ同期50件以上",
      benefit: "メールアドレスベースの顧客名寄せ、購入履歴追跡、リピーター分析",
      progress: 65,
    },
    {
      icon: BarChart3,
      title: "売上・利益分析",
      featureKey: "analytics",
      condition: "モール接続2つ以上 & 同期7日経過",
      benefit: "クロスプラットフォームの利益分析、商品別ランキング、LTV分析",
      progress: 40,
    },
    {
      icon: FileText,
      title: "高度なレポート",
      featureKey: "reports",
      condition: "ダッシュボード訪問10回以上",
      benefit: "プラットフォーム比較、売上トレンド、売れ筋商品ランキング",
      progress: 80,
    },
    {
      icon: Tag,
      title: "SKUマッピング",
      featureKey: "sku_mappings",
      condition: "接続モール2つ以上 & 商品同期あり",
      benefit: "異なるプラットフォーム間のSKU紐付け、同一商品の横断把握",
      progress: 50,
    },
    {
      icon: Upload,
      title: "CSVエクスポート",
      featureKey: "csv_export",
      condition: "分析ページ訪問3回以上",
      benefit: "注文・商品・分析データのCSV出力が無制限",
      progress: 33,
    },
    {
      icon: Printer,
      title: "送り状連携",
      featureKey: "carrier",
      condition: "出荷登録10件以上",
      benefit: "ヤマト・佐川・日本郵便の送り状自動出力",
      progress: 70,
    },
  ];

  const phase3Features = [
    {
      icon: Activity,
      title: "異常検知（INSIGHT）",
      featureKey: "insights",
      trigger: "100社達成",
      description: "統計的異常検知で需要スパイク・欠品リスク・売上異常を自動検出",
    },
    {
      icon: TrendingUp,
      title: "在庫履歴・回転率",
      featureKey: "inventory_history",
      trigger: "300社達成",
      description: "日次スナップショット、在庫回転率・消化率の自動算出",
    },
    {
      icon: Warehouse,
      title: "倉庫連携",
      featureKey: "warehouses",
      trigger: "500社達成",
      description: "FBA・OpenLogi・StockCrewと連携し出荷指示・追跡番号を自動取得",
    },
    {
      icon: FileText,
      title: "出品テンプレート",
      featureKey: "listing_templates",
      trigger: "1,000社達成",
      description: "HTMLテンプレートで商品説明を効率作成、変数展開・プレビュー対応",
    },
    {
      icon: ClipboardList,
      title: "発注・仕入管理",
      featureKey: "purchase_orders",
      trigger: "1,000社達成",
      description: "仕入先マスタ管理、発注書作成、入荷処理、在庫配分ルール",
    },
    {
      icon: Users,
      title: "顧客マージ",
      featureKey: "customer_merge",
      trigger: "1,000社達成",
      description: "重複顧客の統合。購入履歴を維持したまま顧客レコードを統合",
    },
  ];

  const paidFeatures = [
    {
      tier: "Standard（SKU 3,000まで）",
      features: [
        "詳細利益分析（SKU別）・チャネル別利益分析",
        "正確なLTV分析（顧客セグメント別）・高精度ROAS分析",
        "SKU横断最適化・ABC分析・在庫最適化・在庫ロス分析",
        "価格自動ルール（固定額上乗せ・割合・最安値合わせ・利益率確保の4種類）",
        "依存度分析（HHI集中度・チャネル依存リスク評価）",
        "アラートシステム（利益率低下・売上急減・欠品リスク検知）",
        "自動処理ルール（ノーコード・受注処理自動化）",
        "メール自動配信・テンプレート管理",
        "広告費管理・広告効果レポート（高度）",
        "キャッシュフロー分析（基礎）・改善優先度ランキング",
        "AIO: 商品データ診断・FAQ自動生成・ヘルススコア・改善提案",
      ],
    },
    {
      tier: "Pro（SKU無制限）",
      features: [
        "経営判断OS（6つのエンジンによるデータドリブン経営支援）",
        "AI分析（GPT-4o搭載）・改善施策自動提案・高度インサイト",
        "シミュレーション（売上・在庫・広告投資・利益予測）",
        "月次自動レポート生成・会議用PDF出力・KPI自動要約",
        "AIO Pro: AI流入計測・商品説明再構成（GPT-4o）・競合比較分析",
      ],
    },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <img src="/escms-logo.png" alt="ESCMS" className="h-9 w-auto" data-testid="img-logo" />
            <span className="text-xl font-bold" data-testid="text-logo">ESCMS</span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm">
            {navLinks.map((link) => (
              <a key={link.href} href={link.href} className="text-muted-foreground hover:text-foreground" data-testid={link.testId}>{link.label}</a>
            ))}
            <Link href="/manual" className="text-muted-foreground hover:text-foreground" data-testid="link-nav-manual">マニュアル</Link>
            <Link href="/features" className="text-muted-foreground hover:text-foreground" data-testid="link-nav-features">機能ガイド</Link>
          </nav>
          <div className="flex items-center gap-2 md:gap-4">
            <ThemeToggle />
            <Link href="/auth" className="hidden md:inline-flex">
              <Button data-testid="button-login">ログイン</Button>
            </Link>
            <button
              className="md:hidden p-2 rounded-md hover:bg-muted transition-colors"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="メニューを開く"
              data-testid="button-mobile-menu"
            >
              {mobileMenuOpen ? <XCircle className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t bg-background" data-testid="mobile-nav-menu">
            <nav className="container mx-auto px-4 py-3 flex flex-col gap-0.5">
              {/* グループ1: 機能紹介 */}
              <button
                className="flex items-center justify-between text-sm py-3 px-2 rounded-md text-foreground font-medium hover:bg-muted transition-colors"
                onClick={() => setMobileNavGroup(mobileNavGroup === "features" ? null : "features")}
                data-testid="mobile-nav-group-features"
              >
                <span>機能紹介</span>
                <ChevronDown className={`h-4 w-4 transition-transform ${mobileNavGroup === "features" ? "rotate-180" : ""}`} />
              </button>
              {mobileNavGroup === "features" && (
                <div className="pl-3 border-l ml-2 mb-1 flex flex-col gap-0.5">
                  {[
                    { href: "#phase1", label: "すぐ使える機能", testId: "link-nav-phase1" },
                    { href: "#phase2", label: "アンロック機能", testId: "link-nav-phase2" },
                    { href: "#phase3", label: "みんなで解放", testId: "link-nav-phase3" },
                    { href: "#aio", label: "AIO（AI検索最適化）", testId: "link-nav-aio" },
                  ].map((link) => (
                    <a
                      key={link.href}
                      href={link.href}
                      className="text-sm py-2.5 px-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                      data-testid={`mobile-${link.testId}`}
                      onClick={() => { setMobileMenuOpen(false); setMobileNavGroup(null); }}
                    >
                      {link.label}
                    </a>
                  ))}
                </div>
              )}
              {/* グループ2: 参照・比較 */}
              <button
                className="flex items-center justify-between text-sm py-3 px-2 rounded-md text-foreground font-medium hover:bg-muted transition-colors"
                onClick={() => setMobileNavGroup(mobileNavGroup === "reference" ? null : "reference")}
                data-testid="mobile-nav-group-reference"
              >
                <span>比較・参照</span>
                <ChevronDown className={`h-4 w-4 transition-transform ${mobileNavGroup === "reference" ? "rotate-180" : ""}`} />
              </button>
              {mobileNavGroup === "reference" && (
                <div className="pl-3 border-l ml-2 mb-1 flex flex-col gap-0.5">
                  {[
                    { href: "#how-it-works", label: "仕組み", testId: "link-nav-how" },
                    { href: "#platforms", label: "対応プラットフォーム", testId: "link-nav-platforms" },
                    { href: "#comparison", label: "比較表", testId: "link-nav-comparison" },
                    { href: "#faq", label: "よくある質問", testId: "link-nav-faq" },
                  ].map((link) => (
                    <a
                      key={link.href}
                      href={link.href}
                      className="text-sm py-2.5 px-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                      data-testid={`mobile-${link.testId}`}
                      onClick={() => { setMobileMenuOpen(false); setMobileNavGroup(null); }}
                    >
                      {link.label}
                    </a>
                  ))}
                </div>
              )}
              {/* ガイド */}
              <div className="flex flex-col gap-0.5">
                <Link
                  href="/manual"
                  className="text-sm py-3 px-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  data-testid="mobile-link-nav-manual"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  マニュアル
                </Link>
                <Link
                  href="/features"
                  className="text-sm py-3 px-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  data-testid="mobile-link-nav-features"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  機能ガイド
                </Link>
              </div>
              <div className="pt-3 border-t mt-2">
                <Link href="/auth" onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full" data-testid="button-login-mobile">ログイン</Button>
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">
        <section className="relative py-20 md:py-32 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/10" />
          <div className="container mx-auto px-4 relative">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div className="text-center lg:text-left">
                <div className="mb-6 flex flex-wrap gap-2 justify-center lg:justify-start">
                  <Badge className="text-sm px-4 py-1.5 bg-green-600 hover:bg-green-700 text-white" data-testid="badge-free">
                    <Infinity className="h-4 w-4 mr-1.5" />
                    ずっと無料
                  </Badge>
                  <Badge variant="secondary" className="text-sm px-3 py-1.5" data-testid="badge-unlock">
                    <Unlock className="h-4 w-4 mr-1.5" />
                    使うほど機能が増える
                  </Badge>
                </div>
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
                  <span className="text-primary">使うほど育つ</span>
                  <br />
                  EC統合プラットフォーム
                </h1>
                <p className="text-lg md:text-xl text-muted-foreground mb-4 leading-relaxed">
                  登録した日から<span className="font-semibold text-foreground">9つの基盤機能</span>がすぐに使えます。
                  使い続けるほど、新しい機能が<span className="font-semibold text-foreground">自動でアンロック</span>。
                  課金は一切ありません。
                </p>
                <p className="text-sm text-muted-foreground mb-8">
                  注文同期 → 顧客管理が解放 / モール接続 → 分析が解放 / 出荷登録 → 送り状連携が解放
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                  <Link href="/register">
                    <Button size="lg" className="gap-2" data-testid="button-get-started">
                      無料で申し込む
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link href="/apply?type=consultation">
                    <Button size="lg" variant="outline" className="gap-2" data-testid="button-consult">
                      <MessageSquare className="h-4 w-4" />
                      まずは相談する
                    </Button>
                  </Link>
                </div>
              </div>
              <div className="flex justify-center lg:justify-end">
                <img
                  src={heroImage}
                  alt="EC受注一元管理のイメージ"
                  className="w-full max-w-lg rounded-md"
                  data-testid="img-hero"
                />
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="py-20 bg-muted/30 scroll-mt-20 scroll-reveal">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <Badge variant="secondary" className="mb-4" data-testid="badge-how">
                <Gift className="h-3.5 w-3.5 mr-1.5" />
                ESCMSの仕組み
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-heading-how">使うほど、できることが増える</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                ESCMSは「段階的アンロック」モデルを採用。登録直後は9つの基盤機能からスタートし、
                使い続けるだけで残り8つの高度な機能が自動的に解放されます。
              </p>
            </div>

            <div className="max-w-4xl mx-auto">
              <div className="grid md:grid-cols-3 gap-8">
                <Card className="text-center border-green-200 dark:border-green-800" data-testid="card-step-1">
                  <CardContent className="p-6">
                    <div className="w-14 h-14 rounded-full bg-green-100 dark:bg-green-950 flex items-center justify-center mx-auto mb-4">
                      <Rocket className="h-7 w-7 text-green-600 dark:text-green-400" />
                    </div>
                    <div className="text-xs font-bold text-green-600 dark:text-green-400 mb-2">STEP 1</div>
                    <h3 className="font-semibold text-lg mb-2">登録してすぐ使う</h3>
                    <p className="text-sm text-muted-foreground">
                      9つの基盤機能が即日利用可能。受注管理・出荷・在庫管理・同期をすぐに開始。
                    </p>
                  </CardContent>
                </Card>

                <Card className="text-center border-blue-200 dark:border-blue-800" data-testid="card-step-2">
                  <CardContent className="p-6">
                    <div className="w-14 h-14 rounded-full bg-blue-100 dark:bg-blue-950 flex items-center justify-center mx-auto mb-4">
                      <Target className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="text-xs font-bold text-blue-600 dark:text-blue-400 mb-2">STEP 2</div>
                    <h3 className="font-semibold text-lg mb-2">条件を達成する</h3>
                    <p className="text-sm text-muted-foreground">
                      普段の業務で自然と条件をクリア。注文の同期、モール接続、出荷登録など日常操作がトリガーに。
                    </p>
                  </CardContent>
                </Card>

                <Card className="text-center border-primary/30" data-testid="card-step-3">
                  <CardContent className="p-6">
                    <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                      <Unlock className="h-7 w-7 text-primary" />
                    </div>
                    <div className="text-xs font-bold text-primary mb-2">STEP 3</div>
                    <h3 className="font-semibold text-lg mb-2">機能がアンロック</h3>
                    <p className="text-sm text-muted-foreground">
                      条件達成と同時に通知が届き、新しい機能が自動で解放。追加料金は一切不要。
                    </p>
                  </CardContent>
                </Card>
              </div>

              <div className="mt-12 text-center">
                <div className="inline-flex items-center gap-3 px-6 py-3 rounded-full bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800">
                  <Infinity className="h-5 w-5 text-green-600 dark:text-green-400" />
                  <span className="text-sm font-medium">
                    全17機能、すべて<span className="text-green-600 dark:text-green-400 font-bold">無料</span>で利用可能
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="phase1" className="py-20 scroll-mt-20 scroll-reveal">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <Badge className="mb-4 bg-green-600 hover:bg-green-700 text-white" data-testid="badge-phase1">
                <CheckCircle className="h-3.5 w-3.5 mr-1.5" />
                Phase 1 — 登録直後から利用可能
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-heading-phase1">すぐに使える9つの基盤機能</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                アカウント作成と同時に解放。EC運用の基盤となる機能をすべてカバーします。
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {phase1Features.map((feature, i) => (
                <Card key={feature.title} className="hover-elevate" data-testid={`card-phase1-${i}`}>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-950 flex items-center justify-center shrink-0">
                        <feature.icon className="h-5 w-5 text-green-600 dark:text-green-400" />
                      </div>
                      <div>
                        <h4 className="font-semibold" data-testid={`text-phase1-title-${i}`}>{feature.title}</h4>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
                    <div className="mt-3 flex items-center gap-1.5 text-xs text-green-600 dark:text-green-400">
                      <Unlock className="h-3 w-3" />
                      <span>登録直後に利用可能</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section id="phase2" className="py-20 bg-gradient-to-b from-muted/30 to-background scroll-mt-20 scroll-reveal">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <Badge variant="secondary" className="mb-4" data-testid="badge-phase2">
                <Lock className="h-3.5 w-3.5 mr-1.5" />
                Phase 2 — 使うほどアンロック
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-heading-phase2">行動で解放される8つの機能</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                日常の業務を行うだけで条件を達成。新しい機能が自動的にアンロックされます。
                進捗状況はアプリ内でいつでも確認でき、条件達成時には通知でお知らせします。
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
              {phase2Features.map((feature, i) => (
                <Card key={feature.featureKey} className="hover-elevate overflow-hidden" data-testid={`card-phase2-${feature.featureKey}`}>
                  <CardContent className="p-0">
                    <div className="p-6 pb-4">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <feature.icon className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <h4 className="font-semibold" data-testid={`text-phase2-title-${i}`}>{feature.title}</h4>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed mb-3">{feature.benefit}</p>
                    </div>
                    <div className="px-6 pb-4 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5 text-muted-foreground">
                          <Target className="h-3 w-3" />
                          <span>アンロック条件</span>
                        </div>
                      </div>
                      <p className="text-xs font-medium text-primary">{feature.condition}</p>
                    </div>
                    <div className="bg-muted/30 px-6 py-3">
                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                        <span>達成イメージ</span>
                        <span className="font-medium">{feature.progress}%</span>
                      </div>
                      <Progress value={feature.progress} className="h-1.5" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="mt-12 max-w-2xl mx-auto">
              <Card className="bg-primary/5 border-primary/20">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                      <Bell className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-semibold mb-1">アンロック通知</h4>
                      <p className="text-sm text-muted-foreground">
                        条件を達成すると、アプリ内通知でお知らせします。通知ベルから履歴を確認でき、
                        新しく使えるようになった機能にすぐにアクセスできます。
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section id="phase3" className="py-20 scroll-mt-20 scroll-reveal">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <Badge variant="secondary" className="mb-4" data-testid="badge-phase3">
                <Globe className="h-3.5 w-3.5 mr-1.5" />
                Phase 3 — みんなで解放
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-heading-phase3">利用者が増えると全員に解放される7つの機能</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                ESCMSのアクティブ利用者数が増えるごとに、新しい機能が全ユーザーへ一斉解放されます。
                あなたが使い続けること、そして仲間が増えることで、プラットフォーム全体が進化します。
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto mb-12">
              {phase3Features.map((feature, i) => (
                <Card key={feature.featureKey} className="hover-elevate" data-testid={`card-phase3-${feature.featureKey}`}>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-950 flex items-center justify-center shrink-0">
                        <feature.icon className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                      </div>
                      <div>
                        <h4 className="font-semibold" data-testid={`text-phase3-title-${i}`}>{feature.title}</h4>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-3">{feature.description}</p>
                    <div className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
                      <Globe className="h-3 w-3" />
                      <span>{feature.trigger}で解放</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="max-w-3xl mx-auto">
              <Card className="bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800">
                <CardContent className="p-6">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                    {[
                      { threshold: "100社", features: "1機能", color: "text-amber-600 dark:text-amber-400" },
                      { threshold: "300社", features: "+2機能", color: "text-amber-600 dark:text-amber-400" },
                      { threshold: "500社", features: "+1機能", color: "text-amber-600 dark:text-amber-400" },
                      { threshold: "1,000社", features: "+3機能", color: "text-amber-600 dark:text-amber-400" },
                    ].map((step) => (
                      <div key={step.threshold}>
                        <div className={`text-2xl font-bold ${step.color}`}>{step.threshold}</div>
                        <div className="text-xs text-muted-foreground mt-1">{step.features}解放</div>
                      </div>
                    ))}
                  </div>
                  <p className="text-center text-sm text-muted-foreground mt-4">
                    ダッシュボードで次の解放までのカウントダウンをリアルタイム確認できます
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section className="py-20 scroll-mt-20">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-12">
                <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-heading-timeline">アンロックの流れ</h2>
                <p className="text-muted-foreground">日常の操作がそのままアンロック条件に。意識せず自然に達成できます。</p>
              </div>

              <div className="space-y-0">
                {[
                  { day: "1日目", action: "ECプラットフォームを接続、注文データの同期を開始", unlocks: [], icon: RefreshCw },
                  { day: "3日目", action: "2つ目のモールを接続、商品データも同期", unlocks: ["SKUマッピング"], icon: Tag },
                  { day: "7日目", action: "注文同期50件達成、ダッシュボードを頻繁に確認", unlocks: ["顧客管理・名寄せ", "高度なレポート"], icon: Users },
                  { day: "10日目", action: "出荷を10件以上登録、分析ページもチェック", unlocks: ["送り状連携", "CSVエクスポート"], icon: Printer },
                  { day: "14日目", action: "同期2週間継続、商品10SKU以上", unlocks: [], icon: Bell },
                  { day: "30日目", action: "注文同期100件達成、分析を活用した経営改善を開始", unlocks: ["売上・利益分析"], icon: BarChart3 },
                ].map((step, i) => (
                  <div key={step.day} className="flex gap-4 md:gap-6" data-testid={`timeline-step-${i}`}>
                    <div className="flex flex-col items-center">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                        step.unlocks.length > 0 ? "bg-primary/10" : "bg-muted"
                      }`}>
                        <step.icon className={`h-5 w-5 ${step.unlocks.length > 0 ? "text-primary" : "text-muted-foreground"}`} />
                      </div>
                      {i < 5 && <div className="w-px h-full bg-border min-h-[40px]" />}
                    </div>
                    <div className="pb-8">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-bold text-primary">{step.day}</span>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">{step.action}</p>
                      {step.unlocks.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {step.unlocks.map((u) => (
                            <Badge key={u} variant="secondary" className="text-xs gap-1">
                              <Unlock className="h-3 w-3" />
                              {u}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="platforms" className="py-16 border-y bg-muted/30 scroll-mt-20 scroll-reveal">
          <div className="container mx-auto px-4">
            <p className="text-center text-sm text-muted-foreground mb-2">対応プラットフォーム</p>
            <p className="text-center text-xs text-muted-foreground mb-8">接続数の制限はありません — 16プラットフォーム対応</p>
            <div className="flex flex-wrap justify-center items-center gap-4 md:gap-8">
              {platforms.map((platform) => (
                <div key={platform.name} className="flex items-center gap-2" data-testid={`platform-${platform.name.replace(/\s/g, '-').toLowerCase()}`}>
                  <platform.icon className={`h-6 w-6 ${platform.color}`} />
                  <span className="text-sm font-medium">{platform.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 bg-muted/30 scroll-reveal">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <Badge variant="secondary" className="mb-4" data-testid="badge-paid-plans">
                <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                経営判断は有料
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-heading-paid-features">有料プランの追加機能</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                無料の24機能に加えて、SKU最適化・AI分析・経営判断支援レイヤーを追加できます。
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
              {paidFeatures.map((plan) => (
                <Card key={plan.tier} className="hover-elevate" data-testid={`card-plan-${plan.tier.toLowerCase()}`}>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-2 mb-4 flex-wrap">
                      {plan.tier.startsWith("Standard") ? (
                        <Star className="h-6 w-6 text-primary" />
                      ) : (
                        <Crown className="h-6 w-6 text-primary" />
                      )}
                      <h3 className="text-xl font-bold">{plan.tier}</h3>
                    </div>
                    <ul className="space-y-3">
                      {plan.features.map((feature) => (
                        <li key={feature} className="flex items-start gap-2 text-sm">
                          <CheckCircle className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* ===== AIO セクション ===== */}
        <section id="aio" className="py-20 scroll-mt-20 bg-gradient-to-b from-background to-muted/30 scroll-reveal">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <Badge className="mb-4 bg-violet-600 hover:bg-violet-700 text-white" data-testid="badge-aio">
                <Bot className="h-3.5 w-3.5 mr-1.5" />
                AI Indexing Optimization
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-heading-aio">
                ChatGPT・Geminiに<span className="text-violet-600 dark:text-violet-400">選ばれる</span>商品へ
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                「AI検索」時代が到来。消費者はGoogleではなくChatGPTやGeminiに「おすすめの商品を教えて」と聞くようになりました。
                AIO（AI Indexing Optimization）は、AIチャットボットが商品を正確に認識・推薦できるよう、
                商品情報を構造化・補完する新しい集客最適化機能です。
              </p>
            </div>

            {/* 概念説明：SEO vs AIO */}
            <div className="max-w-4xl mx-auto mb-14">
              <div className="grid md:grid-cols-2 gap-6">
                <Card className="border-muted" data-testid="card-aio-seo">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-2 mb-3">
                      <Search className="h-5 w-5 text-muted-foreground" />
                      <h3 className="font-semibold text-muted-foreground">従来のSEO（検索エンジン最適化）</h3>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      GoogleやYahoo!の検索結果で上位表示されるよう、キーワードやメタ情報を最適化する手法。
                      「検索ボックスに入力」して結果を自分で判断するフロー。
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-violet-200 dark:border-violet-800 bg-violet-50/50 dark:bg-violet-950/20" data-testid="card-aio-aio">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-2 mb-3">
                      <Bot className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                      <h3 className="font-semibold text-violet-700 dark:text-violet-300">AIO（AI最適化）</h3>
                      <Badge className="text-[10px] bg-violet-100 dark:bg-violet-900 text-violet-700 dark:text-violet-300 border-0">NEW</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      ChatGPT・Gemini・Claudeなどの生成AIが「〇〇に最適な商品は？」という質問に答えるとき、
                      AIが正しく商品を認識・推薦できるよう商品情報を構造化・補完する手法。
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* 8機能の一覧 */}
            <div className="max-w-5xl mx-auto">
              <h3 className="text-xl font-bold text-center mb-8" data-testid="text-aio-features-heading">AIOの8機能</h3>
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
                {[
                  {
                    icon: ClipboardCheck,
                    title: "商品データ診断",
                    desc: "8項目（属性・FAQ・説明文・配送など）を自動チェック。欠損を即特定",
                    plan: "Standard",
                    planColor: "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300",
                  },
                  {
                    icon: HelpCircle,
                    title: "FAQ自動補完",
                    desc: "商品ページに不足しているQ&Aをテンプレート（Standard）またはGPT-4o（Pro）で自動生成",
                    plan: "Standard",
                    planColor: "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300",
                  },
                  {
                    icon: Activity,
                    title: "AIOヘルススコア",
                    desc: "100点満点・8指標の加重平均スコアで商品ごとのAIO品質を数値化",
                    plan: "Standard",
                    planColor: "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300",
                  },
                  {
                    icon: Lightbulb,
                    title: "改善提案",
                    desc: "診断と連動して「何をどう直すべきか」を優先度付きでリスト化",
                    plan: "Standard",
                    planColor: "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300",
                  },
                  {
                    icon: TrendingUp,
                    title: "AI流入計測",
                    desc: "ChatGPT・Geminiなどからの訪問をリファラールールで識別して集計・可視化",
                    plan: "Pro",
                    planColor: "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300",
                  },
                  {
                    icon: Brain,
                    title: "説明文再構成",
                    desc: "ターゲット顧客・利用シーン・比較ポイントを設定しGPT-4oが最適な説明文を生成",
                    plan: "Pro",
                    planColor: "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300",
                  },
                  {
                    icon: GitCompare,
                    title: "競合比較分析",
                    desc: "競合商品を登録し自社との差別化ポイント・強み・弱みをAIが分析",
                    plan: "Pro",
                    planColor: "bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300",
                  },
                  {
                    icon: BarChart3,
                    title: "AIOダッシュボード",
                    desc: "全商品のスコア平均・診断数・未処理FAQ・改善提案数を一元サマリー表示",
                    plan: "Standard",
                    planColor: "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300",
                  },
                ].map((f, i) => (
                  <Card key={i} className="hover-elevate" data-testid={`card-aio-feature-${i}`}>
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="p-2 bg-violet-50 dark:bg-violet-950/40 rounded-lg">
                          <f.icon className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                        </div>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${f.planColor}`}>
                          {f.plan}
                        </span>
                      </div>
                      <h4 className="font-semibold text-sm mb-1">{f.title}</h4>
                      <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* ヘルススコアイメージ */}
              <Card className="border-violet-200 dark:border-violet-800 max-w-2xl mx-auto" data-testid="card-aio-score-demo">
                <CardContent className="p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Activity className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                    <h4 className="font-semibold">AIOヘルススコア — 8指標の内訳</h4>
                  </div>
                  <div className="space-y-2">
                    {[
                      { label: "属性充実度", weight: 25, color: "bg-violet-500" },
                      { label: "FAQ充実度", weight: 20, color: "bg-blue-500" },
                      { label: "説明文充実度", weight: 20, color: "bg-indigo-500" },
                      { label: "ブランド明示", weight: 10, color: "bg-cyan-500" },
                      { label: "比較情報", weight: 10, color: "bg-teal-500" },
                      { label: "価格・在庫", weight: 7, color: "bg-green-500" },
                      { label: "配送情報", weight: 5, color: "bg-yellow-500" },
                      { label: "レビュー情報", weight: 3, color: "bg-orange-500" },
                    ].map((item) => (
                      <div key={item.label} className="flex items-center gap-3 text-sm">
                        <span className="w-28 text-muted-foreground text-xs shrink-0">{item.label}</span>
                        <div className="flex-1 bg-muted rounded-full h-2 overflow-hidden">
                          <div className={`h-2 rounded-full ${item.color}`} style={{ width: `${item.weight * 4}%` }} />
                        </div>
                        <span className="text-xs font-medium w-8 text-right">{item.weight}%</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground text-center mt-4">
                    診断実行後に自動計算。スコアが高いほどAIチャットボットに推薦されやすくなります。
                  </p>
                </CardContent>
              </Card>

              <div className="text-center mt-8">
                <Link href="/register">
                  <Button className="gap-2 bg-violet-600 hover:bg-violet-700 text-white" size="lg" data-testid="button-aio-cta">
                    <Bot className="h-4 w-4" />
                    AIOを今すぐ試す（Standard以上）
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section id="comparison" className="py-20 scroll-mt-20 scroll-reveal">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <Badge variant="secondary" className="mb-4" data-testid="badge-comparison">
                <BarChart3 className="h-3.5 w-3.5 mr-1.5" />
                料金モデルの比較
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-heading-comparison">EC一元管理ツール比較</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                他社は月額課金。ESCMSは使い続けるだけで機能が無料で増えていきます。
              </p>
            </div>

            <div className="max-w-5xl mx-auto overflow-x-auto">
              <Table data-testid="table-comparison">
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[180px]">機能</TableHead>
                    <TableHead className="text-center min-w-[120px]">
                      <div className="flex flex-col items-center gap-1">
                        <span className="text-primary font-bold">ESCMS</span>
                        <Badge variant="secondary" className="text-xs">Free〜Pro</Badge>
                      </div>
                    </TableHead>
                    <TableHead className="text-center text-muted-foreground min-w-[100px]">A社</TableHead>
                    <TableHead className="text-center text-muted-foreground min-w-[100px]">B社</TableHead>
                    <TableHead className="text-center text-muted-foreground min-w-[100px]">C社</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[
                    { feature: "対応プラットフォーム数", escms: "16以上", a: "5〜10", b: "3〜8", c: "5〜10" },
                    { feature: "無料プランの有無", escms: true, a: false, b: false, c: "trial" },
                    { feature: "段階的アンロックモデル", escms: true, a: false, b: false, c: false },
                    { feature: "受注管理", escms: true, a: true, b: true, c: true },
                    { feature: "自動データ同期", escms: true, a: true, b: "partial", c: true },
                    { feature: "在庫プッシュ同期", escms: true, a: "partial", b: false, c: "partial" },
                    { feature: "マルチプラットフォーム出品", escms: true, a: false, b: false, c: "partial" },
                    { feature: "送り状連携（3社）", escms: true, a: true, b: "partial", c: true },
                    { feature: "配送自動化（Google Drive）", escms: true, a: false, b: false, c: false },
                    { feature: "顧客管理・名寄せ", escms: true, a: "partial", b: false, c: "partial" },
                    { feature: "メール自動配信", escms: "Standard+", a: "partial", b: false, c: true },
                    { feature: "倉庫連携（FBA・OpenLogi）", escms: true, a: "partial", b: false, c: "partial" },
                    { feature: "出荷自動化パイプライン", escms: true, a: false, b: false, c: false },
                    { feature: "異常検知・アラート", escms: "Standard+", a: false, b: false, c: false },
                    { feature: "Webhook / 公開API", escms: "Standard+", a: "partial", b: false, c: "partial" },
                    { feature: "AI分析・経営判断支援", escms: "Pro", a: false, b: false, c: false },
                    { feature: "AIO（AI検索最適化）", escms: "Standard+", a: false, b: false, c: false },
                    { feature: "月額費用（最小プラン）", escms: "無料", a: "¥10,000〜", b: "¥5,000〜", c: "¥15,000〜" },
                  ].map((row, i) => (
                    <TableRow key={i} data-testid={`row-comparison-${i}`}>
                      <TableCell className="font-medium">{row.feature}</TableCell>
                      {[row.escms, row.a, row.b, row.c].map((val, j) => (
                        <TableCell key={j} className="text-center">
                          {val === true ? (
                            <CheckCircle className={`h-5 w-5 mx-auto ${j === 0 ? 'text-primary' : 'text-green-500'}`} />
                          ) : val === false ? (
                            <XCircle className="h-5 w-5 mx-auto text-muted-foreground/40" />
                          ) : val === "partial" ? (
                            <Minus className="h-5 w-5 mx-auto text-amber-500" />
                          ) : val === "trial" ? (
                            <span className="text-xs text-muted-foreground">トライアルのみ</span>
                          ) : (
                            <span className={`text-xs font-medium ${j === 0 ? 'text-primary' : 'text-muted-foreground'}`}>{val as string}</span>
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="text-center mt-6">
              <p className="text-xs text-muted-foreground">
                ※ A社・B社・C社は一般的なEC一元管理ツールの傾向を示しています。個別のサービス名を指すものではありません。
              </p>
            </div>
          </div>
        </section>

        <section id="why-free" className="py-20 bg-green-50 dark:bg-green-950/30 scroll-mt-20 scroll-reveal">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-12">
                <Badge className="mb-4 bg-green-600 hover:bg-green-700 text-white" data-testid="badge-why-free">
                  <Infinity className="h-3.5 w-3.5 mr-1.5" />
                  なぜ無料なのか
                </Badge>
                <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-heading-why-free">
                  EC統合は<span className="text-green-600 dark:text-green-400">無料</span>、経営判断は有料
                </h2>
                <p className="text-muted-foreground">
                  ESCMSが24機能を無料で提供する理由と、段階的アンロックを採用する理由。
                </p>
              </div>

              <div className="space-y-6">
                <Card data-testid="card-why-free-1">
                  <CardContent className="p-6">
                    <h3 className="text-lg font-semibold mb-2">データの接続・可視化はインフラ</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      ECプラットフォームへの接続、注文の一元管理、出荷登録、在庫同期といった業務は「水道や電気」のようなインフラです。
                      インフラに高額な月額費用を払い続ける必要はないと考えています。
                    </p>
                  </CardContent>
                </Card>

                <Card data-testid="card-why-free-2">
                  <CardContent className="p-6">
                    <h3 className="text-lg font-semibold mb-2">段階的アンロックで最適なオンボーディング</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      いきなり全機能を見せるのではなく、実際に必要になるタイミングで機能を解放。
                      情報過多を避け、各機能を自然に使いこなせるようになります。
                    </p>
                    <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3 rounded-lg bg-muted/50 text-center">
                        <div className="text-2xl font-bold text-green-600 dark:text-green-400">9</div>
                        <div className="text-xs text-muted-foreground">初日から使える</div>
                      </div>
                      <div className="p-3 rounded-lg bg-muted/50 text-center">
                        <div className="text-2xl font-bold text-primary">+8</div>
                        <div className="text-xs text-muted-foreground">行動でアンロック</div>
                      </div>
                      <div className="p-3 rounded-lg bg-muted/50 text-center">
                        <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">+7</div>
                        <div className="text-xs text-muted-foreground">みんなで解放</div>
                      </div>
                      <div className="p-3 rounded-lg bg-muted/50 text-center">
                        <div className="text-2xl font-bold text-foreground">24</div>
                        <div className="text-xs text-muted-foreground">合計（全て無料）</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card data-testid="card-why-free-3">
                  <CardContent className="p-6">
                    <h3 className="text-lg font-semibold mb-2">有料プランの価値は「判断支援」</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      有料プランで提供されるのは、蓄積データを活用した<span className="font-semibold text-foreground">経営判断の支援</span>です。
                      SKU別利益分析、AI分析（GPT-4o）、シミュレーション、経営判断OS（6つのエンジン）など、
                      「次に何をすべきか」を導き出す機能を提供します。
                    </p>
                    <div className="mt-4 p-4 rounded-lg bg-muted/50">
                      <p className="text-sm font-medium text-center">
                        データを<span className="text-green-600 dark:text-green-400">貯める・見る</span>のは無料。
                        データを<span className="text-primary">活かす・判断する</span>のが有料。
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>

        <section id="flow" className="py-20 bg-muted/30 scroll-mt-20 scroll-reveal">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-12">
                <Badge variant="secondary" className="mb-4" data-testid="badge-flow">
                  <ClipboardList className="h-3.5 w-3.5 mr-1.5" />
                  ご利用の流れ
                </Badge>
                <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-heading-flow">
                  登録から利用開始まで
                </h2>
                <p className="text-muted-foreground">
                  面談・審査なし。2分で登録し、すぐにご利用を開始いただけます。
                </p>
              </div>

              <div className="grid md:grid-cols-4 gap-6">
                {[
                  {
                    step: "01",
                    icon: FileText,
                    title: "無料登録",
                    description: "会社情報と利用中のECプラットフォームを入力するだけ。面談不要・審査なし・約2分でアカウントを作成できます。",
                    color: "text-blue-600 dark:text-blue-400",
                    bg: "bg-blue-50 dark:bg-blue-950/30",
                  },
                  {
                    step: "02",
                    icon: Mail,
                    title: "メール認証",
                    description: "登録後に届く確認メールのリンクをクリックして認証完了。認証後すぐにダッシュボードへアクセスできます。",
                    color: "text-amber-600 dark:text-amber-400",
                    bg: "bg-amber-50 dark:bg-amber-950/30",
                  },
                  {
                    step: "03",
                    icon: Globe,
                    title: "ECプラットフォームを接続",
                    description: "Amazon・楽天・Shopifyなど16プラットフォームから使用中のものを接続。注文データが自動的に同期されます。",
                    color: "text-green-600 dark:text-green-400",
                    bg: "bg-green-50 dark:bg-green-950/30",
                  },
                  {
                    step: "04",
                    icon: Rocket,
                    title: "利用開始 → アンロック",
                    description: "接続した瞬間から9機能が即時利用可能。使い続けるだけで新しい機能が次々とアンロックされます。",
                    color: "text-primary",
                    bg: "bg-primary/5",
                  },
                ].map((item) => (
                  <div key={item.step} className="text-center" data-testid={`card-flow-step-${item.step}`}>
                    <div className={`w-16 h-16 rounded-2xl ${item.bg} flex items-center justify-center mx-auto mb-4`}>
                      <item.icon className={`h-7 w-7 ${item.color}`} />
                    </div>
                    <div className={`text-xs font-bold ${item.color} mb-1`}>STEP {item.step}</div>
                    <h3 className="font-semibold mb-2">{item.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-center mt-10">
                <Link href="/register">
                  <Button size="lg" className="gap-2" data-testid="button-apply-flow">
                    無料で申し込む
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/apply?type=consultation">
                  <Button size="lg" variant="outline" className="gap-2" data-testid="button-consult-flow">
                    <MessageSquare className="h-4 w-4" />
                    まずは相談する
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ===== FAQ セクション ===== */}
        <section id="faq" className="py-20 scroll-mt-20 bg-muted/30 scroll-reveal">
          <div className="container mx-auto px-4">
            <div className="text-center mb-10">
              <Badge variant="secondary" className="mb-4" data-testid="badge-faq">
                <HelpCircle className="h-3.5 w-3.5 mr-1.5" />
                よくある質問
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold" data-testid="text-heading-faq">
                FAQ
              </h2>
            </div>
            <div className="max-w-2xl mx-auto space-y-2">
              {faqItems.map((item, i) => (
                <div
                  key={i}
                  className="border rounded-lg bg-background overflow-hidden"
                  data-testid={`card-faq-${i}`}
                >
                  <button
                    className="w-full flex items-center justify-between px-5 py-4 text-left text-sm font-medium hover:bg-muted/50 transition-colors"
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    data-testid={`button-faq-${i}`}
                    aria-expanded={openFaq === i}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 ml-4 text-muted-foreground transition-transform duration-200 ${openFaq === i ? "rotate-180" : ""}`}
                    />
                  </button>
                  {openFaq === i && (
                    <div className="px-5 pb-4 text-sm text-muted-foreground leading-relaxed border-t pt-4" data-testid={`answer-faq-${i}`}>
                      {item.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 scroll-reveal">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">今すぐ始めましょう</h2>
            <p className="text-muted-foreground mb-4 max-w-xl mx-auto">
              登録してすぐに9機能を使い始め、使うほど24機能すべてが無料でアンロック。
            </p>
            <p className="text-sm text-muted-foreground mb-8">クレジットカード不要。追加料金なし。</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/register">
                <Button size="lg" className="gap-2" data-testid="button-signup">
                  無料で申し込む
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/apply?type=consultation">
                <Button size="lg" variant="outline" className="gap-2" data-testid="button-consult-bottom">
                  <MessageSquare className="h-4 w-4" />
                  まずは相談する
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-8">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <img src="/escms-logo.png" alt="ESCMS" className="h-7 w-auto" data-testid="img-footer-logo" />
              <div>
                <span className="font-semibold">ESCMS</span>
                <p className="text-[10px] text-muted-foreground tracking-wide">Ecommerce Strategic Control Management System</p>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-4 text-sm">
              <Link href="/manual" className="text-muted-foreground hover:text-foreground" data-testid="link-manual">マニュアル</Link>
              <Link href="/partner" className="text-muted-foreground hover:text-foreground" data-testid="link-partner">パートナー募集</Link>
              <Link href="/company" className="text-muted-foreground hover:text-foreground" data-testid="link-company">会社概要</Link>
              <Link href="/privacy" className="text-muted-foreground hover:text-foreground" data-testid="link-privacy">プライバシーポリシー</Link>
              <Link href="/terms" className="text-muted-foreground hover:text-foreground" data-testid="link-terms">利用規約</Link>
              <Link href="/tokusho" className="text-muted-foreground hover:text-foreground" data-testid="link-tokusho">特定商取引法に基づく表記</Link>
            </div>
            <p className="text-sm text-muted-foreground">
              &copy; 2026 ESCMS. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
