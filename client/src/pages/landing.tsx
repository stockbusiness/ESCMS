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
  Wallet,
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
      icon: Mail,
      title: "メール自動配信",
      description: "SMTP連携でメールを自動送信。注文確認・発送通知・フォローアップのテンプレート管理、送信ログの確認も対応。"
    },
    {
      icon: Truck,
      title: "送り状連携",
      description: "ヤマトB2・佐川e飛伝・日本郵便ゆうプリRの3社に対応。送り状CSVの出力・取込で追跡番号を一括登録。"
    },
    {
      icon: ClipboardList,
      title: "発注・仕入管理",
      description: "仕入先マスタ・発注書作成・入荷処理・在庫配分ルールまで。発注から入荷までのワークフローを一元管理。"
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
    "ガイド付きウィザードで店舗接続を簡単にセットアップ",
    "送り状CSV連携でヤマト・佐川・日本郵便の追跡番号を一括管理",
    "発注・仕入管理で入荷までのワークフローを完全管理",
    "SMTP連携でメール自動配信、送信ログで結果を可視化",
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
                  自動同期 / 一括出荷登録 / 送り状連携 / 発注・仕入管理 / メール自動配信 / 売上・利益分析 / 顧客LTV / 在庫管理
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
