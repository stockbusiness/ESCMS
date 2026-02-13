import { Button } from "@/components/ui/button";
import {
  ShoppingBag,
  Package,
  RefreshCw,
  Shield,
  BarChart3,
  CheckCircle,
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
  Puzzle,
  Printer,
  ArrowLeft,
  Bell,
  Brain,
  Activity,
  Webhook,
  AlertTriangle,
  PieChart,
  Crown,
  Star,
} from "lucide-react";
import { Link } from "wouter";

export default function Brochure() {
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
            基本機能
          </h2>
          <p className="text-sm text-gray-500 mb-4 ml-4">EC運営に必要な機能を標準搭載</p>
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: ShoppingBag, title: "マルチチャネル受注管理", desc: "16以上のECプラットフォームの注文を一つの画面で一元管理。プラットフォームごとの管理画面の切り替えが不要に。" },
              { icon: RefreshCw, title: "自動同期（15分間隔）", desc: "全店舗の注文データを15分間隔で自動取得。常に最新の受注状況を把握できます。" },
              { icon: LayoutDashboard, title: "ダッシュボード", desc: "売上推移・注文数推移・統計情報をリアルタイムでグラフ表示。経営判断に必要な情報を一目で確認。" },
              { icon: Package, title: "出荷管理・一括出荷登録", desc: "複数注文の一括出荷登録に対応。配送業者・追跡番号の登録で各ECプラットフォームへ自動通知。" },
              { icon: FileDown, title: "CSVエクスポート", desc: "受注データ・出荷データをCSV形式で出力。フィルター条件がそのままエクスポートに反映されます。" },
              { icon: Search, title: "高度な検索・フィルタリング", desc: "注文番号・顧客名での検索、プラットフォーム・ステータス・日付・金額での絞り込みに対応。" },
              { icon: ClipboardList, title: "一括ステータス更新", desc: "複数の注文を選択してステータスを一括変更。大量注文の効率的な処理を実現します。" },
              { icon: Link2, title: "店舗接続ウィザード", desc: "ステップバイステップのガイドで簡単にEC店舗をセットアップ。接続テスト機能も搭載。" },
              { icon: History, title: "同期ログ・監査証跡", desc: "すべての同期処理履歴を記録。成功・失敗・エラー内容を確認でき、問題の原因特定が容易に。" },
              { icon: Building2, title: "マルチテナント・組織管理", desc: "組織ごとにデータを完全分離。複数事業部門やクライアント企業を独立した環境で管理。" },
              { icon: Users, title: "ユーザー権限管理（4段階ロール）", desc: "システム管理者・組織管理者・スタッフ・メンバーの4段階ロール。スタッフはページ単位でアクセス権限を設定でき、パートやアルバイトにも安全に業務を委任。" },
              { icon: Shield, title: "セキュリティ", desc: "API認証情報はAES-256-GCM暗号化で保護。bcryptハッシュ化によるパスワード管理。" },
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
            異常検知・リスク管理
          </h2>
          <p className="text-sm text-gray-500 mb-4 ml-4">統計分析とルールベースのデュアルエンジンでリスクを自動検出</p>
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: Brain, title: "統計的異常検知（INSIGHT）", desc: "MAD/robust_zスコアによる需要異常・欠品リスクの統計的検出。曜日パターン考慮、信頼度スコア付き。17パラメータのカスタマイズ対応。" },
              { icon: Bell, title: "アラートシステム", desc: "利益率低下・売上急減・依存度リスクをルールベースで自動検知。重要度と優先度スコアで対応すべき事項を明確化。" },
              { icon: PieChart, title: "依存度分析", desc: "モール依存率・SKU集中率・顧客依存率・HHI指数で、特定チャネルやSKUへの集中リスクを定量評価。" },
              { icon: Activity, title: "在庫履歴・トレンド", desc: "日次スナップショット蓄積、回転率・消化率の自動算出、欠品発生の検知と期間記録。" },
              { icon: AlertTriangle, title: "欠品リスク検知", desc: "在庫切れの兆候を統計的に早期検知。欠品による機会損失を未然に防止します。" },
              { icon: Webhook, title: "Webhook通知", desc: "アラート・在庫変動等のイベントを外部システムにリアルタイム通知。HMAC署名で改ざんを防止。" },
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
            拡張機能（プラグイン）
          </h2>
          <p className="text-sm text-gray-500 mb-4 ml-4">必要な機能だけを選んで有効化できるモジュール型</p>
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: Boxes, title: "在庫管理", desc: "商品マスター管理、店舗別在庫追跡、在庫低下アラート機能。SKU・JANコード管理で複数店舗の在庫を一元把握。" },
              { icon: Zap, title: "自動化ルール", desc: "ノーコードでルールを構築し注文処理を自動化。条件に基づくステータス変更やメモ追加を自動実行。" },
              { icon: Mail, title: "メールテンプレート", desc: "注文確認・発送通知・フォローアップメールのテンプレート管理。日英バイリンガル対応。" },
              { icon: TrendingUp, title: "高度な分析", desc: "プラットフォーム比較チャート、売上トレンド分析、売れ筋商品ランキング、CSVエクスポート。" },
              { icon: Users, title: "顧客管理", desc: "顧客の名寄せ（同一顧客の統合）、購入履歴追跡、顧客別注文一覧、リピーター分析。" },
              { icon: Puzzle, title: "プラグインシステム", desc: "必要な機能だけを選んで有効化。Stripe決済による月額サブスクリプションでコスト最適化。" },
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
          <p className="text-sm text-gray-500 mb-4 ml-4">ビジネス規模に合わせた3つのプラン</p>
          <div className="grid grid-cols-3 gap-3">
            {[
              {
                icon: ShoppingBag,
                name: "フリー",
                price: "¥0",
                period: "/月",
                features: ["SKU 500件まで", "モール接続 2店舗まで", "CSV出力 月1回", "履歴保存 90日間", "基本的な受注管理"],
                highlight: false,
              },
              {
                icon: Star,
                name: "スタンダード",
                price: "お問い合わせ",
                period: "",
                features: ["SKU 無制限", "モール接続 無制限", "CSV出力 無制限", "履歴保存 365日間", "詳細利益分析", "優先サポート"],
                highlight: true,
              },
              {
                icon: Crown,
                name: "プロ",
                price: "お問い合わせ",
                period: "",
                features: ["スタンダードの全機能", "AI需要予測", "公開API アクセス", "履歴保存 無制限", "専任サポート担当", "カスタム連携"],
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
              "Webhook通知で重要イベントを外部連携",
              "マルチテナント対応で組織ごとにデータを安全に分離",
              "4段階ロールでスタッフごとにアクセス権限を最適化",
              "フリープランで初期費用ゼロからスタート可能",
              "公開REST APIで外部システムとデータ連携",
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
                  ["認証方式", "メール/パスワード認証（セッション管理）"],
                  ["同期間隔", "15分間隔の自動同期（手動同期も可能）"],
                  ["マルチテナント", "組織単位でデータ完全分離"],
                  ["異常検知", "統計的エンジン（MAD/robust_z）+ ルールベース"],
                  ["API連携", "各ECプラットフォーム公式API / 公開REST API v1"],
                  ["通知連携", "Webhook（HMAC-SHA256署名付き）"],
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
              { title: "認証・認可", desc: "メール/パスワードによるセキュアな認証。4段階ロール（システム管理者・組織管理者・スタッフ・メンバー）によるアクセス制御で操作権限を厳密に管理。" },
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
