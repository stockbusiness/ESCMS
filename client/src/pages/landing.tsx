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
  Puzzle,
  BookOpen,
  Key,
  Globe,
  Wallet,
  Crown,
  Star,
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

  const coreFeatures = [
    {
      icon: ShoppingBag,
      title: "マルチチャネル受注管理",
      description: "Amazon、Shopify、楽天市場、Yahoo!ショッピング、BASE、メルカリShopsなど16以上のECプラットフォームの注文を一つの画面で一元管理。"
    },
    {
      icon: RefreshCw,
      title: "自動同期（15分間隔）",
      description: "全店舗の注文データを15分間隔で自動取得。手動でのデータ更新作業が不要になり、常に最新の受注状況を把握できます。"
    },
    {
      icon: LayoutDashboard,
      title: "ダッシュボード",
      description: "売上推移チャート、注文数推移、総受注数・未処理・出荷済みなどの統計情報をリアルタイムで表示。経営判断に必要な情報を一目で確認。"
    },
    {
      icon: Package,
      title: "出荷管理・一括出荷登録",
      description: "個別の出荷登録はもちろん、複数注文を選択して一括で出荷登録が可能。配送業者・追跡番号を登録すると各ECプラットフォームへ自動通知されます。"
    },
    {
      icon: FileDown,
      title: "CSVエクスポート",
      description: "受注データ・出荷データをCSV形式で出力。日付・金額・ステータスなど、設定中のフィルター条件がそのままエクスポートに反映されます。"
    },
    {
      icon: Search,
      title: "高度な検索・フィルタリング",
      description: "注文番号・顧客名での検索、プラットフォーム・ステータス・日付範囲・金額範囲での絞り込みなど、多彩なフィルターで目的のデータを素早く発見。"
    },
    {
      icon: ClipboardList,
      title: "一括ステータス更新",
      description: "複数の注文を選択して、ステータスを一括変更。大量の注文を効率的に処理でき、日々のオペレーション工数を大幅に削減します。"
    },
    {
      icon: Link2,
      title: "店舗接続ウィザード",
      description: "各ECプラットフォームとの接続を、ステップバイステップのガイドに沿って簡単にセットアップ。接続テスト機能で認証情報の有効性もすぐに確認できます。"
    },
    {
      icon: History,
      title: "同期ログ・監査証跡",
      description: "すべての同期処理の履歴をログとして記録。成功・失敗・エラー内容を確認でき、問題発生時の原因特定と対応を迅速に行えます。"
    },
    {
      icon: Building2,
      title: "マルチテナント・組織管理",
      description: "組織ごとにデータを完全分離。複数の事業部門やクライアント企業をそれぞれ独立した環境で管理でき、データの安全性を確保します。"
    },
    {
      icon: Users,
      title: "ユーザー権限管理（4段階ロール）",
      description: "システム管理者・組織管理者・スタッフ・メンバーの4段階ロール。スタッフにはページ単位でアクセス権限を設定でき、パートやアルバイトにも安全に業務を委任できます。"
    },
    {
      icon: Shield,
      title: "セキュリティ",
      description: "API認証情報はAES-256-GCM暗号化で保護。OAuth認証・AWS SigV4署名に対応し、各プラットフォームとの通信を安全に実現します。"
    }
  ];

  const advancedFeatures = [
    {
      icon: Boxes,
      title: "在庫管理",
      description: "商品マスター管理、店舗別在庫追跡、在庫低下アラート機能を搭載。SKU・JANコード管理で複数店舗の在庫を一元把握できます。",
      badge: "プラグイン"
    },
    {
      icon: Zap,
      title: "自動化ルール",
      description: "ノーコードでルールを構築し、注文処理を自動化。プラットフォーム・金額・ステータス・国などの条件に基づき、ステータス変更やメモ追加を自動実行。",
      badge: "プラグイン"
    },
    {
      icon: Mail,
      title: "メールテンプレート",
      description: "注文確認・発送通知・フォローアップメールのテンプレート管理。日本語・英語のバイリンガル対応、注文情報の変数自動挿入に対応。",
      badge: "プラグイン"
    },
    {
      icon: TrendingUp,
      title: "高度な分析",
      description: "プラットフォーム比較チャート、売上トレンド分析、売れ筋商品ランキング、日付範囲フィルターによる詳細な分析とCSVエクスポート。",
      badge: "プラグイン"
    },
    {
      icon: Wallet,
      title: "利益分析・LTV",
      description: "クロスプラットフォームの利益分析、商品別利益ランキング、顧客LTV（生涯価値）分析を提供。原価・手数料・送料を考慮した利益率の自動計算に対応。",
      badge: "プラグイン"
    },
    {
      icon: Globe,
      title: "公開API（REST API v1）",
      description: "外部システムとの連携に対応したREST API。APIキー認証、レート制限、権限スコープ管理を搭載。受注・顧客・商品・分析データにプログラムからアクセス可能。",
      badge: "標準搭載"
    },
    {
      icon: Users,
      title: "顧客管理",
      description: "顧客の名寄せ（同一顧客の統合）、購入履歴追跡、顧客別の注文一覧など、リピーター分析と顧客関係管理を支援。",
      badge: "プラグイン"
    },
    {
      icon: Puzzle,
      title: "プラグインシステム",
      description: "必要な機能だけを選んで有効化できるモジュール型アーキテクチャ。Stripe決済による月額サブスクリプションで、コストを最適化できます。",
      badge: "標準搭載"
    },
  ];

  const benefits = [
    "複数ECサイトの受注を一画面で確認・管理",
    "出荷登録と同時に各プラットフォームへ自動通知",
    "一括操作で日々のオペレーション工数を大幅削減",
    "15分間隔の自動同期で最新データを常に維持",
    "CSVエクスポートでデータの二次利用・分析が簡単",
    "売上推移・注文数推移をダッシュボードで可視化",
    "マルチテナント対応で組織ごとにデータを安全に分離",
    "4段階ロールでスタッフごとにアクセス権限を最適化",
    "フリープランで初期費用ゼロからスタート可能",
    "ガイド付きウィザードで店舗接続を簡単にセットアップ",
    "同期ログで全処理の履歴を追跡・監査",
    "必要な機能だけ選べるプラグイン課金で無駄のない運用",
    "ノーコード自動化ルールで受注処理を省力化",
    "利益分析と顧客LTV分析でデータドリブンな経営判断",
    "公開REST APIで外部システムとの連携を実現",
    "APIキー認証・レート制限で安全なデータアクセス"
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
            <a href="#features" className="text-muted-foreground hover:text-foreground" data-testid="link-nav-features">機能一覧</a>
            <a href="#advanced" className="text-muted-foreground hover:text-foreground" data-testid="link-nav-advanced">拡張機能</a>
            <a href="#platforms" className="text-muted-foreground hover:text-foreground" data-testid="link-nav-platforms">対応プラットフォーム</a>
            <a href="#pricing" className="text-muted-foreground hover:text-foreground" data-testid="link-nav-pricing">料金プラン</a>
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
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
                  EC受注を
                  <span className="text-primary">一元管理</span>
                </h1>
                <p className="text-lg md:text-xl text-muted-foreground mb-4 leading-relaxed">
                  Amazon、楽天市場、Shopifyなど16以上のECプラットフォームの受注を
                  一つのダッシュボードで効率的に管理できます
                </p>
                <p className="text-sm text-muted-foreground mb-8">
                  自動同期 / 一括出荷登録 / 売上・利益分析 / 顧客LTV / 在庫管理 / 自動化ルール / 公開API / マルチテナント対応
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                  <Link href="/contact">
                    <Button size="lg" className="gap-2" data-testid="button-get-started">
                      お問い合わせ・資料請求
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
            <p className="text-center text-sm text-muted-foreground mb-8">対応プラットフォーム</p>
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
              <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-heading-features">基本機能</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                ESCMSはEC運営に必要な機能を豊富に搭載。受注管理から出荷、分析まで、日々の業務を効率化します。
              </p>
            </div>

            <div className="mb-12">
              <h3 className="text-xl font-semibold mb-6 text-center text-muted-foreground" data-testid="text-category-order">受注管理</h3>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {coreFeatures.slice(0, 3).map((feature, i) => (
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

            <div className="mb-12">
              <h3 className="text-xl font-semibold mb-6 text-center text-muted-foreground" data-testid="text-category-shipment">出荷・データ管理</h3>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {coreFeatures.slice(3, 7).map((feature, i) => (
                  <Card key={feature.title} className="hover-elevate" data-testid={`card-feature-${i + 3}`}>
                    <CardContent className="p-6">
                      <feature.icon className="h-10 w-10 text-primary mb-4" />
                      <h4 className="text-lg font-semibold mb-2" data-testid={`text-feature-title-${i + 3}`}>{feature.title}</h4>
                      <p className="text-muted-foreground text-sm leading-relaxed" data-testid={`text-feature-desc-${i + 3}`}>{feature.description}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            <div className="mb-12">
              <h3 className="text-xl font-semibold mb-6 text-center text-muted-foreground" data-testid="text-category-sync">接続・同期</h3>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {coreFeatures.slice(7, 9).map((feature, i) => (
                  <Card key={feature.title} className="hover-elevate" data-testid={`card-feature-${i + 7}`}>
                    <CardContent className="p-6">
                      <feature.icon className="h-10 w-10 text-primary mb-4" />
                      <h4 className="text-lg font-semibold mb-2" data-testid={`text-feature-title-${i + 7}`}>{feature.title}</h4>
                      <p className="text-muted-foreground text-sm leading-relaxed" data-testid={`text-feature-desc-${i + 7}`}>{feature.description}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xl font-semibold mb-6 text-center text-muted-foreground" data-testid="text-category-security">管理・セキュリティ</h3>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {coreFeatures.slice(9).map((feature, i) => (
                  <Card key={feature.title} className="hover-elevate" data-testid={`card-feature-${i + 9}`}>
                    <CardContent className="p-6">
                      <feature.icon className="h-10 w-10 text-primary mb-4" />
                      <h4 className="text-lg font-semibold mb-2" data-testid={`text-feature-title-${i + 9}`}>{feature.title}</h4>
                      <p className="text-muted-foreground text-sm leading-relaxed" data-testid={`text-feature-desc-${i + 9}`}>{feature.description}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="advanced" className="py-20 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-heading-advanced">拡張機能</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                プラグインシステムで必要な機能だけを追加。在庫管理、自動化、高度な分析、利益分析、顧客LTV、公開APIなど、ビジネスの成長に合わせて拡張できます。
              </p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {advancedFeatures.map((feature, i) => (
                <Card key={feature.title} className="hover-elevate" data-testid={`card-advanced-${i}`}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-2 mb-4 flex-wrap">
                      <feature.icon className="h-10 w-10 text-primary" />
                      <Badge variant="secondary" data-testid={`badge-advanced-${i}`}>{feature.badge}</Badge>
                    </div>
                    <h4 className="text-lg font-semibold mb-2" data-testid={`text-advanced-title-${i}`}>{feature.title}</h4>
                    <p className="text-muted-foreground text-sm leading-relaxed" data-testid={`text-advanced-desc-${i}`}>{feature.description}</p>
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
                  { step: "04", icon: BarChart3, title: "分析・レポート", desc: "売上推移やCSVで経営データを活用" }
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

        <section id="pricing" className="py-20 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-heading-pricing">料金プラン</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                フリープランで今すぐ始めて、ビジネスの成長に合わせてアップグレード。
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {[
                {
                  icon: ShoppingBag,
                  name: "フリー",
                  price: "¥0",
                  period: "/月",
                  description: "小規模運営やお試しに最適",
                  features: ["SKU 500件まで", "モール接続 2店舗まで", "CSV出力 月1回", "履歴保存 90日間", "基本的な受注管理", "ダッシュボード"],
                  highlight: false,
                  cta: "無料で始める",
                },
                {
                  icon: Star,
                  name: "スタンダード",
                  price: "お問い合わせ",
                  period: "",
                  description: "本格的なEC運営に",
                  features: ["SKU 無制限", "モール接続 無制限", "CSV出力 無制限", "履歴保存 365日間", "詳細利益分析", "優先サポート"],
                  highlight: true,
                  cta: "お問い合わせ",
                },
                {
                  icon: Crown,
                  name: "プロ",
                  price: "お問い合わせ",
                  period: "",
                  description: "大規模運営・エンタープライズ向け",
                  features: ["スタンダードの全機能", "AI需要予測", "公開API アクセス", "履歴保存 無制限", "専任サポート担当", "カスタム連携対応"],
                  highlight: false,
                  cta: "お問い合わせ",
                },
              ].map((plan) => (
                <Card key={plan.name} className={plan.highlight ? "border-primary border-2 relative" : ""} data-testid={`card-plan-${plan.name}`}>
                  {plan.highlight && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <Badge className="bg-primary text-primary-foreground">おすすめ</Badge>
                    </div>
                  )}
                  <CardContent className="p-6 pt-8">
                    <div className="flex items-center gap-2 mb-2">
                      <plan.icon className="h-5 w-5 text-primary" />
                      <h3 className="text-lg font-bold">{plan.name}</h3>
                    </div>
                    <p className="text-sm text-muted-foreground mb-4">{plan.description}</p>
                    <div className="mb-6">
                      <span className="text-3xl font-bold">{plan.price}</span>
                      <span className="text-sm text-muted-foreground">{plan.period}</span>
                    </div>
                    <ul className="space-y-2 mb-6">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-2 text-sm">
                          <CheckCircle className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                    <Link href={plan.name === "フリー" ? "/auth" : "/contact"}>
                      <Button variant={plan.highlight ? "default" : "outline"} className="w-full" data-testid={`button-plan-${plan.name}`}>
                        {plan.cta}
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section id="benefits" className="py-20">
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
                  REST API v1で外部システムとの連携を実現。APIキー認証とレート制限で安全にデータにアクセスできます。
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
            <h2 className="text-3xl md:text-4xl font-bold mb-4">今すぐ始めましょう</h2>
            <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
              ESCMSで複数ECサイトの受注管理を効率化しませんか？
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/contact">
                <Button size="lg" className="gap-2" data-testid="button-signup">
                  お問い合わせ・資料請求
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
