import { useSeoMeta } from "@/hooks/use-seo-meta";
import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft, Search, ShoppingBag, Package, Truck, Users, BarChart3,
  Zap, Mail, Bell, Brain, Warehouse, RefreshCw, Tag, MessageSquare,
  Star, RotateCcw, Globe, Shield, FileText, TrendingUp, ChevronDown,
  ChevronUp, ClipboardList, Link2, Activity, Instagram, Cpu,
  ShieldCheck, DollarSign, ScrollText, BookOpen, Layers, Target, Bot,
} from "lucide-react";

interface Feature {
  id: string;
  icon: React.ReactNode;
  name: string;
  tagline: string;
  plan: "free" | "standard" | "pro";
  category: string;
  purpose: string;
  howToUse: string[];
  whatYouCanDo: string[];
}

const features: Feature[] = [
  {
    id: "dashboard",
    icon: <ShoppingBag className="h-6 w-6" />,
    name: "ダッシュボード",
    tagline: "全ECモールの受注状況をリアルタイムで一覧",
    plan: "free",
    category: "受注管理",
    purpose: "複数のECモール（Amazon・楽天・Yahoo!・Shopifyなど）の受注を1画面で確認できます。毎日のモール巡回作業をゼロにします。",
    howToUse: [
      "サイドバーの「ダッシュボード」をクリック",
      "本日の受注件数・売上・未処理件数が一目でわかります",
      "期間フィルターで日次・週次・月次の推移を確認できます",
    ],
    whatYouCanDo: [
      "全16モールの受注をリアルタイム集計",
      "未処理・処理済み・発送済みの件数をステータス別に表示",
      "売上金額・注文件数の日別推移グラフ",
      "緊急対応が必要な注文のハイライト表示",
    ],
  },
  {
    id: "connections",
    icon: <Globe className="h-6 w-6" />,
    name: "EC接続設定",
    tagline: "16プラットフォームをAPIで自動連携",
    plan: "free",
    category: "受注管理",
    purpose: "Amazon・楽天・Yahoo!ショッピング・Shopifyなど16モールのAPIキーを登録することで、受注データを自動取得します。",
    howToUse: [
      "「接続設定」ページから利用するモールを選択",
      "各モールのAPIキーを貼り付けて保存",
      "接続テストでデータ取得を確認",
    ],
    whatYouCanDo: [
      "Amazon JP/US、楽天市場、Yahoo!ショッピング、Shopify、WIX、BASE、カラーミー、Qoo10、eBay、Etsy、MakeShop、au PAY、メルカリShops、STORES、futureshopに対応",
      "APIキーはAES-256-GCMで暗号化して安全に保管",
      "接続状態のリアルタイム監視",
      "同期ログで最終取得日時・エラー内容を確認",
    ],
  },
  {
    id: "orders",
    icon: <ClipboardList className="h-6 w-6" />,
    name: "受注管理",
    tagline: "全モールの注文を一元管理・ステータス更新",
    plan: "free",
    category: "受注管理",
    purpose: "複数モールから自動取得した注文を一覧管理します。検索・フィルター・ステータス更新・CSV出力まで対応。",
    howToUse: [
      "サイドバーの「受注一覧」から全注文を表示",
      "モール・日付・ステータスでフィルタリング",
      "注文をクリックして詳細確認・ステータス更新",
    ],
    whatYouCanDo: [
      "全モール横断の注文一覧・キーワード検索",
      "注文ステータス（受付・処理中・発送済み・完了）の管理",
      "注文詳細・購入者情報・購入商品の確認",
      "CSVエクスポートで会計・倉庫システムと連携",
      "注文ごとの利益計算（仕入れ原価・送料・手数料差引後）",
    ],
  },
  {
    id: "shipments",
    icon: <Truck className="h-6 w-6" />,
    name: "出荷管理",
    tagline: "配送ラベル発行から追跡番号登録まで一括処理",
    plan: "free",
    category: "物流",
    purpose: "各モールの出荷作業を一元化。ヤマト・佐川・ゆうパックなど主要キャリアの送り状発行と追跡番号の各モール反映を自動化します。",
    howToUse: [
      "「出荷管理」ページで発送待ちの注文を確認",
      "キャリアを選択してラベルを一括発行",
      "追跡番号を入力すると各モールに自動反映",
    ],
    whatYouCanDo: [
      "ヤマト運輸・佐川急便・日本郵便に対応",
      "ゆうプリR連携による送り状の一括印刷",
      "追跡番号のモールへの自動登録",
      "出荷履歴の一覧管理・キャリア/追跡番号の手動修正",
      "FBA・OpenLogi・StockCrewなどの倉庫システム連携",
    ],
  },
  {
    id: "inventory",
    icon: <Package className="h-6 w-6" />,
    name: "在庫管理",
    tagline: "SKU横断の在庫を一元管理・低在庫アラート",
    plan: "free",
    category: "在庫・商品",
    purpose: "商品マスタと在庫数を管理。複数モールで同じ商品を販売している場合の在庫連動や低在庫の自動通知に対応します。",
    howToUse: [
      "「在庫管理」ページで商品を登録またはCSVインポート",
      "在庫数を更新して各モールに反映",
      "アラートしきい値を設定して低在庫を自動検知",
    ],
    whatYouCanDo: [
      "商品マスタのCRUD管理（カテゴリ・SKU・原価・定価）",
      "在庫数のリアルタイム追跡",
      "低在庫アラートメール（毎朝8時自動送信）",
      "CSVによる商品・在庫の一括インポート",
      "モール横断の在庫同期（複数モールの在庫を連動）",
    ],
  },
  {
    id: "customers",
    icon: <Users className="h-6 w-6" />,
    name: "顧客管理",
    tagline: "全モールの購入者を統合・LTV分析",
    plan: "free",
    category: "顧客",
    purpose: "Amazonでもショッピングでも楽天でも「同じお客様」を1人として管理。購入履歴・LTV（生涯顧客価値）・リピート率を分析します。",
    howToUse: [
      "「顧客管理」ページで全モールの購入者を一覧表示",
      "顧客名・メールアドレスで検索",
      "顧客詳細から購入履歴・LTVを確認",
    ],
    whatYouCanDo: [
      "全モール横断の顧客データ統合",
      "顧客ごとの購入履歴・注文金額・LTV表示",
      "名寄せ機能（同一顧客の重複統合）",
      "リピート購入者・優良顧客のセグメント分析",
      "CSVエクスポート",
    ],
  },
  {
    id: "purchase-orders",
    icon: <ScrollText className="h-6 w-6" />,
    name: "発注管理",
    tagline: "仕入れ先への発注から入荷・在庫確定まで",
    plan: "free",
    category: "在庫・商品",
    purpose: "仕入れ先マスタを登録して発注書を作成・管理。入荷確認後に在庫に自動反映されるため、在庫補充の漏れを防げます。",
    howToUse: [
      "仕入れ先を「発注管理」ページに登録",
      "発注書を作成して発注数・単価を入力",
      "入荷時に受領処理すると在庫に自動加算",
    ],
    whatYouCanDo: [
      "仕入れ先マスタのCRUD管理",
      "発注書の作成・送付・ステータス管理（発注済み・入荷待ち・完了）",
      "入荷処理による在庫の自動加算",
      "発注履歴・入荷履歴の一覧管理",
    ],
  },
  {
    id: "analytics",
    icon: <BarChart3 className="h-6 w-6" />,
    name: "売上・利益分析",
    tagline: "モール別・商品別の売上・利益をグラフで可視化",
    plan: "standard",
    category: "分析",
    purpose: "各モールの売上・利益を比較分析。広告費・送料・手数料を含めた実際の利益を把握して、重点販売先を見極めます。",
    howToUse: [
      "「分析」ページでモール・期間を選択",
      "売上推移・利益推移グラフを確認",
      "商品別・モール別の詳細ブレイクダウンを確認",
    ],
    whatYouCanDo: [
      "モール別売上・利益の比較グラフ",
      "商品別・SKU別の利益率ランキング",
      "売上トレンド（日次・週次・月次）",
      "広告費ROI分析（広告コスト入力機能連携）",
      "キャッシュフロー予測",
    ],
  },
  {
    id: "ad-costs",
    icon: <DollarSign className="h-6 w-6" />,
    name: "広告費管理",
    tagline: "広告コストを記録してROIを正確に把握",
    plan: "standard",
    category: "分析",
    purpose: "Amazon広告・楽天RPP広告などの広告費を手動入力して、売上分析に組み込みます。広告ありの実利益を正確に計算できます。",
    howToUse: [
      "「広告費」ページで月次の広告費をモール別に入力",
      "分析ページで広告費込みの利益が反映される",
    ],
    whatYouCanDo: [
      "モール別・月別の広告費入力",
      "広告費込みの正確な利益計算",
      "広告ROI（費用対効果）の可視化",
    ],
  },
  {
    id: "automation",
    icon: <Zap className="h-6 w-6" />,
    name: "自動化ルール",
    tagline: "ノーコードで注文処理を自動化",
    plan: "standard",
    category: "自動化",
    purpose: "「この条件のとき、この処理をする」というルールをコードなしで設定できます。手作業ゼロの注文処理フローを構築できます。",
    howToUse: [
      "「自動化ルール」ページで新規ルールを作成",
      "条件（モール・金額・商品など）と処理（タグ付け・通知・ステータス変更）を設定",
      "ルールを有効にすると受注時に自動実行",
    ],
    whatYouCanDo: [
      "条件：モール・注文金額・商品名・数量・顧客属性でフィルタリング",
      "処理：ステータス自動変更・タグ付け・メール通知・Webhook送信",
      "複数条件のAND/OR組み合わせ",
      "ルールの優先順位設定",
    ],
  },
  {
    id: "email-templates",
    icon: <Mail className="h-6 w-6" />,
    name: "メール自動送信",
    tagline: "テンプレートベースの顧客メールを自動配信",
    plan: "standard",
    category: "自動化",
    purpose: "注文確認・発送通知・フォローアップメールをテンプレートから自動送信。顧客対応の手間を大幅に削減します。",
    howToUse: [
      "「メールテンプレート」ページでテンプレートを作成",
      "変数（注文番号・顧客名など）を埋め込んで自動差し込み",
      "自動化ルールと組み合わせてトリガーを設定",
    ],
    whatYouCanDo: [
      "HTMLテンプレートのリッチメール作成",
      "顧客名・注文番号・商品名の自動差し込み",
      "送信タイミングの自動化（発送後・注文後など）",
      "組織・システム2段階のSMTP設定",
    ],
  },
  {
    id: "alerts",
    icon: <Bell className="h-6 w-6" />,
    name: "アラート・通知",
    tagline: "異常注文・低在庫・エラーを即時通知",
    plan: "standard",
    category: "自動化",
    purpose: "在庫切れ・大量注文・同期エラーなどの異常をリアルタイム検知してメール通知。問題の早期発見と対処ができます。",
    howToUse: [
      "「アラート」ページでアラートの種類と通知条件を設定",
      "「設定 → 通知設定」でメール通知のON/OFFを切替",
    ],
    whatYouCanDo: [
      "低在庫アラート（毎朝8時のメール配信）",
      "72時間以上未処理の注文アラート",
      "同期エラーの即時通知",
      "統計的異常注文（スパイク・急落）の検知",
      "アラート種別ごとの通知設定",
    ],
  },
  {
    id: "sku-mappings",
    icon: <Link2 className="h-6 w-6" />,
    name: "SKUマッピング",
    tagline: "モールごとに異なるSKUコードを統一管理",
    plan: "standard",
    category: "在庫・商品",
    purpose: "Amazonと楽天で同じ商品なのにSKUコードが違う問題を解決。マッピングテーブルで統一SKUに紐付けることで在庫連動が正確になります。",
    howToUse: [
      "「SKUマッピング」ページで統一SKUとモール別SKUを登録",
      "在庫管理・発注管理でも統一SKUで一元管理",
    ],
    whatYouCanDo: [
      "モール別SKUと統一SKUのマッピング管理",
      "複数モールの在庫を1つのSKUで連動",
      "SKUマッピングによる正確な在庫計算",
    ],
  },
  {
    id: "price-rules",
    icon: <Tag className="h-6 w-6" />,
    name: "価格自動更新ルール",
    tagline: "ソースモールの価格変動を他モールに自動反映",
    plan: "standard",
    category: "在庫・商品",
    purpose: "Amazonの価格が変わったら楽天も自動調整するなど、モール間の価格連動ルールを設定できます。",
    howToUse: [
      "「価格ルール」ページでルールを作成",
      "ソースモール・ターゲットモール・調整方法（固定差額・比率）を設定",
    ],
    whatYouCanDo: [
      "モール間の価格連動ルール設定",
      "固定金額差・パーセンテージでの価格調整",
      "価格上限・下限の設定",
    ],
  },
  {
    id: "listing-templates",
    icon: <FileText className="h-6 w-6" />,
    name: "商品掲載テンプレート",
    tagline: "モール出品用HTMLテンプレートの一元管理",
    plan: "standard",
    category: "在庫・商品",
    purpose: "各モールの商品説明文のHTMLテンプレートを管理。変数プレースホルダーで商品固有情報を差し込み、出品作業を効率化します。",
    howToUse: [
      "「掲載テンプレート」ページでHTMLテンプレートを作成",
      "{{商品名}}・{{価格}}などの変数プレースホルダーを挿入",
      "商品ごとに変数値を入力して出力",
    ],
    whatYouCanDo: [
      "モール別HTMLテンプレートの作成・管理",
      "変数プレースホルダーによる動的差し込み",
      "テンプレートのプレビュー表示",
    ],
  },
  {
    id: "reviews",
    icon: <Star className="h-6 w-6" />,
    name: "レビュー管理",
    tagline: "全モールのレビューを一元確認・返信",
    plan: "standard",
    category: "顧客",
    purpose: "各モールのカスタマーレビューを一画面で確認。未対応レビューを見逃さず、顧客満足度の向上に活用できます。",
    howToUse: [
      "「レビュー」ページで全モールのレビューを一覧確認",
      "評価・日付でフィルタリング",
      "返信が必要なレビューを優先対応",
    ],
    whatYouCanDo: [
      "全モール横断のレビュー一覧",
      "評価別・モール別のフィルタリング",
      "低評価レビューのアラート検知",
    ],
  },
  {
    id: "messages",
    icon: <MessageSquare className="h-6 w-6" />,
    name: "メッセージ管理",
    tagline: "購入者からの問い合わせを一元管理",
    plan: "standard",
    category: "顧客",
    purpose: "各モールの購入者メッセージ・問い合わせを一画面で管理。モールを横断して未返信を一元把握できます。",
    howToUse: [
      "「メッセージ」ページで全モールの受信メッセージを確認",
      "未返信メッセージをフィルタリングして優先対応",
    ],
    whatYouCanDo: [
      "全モール横断のメッセージ一覧",
      "既読・未読・返信済みの管理",
      "モール別の問い合わせ件数統計",
    ],
  },
  {
    id: "returns",
    icon: <RotateCcw className="h-6 w-6" />,
    name: "返品・返金管理",
    tagline: "返品申請・返金処理を一元管理",
    plan: "standard",
    category: "受注管理",
    purpose: "各モールの返品・返金申請を一元管理。対応漏れや処理ミスを防ぎ、顧客対応の品質を維持します。",
    howToUse: [
      "「返品・返金」ページで申請一覧を確認",
      "ステータス（申請中・承認・完了）を更新",
    ],
    whatYouCanDo: [
      "全モール横断の返品申請管理",
      "返品・返金ステータスの更新",
      "返金処理の記録",
    ],
  },
  {
    id: "warehouses",
    icon: <Warehouse className="h-6 w-6" />,
    name: "倉庫連携",
    tagline: "FBA・OpenLogi・StockCrewと直接連携",
    plan: "standard",
    category: "物流",
    purpose: "外部倉庫システムへの出荷依頼・在庫確認をESCMSから直接操作。複数倉庫の在庫を一元管理できます。",
    howToUse: [
      "「倉庫連携」ページで倉庫システムのAPIキーを設定",
      "出荷指示をESCMSから倉庫に送信",
      "倉庫の在庫数をESCMSに同期",
    ],
    whatYouCanDo: [
      "Amazon FBA（マルチチャネル出荷）連携",
      "OpenLogi連携",
      "StockCrew連携",
      "倉庫への出荷依頼送信・追跡番号の自動取得",
    ],
  },
  {
    id: "inventory-sync",
    icon: <RefreshCw className="h-6 w-6" />,
    name: "在庫同期",
    tagline: "全モールの在庫を双方向リアルタイム同期",
    plan: "standard",
    category: "在庫・商品",
    purpose: "1つのモールで商品が売れたら他のモールの在庫も自動減算。在庫過剰販売（機会損失）を防ぎます。",
    howToUse: [
      "「在庫同期」ページで同期ルールを設定",
      "SKUマッピングで各モールの商品を紐付け",
      "自動同期をONにすると売上時に自動反映",
    ],
    whatYouCanDo: [
      "全16モールへの在庫数一括反映",
      "在庫数変更時の即時同期",
      "同期ログ・エラー履歴の確認",
      "在庫ゼロの自動出品停止",
    ],
  },
  {
    id: "sns",
    icon: <Instagram className="h-6 w-6" />,
    name: "SNS連携",
    tagline: "Instagram・Facebook投稿の効果をEC売上と紐付け",
    plan: "standard",
    category: "マーケティング",
    purpose: "SNS投稿がどれだけ売上に貢献したかを計測。アトリビューションリンクを使って投稿→購入の経路を追跡できます。",
    howToUse: [
      "「SNS連携設定」でInstagram/Facebookアカウントを接続",
      "アトリビューションリンクを発行してSNS投稿に掲載",
      "「SNSダッシュボード」で投稿別のクリック・売上を確認",
    ],
    whatYouCanDo: [
      "Instagram・Facebookアカウントの接続管理",
      "投稿別のクリック数・コンバージョン追跡",
      "アトリビューションリンクの発行・管理",
      "SNS経由の売上貢献度分析",
      "投稿一覧・エンゲージメント指標の確認",
    ],
  },
  {
    id: "webhooks",
    icon: <Activity className="h-6 w-6" />,
    name: "Webhook配信",
    tagline: "受注イベントを外部システムにリアルタイム通知",
    plan: "standard",
    category: "開発・API",
    purpose: "注文・在庫・顧客データの変更を外部システム（CRM・ERPなど）にリアルタイムで通知。システム間連携を自動化できます。",
    howToUse: [
      "「Webhook」ページでエンドポイントURLとイベント種別を登録",
      "HMAC署名でセキュアな通知を受け取る",
    ],
    whatYouCanDo: [
      "受注・在庫・顧客イベントのリアルタイム通知",
      "HMAC-SHA256署名による改ざん防止",
      "失敗時の自動リトライ（3回）",
      "配信ログ・エラー履歴の確認",
    ],
  },
  {
    id: "ai-analysis",
    icon: <Brain className="h-6 w-6" />,
    name: "AI売上分析",
    tagline: "GPT-4oが売上トレンドを自然言語で解説",
    plan: "pro",
    category: "AI・分析",
    purpose: "売上データをAIが分析して「なぜ今月売上が下がったか」「どの商品に注力すべきか」を日本語で解説します。データ分析の専門知識がなくても経営判断の材料を得られます。",
    howToUse: [
      "「AI分析」ページでOpenAI APIキーを設定（初回のみ）",
      "分析したい期間を選択して「分析開始」",
      "AIが売上トレンド・異常・推奨アクションを解説",
    ],
    whatYouCanDo: [
      "売上トレンドの自然言語解説",
      "異常検知（急増・急落）の原因分析",
      "季節性・トレンド・残差の分解分析",
      "次月の売上予測と推奨アクション",
      "GPT-4oによる高精度な分析",
    ],
  },
  {
    id: "decision-os",
    icon: <Cpu className="h-6 w-6" />,
    name: "EC判断OS",
    tagline: "複合指標でEC経営の「次の一手」を提示",
    plan: "pro",
    category: "AI・分析",
    purpose: "売上・在庫・利益・LTV・広告ROIなどを統合して「今何をすべきか」をスコアリング。感覚ではなくデータで経営判断を下せます。",
    howToUse: [
      "「EC判断OS」ページを開く",
      "ダッシュボードで現在の経営スコアを確認",
      "推奨アクションリストから優先度の高い施策を実行",
    ],
    whatYouCanDo: [
      "複合経営スコアのリアルタイム計算",
      "ルールベース＋統計的異常検知",
      "プラットフォーム依存度分析（特定モール依存リスク）",
      "LTV・リピート率・顧客セグメント分析",
      "経営KPIダッシュボード",
    ],
  },
  {
    id: "simulator",
    icon: <Target className="h-6 w-6" />,
    name: "意思決定シミュレーター",
    tagline: "価格変更・在庫増減の売上影響をシミュレート",
    plan: "pro",
    category: "AI・分析",
    purpose: "「価格を10%下げたら売上はどう変わるか」「広告費を2倍にしたらROIは？」を過去データから試算。失敗リスクを下げた上で施策を実行できます。",
    howToUse: [
      "「判断OS」内のシミュレーターページを開く",
      "変更する変数（価格・在庫・広告費）と変化量を入力",
      "予測売上・利益・在庫回転率の変化をグラフで確認",
    ],
    whatYouCanDo: [
      "価格変更シナリオのシミュレーション",
      "在庫量変更の影響試算",
      "広告費変更のROI予測",
      "複数シナリオの比較表示",
    ],
  },
  {
    id: "reports",
    icon: <TrendingUp className="h-6 w-6" />,
    name: "自動レポート",
    tagline: "週次・月次レポートを自動生成してメール配信",
    plan: "pro",
    category: "AI・分析",
    purpose: "毎週・毎月の売上サマリーレポートを自動作成してメールで受け取れます。経営者・役員への定期報告書作成の手間をゼロにします。",
    howToUse: [
      "「レポート」ページで配信スケジュールと送付先を設定",
      "テンプレートを選択（売上重視・利益重視・在庫重視）",
      "設定後は毎週・毎月自動でレポートが届く",
    ],
    whatYouCanDo: [
      "週次・月次レポートの自動生成",
      "売上・利益・在庫・顧客指標の網羅的サマリー",
      "メール自動配信（複数宛先対応）",
      "グラフ・表を含むリッチなレポート形式",
    ],
  },
  {
    id: "insights",
    icon: <Layers className="h-6 w-6" />,
    name: "インサイト・依存度分析",
    tagline: "特定モール・商品への依存リスクを可視化",
    plan: "standard",
    category: "AI・分析",
    purpose: "「売上の80%がAmazon1社」「上位3商品で利益の70%」といった依存リスクをグラフで可視化。経営の脆弱性を把握して分散施策に活かせます。",
    howToUse: [
      "「インサイト」ページを開く",
      "プラットフォーム依存度・商品依存度・顧客依存度をグラフで確認",
    ],
    whatYouCanDo: [
      "プラットフォーム依存度の可視化",
      "商品別売上集中度（ハーフィンダール指数）",
      "顧客集中度・リスク評価",
      "リスクスコアリングと改善提案",
    ],
  },
  {
    id: "2fa",
    icon: <ShieldCheck className="h-6 w-6" />,
    name: "2要素認証（TOTP）",
    tagline: "Google Authenticatorによる高セキュリティログイン",
    plan: "free",
    category: "セキュリティ",
    purpose: "パスワードに加えてワンタイムパスワード（OTP）による本人確認を追加。アカウント乗っ取りリスクを大幅に低減します。",
    howToUse: [
      "「設定 → アカウント → 2要素認証」でセットアップ",
      "Google Authenticator（スマホアプリ）でQRコードをスキャン",
      "次回ログインからパスワード＋OTPの2段階認証が有効",
    ],
    whatYouCanDo: [
      "TOTP（時間ベースワンタイムパスワード）による2段階認証",
      "Google Authenticator・Authyなど標準アプリと互換",
      "緊急用バックアップコード（10個）の発行・保管",
      "信頼済みデバイスの30日記憶機能",
      "2FA有効時の不正アクセス防止",
    ],
  },
  {
    id: "members",
    icon: <Users className="h-6 w-6" />,
    name: "メンバー管理",
    tagline: "スタッフの権限をロールで細かく制御",
    plan: "free",
    category: "セキュリティ",
    purpose: "従業員・パートナーごとに閲覧・操作権限を設定。担当外のデータを見せないようにすることでセキュリティと情報管理を強化します。",
    howToUse: [
      "「メンバー」ページでスタッフを招待",
      "org_admin・staff・memberのロールを付与",
      "ページごとの閲覧・操作権限を詳細に設定",
    ],
    whatYouCanDo: [
      "4段階ロール（system_admin・org_admin・staff・member）",
      "ページ単位の閲覧・操作権限設定",
      "スタッフごとのアクセス履歴確認",
      "組織設定・プラン管理はorg_adminのみ操作可能",
    ],
  },
  {
    id: "public-api",
    icon: <BookOpen className="h-6 w-6" />,
    name: "パブリックAPI",
    tagline: "ESCMSデータをAPIで外部システムから取得",
    plan: "standard",
    category: "開発・API",
    purpose: "ESCMSのデータを自社システムや他のツールから取得・操作できます。カスタム分析ツール・独自アプリとの連携が可能です。",
    howToUse: [
      "「設定」からAPIキーを発行",
      "`/api/v1/*` エンドポイントにAPIキーを付けてリクエスト",
    ],
    whatYouCanDo: [
      "受注・在庫・顧客・売上データのREST API取得",
      "APIキー認証・スコープ別権限設定",
      "レートリミット付きの安全なアクセス制御",
      "Webhookとの併用でリアルタイム連携",
    ],
  },
  {
    id: "aio",
    icon: <Bot className="h-6 w-6" />,
    name: "AIO（AI最適化）",
    tagline: "ChatGPT・AIからの流入を想定した商品情報の最適化",
    plan: "standard",
    category: "AI・分析",
    purpose: "AIチャットボット（ChatGPT・Geminiなど）が商品を正確に認識・推薦できるよう、商品情報を構造化・補完します。AI検索時代の新しい集客チャネルを開拓できます。",
    howToUse: [
      "「AIO」メニューからダッシュボードを開く",
      "「商品データ整備チェック」で診断を実行して改善点を確認",
      "「改善提案」に従って商品情報（FAQ・説明文・属性）を補完",
      "「AI流入計測」でリファラールールを設定してAI経由の流入を追跡",
      "「AIOヘルススコア」でスコアの推移を定期確認",
    ],
    whatYouCanDo: [
      "商品データ品質の自動診断（属性・FAQ・説明文・価格・配送など）",
      "FAQ自動生成（GPT-4oによるQ&A候補生成）",
      "説明文の再構成・ターゲット顧客向け最適化",
      "AIOヘルススコアの計算と可視化（100点満点・8指標）",
      "AI流入リファラーの計測ルール設定と集計",
      "競合商品の情報比較と差別化ポイント分析",
      "改善提案の優先度付きリスト管理",
    ],
  },
];

const categories = ["すべて", "受注管理", "物流", "在庫・商品", "顧客", "分析", "自動化", "マーケティング", "AI・分析", "セキュリティ", "開発・API"];
const planLabels = { free: "Free", standard: "Standard", pro: "Pro" };
const planColors = {
  free: "bg-gray-100 text-gray-700 border-gray-200",
  standard: "bg-blue-50 text-blue-700 border-blue-200",
  pro: "bg-amber-50 text-amber-700 border-amber-200",
};
const planDotColors = { free: "bg-gray-400", standard: "bg-blue-500", pro: "bg-amber-500" };

function FeatureCard({ feature }: { feature: Feature }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className="bg-white border border-gray-200 rounded-xl overflow-hidden hover:border-blue-300 hover:shadow-md transition-all duration-200"
      data-testid={`card-feature-${feature.id}`}
    >
      <div className="p-5">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg flex-shrink-0">
              {feature.icon}
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 text-base leading-tight">{feature.name}</h3>
              <p className="text-xs text-gray-500 mt-0.5">{feature.tagline}</p>
            </div>
          </div>
          <span className={`text-xs font-medium px-2 py-1 rounded-full border flex-shrink-0 ${planColors[feature.plan]}`}>
            {planLabels[feature.plan]}
          </span>
        </div>

        <p className="text-sm text-gray-600 leading-relaxed">{feature.purpose}</p>

        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-3 flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors"
          data-testid={`button-expand-${feature.id}`}
        >
          {expanded ? (
            <><ChevronUp className="h-3.5 w-3.5" />閉じる</>
          ) : (
            <><ChevronDown className="h-3.5 w-3.5" />使い方・できることを見る</>
          )}
        </button>
      </div>

      {expanded && (
        <div className="border-t border-gray-100 bg-gray-50 p-5 space-y-4">
          <div>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">使い方</h4>
            <ol className="space-y-1.5">
              {feature.howToUse.map((step, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                  <span className="flex-shrink-0 w-5 h-5 bg-blue-600 text-white rounded-full text-xs flex items-center justify-center font-medium mt-0.5">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">できること</h4>
            <ul className="space-y-1.5">
              {feature.whatYouCanDo.map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                  <span className="flex-shrink-0 mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-400" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

export default function FeaturesGuide() {
  useSeoMeta({
    title: "全機能ガイド - 受注管理からAIまで全49機能を解説 | ESCMS",
    description: "ESCMSの全機能ガイド。受注管理・在庫管理・顧客管理・自動化ルール・AIO（AI検索最適化）・経営判断OSなど49機能を目的・使い方・できることで詳しく解説。Free/Standard/Proプランごとに確認できます。",
    canonical: "https://escms.work/features-guide",
    ogType: "website",
    keywords: "ESCMS,機能ガイド,受注管理,在庫管理,AIO,AI検索最適化,自動化,EC管理,機能一覧",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: "ESCMS",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: "https://escms.work",
        description: "16ECプラットフォーム対応の受注一元管理SaaS。受注・出荷・在庫・顧客・分析・自動化・AIOを統合したEC事業者向けクラウドシステム。",
        featureList: [
          "ダッシュボード - 全ECモールの受注状況をリアルタイムで一覧",
          "受注管理 - 16プラットフォームの注文を一元管理・ステータス更新",
          "出荷管理 - 一括出荷登録・ヤマト/佐川/日本郵便 送り状連携",
          "在庫管理 - 商品マスター・在庫追跡・低在庫アラート・CSV取込",
          "顧客管理 - メールベース名寄せ・LTV分析・購入履歴（Freeアンロック）",
          "SKU利益分析 - 原価・手数料・送料を引いたSKU別実利益（Standard以上）",
          "自動化ルール - ノーコードで受注処理を自動化（Standard以上）",
          "AIO（AI Indexing Optimization）- ChatGPT/Gemini/Claudeへの商品最適化（Standard以上）",
          "価格自動ルール - 仕入れ価格ベースの自動価格調整（Standard以上）",
          "広告費管理 - ROAS分析・広告費の一元管理（Standard以上）",
          "経営判断OS - 6エンジンによるデータドリブンな意思決定支援（Pro）",
          "AI分析 - GPT-4o搭載のトレンド分析・異常検知（Pro）",
          "シミュレーター - 価格変更・プロモーション効果の予測（Pro）",
          "Webhook・パブリックREST API - 外部システム連携（Standard以上）",
          "二要素認証（TOTP）・4段階ロール管理・マルチテナント",
        ],
        offers: [
          { "@type": "Offer", name: "Freeプラン", price: "0", priceCurrency: "JPY" },
          { "@type": "Offer", name: "Standardプラン", price: "9800", priceCurrency: "JPY" },
          { "@type": "Offer", name: "Proプラン", price: "29800", priceCurrency: "JPY" },
        ],
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "ホーム", item: "https://escms.work" },
          { "@type": "ListItem", position: 2, name: "機能ガイド", item: "https://escms.work/features-guide" },
        ],
      },
    ],
  });

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("すべて");
  const [selectedPlan, setSelectedPlan] = useState<"all" | "free" | "standard" | "pro">("all");

  const filtered = features.filter((f) => {
    const matchSearch =
      search === "" ||
      f.name.includes(search) ||
      f.tagline.includes(search) ||
      f.purpose.includes(search) ||
      f.whatYouCanDo.some((d) => d.includes(search));
    const matchCat = selectedCategory === "すべて" || f.category === selectedCategory;
    const matchPlan = selectedPlan === "all" || f.plan === selectedPlan;
    return matchSearch && matchCat && matchPlan;
  });

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <div className="sticky top-0 z-50 bg-white border-b px-4 py-3 flex items-center gap-4">
        <Link href="/">
          <Button variant="ghost" size="sm" className="gap-2" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
            ダッシュボードへ
          </Button>
        </Link>
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-5 w-5 text-blue-600" />
          <span className="font-semibold text-gray-800">ESCMS 機能ガイド</span>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-10">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-gray-900 mb-3">ESCMS 全機能ガイド</h1>
          <p className="text-gray-500 text-base max-w-2xl mx-auto">
            EC運営に必要なすべての機能を網羅。各機能の用途・使い方・できることをわかりやすく解説します。
          </p>

          <div className="flex items-center justify-center gap-6 mt-6">
            {(["free", "standard", "pro"] as const).map((plan) => (
              <div key={plan} className="flex items-center gap-2 text-sm">
                <span className={`w-2.5 h-2.5 rounded-full ${planDotColors[plan]}`} />
                <span className="font-medium">{planLabels[plan]}</span>
                <span className="text-gray-400">
                  {plan === "free" ? "— 無料" : plan === "standard" ? "— ¥9,800/月" : "— ¥29,800/月"}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-8 flex flex-wrap gap-3 items-start">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="機能を検索..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              data-testid="input-feature-search"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {(["all", "free", "standard", "pro"] as const).map((plan) => (
              <button
                key={plan}
                onClick={() => setSelectedPlan(plan)}
                className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${
                  selectedPlan === plan
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white text-gray-600 border-gray-200 hover:border-blue-300"
                }`}
                data-testid={`button-filter-plan-${plan}`}
              >
                {plan === "all" ? "全プラン" : planLabels[plan]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${
                selectedCategory === cat
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-gray-600 border-gray-200 hover:border-blue-300"
              }`}
              data-testid={`button-filter-category-${cat}`}
            >
              {cat}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-16 text-gray-400" data-testid="text-no-results">
            <Search className="h-10 w-10 mx-auto mb-3 opacity-40" />
            <p>該当する機能が見つかりませんでした</p>
          </div>
        ) : (
          <>
            <p className="text-sm text-gray-500 mb-4" data-testid="text-result-count">
              {filtered.length}件の機能が見つかりました
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map((feature) => (
                <FeatureCard key={feature.id} feature={feature} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
