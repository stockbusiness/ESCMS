import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
  Search,
  Users,
  ClipboardList,
  Truck,
  Building2,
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
  PieChart,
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
} from "lucide-react";
import { SiAmazon, SiShopify, SiWix } from "react-icons/si";
import heroImage from "../assets/images/hero-ecommerce.png";

export default function Landing() {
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

  const freeFeatures = [
    {
      icon: ShoppingBag,
      title: "マルチチャネル受注管理",
      description: "16以上のECプラットフォームの注文を一つの画面で一元管理。店舗数・SKU数の制限なし。"
    },
    {
      icon: RefreshCw,
      title: "マルチデータ同期",
      description: "注文・商品・顧客・在庫・出荷の5種類を自動同期。SKU・メール・追跡番号で重複排除。15分間隔の自動取得。"
    },
    {
      icon: LayoutDashboard,
      title: "ダッシュボード",
      description: "売上推移チャート、注文数推移、総受注数・未処理・出荷済みなどの統計情報をリアルタイムで表示。"
    },
    {
      icon: Package,
      title: "出荷管理・一括出荷登録",
      description: "個別・一括で出荷登録が可能。配送業者・追跡番号を登録すると各ECプラットフォームへ自動通知。"
    },
    {
      icon: TrendingUp,
      title: "売上・利益分析（概算）",
      description: "売上トレンド・注文推移・在庫推移・チャネル別売上比率。概算利益・基本LTV・簡易ROASも表示。CSV出力は無制限。"
    },
    {
      icon: Boxes,
      title: "在庫管理・CSV取込",
      description: "商品マスター管理、店舗別在庫追跡、在庫低下アラート。楽天・Yahoo!・Amazonなど8プリセット対応のCSV取込。"
    },
    {
      icon: Bell,
      title: "アラート・異常通知",
      description: "利益率低下・売上急減・欠品リスクをルールベースで自動検知。重要度（critical/warning/info）でフィルター。"
    },
    {
      icon: Brain,
      title: "異常検知（INSIGHT）",
      description: "MAD/robust_zスコアによる統計的異常検知。需要スパイク・欠品リスク・売上異常を自動検出。抑制・ステータス管理対応。"
    },
    {
      icon: PieChart,
      title: "依存度分析",
      description: "モール・SKU・顧客・利益のHHI集中度分析で、特定チャネルへの依存リスクを定量評価。履歴追跡にも対応。"
    },
    {
      icon: Activity,
      title: "在庫履歴・回転率",
      description: "日次スナップショットの蓄積、在庫回転率・消化率の自動算出、欠品検知と期間記録で在庫トレンドを可視化。"
    },
    {
      icon: Users,
      title: "顧客管理・名寄せ",
      description: "メールアドレスベースの顧客名寄せ（同一顧客の統合）、購入履歴追跡、リピーター分析と顧客関係管理を支援。"
    },
    {
      icon: Zap,
      title: "自動化ルール",
      description: "ノーコードでルールを構築し、注文処理を自動化。プラットフォーム・金額・ステータスなどの条件で自動実行。"
    },
    {
      icon: Truck,
      title: "送り状連携（3社対応）",
      description: "ヤマトB2・佐川e飛伝・日本郵便ゆうプリRに対応。送り状CSVの出力・取込で追跡番号を一括登録。差出人設定管理も搭載。"
    },
    {
      icon: Printer,
      title: "配送自動化（Google Drive連携）",
      description: "Google Drive経由で送り状印刷を完全自動化。CSV生成→Drive送信→印刷PC自動印刷→結果取得→出荷登録・EC同期まで全自動。3社対応。"
    },
    {
      icon: ClipboardList,
      title: "発注・仕入管理",
      description: "仕入先マスタ・発注書作成・入荷処理（一部入荷対応）・在庫配分ルールまで。発注から入荷までのワークフローを一元管理。"
    },
    {
      icon: Mail,
      title: "メール自動配信",
      description: "SMTP連携でメールを自動送信。注文確認・発送通知・フォローアップのテンプレート管理、送信ログの確認も対応。"
    },
    {
      icon: Webhook,
      title: "Webhook通知",
      description: "アラート・在庫変動等のイベントを外部システムにリアルタイム通知。HMAC-SHA256署名で改ざんを防止。リトライ機能付き。"
    },
    {
      icon: LifeBuoy,
      title: "サポートチケット",
      description: "アプリ内からサポートチケットを送信。カテゴリ選択、ステータス追跡、スレッド形式でのやり取りに対応。"
    },
    {
      icon: BookOpen,
      title: "マニュアル・FAQ",
      description: "6カテゴリ50セクション超の包括的なユーザーマニュアル（システム管理者マニュアル含む）。クイックスタートガイドと29件のFAQで迷わず操作。"
    },
    {
      icon: Shield,
      title: "セキュリティ",
      description: "API認証情報はAES-256-GCM暗号化で保護。OAuth認証・AWS SigV4署名に対応し、安全な通信を実現。"
    },
    {
      icon: ArrowUpDown,
      title: "在庫プッシュ同期",
      description: "在庫数の変更を各ECプラットフォームにリアルタイム反映。手動・自動の双方向同期で、売り越しリスクを最小化。"
    },
    {
      icon: Upload,
      title: "マルチプラットフォーム商品出品",
      description: "商品情報を入力し、複数のECプラットフォームへ同時出品。店舗ごとの個別登録作業を大幅に削減。"
    },
    {
      icon: DollarSign,
      title: "一括価格更新",
      description: "SKUと新価格を指定して複数店舗の商品価格を一括変更。セール対応やコスト変動時の即時反映に。"
    },
    {
      icon: MessageSquare,
      title: "メッセージ統合",
      description: "各ECプラットフォームの購入者へのメッセージを一つの画面から送信。注文ID・件名・本文を入力し、選択した店舗へ一括送信。"
    },
    {
      icon: Star,
      title: "レビュー管理",
      description: "各ECプラットフォームのレビューを一元的に確認・返信。評価・レビュアー・内容を一覧表示し、返信履歴もログで管理。"
    },
    {
      icon: RotateCcw,
      title: "返品・返金管理",
      description: "返品・返金処理を一つの画面から実行。注文IDと理由を入力し、対象店舗を選択して処理。処理履歴はログで確認。"
    },
    {
      icon: Warehouse,
      title: "倉庫連携（FBA・OpenLogi・StockCrew）",
      description: "外部倉庫サービスと連携し、出荷指示の送信・ステータス追跡・追跡番号の自動取得を実現。API認証情報は暗号化して安全に管理。"
    },
    {
      icon: Package,
      title: "出荷自動化パイプライン",
      description: "自動化ルールと倉庫連携を組み合わせ、注文受付→倉庫出荷→追跡番号取得→ステータス更新→EC同期まで完全自動化。"
    },
    {
      icon: FileText,
      title: "出品テンプレート",
      description: "HTMLベースのテンプレートで商品説明を効率作成。{{変数}}で商品情報を自動展開し、プラットフォーム別に管理。プレビュー対応。"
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
        "異常原因の分解分析・トレンド異常解析",
        "広告費管理・広告効果レポート（高度）",
        "キャッシュフロー分析（基礎）・改善優先度ランキング",
      ],
    },
    {
      tier: "Pro（SKU無制限）",
      features: [
        "経営判断OS（6つのエンジンによるデータドリブン経営支援）",
        "AI分析（GPT-4o搭載）・改善施策自動提案・高度インサイト",
        "シミュレーション（売上・在庫・広告投資・利益予測）",
        "月次自動レポート生成・会議用PDF出力・KPI自動要約",
      ],
    },
  ];

  const benefits = [
    "全16プラットフォームのデータ接続に対応",
    "管理可能SKU数500まで無料（Standard 3,000/Pro 無制限）",
    "概算利益・基本LTV・簡易ROAS・売上トレンド分析を標準搭載",
    "簡易異常検知・依存度分析・アラートも標準搭載",
    "15分間隔の自動同期で最新データを常に維持",
    "5種類のデータ同期（注文・商品・顧客・在庫・出荷）",
    "在庫プッシュ同期で各モールの在庫数をリアルタイム反映",
    "マルチ出品で複数プラットフォームへ同時出品",
    "一括価格更新で複数店舗の価格を一度に変更",
    "メッセージ統合で各モールの購入者に一括メッセージ送信",
    "レビュー管理で各プラットフォームのレビューを一元確認・返信",
    "返品・返金管理で各モールの返品・返金処理を一括実行",
    "出荷登録と同時に各プラットフォームへ自動通知",
    "一括操作で日々のオペレーション工数を大幅削減",
    "マルチテナント対応で組織ごとにデータを安全に分離",
    "4段階ロールでスタッフごとにアクセス権限を最適化",
    "ノーコード自動化ルールで受注処理を省力化",
    "送り状CSV連携でヤマト・佐川・日本郵便の追跡番号を一括管理",
    "Google Drive連携で送り状印刷から出荷登録まで完全自動化",
    "発注・仕入管理で入荷までのワークフローを完全管理",
    "SMTP連携でメール自動配信、送信ログで結果を可視化",
    "外部倉庫（FBA・OpenLogi・StockCrew）連携で出荷指示を自動化",
    "出荷自動化パイプラインで注文→出荷→追跡→EC同期まで完全自動",
    "出品テンプレートで複数プラットフォームの商品説明を効率作成",
    "価格自動ルールでプラットフォーム間の価格を自動調整（Standard+）",
    "公開REST APIと Webhook通知で外部システムと連携",
    "アプリ内サポートチケットと包括的なマニュアル完備",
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
            <a href="#features" className="text-muted-foreground hover:text-foreground" data-testid="link-nav-features">機能一覧</a>
            <a href="#platforms" className="text-muted-foreground hover:text-foreground" data-testid="link-nav-platforms">対応プラットフォーム</a>
            <a href="#comparison" className="text-muted-foreground hover:text-foreground" data-testid="link-nav-comparison">比較表</a>
            <a href="#flow" className="text-muted-foreground hover:text-foreground" data-testid="link-nav-flow">ご利用の流れ</a>
            <a href="#benefits" className="text-muted-foreground hover:text-foreground" data-testid="link-nav-benefits">選ばれる理由</a>
            <Link href="/manual" className="text-muted-foreground hover:text-foreground" data-testid="link-nav-manual">マニュアル</Link>
          </nav>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Link href="/auth">
              <Button data-testid="button-login">ログイン</Button>
            </Link>
          </div>
        </div>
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
                  <Badge variant="secondary" className="text-sm px-3 py-1.5" data-testid="badge-platforms">
                    16プラットフォーム対応
                  </Badge>
                </div>
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
                  EC受注を
                  <span className="text-primary">一元管理</span>
                  <br />
                  <span className="text-2xl md:text-3xl lg:text-4xl text-green-600 dark:text-green-400">基盤機能はすべて無料</span>
                </h1>
                <p className="text-lg md:text-xl text-muted-foreground mb-4 leading-relaxed">
                  受注管理・出荷・在庫同期・配送自動化・分析まで、ECオペレーションに必要な機能を
                  <span className="font-semibold text-foreground">無料で</span>提供。
                  有料プランはSKU最適化・AI分析・経営判断支援のみ。
                </p>
                <p className="text-sm text-muted-foreground mb-8">
                  自動同期 / 在庫プッシュ同期 / マルチ出品 / 一括価格更新 / メッセージ統合 / レビュー管理 / 返品・返金管理 / 一括出荷登録 / 送り状連携 / 配送自動化 / 発注・仕入管理 / メール自動配信 / 売上分析
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                  <Link href="/apply">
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

        <section id="platforms" className="py-16 border-y bg-muted/30 scroll-mt-20">
          <div className="container mx-auto px-4">
            <p className="text-center text-sm text-muted-foreground mb-2">対応プラットフォーム</p>
            <p className="text-center text-xs text-muted-foreground mb-8">接続数の制限はありません</p>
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

        <section id="features" className="py-20 scroll-mt-20">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <Badge variant="secondary" className="mb-4" data-testid="badge-all-free">
                <Infinity className="h-3.5 w-3.5 mr-1.5" />
                制限なし
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-heading-features">すべての基盤機能</h2>
              <p className="text-lg font-semibold text-green-600 dark:text-green-400 mb-2">全ての基盤機能は無料でご利用頂けます</p>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                データ接続、受注管理、出荷、分析、可視化まで。ESCMSの基盤機能を制限なくご利用いただけます。
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {freeFeatures.map((feature, i) => (
                <Card key={feature.title} className="hover-elevate" data-testid={`card-feature-${i}`}>
                  <CardContent className="p-6">
                    <feature.icon className="h-10 w-10 text-primary mb-4" />
                    <h4 className="text-lg font-semibold mb-2" data-testid={`text-feature-title-${i}`}>{feature.title}</h4>
                    <p className="text-muted-foreground text-sm leading-relaxed" data-testid={`text-feature-desc-${i}`}>{feature.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-12">
                <h2 className="text-3xl md:text-4xl font-bold mb-4">業務フロー</h2>
                <p className="text-muted-foreground">ESCMSを使った受注管理の流れ</p>
              </div>
              <div className="grid md:grid-cols-4 gap-6">
                {[
                  { step: "01", icon: RefreshCw, title: "注文の自動取得", desc: "各店舗の注文を15分間隔で自動取り込み" },
                  { step: "02", icon: Search, title: "受注確認・管理", desc: "フィルター・検索で効率的に受注を管理" },
                  { step: "03", icon: Truck, title: "出荷登録", desc: "個別・一括で出荷情報を登録、外部連携" },
                  { step: "04", icon: BarChart3, title: "分析・可視化", desc: "売上トレンドで経営データを活用" }
                ].map((item) => (
                  <div key={item.step} className="text-center" data-testid={`step-${item.step}`}>
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-md bg-primary/10 mb-4">
                      <item.icon className="h-7 w-7 text-primary" />
                    </div>
                    <div className="text-xs font-bold text-primary mb-1">STEP {item.step}</div>
                    <h4 className="font-semibold mb-2" data-testid={`text-step-title-${item.step}`}>{item.title}</h4>
                    <p className="text-sm text-muted-foreground">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <Badge variant="secondary" className="mb-4" data-testid="badge-paid-plans">
                <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                経営判断は有料
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-heading-paid-features">有料プランの追加機能</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                基盤機能に加えて、SKU最適化・AI分析・経営判断支援レイヤーを追加できます。
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
              {paidFeatures.map((plan) => (
                <Card key={plan.tier} className="hover-elevate" data-testid={`card-plan-${plan.tier.toLowerCase()}`}>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-2 mb-4 flex-wrap">
                      {plan.tier === "Standard" ? (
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

        <section id="comparison" className="py-20 scroll-mt-20">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <Badge variant="secondary" className="mb-4" data-testid="badge-comparison">
                <BarChart3 className="h-3.5 w-3.5 mr-1.5" />
                他社との比較
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-heading-comparison">EC一元管理ツール比較</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                主要なEC一元管理ツールとの機能比較。ESCMSは多くの機能を無料プランで提供しています。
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
                        <Badge variant="secondary" className="text-xs">Free含む</Badge>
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
                    { feature: "受注管理", escms: true, a: true, b: true, c: true },
                    { feature: "自動データ同期", escms: true, a: true, b: "partial", c: true },
                    { feature: "在庫プッシュ同期", escms: true, a: "partial", b: false, c: "partial" },
                    { feature: "マルチプラットフォーム出品", escms: true, a: false, b: false, c: "partial" },
                    { feature: "一括価格更新", escms: true, a: false, b: false, c: false },
                    { feature: "送り状連携（3社）", escms: true, a: true, b: "partial", c: true },
                    { feature: "配送自動化（Google Drive）", escms: true, a: false, b: false, c: false },
                    { feature: "メッセージ統合送信", escms: true, a: false, b: false, c: false },
                    { feature: "レビュー一元管理", escms: true, a: false, b: false, c: false },
                    { feature: "返品・返金一括処理", escms: true, a: false, b: false, c: false },
                    { feature: "メール自動配信", escms: true, a: "partial", b: false, c: true },
                    { feature: "発注・仕入管理", escms: true, a: false, b: false, c: "partial" },
                    { feature: "倉庫連携（FBA・OpenLogi）", escms: true, a: "partial", b: false, c: "partial" },
                    { feature: "出荷自動化パイプライン", escms: true, a: false, b: false, c: false },
                    { feature: "出品テンプレート", escms: true, a: false, b: false, c: "partial" },
                    { feature: "価格自動ルール", escms: "Standard", a: false, b: false, c: "partial" },
                    { feature: "異常検知・アラート", escms: true, a: false, b: false, c: false },
                    { feature: "依存度分析（HHI）", escms: true, a: false, b: false, c: false },
                    { feature: "Webhook / 公開API", escms: true, a: "partial", b: false, c: "partial" },
                    { feature: "4段階ロール管理", escms: true, a: "partial", b: "partial", c: true },
                    { feature: "AI分析・経営判断支援", escms: "Pro", a: false, b: false, c: false },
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

        <section id="benefits" className="py-20 scroll-mt-20">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto">
              <h2 className="text-3xl md:text-4xl font-bold text-center mb-12" data-testid="text-heading-benefits">ESCMSが選ばれる理由</h2>
              <div className="grid md:grid-cols-2 gap-x-8 gap-y-5">
                {benefits.map((item, index) => (
                  <div key={index} className="flex items-start gap-3" data-testid={`text-benefit-${index}`}>
                    <CheckCircle className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                    <p className="text-sm">{item}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="flow" className="py-20 bg-muted/30 scroll-mt-20">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-12">
                <Badge variant="secondary" className="mb-4" data-testid="badge-flow">
                  <ClipboardList className="h-3.5 w-3.5 mr-1.5" />
                  ご利用の流れ
                </Badge>
                <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-heading-flow">
                  無料申し込みから利用開始まで
                </h2>
                <p className="text-muted-foreground">
                  簡単な申し込みと面談を経て、すぐにご利用を開始いただけます。
                </p>
              </div>

              <div className="grid md:grid-cols-4 gap-6">
                {[
                  {
                    step: "01",
                    icon: FileText,
                    title: "無料お申し込み",
                    description: "フォームに会社情報・利用中のECプラットフォーム・ご要望を入力して送信。所要時間は約2分です。",
                    color: "text-blue-600 dark:text-blue-400",
                    bg: "bg-blue-50 dark:bg-blue-950/30",
                  },
                  {
                    step: "02",
                    icon: Calendar,
                    title: "面談",
                    description: "担当者がEC運用の課題をヒアリング。ESCMSの最適な活用方法をご提案します。オンライン面談も可能です。",
                    color: "text-amber-600 dark:text-amber-400",
                    bg: "bg-amber-50 dark:bg-amber-950/30",
                  },
                  {
                    step: "03",
                    icon: Handshake,
                    title: "成約・アカウント発行",
                    description: "面談後、ご利用が決定しましたらアカウントを即日発行。ログイン情報をメールでお届けします。",
                    color: "text-green-600 dark:text-green-400",
                    bg: "bg-green-50 dark:bg-green-950/30",
                  },
                  {
                    step: "04",
                    icon: Rocket,
                    title: "利用開始",
                    description: "ECプラットフォームを接続してデータの自動同期を開始。すべての基盤機能がすぐにご利用いただけます。",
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
                <Link href="/apply">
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

        <section id="why-free" className="py-20 bg-green-50 dark:bg-green-950/30 scroll-mt-20">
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
                  ESCMSが基盤機能を無料で提供する理由は、明確なビジネスモデルに基づいています。
                </p>
              </div>

              <div className="space-y-6">
                <Card data-testid="card-why-free-1">
                  <CardContent className="p-6">
                    <h3 className="text-lg font-semibold mb-2">データの接続・可視化はインフラであるべき</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      ECプラットフォームへの接続、注文の一元管理、出荷登録、在庫同期といったオペレーション業務は、EC事業者にとって「水道や電気」のようなインフラです。
                      インフラに高額な月額費用を払い続ける必要はないと私たちは考えています。
                    </p>
                  </CardContent>
                </Card>

                <Card data-testid="card-why-free-2">
                  <CardContent className="p-6">
                    <h3 className="text-lg font-semibold mb-2">無料プランで提供される機能</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                      {[
                        "16プラットフォーム接続（制限なし）",
                        "受注管理・一括出荷登録",
                        "5種類のデータ自動同期",
                        "在庫プッシュ同期",
                        "マルチ出品・一括価格更新",
                        "配送自動化（3社対応）",
                        "メッセージ統合・レビュー管理",
                        "返品・返金管理",
                        "送り状CSV連携",
                        "発注・仕入管理",
                        "売上トレンド・概算利益分析",
                        "異常検知・アラート",
                      ].map((item) => (
                        <div key={item} className="flex items-center gap-2 text-sm">
                          <CheckCircle className="h-4 w-4 text-green-600 shrink-0" />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card data-testid="card-why-free-3">
                  <CardContent className="p-6">
                    <h3 className="text-lg font-semibold mb-2">有料プランの価値は「判断支援」</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      有料プランで提供されるのは、蓄積されたデータを活用した<span className="font-semibold text-foreground">経営判断の支援</span>です。
                      SKU別の詳細利益分析、AI分析（GPT-4o）、シミュレーション、月次自動レポート、経営判断OS（6つのエンジン）など、
                      データから「次に何をすべきか」を導き出す機能を提供します。
                    </p>
                    <div className="mt-4 p-4 rounded-lg bg-muted/50">
                      <p className="text-sm font-medium text-center">
                        データを<span className="text-green-600 dark:text-green-400">貯める・見る</span>のは無料。
                        データを<span className="text-primary">活かす・判断する</span>のが有料。
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card data-testid="card-why-free-4">
                  <CardContent className="p-6">
                    <h3 className="text-lg font-semibold mb-2">データは永久保存、いつでもアップグレード可能</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      無料プランでも、注文・在庫・顧客データはすべて永久保存されます。
                      ECプラットフォームの履歴保持期間（例: Amazonの1ヶ月）を超えても、ESCMSにはデータが残り続けます。
                      必要になったタイミングで有料プランにアップグレードすれば、過去データもすべて分析対象にできます。
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">今すぐ始めましょう</h2>
            <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
              アカウントを作成して、すぐにデータ接続を開始できます。クレジットカードは不要です。
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/apply">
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
              <Link href="/company" className="text-muted-foreground hover:text-foreground" data-testid="link-company">会社概要</Link>
              <Link href="/privacy" className="text-muted-foreground hover:text-foreground" data-testid="link-privacy">プライバシーポリシー</Link>
              <Link href="/terms" className="text-muted-foreground hover:text-foreground" data-testid="link-terms">利用規約</Link>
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
