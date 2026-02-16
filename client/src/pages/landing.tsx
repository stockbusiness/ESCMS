import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme-toggle";
import { 
  ShoppingBag, 
  Package, 
  RefreshCw, 
  Shield, 
  BarChart3,
  CheckCircle,
  ArrowRight,
  FileDown,
  Search,
  Users,
  ClipboardList,
  Truck,
  Building2,
  LayoutDashboard,
  Link2,
  History,
  Boxes,
  Zap,
  Mail,
  TrendingUp,
  CreditCard,
  BookOpen,
  Key,
  Globe,
  Wallet,
  Crown,
  Star,
  Brain,
  Target,
  Infinity,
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
      title: "自動同期（15分間隔）",
      description: "全店舗の注文データを15分間隔で自動取得。手動でのデータ更新作業が不要になり、常に最新の受注状況を把握。"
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
      icon: FileDown,
      title: "CSVエクスポート（無制限）",
      description: "受注データ・出荷データをCSV形式でいつでも何度でも出力。日付・金額・ステータスなどのフィルター条件が反映されます。"
    },
    {
      icon: Search,
      title: "高度な検索・フィルタリング",
      description: "注文番号・顧客名での検索、プラットフォーム・ステータス・日付範囲・金額範囲での絞り込みなど、多彩なフィルター。"
    },
    {
      icon: Wallet,
      title: "利益分析・LTV",
      description: "クロスプラットフォームの利益分析、商品別利益ランキング、顧客LTV分析。原価・手数料・送料を考慮した利益率の自動計算。"
    },
    {
      icon: TrendingUp,
      title: "高度な分析",
      description: "プラットフォーム比較チャート、売上トレンド分析、売れ筋商品ランキング、日付範囲フィルターによる詳細な分析。"
    },
    {
      icon: CreditCard,
      title: "広告費管理",
      description: "プラットフォーム別の広告費を登録・管理し、利益分析に反映。広告投資対効果を正確に把握できます。"
    },
    {
      icon: Boxes,
      title: "在庫管理",
      description: "商品マスター管理、店舗別在庫追跡、在庫低下アラート。SKU・JANコード管理で複数店舗の在庫を一元把握。"
    },
    {
      icon: Zap,
      title: "自動化ルール",
      description: "ノーコードでルールを構築し、注文処理を自動化。プラットフォーム・金額・ステータスなどの条件で自動実行。"
    },
    {
      icon: Users,
      title: "顧客管理",
      description: "顧客の名寄せ（同一顧客の統合）、購入履歴追跡、顧客別の注文一覧など、リピーター分析と顧客関係管理を支援。"
    },
    {
      icon: ClipboardList,
      title: "一括ステータス更新",
      description: "複数の注文を選択して、ステータスを一括変更。大量の注文を効率的に処理し、オペレーション工数を大幅削減。"
    },
    {
      icon: Link2,
      title: "店舗接続ウィザード",
      description: "各ECプラットフォームとの接続を、ステップバイステップのガイドに沿って簡単にセットアップ。"
    },
    {
      icon: History,
      title: "同期ログ・履歴（無制限）",
      description: "すべての同期処理の履歴をログとして無制限に記録・保存。問題発生時の原因特定と対応を迅速に実行。"
    },
    {
      icon: Building2,
      title: "マルチテナント・組織管理",
      description: "組織ごとにデータを完全分離。複数の事業部門やクライアント企業をそれぞれ独立した環境で管理。"
    },
    {
      icon: Users,
      title: "ユーザー権限管理（4段階ロール）",
      description: "システム管理者・組織管理者・スタッフ・メンバーの4段階ロール。ページ単位のアクセス権限設定に対応。"
    },
    {
      icon: Shield,
      title: "セキュリティ",
      description: "API認証情報はAES-256-GCM暗号化で保護。OAuth認証・AWS SigV4署名に対応し、安全な通信を実現。"
    },
    {
      icon: Globe,
      title: "公開API（REST API v1）",
      description: "外部システムとの連携に対応。APIキー認証、レート制限、権限スコープ管理を搭載。"
    },
    {
      icon: Mail,
      title: "メールテンプレート",
      description: "注文確認・発送通知・フォローアップメールのテンプレート管理。日本語・英語のバイリンガル対応。"
    },
  ];

  const paidFeatures = [
    {
      icon: Target,
      title: "SKU最適化ロジック",
      description: "ABC分析、発注点計算、在庫回転率に基づく最適化推奨。データに基づいた仕入れ判断を支援します。",
      plan: "Standard"
    },
    {
      icon: BarChart3,
      title: "クロス分析・CF分析",
      description: "プラットフォーム横断の比較分析、キャッシュフロー健全性スコア、依存度リスク分析で経営全体を可視化。",
      plan: "Standard"
    },
    {
      icon: Brain,
      title: "AI需要予測・分析",
      description: "GPT-4o搭載のAI分析で売上トレンド予測、利益最適化提案、プラットフォーム戦略、商品レコメンドを実現。",
      plan: "Pro"
    },
    {
      icon: Crown,
      title: "EC判断OS",
      description: "機会損失検出、キャッシュ健全性、撤退判断、トレンド検出、優先度ランキング、判断シミュレーションの6エンジン搭載。",
      plan: "Pro"
    },
    {
      icon: BarChart3,
      title: "月次自動レポート",
      description: "毎月の売上・利益を自動でレポート化し、プラットフォーム別の分析や前月比較を自動生成。",
      plan: "Pro"
    },
  ];

  const benefits = [
    "全16プラットフォームのデータ接続が完全無料・無制限",
    "SKU数・モール接続数に上限なし",
    "CSVエクスポートも回数無制限",
    "履歴保存も無期限で安心",
    "利益分析・LTV分析・売上トレンドも無料で利用可能",
    "広告費管理で投資対効果を正確に把握",
    "15分間隔の自動同期で最新データを常に維持",
    "出荷登録と同時に各プラットフォームへ自動通知",
    "一括操作で日々のオペレーション工数を大幅削減",
    "マルチテナント対応で組織ごとにデータを安全に分離",
    "4段階ロールでスタッフごとにアクセス権限を最適化",
    "ノーコード自動化ルールで受注処理を省力化",
    "公開REST APIで外部システムとの連携を実現",
    "ガイド付きウィザードで店舗接続を簡単にセットアップ",
    "有料プランでは経営判断を加速するAI・最適化ロジックを提供",
    "営業担当による丁寧なご案内でプランをご提案",
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-8 w-8 text-primary" />
            <span className="text-xl font-bold" data-testid="text-logo">ESCMS</span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm">
            <a href="#features" className="text-muted-foreground hover:text-foreground" data-testid="link-nav-features">無料機能</a>
            <a href="#paid" className="text-muted-foreground hover:text-foreground" data-testid="link-nav-paid">有料機能</a>
            <a href="#platforms" className="text-muted-foreground hover:text-foreground" data-testid="link-nav-platforms">対応プラットフォーム</a>
            <a href="#pricing" className="text-muted-foreground hover:text-foreground" data-testid="link-nav-pricing">料金</a>
            <a href="#benefits" className="text-muted-foreground hover:text-foreground" data-testid="link-nav-benefits">選ばれる理由</a>
            <a href="#api" className="text-muted-foreground hover:text-foreground" data-testid="link-nav-api">公開API</a>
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
                <div className="mb-6">
                  <Badge variant="secondary" className="text-sm px-3 py-1" data-testid="badge-free">
                    <Infinity className="h-3.5 w-3.5 mr-1.5" />
                    EC統合は完全無料・無制限
                  </Badge>
                </div>
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
                  EC受注を
                  <span className="text-primary">一元管理</span>
                </h1>
                <p className="text-lg md:text-xl text-muted-foreground mb-4 leading-relaxed">
                  16以上のECプラットフォームのデータ接続・可視化・分析が
                  <span className="font-semibold text-foreground">すべて無料</span>。
                  SKU数もモール数もCSVも履歴も制限なし。
                </p>
                <p className="text-sm text-muted-foreground mb-8">
                  経営判断に必要なAI予測・最適化ロジックは有料プランで提供。営業担当がご案内いたします。
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                  <Link href="/auth">
                    <Button size="lg" className="gap-2" data-testid="button-get-started">
                      無料で始める
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link href="/manual">
                    <Button size="lg" variant="outline" className="gap-2" data-testid="button-view-manual">
                      <BookOpen className="h-4 w-4" />
                      マニュアルを見る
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

        <section id="platforms" className="py-16 border-y bg-muted/30">
          <div className="container mx-auto px-4">
            <p className="text-center text-sm text-muted-foreground mb-2">対応プラットフォーム（すべて無料で接続可能）</p>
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

        <section id="features" className="py-20">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <Badge variant="secondary" className="mb-4" data-testid="badge-all-free">
                <Infinity className="h-3.5 w-3.5 mr-1.5" />
                すべて無料・無制限
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-heading-features">無料で使えるすべての機能</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                データ接続、受注管理、出荷、分析、可視化まで。ESCMSの基盤機能はすべて無料・無制限でご利用いただけます。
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
                  { step: "04", icon: BarChart3, title: "分析・可視化", desc: "利益分析・トレンドで経営データを活用" }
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

        <section id="paid" className="py-20 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-heading-paid">経営判断を加速する有料機能</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                無料の「事実」の上に、経営判断を加速するロジックを追加。有料プランは営業担当が丁寧にご案内いたします。
              </p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {paidFeatures.map((feature, i) => (
                <Card key={feature.title} className="hover-elevate" data-testid={`card-paid-${i}`}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-2 mb-4 flex-wrap">
                      <feature.icon className="h-10 w-10 text-primary" />
                      <Badge variant="secondary" data-testid={`badge-paid-${i}`}>{feature.plan}</Badge>
                    </div>
                    <h4 className="text-lg font-semibold mb-2" data-testid={`text-paid-title-${i}`}>{feature.title}</h4>
                    <p className="text-muted-foreground text-sm leading-relaxed" data-testid={`text-paid-desc-${i}`}>{feature.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="text-center mt-10">
              <p className="text-sm text-muted-foreground mb-4">有料プランのご利用は営業担当までお問い合わせください</p>
              <Link href="/contact">
                <Button variant="outline" className="gap-2" data-testid="button-contact-paid">
                  お問い合わせ
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <section id="pricing" className="py-20">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-heading-pricing">料金</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                EC統合は無料、経営判断は有料。データの接続・可視化・事実の提示はすべて無料・無制限です。
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
              <Card className="border-primary border-2 relative" data-testid="card-plan-free">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge className="bg-primary text-primary-foreground">すべて無料</Badge>
                </div>
                <CardContent className="p-6 pt-8">
                  <div className="flex items-center gap-2 mb-2">
                    <Infinity className="h-5 w-5 text-primary" />
                    <h3 className="text-lg font-bold">Free</h3>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">データ接続・可視化・事実の提示</p>
                  <div className="mb-6">
                    <span className="text-3xl font-bold">¥0</span>
                    <span className="text-sm text-muted-foreground"> /月</span>
                  </div>
                  <ul className="space-y-2 mb-6">
                    {[
                      "全16プラットフォーム接続",
                      "モール接続数 無制限",
                      "SKU数 無制限",
                      "CSVエクスポート 無制限",
                      "履歴保存 無制限",
                      "利益分析・LTV分析",
                      "売上トレンド・ランキング",
                      "広告費管理",
                      "在庫管理・アラート",
                      "自動化ルール",
                      "顧客管理・名寄せ",
                      "公開API",
                      "マルチテナント",
                      "4段階ロール管理",
                    ].map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm">
                        <CheckCircle className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href="/auth">
                    <Button className="w-full" data-testid="button-plan-free">
                      無料で始める
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              <Card data-testid="card-plan-standard">
                <CardContent className="p-6 pt-8">
                  <div className="flex items-center gap-2 mb-2">
                    <Star className="h-5 w-5 text-primary" />
                    <h3 className="text-lg font-bold">Standard</h3>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">SKU最適化・横断判断・CF分析</p>
                  <div className="mb-6">
                    <span className="text-3xl font-bold">お問い合わせ</span>
                  </div>
                  <ul className="space-y-2 mb-6">
                    {[
                      "Freeの全機能",
                      "SKU最適化ロジック（ABC分析）",
                      "発注点計算・推奨",
                      "クロスプラットフォーム比較分析",
                      "キャッシュフロー分析",
                      "依存度リスク分析",
                      "優先サポート",
                    ].map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm">
                        <CheckCircle className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href="/contact">
                    <Button variant="outline" className="w-full" data-testid="button-plan-standard">
                      営業担当に相談
                    </Button>
                  </Link>
                </CardContent>
              </Card>

              <Card data-testid="card-plan-pro">
                <CardContent className="p-6 pt-8">
                  <div className="flex items-center gap-2 mb-2">
                    <Crown className="h-5 w-5 text-primary" />
                    <h3 className="text-lg font-bold">Pro</h3>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">経営判断レイヤー・AI予測・自動化</p>
                  <div className="mb-6">
                    <span className="text-3xl font-bold">お問い合わせ</span>
                  </div>
                  <ul className="space-y-2 mb-6">
                    {[
                      "Standardの全機能",
                      "AI需要予測・分析（GPT-4o）",
                      "EC判断OS（6エンジン搭載）",
                      "判断シミュレーション",
                      "月次自動レポート",
                      "専任サポート担当",
                      "カスタム連携対応",
                    ].map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm">
                        <CheckCircle className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href="/contact">
                    <Button variant="outline" className="w-full" data-testid="button-plan-pro">
                      営業担当に相談
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
            <p className="text-center text-xs text-muted-foreground mt-6">
              有料プランはシステム上での購入はできません。営業担当が最適なプランをご提案いたします。
            </p>
          </div>
        </section>

        <section id="benefits" className="py-20 bg-muted/30">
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

        <section id="api" className="py-20">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-12">
                <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-heading-api">公開API</h2>
                <p className="text-muted-foreground">
                  REST API v1で外部システムとの連携を実現。無料プランでもご利用いただけます。
                </p>
              </div>
              <div className="grid md:grid-cols-2 gap-6">
                <Card data-testid="card-api-auth">
                  <CardContent className="p-6">
                    <Key className="h-8 w-8 text-primary mb-3" />
                    <h4 className="font-semibold mb-2">APIキー認証</h4>
                    <p className="text-sm text-muted-foreground">組織ごとのAPIキー発行、権限スコープ管理、有効期限設定。SHA-256ハッシュ化によるセキュアな認証。</p>
                  </CardContent>
                </Card>
                <Card data-testid="card-api-ratelimit">
                  <CardContent className="p-6">
                    <Shield className="h-8 w-8 text-primary mb-3" />
                    <h4 className="font-semibold mb-2">レート制限</h4>
                    <p className="text-sm text-muted-foreground">分単位・日単位のレート制限、使用量モニタリング、APIキーごとの個別設定が可能。</p>
                  </CardContent>
                </Card>
                <Card data-testid="card-api-endpoints">
                  <CardContent className="p-6">
                    <Globe className="h-8 w-8 text-primary mb-3" />
                    <h4 className="font-semibold mb-2">豊富なエンドポイント</h4>
                    <p className="text-sm text-muted-foreground">受注一覧・詳細、顧客一覧、商品一覧、利益分析、日次サマリー、顧客LTV、商品ランキングのAPIを提供。</p>
                  </CardContent>
                </Card>
                <Card data-testid="card-api-docs">
                  <CardContent className="p-6">
                    <BookOpen className="h-8 w-8 text-primary mb-3" />
                    <h4 className="font-semibold mb-2">ドキュメント完備</h4>
                    <p className="text-sm text-muted-foreground">全エンドポイントの仕様、リクエスト・レスポンス例、認証方法を記載したAPIドキュメントページを用意。</p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 bg-muted/30">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">今すぐ無料で始めましょう</h2>
            <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
              EC統合のすべてが無料・無制限。アカウントを作成して、すぐにデータ接続を開始できます。
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/auth">
                <Button size="lg" className="gap-2" data-testid="button-signup">
                  無料で始める
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/manual">
                <Button size="lg" variant="outline" className="gap-2" data-testid="button-view-manual-bottom">
                  <BookOpen className="h-4 w-4" />
                  マニュアルを見る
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
              <ShoppingBag className="h-5 w-5 text-primary" />
              <span className="font-semibold">ESCMS</span>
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
