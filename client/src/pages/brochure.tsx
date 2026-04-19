import { useSeoMeta } from "@/hooks/use-seo-meta";
import { Button } from "@/components/ui/button";
import {
  ShoppingBag,
  Package,
  RefreshCw,
  Shield,
  CheckCircle,
  Users,
  ClipboardList,
  Truck,
  Building2,
  LayoutDashboard,
  Boxes,
  Zap,
  Mail,
  TrendingUp,
  Printer,
  ArrowLeft,
  Bell,
  Brain,
  Activity,
  Webhook,
  PieChart,
  Crown,
  Star,
  LifeBuoy,
  BookOpen,
  Wallet,
  CreditCard,
  Infinity,
  Warehouse,
  MessageSquare,
  StarHalf,
  RotateCcw,
  FileCode,
  Globe,
  Link2,
  Tag,
} from "lucide-react";
import { Link } from "wouter";

export default function Brochure() {
  useSeoMeta({
    title: "ESCMSパンフレット - 16EC対応の受注一元管理SaaS",
    description: "Amazon・楽天・Shopifyなど16のECプラットフォームを無料で一元管理。受注・出荷・在庫・顧客・AI分析まで。フリーミアムで始められる日本最大級のEC管理SaaS。",
    canonical: "https://escms.work/brochure",
    ogType: "website",
    keywords: "ESCMS,EC一元管理,Amazon,楽天市場,Shopify,受注管理,在庫管理,EC SaaS,マルチチャネル,出荷管理,AI分析",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: "ESCMS",
        alternateName: "Ecommerce Strategic Control Management System",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: "https://escms.work",
        description: "Amazon・楽天・Shopifyなど16のECプラットフォームの受注を一元管理するクラウドSaaS。受注管理・出荷管理・在庫管理・顧客管理・売上分析・AIO（AI検索最適化）をひとつのダッシュボードで。",
        offers: [
          { "@type": "Offer", name: "Freeプラン", price: "0", priceCurrency: "JPY", description: "受注・出荷・在庫・顧客管理など全EC接続が永久無料。クレジットカード不要。" },
          { "@type": "Offer", name: "Standardプラン", price: "9800", priceCurrency: "JPY", priceSpecification: { "@type": "UnitPriceSpecification", price: "9800", priceCurrency: "JPY", unitText: "月" }, description: "自動化ルール・AIO・価格自動ルール・広告費管理・メール自動化など" },
          { "@type": "Offer", name: "Proプラン", price: "29800", priceCurrency: "JPY", priceSpecification: { "@type": "UnitPriceSpecification", price: "29800", priceCurrency: "JPY", unitText: "月" }, description: "経営判断OS・AI分析（GPT-4o）・シミュレーション・月次自動レポート" },
        ],
        featureList: [
          "Amazon JP・Amazon US・Shopify・楽天市場・Yahoo!ショッピング・BASE・カラーミーショップ・Qoo10・eBay・Etsy・MakeShop・WIX・auPAYマーケット・メルカリShops・STORES・futureshop の16プラットフォーム対応",
          "受注一元管理・自動15分同期",
          "出荷管理・一括出荷登録・ヤマト/佐川/日本郵便 送り状連携",
          "在庫管理・CSV取込・低在庫アラート・発注管理",
          "顧客管理・LTV分析・名寄せ・リピーター分析",
          "AIO（AI Indexing Optimization）商品最適化 - ChatGPT/Gemini/Claudeへの最適化",
          "自動化ルール（ノーコード）- 条件一致で自動ステータス変更",
          "SKU別利益分析・原価管理",
          "Webhook・パブリックREST API（Standard以上）",
          "二要素認証（TOTP）・マルチテナント・4段階ロール管理",
        ],
        provider: {
          "@type": "Organization",
          name: "株式会社LEADMARK",
          url: "https://escms.work",
        },
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "ホーム", item: "https://escms.work" },
          { "@type": "ListItem", position: 2, name: "パンフレット", item: "https://escms.work/brochure" },
        ],
      },
    ],
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <div className="print:hidden sticky top-0 z-50 bg-white border-b px-4 py-3 flex items-center justify-between gap-4">
        <Link href="/">
          <Button variant="ghost" size="sm" className="gap-2" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
            トップに戻る
          </Button>
        </Link>
        <Button onClick={handlePrint} className="gap-2" data-testid="button-print">
          <Printer className="h-4 w-4" />
          印刷 / PDF保存
        </Button>
      </div>

      <div className="max-w-[210mm] mx-auto px-8 py-12 print:px-12 print:py-8">
        <header className="text-center mb-12 pb-8 border-b-2 border-blue-600">
          <div className="flex items-center justify-center gap-3 mb-4">
            <ShoppingBag className="h-12 w-12 text-blue-600" />
            <h1 className="text-4xl font-bold tracking-tight">ESCMS</h1>
          </div>
          <p className="text-2xl font-semibold text-blue-600 mb-2">EC受注一元管理システム</p>
          <p className="text-gray-500 text-sm">EC Sales Channel Management System - ECデータOS</p>
        </header>

        <section className="mb-10">
          <div className="bg-blue-50 rounded-md p-6 print:bg-blue-50">
            <h2 className="text-xl font-bold text-blue-900 mb-3">ESCMSとは</h2>
            <p className="text-gray-700 leading-relaxed">
              ESCMSは、Amazon、楽天市場、Shopifyなど<strong>16以上のECプラットフォーム</strong>の受注を
              一つのダッシュボードで効率的に管理できるクラウド型の受注一元管理システムです。
              複数店舗の受注データを自動で取得・統合し、出荷管理、顧客管理、売上・利益分析に加え、
              <strong>統計的異常検知</strong>や<strong>依存度分析</strong>による経営リスクの可視化まで、
              EC運営に必要な業務をワンストップでサポートします。
            </p>
          </div>
        </section>

        <section className="mb-10">
          <h2 className="text-xl font-bold mb-1 flex items-center gap-2">
            <span className="w-1.5 h-6 bg-blue-600 rounded-full inline-block" />
            こんな課題を解決します
          </h2>
          <p className="text-sm text-gray-500 mb-4 ml-4">多店舗EC運営で起こりがちな問題を根本解決</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              "複数ECサイトの管理画面を行き来して時間がかかる",
              "出荷登録を各プラットフォームで個別に行っている",
              "受注状況の全体像が把握できない",
              "データのエクスポートや集計に手間がかかる",
              "売上や在庫の変動に気づくのが遅い",
              "特定チャネルへの依存リスクが把握できない",
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-2 text-sm">
                <CheckCircle className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
                <span className="text-gray-700">{item}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-10">
          <h2 className="text-xl font-bold mb-1 flex items-center gap-2">
            <span className="w-1.5 h-6 bg-blue-600 rounded-full inline-block" />
            対応プラットフォーム（16サービス）
          </h2>
          <p className="text-sm text-gray-500 mb-4 ml-4">主要なECモール・カートシステムに対応</p>
          <div className="grid grid-cols-4 gap-2">
            {[
              "Amazon JP", "Amazon US", "Shopify", "WIX",
              "楽天市場", "Yahoo!ショッピング", "BASE", "カラーミーショップ",
              "Qoo10", "eBay", "Etsy", "MakeShop",
              "au PAY マーケット", "メルカリShops", "STORES", "futureshop",
            ].map((name) => (
              <div key={name} className="text-center py-2 px-1 bg-gray-50 rounded text-xs font-medium text-gray-700 border border-gray-100">
                {name}
              </div>
            ))}
          </div>
        </section>

        <div className="print:break-before-page" />

        <section className="mb-10 print:mt-8">
          <h2 className="text-xl font-bold mb-1 flex items-center gap-2">
            <span className="w-1.5 h-6 bg-blue-600 rounded-full inline-block" />
            基本機能（すべて無料・無制限）
          </h2>
          <p className="text-sm text-gray-500 mb-4 ml-4">EC統合は完全無料。データ接続・可視化・事実提示に制限なし。</p>
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: ShoppingBag, title: "マルチチャネル受注管理", desc: "16以上のECプラットフォームの注文を一つの画面で一元管理。店舗数・SKU数の制限なし。" },
              { icon: RefreshCw, title: "マルチデータ同期", desc: "注文・商品・顧客・在庫・出荷の5種類を自動同期。SKU・メール・追跡番号で重複排除。15分間隔。" },
              { icon: LayoutDashboard, title: "ダッシュボード", desc: "売上推移・注文数推移・統計情報をリアルタイムでグラフ表示。経営判断に必要な情報を一目で確認。" },
              { icon: Package, title: "出荷管理・一括出荷登録", desc: "複数注文の一括出荷登録に対応。配送業者・追跡番号の登録で各ECプラットフォームへ自動通知。" },
              { icon: Wallet, title: "利益分析・LTV", desc: "クロスプラットフォームの利益分析、商品別利益ランキング、顧客LTV分析。原価・手数料・送料を考慮した利益率の自動計算。" },
              { icon: TrendingUp, title: "高度な分析・CSVエクスポート", desc: "プラットフォーム比較チャート、売上トレンド分析、売れ筋商品ランキング。CSV出力は回数無制限。" },
              { icon: Boxes, title: "在庫管理・CSV取込", desc: "商品マスター管理、店舗別在庫追跡、在庫低下アラート。楽天・Yahoo!・Amazonなど8プリセット対応のCSV取込。" },
              { icon: Users, title: "顧客管理・名寄せ", desc: "メールアドレスベースの顧客名寄せ（同一顧客の統合）、購入履歴追跡、リピーター分析。" },
              { icon: Zap, title: "自動化ルール", desc: "ノーコードでルールを構築し注文処理を自動化。プラットフォーム・金額・ステータスなどの条件で自動実行。" },
              { icon: CreditCard, title: "広告費管理", desc: "プラットフォーム別の広告費を登録・管理し、利益分析に反映。広告投資対効果（ROAS）を正確に把握。" },
              { icon: Truck, title: "送り状連携（3社対応）", desc: "ヤマトB2・佐川e飛伝・日本郵便ゆうプリRに対応。送り状CSVの出力・取込で追跡番号を一括登録。" },
              { icon: ClipboardList, title: "発注・仕入管理", desc: "仕入先マスタ・発注書作成・入荷処理（一部入荷対応）・在庫配分ルールまで一元管理。" },
              { icon: Mail, title: "メール自動配信", desc: "SMTP連携でメールを自動送信。注文確認・発送通知・フォローアップのテンプレート管理、送信ログ確認。" },
              { icon: Warehouse, title: "倉庫連携（3サービス対応）", desc: "FBA Multi-Channel Fulfillment・OpenLogi・StockCrewに対応。出荷依頼の自動送信と配送追跡番号の同期。" },
              { icon: MessageSquare, title: "メッセージ・レビュー管理", desc: "各ECプラットフォームの顧客メッセージとレビューを一元管理。返品・返金処理も各モール横断で対応。" },
              { icon: FileCode, title: "商品リスティングテンプレート", desc: "HTMLテンプレートに変数プレースホルダーを設定し、各プラットフォームへの商品出品を効率化。一括編集対応。" },
              { icon: Users, title: "メンバー管理（4段階ロール）", desc: "管理者・マネージャー・スタッフ・閲覧者の4段階ロール。スタッフ・閲覧者にはページ単位のアクセス権限設定が可能。" },
              { icon: Building2, title: "マルチテナント・組織管理", desc: "組織ごとにデータを完全分離。複数事業部門やクライアント企業を独立した環境で管理。" },
              { icon: Shield, title: "セキュリティ", desc: "API認証情報はAES-256-GCM暗号化で保護。bcryptハッシュ化によるパスワード管理。HTTPS/TLS通信。" },
            ].map((f, i) => (
              <div key={i} className="flex gap-3">
                <f.icon className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
                <div>
                  <h4 className="text-sm font-semibold mb-0.5">{f.title}</h4>
                  <p className="text-xs text-gray-600 leading-relaxed">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="print:break-before-page" />

        <section className="mb-10 print:mt-8">
          <h2 className="text-xl font-bold mb-1 flex items-center gap-2">
            <span className="w-1.5 h-6 bg-blue-600 rounded-full inline-block" />
            監視・分析・連携（すべて無料）
          </h2>
          <p className="text-sm text-gray-500 mb-4 ml-4">統計分析エンジンとAPI連携で経営リスクを可視化</p>
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: Brain, title: "統計的異常検知（INSIGHT）", desc: "MAD/robust_zスコアによる需要異常・欠品リスクの統計的検出。曜日パターン考慮、信頼度スコア付き。抑制・ステータス管理対応。" },
              { icon: Bell, title: "アラートシステム", desc: "利益率低下・売上急減・欠品リスクをルールベースで自動検知。重要度（critical/warning/info）でフィルター。手動検知トリガーも搭載。" },
              { icon: PieChart, title: "依存度分析", desc: "モール・SKU・顧客・利益のHHI集中度分析で、特定チャネルへの依存リスクを定量評価。履歴追跡にも対応。" },
              { icon: Activity, title: "在庫履歴・回転率", desc: "日次スナップショット蓄積、回転率・消化率の自動算出、欠品発生の検知と期間記録で在庫トレンドを可視化。" },
              { icon: Webhook, title: "Webhook通知", desc: "HMAC-SHA256署名付きイベント配信。リトライ機能搭載。アラート・在庫変動等を外部システムにリアルタイム通知。" },
              { icon: LifeBuoy, title: "サポートチケット", desc: "アプリ内からサポートチケットを送信。カテゴリ選択・優先度設定・スレッド形式の返信に対応。Hubsrev連携で統合受信ボックスに自動転送。" },
              { icon: Link2, title: "Hubsrev連携", desc: "お問い合わせ・サポートチケット・返信をHubsrevの統合受信ボックスへWebhook自動転送。管理画面から接続設定・テストが可能。" },
              { icon: Globe, title: "パブリックAPI", desc: "バージョン管理された REST API（/api/v1/*）を提供。APIキー認証・権限スコープ・レート制限で安全な外部連携を実現。" },
              { icon: BookOpen, title: "マニュアル・FAQ", desc: "6カテゴリ50セクション超の包括的なユーザーマニュアル（システム管理者マニュアル含む）。クイックスタートガイドと29件のFAQで迷わず操作。" },
            ].map((f, i) => (
              <div key={i} className="flex gap-3">
                <f.icon className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
                <div>
                  <h4 className="text-sm font-semibold mb-0.5">{f.title}</h4>
                  <p className="text-xs text-gray-600 leading-relaxed">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-10">
          <h2 className="text-xl font-bold mb-1 flex items-center gap-2">
            <span className="w-1.5 h-6 bg-blue-600 rounded-full inline-block" />
            有料プランの追加機能
          </h2>
          <p className="text-sm text-gray-500 mb-4 ml-4">「EC統合は無料、経営判断は有料」 - 必要に応じてアップグレード</p>
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: Star, title: "【Standard】ROAS最適化分析", desc: "広告効果レポート、ROAS最適化提案。広告投資の費用対効果を深掘り分析。" },
              { icon: Star, title: "【Standard】SKU横断最適化", desc: "在庫最適化（ABC分析・発注点計算）、SKU横断での在庫配分最適化レコメンド。" },
              { icon: Tag, title: "【Standard】自動価格設定ルール", desc: "仕入プラットフォームに応じた自動価格調整ルール。マージン率や端数処理を設定し、出品価格を自動計算。" },
              { icon: Crown, title: "【Pro】経営判断OS", desc: "6つのエンジン（機会損失・キャッシュ健全度・撤退判断・トレンド検知・優先順位・判断説明）によるデータドリブン経営支援。" },
              { icon: Crown, title: "【Pro】AI分析（GPT-4o搭載）", desc: "売上トレンド分析・利益最適化提案・プラットフォーム戦略・商品推奨のAI分析レポート。" },
              { icon: Crown, title: "【Pro】シミュレーション", desc: "SKU停止・広告停止・モール分散のBefore/After 30日間予測。機会損失・CF・月間利益への影響を試算。" },
              { icon: Crown, title: "【Pro】会議用PDFレポート", desc: "経営判断OSの分析結果をA4レポートとしてPDF出力。月次自動レポート生成にも対応。" },
            ].map((f, i) => (
              <div key={i} className="flex gap-3">
                <f.icon className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
                <div>
                  <h4 className="text-sm font-semibold mb-0.5">{f.title}</h4>
                  <p className="text-xs text-gray-600 leading-relaxed">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-10">
          <h2 className="text-xl font-bold mb-1 flex items-center gap-2">
            <span className="w-1.5 h-6 bg-blue-600 rounded-full inline-block" />
            料金プラン
          </h2>
          <p className="text-sm text-gray-500 mb-4 ml-4">「EC統合は無料、経営判断は有料」 - 思想破壊型フリーミアム</p>
          <div className="grid grid-cols-3 gap-3">
            {[
              {
                icon: Infinity,
                name: "Free",
                price: "¥0",
                period: "/月",
                features: [
                  "全ECモール接続（無制限）",
                  "SKU数・履歴保存（無制限）",
                  "CSVエクスポート（無制限）",
                  "受注・出荷・在庫・顧客管理",
                  "利益分析・LTV・売上トレンド",
                  "INSIGHT（簡易異常検知・事実表示）",
                  "送り状連携・発注仕入・倉庫連携",
                  "パブリックAPI・サポートチケット",
                ],
                highlight: false,
              },
              {
                icon: Star,
                name: "Standard",
                price: "お問い合わせ",
                period: "",
                features: [
                  "Freeの全機能",
                  "依存度分析・アラートシステム",
                  "自動処理ルール（ノーコード）",
                  "価格自動ルール（4種類）",
                  "広告費管理・ROAS分析",
                  "メール自動配信・テンプレート",
                  "SKU横断最適化・ABC分析",
                  "キャッシュフロー分析",
                ],
                highlight: true,
              },
              {
                icon: Crown,
                name: "Pro",
                price: "お問い合わせ",
                period: "",
                features: [
                  "Standardの全機能",
                  "経営判断OS（6エンジン）",
                  "AI分析（GPT-4o搭載）",
                  "シミュレーション・予測",
                  "会議用PDFレポート出力",
                  "月次自動レポート生成",
                ],
                highlight: false,
              },
            ].map((plan) => (
              <div key={plan.name} className={`rounded-md p-4 ${plan.highlight ? "border-2 border-blue-600 bg-blue-50" : "border border-gray-200"}`}>
                <div className="flex items-center gap-2 mb-2">
                  <plan.icon className={`h-4 w-4 ${plan.highlight ? "text-blue-600" : "text-gray-500"}`} />
                  <h4 className="text-sm font-bold">{plan.name}</h4>
                </div>
                <div className="mb-3">
                  <span className="text-lg font-bold">{plan.price}</span>
                  <span className="text-xs text-gray-500">{plan.period}</span>
                </div>
                <ul className="space-y-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-1.5 text-xs text-gray-600">
                      <CheckCircle className="h-3 w-3 text-blue-600 mt-0.5 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-10">
          <h2 className="text-xl font-bold mb-1 flex items-center gap-2">
            <span className="w-1.5 h-6 bg-blue-600 rounded-full inline-block" />
            導入メリット
          </h2>
          <p className="text-sm text-gray-500 mb-4 ml-4">ESCMSが選ばれる理由</p>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2">
            {[
              "複数ECサイトの受注を一画面で確認・管理",
              "出荷登録と同時に各プラットフォームへ自動通知",
              "一括操作で日々のオペレーション工数を大幅削減",
              "15分間隔の自動同期で最新データを常に維持",
              "利益分析と顧客LTV分析でデータドリブンな経営判断",
              "統計的異常検知で需要変動・欠品リスクを自動検出",
              "依存度分析でチャネル集中リスクを定量把握",
              "Webhook通知・Hubsrev連携で問い合わせを一元管理",
              "FBA・OpenLogi・StockCrewとの倉庫連携で出荷を自動化",
              "パブリックAPIで外部システムとの柔軟な連携",
              "マルチテナント対応で組織ごとにデータを安全に分離",
              "4段階ロールでスタッフごとにアクセス権限を最適化",
              "フリープランで初期費用ゼロからスタート可能",
              "必要な機能だけ選べるプラグイン課金で無駄のない運用",
              "ノーコード自動化ルールで受注処理を省力化",
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-2 text-sm py-1">
                <CheckCircle className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
                <span className="text-gray-700">{item}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-10">
          <h2 className="text-xl font-bold mb-1 flex items-center gap-2">
            <span className="w-1.5 h-6 bg-blue-600 rounded-full inline-block" />
            導入の流れ
          </h2>
          <p className="text-sm text-gray-500 mb-4 ml-4">最短即日でご利用開始いただけます</p>
          <div className="flex items-start gap-2">
            {[
              { step: "1", title: "無料登録", desc: "フリープランなら初期費用ゼロで即日利用開始できます。" },
              { step: "2", title: "店舗接続", desc: "ウィザードに従ってEC店舗を接続。接続テストで確認。" },
              { step: "3", title: "運用開始", desc: "自動同期が開始され、受注の一元管理をスタートできます。" },
              { step: "4", title: "プラン検討", desc: "運用に慣れたらスタンダードやプロへのアップグレードをご検討ください。" },
              { step: "5", title: "スケールアップ", desc: "ビジネスの成長に合わせて機能を拡張。専任サポートも対応。" },
            ].map((item, i) => (
              <div key={i} className="flex-1 text-center">
                <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center mx-auto mb-2 text-sm font-bold">
                  {item.step}
                </div>
                <h4 className="text-xs font-semibold mb-1">{item.title}</h4>
                <p className="text-xs text-gray-500 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="print:break-before-page" />

        <section className="mb-10 print:mt-8">
          <h2 className="text-xl font-bold mb-1 flex items-center gap-2">
            <span className="w-1.5 h-6 bg-blue-600 rounded-full inline-block" />
            システム構成
          </h2>
          <p className="text-sm text-gray-500 mb-4 ml-4">セキュアで信頼性の高いクラウドインフラ</p>
          <div className="border rounded-md overflow-hidden">
            <table className="w-full text-sm">
              <tbody>
                {[
                  ["システム形態", "クラウド型 SaaS（Webブラウザからアクセス）"],
                  ["動作環境", "Google Chrome / Safari / Firefox / Edge（最新版）"],
                  ["データ保護", "AES-256-GCM暗号化、bcryptパスワードハッシュ化"],
                  ["認証方式", "メール/パスワード認証 + 二要素認証（TOTP）対応（セッション管理）"],
                  ["同期間隔", "15分間隔の自動同期（手動同期も可能）"],
                  ["マルチテナント", "組織単位でデータ完全分離"],
                  ["異常検知", "統計的エンジン（MAD/robust_z）+ ルールベース"],
                  ["API連携", "各ECプラットフォーム公式API + パブリックAPI（/api/v1/*）"],
                  ["通知連携", "Webhook（HMAC-SHA256署名付き）+ Hubsrev統合"],
                  ["倉庫連携", "FBA Multi-Channel / OpenLogi / StockCrew"],
                  ["決済システム", "Stripe（プラグイン課金用）"],
                ].map(([key, value], i) => (
                  <tr key={i} className={i % 2 === 0 ? "bg-gray-50" : ""}>
                    <td className="px-4 py-2 font-medium text-gray-700 w-40 border-r">{key}</td>
                    <td className="px-4 py-2 text-gray-600">{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mb-10">
          <h2 className="text-xl font-bold mb-1 flex items-center gap-2">
            <span className="w-1.5 h-6 bg-blue-600 rounded-full inline-block" />
            セキュリティ対策
          </h2>
          <p className="text-sm text-gray-500 mb-4 ml-4">安心してご利用いただけるセキュリティ体制</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { title: "データ暗号化", desc: "API認証情報をAES-256-GCM方式で暗号化保存。パスワードはbcryptハッシュ化。通信はすべてHTTPS/TLSで保護。" },
              { title: "認証・認可", desc: "メール/パスワード認証 + TOTP二要素認証（Google Authenticator等対応）。4段階ロール（システム管理者・組織管理者・スタッフ・メンバー）によるアクセス制御で操作権限を厳密に管理。" },
              { title: "データ分離", desc: "マルチテナント設計により組織ごとにデータを完全分離。他組織のデータにはアクセス不可。" },
              { title: "Webhook署名", desc: "HMAC-SHA256による改ざん防止。APIキーはSHA-256ハッシュ化保存。レート制限で不正アクセスを防止。" },
            ].map((item, i) => (
              <div key={i} className="border rounded-md p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Shield className="h-4 w-4 text-blue-600" />
                  <h4 className="text-sm font-semibold">{item.title}</h4>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <footer className="border-t-2 border-blue-600 pt-8 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <ShoppingBag className="h-8 w-8 text-blue-600" />
            <span className="text-2xl font-bold">ESCMS</span>
          </div>
          <p className="text-sm text-gray-500 mb-4">EC受注一元管理システム - ECデータOS</p>
          <div className="text-sm text-gray-600 space-y-1">
            <p>お問い合わせ・資料請求はお気軽にご連絡ください</p>
            <p className="font-medium text-blue-600">https://escms.work/contact</p>
          </div>
          <p className="text-xs text-gray-400 mt-6">
            &copy; {new Date().getFullYear()} ESCMS. All rights reserved.
          </p>
        </footer>
      </div>
    </div>
  );
}
