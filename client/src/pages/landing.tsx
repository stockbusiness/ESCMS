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
  CreditCard,
  BookOpen,
  Wallet,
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
      icon: Wallet,
      title: "利益分析・LTV",
      description: "クロスプラットフォームの利益分析、商品別利益ランキング、顧客LTV分析。原価・手数料・送料を考慮した利益率の自動計算。"
    },
    {
      icon: TrendingUp,
      title: "高度な分析・CSVエクスポート",
      description: "プラットフォーム比較チャート、売上トレンド分析、売れ筋商品ランキング。CSV出力は回数無制限。"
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
      icon: CreditCard,
      title: "広告費管理",
      description: "プラットフォーム別の広告費を登録・管理し、利益分析に反映。広告投資対効果（ROAS）を正確に把握。"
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
      icon: Key,
      title: "公開API・APIキー管理",
      description: "バージョニングされたREST API（/api/v1/*）。APIキー認証、権限スコープ設定、レート制限。外部システムとのデータ連携に。"
    },
    {
      icon: Webhook,
      title: "Webhook通知",
      description: "アラート・在庫変動等のイベントを外部システムにリアルタイム通知。HMAC-SHA256署名で改ざんを防止。リトライ機能付き。"
    },
    {
      icon: Users,
      title: "メンバー管理（4段階ロール）",
      description: "管理者・マネージャー・スタッフ・閲覧者の4段階ロール。スタッフ・閲覧者にはページ単位のアクセス権限設定が可能。"
    },
    {
      icon: Building2,
      title: "マルチテナント・組織管理",
      description: "組織ごとにデータを完全分離。複数の事業部門やクライアント企業をそれぞれ独立した環境で管理。"
    },
    {
      icon: LifeBuoy,
      title: "サポートチケット",
      description: "アプリ内からサポートチケットを送信。カテゴリ選択、ステータス追跡、スレッド形式でのやり取りに対応。"
    },
    {
      icon: BookOpen,
      title: "マニュアル・FAQ",
      description: "5カテゴリ25セクションの包括的なユーザーマニュアル。クイックスタートガイドと16件のFAQで迷わず操作。"
    },
    {
      icon: Shield,
      title: "セキュリティ",
      description: "API認証情報はAES-256-GCM暗号化で保護。OAuth認証・AWS SigV4署名に対応し、安全な通信を実現。"
    },
  ];

  const paidFeatures = [
    {
      tier: "Standard",
      features: [
        "SKU横断最適化・在庫最適化（ABC分析・発注点計算）",
        "ROAS最適化分析・広告効果レポート",
        "キャッシュフロー分析",
      ],
    },
    {
      tier: "Pro",
      features: [
        "経営判断OS（6つのエンジンによるデータドリブン経営支援）",
        "AI分析（GPT-4o搭載・売上トレンド・利益最適化・商品推奨）",
        "月次自動レポート生成",
        "シミュレーション・会議用PDF出力",
      ],
    },
  ];

  const benefits = [
    "全16プラットフォームのデータ接続が完全無料・無制限",
    "SKU数・モール接続数・CSVエクスポートに上限なし",
    "利益分析・LTV分析・売上トレンドも無料で利用可能",
    "統計的異常検知・依存度分析・アラートも無料で搭載",
    "15分間隔の自動同期で最新データを常に維持",
    "5種類のデータ同期（注文・商品・顧客・在庫・出荷）",
    "出荷登録と同時に各プラットフォームへ自動通知",
    "一括操作で日々のオペレーション工数を大幅削減",
    "マルチテナント対応で組織ごとにデータを安全に分離",
    "4段階ロールでスタッフごとにアクセス権限を最適化",
    "ノーコード自動化ルールで受注処理を省力化",
    "送り状CSV連携でヤマト・佐川・日本郵便の追跡番号を一括管理",
    "発注・仕入管理で入荷までのワークフローを完全管理",
    "SMTP連携でメール自動配信、送信ログで結果を可視化",
    "公開REST APIと Webhook通知で外部システムと連携",
    "アプリ内サポートチケットと包括的なマニュアル完備",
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
            <a href="#platforms" className="text-muted-foreground hover:text-foreground" data-testid="link-nav-platforms">対応プラットフォーム</a>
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
                  自動同期 / 一括出荷登録 / 送り状連携 / 発注・仕入管理 / メール自動配信 / 売上・利益分析 / 顧客LTV / 在庫管理 / 異常検知 / 依存度分析 / 公開API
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

        <section className="py-20 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <Badge variant="secondary" className="mb-4" data-testid="badge-paid-plans">
                <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                経営判断は有料
              </Badge>
              <h2 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-heading-paid-features">有料プランの追加機能</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                無料の基盤機能に加えて、SKU最適化・AI分析・経営判断支援レイヤーを追加できます。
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

        <section className="py-20">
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
