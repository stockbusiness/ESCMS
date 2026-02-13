import { useState, useMemo, useEffect } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  ShoppingBag,
  Package,
  RefreshCw,
  Shield,
  BarChart3,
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
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Settings,
  BookOpen,
  CheckCircle,
  AlertTriangle,
  Info,
  Key,
  Globe,
  Brain,
  Settings2,
  Bell,
  GitBranch,
  Webhook,
  Layers,
  Rocket,
  HelpCircle,
  X,
  HeadphonesIcon,
  Crown,
  UserCog,
} from "lucide-react";

type Section = {
  id: string;
  title: string;
  icon: typeof ShoppingBag;
  badge?: string;
  content: {
    overview: string;
    steps?: string[];
    tips?: string[];
    warnings?: string[];
  };
};

type Category = {
  id: string;
  label: string;
  icon: typeof ShoppingBag;
  sections: Section[];
};

type FaqItem = {
  id: string;
  question: string;
  answer: string;
  relatedSection?: string;
};

const quickStartSteps = [
  {
    step: 1,
    title: "アカウント登録・ログイン",
    description: "メールアドレスとパスワードでアカウントを作成し、ログインします。",
    link: "/auth",
  },
  {
    step: 2,
    title: "ECプラットフォームを接続",
    description: "「店舗接続」から利用中のECサイト（Amazon、Shopify、楽天など）のAPI情報を登録します。接続テストで正しく繋がることを確認しましょう。",
    link: "/connections",
    manualSection: "connections",
  },
  {
    step: 3,
    title: "注文データを同期",
    description: "接続後、手動同期を1回実行して注文データを取り込みます。以降は15分ごとに自動同期されます。",
    link: "/orders",
    manualSection: "sync",
  },
  {
    step: 4,
    title: "ダッシュボードで確認",
    description: "ダッシュボードに売上・注文数・出荷状況が表示されます。全店舗の状況を一画面で把握できます。",
    link: "/",
    manualSection: "dashboard",
  },
  {
    step: 5,
    title: "必要な機能を有効化",
    description: "「プラグイン設定」から、分析・在庫管理・自動化ルールなど必要な拡張機能を有効化します。基本機能は無料です。",
    link: "/plugin-settings",
    manualSection: "plugin-settings",
  },
];

const sections: Section[] = [
  {
    id: "dashboard",
    title: "ダッシュボード",
    icon: LayoutDashboard,
    content: {
      overview: "ダッシュボードはログイン後に最初に表示される画面です。売上や注文の状況を一目で把握できます。",
      steps: [
        "ログイン後、自動的にダッシュボードが表示されます",
        "統計カード（総受注数・未処理・出荷済み・総売上）で全体像を確認できます",
        "売上推移チャートで過去30日間の日別売上を棒グラフで表示します",
        "注文数推移チャートで過去30日間の注文件数を折れ線グラフで確認できます",
        "最近の受注セクションで直近5件の注文を一覧表示します",
        "接続済み店舗セクションで各ECプラットフォームの接続状況を確認できます"
      ],
      tips: [
        "ダッシュボードのデータは自動同期により15分ごとに更新されます",
        "統計カードをクリックすると関連ページに遷移できます"
      ]
    }
  },
  {
    id: "orders",
    title: "受注管理",
    icon: ShoppingBag,
    content: {
      overview: "全ECプラットフォームの注文を一元的に確認・管理できます。フィルタリング、検索、一括操作に対応しています。",
      steps: [
        "サイドバーの「受注一覧」をクリックして受注管理画面を開きます",
        "検索バーに注文番号や顧客名を入力して絞り込みができます",
        "フィルターを使ってプラットフォーム・ステータス・日付範囲・金額範囲で絞り込めます",
        "注文をクリックすると詳細画面で顧客情報、商品明細、配送情報を確認できます",
        "チェックボックスで複数注文を選択し、一括ステータス変更が可能です",
        "CSVエクスポートボタンで、現在の絞り込み条件に基づいたデータをダウンロードできます"
      ],
      tips: [
        "ステータスは「新規」「処理中」「出荷済み」「配達完了」「キャンセル」の5段階です",
        "フィルターの組み合わせで複雑な条件での検索も可能です",
        "CSVエクスポートは設定中のフィルター条件がそのまま反映されます"
      ]
    }
  },
  {
    id: "shipments",
    title: "出荷管理",
    icon: Truck,
    content: {
      overview: "出荷の登録・管理を行います。配送業者と追跡番号を登録すると、各ECプラットフォームへ自動で出荷情報が通知されます。",
      steps: [
        "受注詳細画面から「出荷登録」ボタンをクリックします",
        "配送業者（ヤマト運輸、佐川急便、日本郵便など）を選択します",
        "追跡番号を入力します",
        "「登録」をクリックすると、出荷情報が保存され、対応するECプラットフォームに自動通知されます",
        "受注一覧から複数注文を選択して「一括出荷登録」も可能です"
      ],
      tips: [
        "出荷登録後、ECプラットフォーム側の出荷ステータスも自動更新されます（Amazon SP-API, Shopify等）",
        "サイドバーの「出荷管理」から全出荷の一覧を確認できます"
      ],
      warnings: [
        "追跡番号の入力ミスにご注意ください。一度登録した出荷情報は各プラットフォームに即時送信されます"
      ]
    }
  },
  {
    id: "csv-export",
    title: "CSVエクスポート",
    icon: FileDown,
    content: {
      overview: "受注データや出荷データをCSV形式でダウンロードできます。フィルター条件がそのまま反映されます。",
      steps: [
        "受注一覧や出荷一覧ページで、必要に応じてフィルターを設定します",
        "「CSVエクスポート」ボタンをクリックします",
        "設定中のフィルター条件がそのまま反映されたCSVファイルがダウンロードされます"
      ],
      tips: [
        "CSVファイルはExcelやGoogleスプレッドシートで開けます",
        "日付フィルターを使って期間を絞り込んでからエクスポートすると便利です"
      ]
    }
  },
  {
    id: "connections",
    title: "店舗接続",
    icon: Link2,
    content: {
      overview: "各ECプラットフォームとの接続設定を行います。ステップバイステップのウィザードで簡単にセットアップできます。",
      steps: [
        "サイドバーの「店舗接続」をクリックします",
        "「新規接続」ボタンをクリックして接続ウィザードを起動します",
        "プラットフォーム（Amazon JP/US、Shopify、楽天市場など16種類）を選択します",
        "店舗名を入力し、必要なAPI認証情報（APIキー、シークレット、トークンなど）を入力します",
        "「接続テスト」ボタンで認証情報の有効性を確認できます",
        "テスト成功後、「保存」をクリックして接続を完了します"
      ],
      tips: [
        "各プラットフォームのAPI設定マニュアル（Amazon SP-API、Shopify、WIX）はdocsフォルダに用意されています",
        "接続テスト機能を使って、正しく認証できるか事前に確認することをお勧めします",
        "APIキーなどの認証情報はAES-256-GCM暗号化で安全に保存されます"
      ],
      warnings: [
        "APIキーやシークレットは第三者に共有しないでください",
        "各プラットフォームの開発者アカウント登録が事前に必要です"
      ]
    }
  },
  {
    id: "sync",
    title: "自動同期・同期ログ",
    icon: RefreshCw,
    content: {
      overview: "全店舗の注文データを15分間隔で自動同期します。同期の履歴はログとして記録され、いつでも確認できます。",
      steps: [
        "自動同期は接続済み店舗に対して15分ごとに自動実行されます",
        "手動同期が必要な場合は、店舗接続画面から「同期」ボタンをクリックします",
        "サイドバーの「同期ログ」で全同期処理の履歴を確認できます",
        "ログには同期日時、店舗名、取得件数、成功/失敗のステータスが表示されます",
        "エラーが発生した場合、エラー内容が詳細に記録されます"
      ],
      tips: [
        "初回接続時は手動同期を実行して、正常に注文が取得されることを確認してください",
        "エラーログが続く場合は、店舗接続の認証情報を再確認してください"
      ]
    }
  },
  {
    id: "sku-mappings",
    title: "SKUマッピング",
    icon: Layers,
    content: {
      overview: "異なるECプラットフォーム間で同一商品を識別するためのSKUマッピングを管理します。各プラットフォーム固有のSKUコードをESCMS内部の商品に紐付けることで、クロスプラットフォームの在庫管理・分析を実現します。",
      steps: [
        "サイドバーの「SKUマッピング」をクリックします",
        "「新規作成」ボタンでマッピングを追加します",
        "対象の商品を選択し、ECプラットフォームを選択します",
        "プラットフォーム上のSKUコードを入力します",
        "同一商品に対して複数プラットフォームのSKUを登録できます"
      ],
      tips: [
        "SKUマッピングを正しく設定すると、プラットフォーム横断の在庫数を正確に把握できます",
        "売上分析や利益計算でもSKUマッピングが活用されます",
        "新しいプラットフォームを接続した際は、既存商品のSKUマッピングを追加してください"
      ]
    }
  },
  {
    id: "customers",
    title: "顧客管理",
    icon: Users,
    badge: "プラグイン",
    content: {
      overview: "顧客情報を一元管理し、名寄せ（同一顧客の統合）、購入履歴の追跡を行います。リピーター分析に活用できます。",
      steps: [
        "サイドバーの「顧客管理」をクリックします（プラグイン有効化が必要）",
        "顧客一覧から名前・メールアドレスで検索できます",
        "顧客詳細画面で購入履歴、注文合計金額、最終注文日を確認できます",
        "同一と思われる顧客を選択して「名寄せ」機能で統合できます"
      ],
      tips: [
        "名寄せ後のデータは元に戻せないため、慎重に確認してから統合してください",
        "ECプラットフォームごとに異なる名前で登録されている同一顧客を統合できます"
      ]
    }
  },
  {
    id: "products",
    title: "在庫管理",
    icon: Boxes,
    badge: "プラグイン",
    content: {
      overview: "商品マスターの管理、店舗別の在庫追跡、在庫低下アラートを提供します。SKU・JANコード管理に対応しています。",
      steps: [
        "サイドバーの「商品・在庫」をクリックします（プラグイン有効化が必要）",
        "「商品追加」ボタンで新しい商品を登録します（商品名、SKU、JANコード、価格、カテゴリ）",
        "商品ごとに店舗別の在庫数を設定できます",
        "在庫低下閾値を設定すると、在庫が閾値を下回った場合にアラートが表示されます",
        "在庫統計ダッシュボードで全体の在庫状況を把握できます"
      ],
      tips: [
        "SKUコードを正確に設定すると、ECプラットフォーム間での在庫連携がスムーズになります",
        "在庫低下アラートの閾値は商品ごとに個別設定できます"
      ]
    }
  },
  {
    id: "automation",
    title: "自動化ルール",
    icon: Zap,
    badge: "プラグイン",
    content: {
      overview: "ノーコードで条件ベースのルールを作成し、注文処理を自動化します。手動作業を大幅に削減できます。",
      steps: [
        "サイドバーの「自動化ルール」をクリックします（プラグイン有効化が必要）",
        "「新規ルール作成」ボタンをクリックします",
        "トリガーを設定します（注文作成時、ステータス変更時など）",
        "条件を追加します（プラットフォーム、金額、ステータス、国など）",
        "アクションを設定します（ステータス変更、メモ追加など）",
        "「保存」をクリックしてルールを有効化します"
      ],
      tips: [
        "例: 「Amazon JPで1万円以上の注文が入ったら自動的にステータスを処理中に変更」といったルールが作れます",
        "複数の条件を組み合わせることで、より細かい自動化が可能です",
        "ルールの一時停止・再開もワンクリックで行えます"
      ],
      warnings: [
        "ルールの条件が広すぎると意図しない注文にも適用される可能性があります。テスト後に本番運用してください"
      ]
    }
  },
  {
    id: "email-templates",
    title: "メールテンプレート",
    icon: Mail,
    badge: "プラグイン",
    content: {
      overview: "注文確認・発送通知・フォローアップメールのテンプレートを管理します。日本語・英語のバイリンガル対応で、注文情報の変数自動挿入に対応しています。",
      steps: [
        "サイドバーの「メールテンプレート」をクリックします（プラグイン有効化が必要）",
        "テンプレートタイプを選択します（注文確認、発送通知、フォローアップ）",
        "件名と本文を入力します（HTMLに対応）",
        "変数（{{order_number}}, {{customer_name}}, {{tracking_number}}など）を使って動的な内容を挿入できます",
        "日本語・英語の言語を選択してテンプレートを保存します"
      ],
      tips: [
        "変数は二重波括弧 {{ }} で囲んで使います",
        "プレビュー機能で実際の表示を確認してから保存できます",
        "同じタイプのテンプレートを日本語・英語で用意しておくと、顧客の言語に応じて使い分けられます"
      ]
    }
  },
  {
    id: "webhooks",
    title: "Webhook管理",
    icon: Webhook,
    content: {
      overview: "外部システムへのイベント通知（Webhook）を管理します。注文作成・更新、出荷登録などのイベント発生時に、指定したURLへHMAC署名付きのHTTPリクエストを自動送信します。",
      steps: [
        "サイドバーの「Webhook管理」をクリックします",
        "「新規作成」ボタンでWebhookサブスクリプションを作成します",
        "通知先のURLを入力します（HTTPSを推奨）",
        "通知対象のイベント（注文作成、注文更新、出荷登録など）を選択します",
        "作成後、HMAC署名用のシークレットキーが生成されます",
        "各Webhookの配信履歴で成功/失敗の状況を確認できます",
        "問題のあるWebhookは一時停止や削除が可能です"
      ],
      tips: [
        "HMAC-SHA256署名により、受信側でリクエストの正当性を検証できます",
        "配信失敗時は自動リトライが行われます（最大3回）",
        "連続10回の配信失敗で自動的にWebhookが無効化されます",
        "配信履歴でHTTPステータスコードやレスポンス時間を確認できます"
      ],
      warnings: [
        "受信側のサーバーが応答しない場合、リトライが蓄積される可能性があります",
        "HMAC署名シークレットは安全に保管し、受信側で必ず署名を検証してください"
      ]
    }
  },
  {
    id: "analytics",
    title: "高度な分析",
    icon: TrendingUp,
    badge: "プラグイン",
    content: {
      overview: "プラットフォーム比較、売上トレンド分析、売れ筋商品ランキングなど、詳細な分析を提供します。日付範囲フィルターとCSVエクスポートに対応。",
      steps: [
        "サイドバーの「分析」をクリックします（プラグイン有効化が必要）",
        "日付範囲を指定して分析期間を設定します",
        "プラットフォーム比較チャートで各ECサイトの売上・注文数を比較できます",
        "売上トレンドグラフで期間内の推移を確認できます",
        "売れ筋商品ランキングでトップ商品を把握できます",
        "CSVエクスポートで分析データをダウンロードできます"
      ],
      tips: [
        "日付範囲を長期間に設定すると、季節のトレンドを把握できます",
        "ダッシュボードとは異なり、より詳細な分析が可能です"
      ]
    }
  },
  {
    id: "profit-ltv",
    title: "利益分析・顧客LTV",
    icon: BarChart3,
    badge: "プラグイン",
    content: {
      overview: "クロスプラットフォームの利益分析、商品別利益ランキング、顧客LTV（生涯価値）分析を提供します。データドリブンな経営判断を支援する分析インフラです。",
      steps: [
        "サイドバーの「売上分析」をクリックし、分析ページの下部にある「利益分析」セクションを確認します",
        "総利益・原価合計・手数料合計・利益率の4つのサマリーカードで全体像を把握できます",
        "プラットフォーム別利益テーブルで、各ECサイトの売上・利益・原価・手数料・利益率を比較できます",
        "「商品別利益ランキング」で利益貢献度の高い商品を確認できます",
        "「顧客LTVランキング」で生涯価値の高い顧客を把握できます",
        "顧客詳細ページでは個別のLTV統計（累計購入額・利益・平均注文額・顧客期間）を確認できます",
        "「LTV再計算」ボタンで最新の注文データに基づいてLTVを再計算できます"
      ],
      tips: [
        "利益計算は注文の原価・手数料・送料を基に自動算出されます",
        "原価が未設定の商品は売上の30%を推定利益として計算します",
        "LTV = 累計購入額として算出。顧客期間（日数）は初回注文と最終注文の差分です",
        "日付フィルターを使って、期間別の利益推移を分析できます"
      ]
    }
  },
  {
    id: "dependency-analysis",
    title: "依存度分析",
    icon: GitBranch,
    badge: "プラグイン",
    content: {
      overview: "ECプラットフォームへの売上依存度、SKU集中度、顧客依存度、利益集中度を分析します。HHI（ハーフィンダール・ハーシュマン指数）による客観的な集中度評価で、リスク分散戦略の策定を支援します。",
      steps: [
        "サイドバーの「依存度分析」をクリックします",
        "「計算実行」ボタンで最新の依存度メトリクスを計算します",
        "プラットフォーム依存度: 各ECサイトの売上・利益比率をチャートで確認します",
        "SKU集中度: トップ5商品の売上集中度を確認します",
        "顧客依存度: トップ10顧客の売上集中度を確認します",
        "HHI指数: 0〜10,000の範囲で集中度を数値化（1,500未満=分散、1,500〜2,500=中程度、2,500超=高集中）",
        "履歴データで過去の依存度推移を確認できます"
      ],
      tips: [
        "HHI 1,500未満は健全な分散状態、2,500超は特定プラットフォームへの過度な依存を示します",
        "単一プラットフォームの売上比率が70%を超えると、依存度リスクアラートが自動生成されます",
        "定期的に計算を実行し、依存度の変化を追跡することで、リスクの早期発見が可能です"
      ],
      warnings: [
        "依存度が高い場合は、新規販売チャネルの開拓や既存チャネルの強化を検討してください"
      ]
    }
  },
  {
    id: "alerts",
    title: "アラート管理",
    icon: Bell,
    content: {
      overview: "利益率低下、売上急減、依存度リスクなど、事業上の重要な変化をルールベースで自動検出し、アラートとして通知します。重要度（情報・警告・重大）によって優先的に対応できます。",
      steps: [
        "サイドバーの「アラート」をクリックしてアラート管理画面を開きます",
        "統計カード（アクティブ数・警告数・重大数）で全体像を把握します",
        "重要度やステータスのフィルターでアラートを絞り込めます",
        "各アラートの「確認」ボタンで確認済みステータスに変更できます",
        "問題が解決したら「解決」ボタンで解決済みに変更します",
        "「検出実行」ボタンで手動でアラート検出を実行できます"
      ],
      tips: [
        "検出ルール: 利益率低下（前期比10%以上低下）、売上急減（前月比30%以上減少）、依存度リスク（単一プラットフォーム比率70%以上）",
        "優先スコアは重要度と検出条件から自動計算されます",
        "解決済みアラートは自動的にアーカイブされます"
      ]
    }
  },
  {
    id: "insights",
    title: "INSIGHT管理（v2.2判断エンジン）",
    icon: Brain,
    content: {
      overview: "v2.2判断エンジンによる高度な統計分析エンジンです。MAD（中央絶対偏差）とrobust_zスコアを用いた需要異常検出、曜日変動パターン分析、欠品リスク検出を行います。確信度スコアとエビデンス付きのINSIGHTを生成し、データドリブンな意思決定を支援します。",
      steps: [
        "サイドバーの「INSIGHT」をクリックしてINSIGHT管理画面を開きます",
        "統計カード（アクティブ数・警告数・重大数・抑制中数・平均確信度）で全体状況を把握します",
        "「データ収集」ボタンで日次の在庫・販売データを収集します（初回利用時は必ず実行）",
        "「検出実行」ボタンでv2.2エンジンによるINSIGHT検出を実行します",
        "重要度・ステータス・ルールタイプのフィルターでINSIGHTを絞り込めます",
        "各INSIGHTの確信度バーで信頼性を確認します（100%に近いほど信頼性が高い）",
        "robust_zスコアでデータの異常度を確認します（絶対値が大きいほど異常）",
        "「確認」ボタンで確認済み、「解決」ボタンで解決済みにステータスを変更できます",
        "繰り返し検出される一時的な異常は「抑制」ボタンで24時間抑制できます"
      ],
      tips: [
        "INSIGHTタイプ: 「需要異常」は販売数の統計的な異常増減、「欠品リスク」は在庫切れ比率の高さを検出",
        "確信度ペナルティ: データ不足(-20)、品質低(-30)、カテゴリフォールバック(-15)、テナントフォールバック(-25)、少サンプル(-15)",
        "robust_z閾値: 2.5以上で警告、3.5以上で重大レベルのINSIGHTが生成されます",
        "ベースライン計算: 直近7日間の在庫率が50%未満の場合、ウィンドウを最大90日まで拡張し、カテゴリ平均、テナント中央値の順でフォールバック",
        "曜日変動: 十分なデータがある場合は曜日パターンを考慮した補正値で異常判定を行います",
        "データ収集は毎日実行することで、より正確な分析結果が得られます"
      ],
      warnings: [
        "初回はデータが不足しているため、確信度が低いINSIGHTが生成される場合があります。数週間分のデータが蓄積されると精度が向上します",
        "抑制機能は一時的な異常への対処用です。継続的な異常を見逃さないようご注意ください"
      ]
    }
  },
  {
    id: "engine-config",
    title: "判断エンジン設定",
    icon: Settings2,
    content: {
      overview: "v2.2判断エンジンの17個のパラメータを確認・カスタマイズできます。ベースラインウィンドウ、異常検出閾値、曜日サンプリング設定など、テナントごとに最適化が可能です。",
      steps: [
        "サイドバー設定メニューの「判断エンジン設定」をクリックします",
        "パラメータ一覧テーブルで全17パラメータの現在値・デフォルト値・設定範囲を確認します",
        "「設定可」バッジのあるパラメータは「編集」ボタンで値を変更できます",
        "値を入力し、表示される範囲（min〜max）内で設定します",
        "「保存」ボタンで変更を反映します",
        "カスタマイズしたパラメータには「カスタム」バッジが表示されます",
        "「デフォルトに戻す」ボタンでいつでも初期値に戻せます",
        "「固定」バッジのパラメータはシステム内部で使用される定数で変更できません"
      ],
      tips: [
        "主要パラメータ: baselineWindow(基準期間7日)、robustZThresholdWarning(警告閾値2.5)、robustZThresholdCritical(重大閾値3.5)",
        "検出感度を下げたい場合はrobustZの閾値を大きくします（例: 警告を3.0、重大を4.0）",
        "検出感度を上げたい場合はrobustZの閾値を小さくします（例: 警告を2.0、重大を3.0）",
        "suppressionCooldownHours（抑制クールダウン時間）でINSIGHT抑制の持続時間を設定できます",
        "変更は即座に反映されます。次回の検出実行から新しいパラメータが適用されます"
      ],
      warnings: [
        "パラメータを極端な値に設定すると、検出精度に影響する場合があります。まずはデフォルト値で運用し、必要に応じて微調整することをお勧めします"
      ]
    }
  },
  {
    id: "plugin-settings",
    title: "プラグイン管理",
    icon: Puzzle,
    content: {
      overview: "必要な機能だけを選んで有効化できるプラグインシステムです。有料プラグインはStripe決済による月額サブスクリプションで利用できます。",
      steps: [
        "サイドバーの「プラグイン設定」をクリックします",
        "利用可能なプラグインの一覧が表示されます",
        "無料プラグインはスイッチをオンにするだけで有効化されます",
        "有料プラグインの場合、スイッチをオンにするとStripe決済画面に遷移します",
        "決済完了後、自動的にプラグインが有効化されます",
        "プラグインを無効化する場合はスイッチをオフにします"
      ],
      tips: [
        "基本機能（ダッシュボード・受注管理）は常に無料で利用できます",
        "サブスクリプションの管理はプラグイン設定ページで確認できます",
        "決済はStripeの安全な決済基盤を利用しています"
      ],
      warnings: [
        "有料プラグインの解約はいつでも可能ですが、解約後すぐに機能が無効化されます"
      ]
    }
  },
  {
    id: "org-management",
    title: "組織・ユーザー管理",
    icon: Building2,
    content: {
      overview: "組織（テナント）ごとにデータを分離し、ユーザーの権限を管理します。4段階のロール設定（システム管理者・組織管理者・スタッフ・メンバー）でセキュリティを確保します。",
      steps: [
        "サイドバーの「設定」からユーザーアカウント情報を確認できます",
        "サイドバーの「メンバー管理」から組織のメンバー一覧を確認できます（組織管理者以上）",
        "組織管理者はメンバーの追加・削除、ロール変更が可能です",
        "スタッフロールではページ単位のアクセス制御が設定できます",
        "システム管理者は管理画面（/admin）で全組織・全ユーザーを管理できます"
      ],
      tips: [
        "ロールは4段階: システム管理者（全権限）、組織管理者（組織内管理）、スタッフ（許可ページのみ読み取り）、メンバー（全ページ閲覧+注文処理）",
        "スタッフロールの詳細は「スタッフ権限管理」セクションをご覧ください",
        "認証はGoogle、GitHub、Apple、メールアドレスに対応しています",
        "組織管理者が退職する場合は、事前に別のメンバーに管理者権限を付与してください"
      ]
    }
  },
  {
    id: "admin",
    title: "管理者機能",
    icon: Shield,
    content: {
      overview: "システム管理者向けの管理機能です。組織管理、ユーザー管理、プラグイン管理、Stripe決済設定を行えます。",
      steps: [
        "サイドバーの「管理画面」をクリックします（システム管理者権限が必要）",
        "「組織管理」タブ: 組織の作成・編集・削除、メンバー管理を行います",
        "「ユーザー一覧」タブ: 全ユーザーの確認・編集を行います",
        "「プラグイン管理」タブ: プラグインの名前・説明・価格・カテゴリを編集します",
        "「システム設定」タブ: Stripe APIキー（公開キー、シークレットキー、Webhookシークレット）を設定します"
      ],
      tips: [
        "Stripe設定は決済機能を利用するために必須です。Stripeダッシュボードから取得したAPIキーを入力してください",
        "プラグインの価格はいつでも変更可能です（既存のサブスクリプションには影響しません）",
        "APIキーはAES-256-GCM暗号化で保存されるため、安全です"
      ],
      warnings: [
        "管理者権限は信頼できるメンバーにのみ付与してください",
        "Stripeテストキー（pk_test_/sk_test_）と本番キー（pk_live_/sk_live_）を間違えないようご注意ください"
      ]
    }
  },
  {
    id: "api-keys",
    title: "APIキー管理",
    icon: Key,
    content: {
      overview: "外部システム連携のためのAPIキーを発行・管理します。組織ごとにキーを発行し、権限スコープやレート制限を細かく設定できます。",
      steps: [
        "サイドバーの「APIキー管理」をクリックします",
        "「新規作成」ボタンをクリックしてAPIキー作成ダイアログを開きます",
        "キーの名前を入力します（例: 「在庫連携用」「分析ツール用」）",
        "権限を選択します（受注読取、顧客読取、商品読取、分析読取）",
        "レート制限を設定します（1分あたり・1日あたりのリクエスト数）",
        "必要に応じて有効期限を設定します",
        "「作成」をクリックすると、シークレットキーが一度だけ表示されます",
        "シークレットキーを安全な場所にコピーして保管してください（再表示不可）",
        "キーの有効/無効はトグルボタンで切り替えられます",
        "不要になったキーは削除ボタンで削除できます"
      ],
      tips: [
        "シークレットキーは作成時の一度のみ表示されます。必ずコピーして安全に保管してください",
        "テスト用と本番用でキーを分けて管理することをお勧めします",
        "使用状況はキー一覧の「合計リクエスト」列で確認できます",
        "レート制限を超えるとHTTP 429エラーが返されます"
      ],
      warnings: [
        "シークレットキーを紛失した場合は、新しいキーを作成してください（旧キーは削除推奨）",
        "APIキーは組織のデータにアクセスできるため、外部に漏洩しないよう厳重に管理してください"
      ]
    }
  },
  {
    id: "public-api",
    title: "公開API（REST API v1）",
    icon: Globe,
    content: {
      overview: "ESCMSの公開REST APIを使って、外部システムから受注・顧客・商品・分析データにプログラムからアクセスできます。APIキー認証、レート制限、権限スコープ管理を搭載しています。",
      steps: [
        "まずAPIキー管理ページでAPIキーを発行します",
        "APIリクエスト時にX-API-Keyヘッダーにシークレットキーを設定します",
        "エンドポイントURLは /api/v1/ で始まります（例: /api/v1/orders）",
        "利用可能なエンドポイント: 受注一覧・詳細、顧客一覧、商品一覧、利益分析、日次サマリー、顧客LTV、商品ランキング",
        "ページネーション: page と limit パラメータで結果を分割取得できます",
        "フィルタリング: dateFrom, dateTo, status, platform などのクエリパラメータで絞り込みが可能です",
        "レスポンスヘッダーのX-RateLimit-Remaining-Minuteでレート制限の残り回数を確認できます",
        "詳細なAPI仕様はサイドバーの「APIドキュメント」ページで確認できます"
      ],
      tips: [
        "curlコマンド例: curl -H 'X-API-Key: esc_xxxx_your_key' https://your-domain/api/v1/orders",
        "レスポンスはすべてJSON形式です",
        "1リクエストあたり最大100件まで取得できます（limit=100）",
        "APIドキュメントページ（/api-docs）に全エンドポイントの仕様とレスポンス例を掲載しています"
      ],
      warnings: [
        "APIキーはHTTPSでのみ使用してください（HTTP接続ではキーが傍受される危険があります）",
        "レート制限を超過した場合、429ステータスが返されます。リトライ前に少し待ってください"
      ]
    }
  },
  {
    id: "security",
    title: "セキュリティ",
    icon: Shield,
    content: {
      overview: "ESCMSはセキュリティを最優先に設計されています。API認証情報の暗号化、安全なOAuth認証、ロールベースのアクセス制御を提供します。",
      steps: [
        "APIキー・トークンなどの認証情報はAES-256-GCM暗号化で保存されます",
        "Stripe決済情報のWebhook通信は署名検証で保護されています",
        "ユーザー認証はOIDC（OpenID Connect）に対応しています",
        "セッション管理にはセキュアなCookieを使用しています"
      ],
      tips: [
        "定期的にAPIキーをローテーション（更新）することをお勧めします",
        "不審なアクティビティを発見した場合は、すぐにパスワードを変更してください"
      ]
    }
  },
  {
    id: "support",
    title: "サポート・チケットシステム",
    icon: HeadphonesIcon,
    content: {
      overview: "サポートチケットシステムを使って、専門スタッフに相談できます。毎月3件まで無料でチケットを作成でき、追加チケットはクレジットパックとして購入可能です。3段階のサポートフロー（自動分析確認→マニュアル参照→チケット作成）で効率的に問題を解決します。",
      steps: [
        "サポートページでは、まずアラート・インサイトの自動分析結果を確認します",
        "次にマニュアルやFAQで解決策を探します",
        "それでも解決しない場合は、サポートチケットを作成して専門スタッフに相談します",
        "チケットにはカテゴリと優先度を設定でき、関連するアラートやインサイトのIDを紐付けることもできます",
        "作成したチケットの進捗はサポートページで確認でき、担当者とのやり取りもスレッド形式で行えます"
      ],
      tips: [
        "チケット作成前にマニュアルやFAQを確認すると、すぐに解決できる場合があります",
        "アラートやインサイトの画面から「相談」ボタンを使うと、関連情報が自動的にチケットに添付されます",
        "無料クレジットは毎月リセットされるので、計画的にご利用ください"
      ]
    }
  },
  {
    id: "plan-management",
    title: "プラン管理",
    icon: Crown,
    content: {
      overview: "ESCMSは3つの料金プラン（フリー・スタンダード・プロ）を提供しています。プラン管理ページで現在のプランの確認、使用状況の把握、プランのアップグレード・ダウングレードが行えます。各プランには機能制限と利用上限があり、ビジネスの成長に合わせて最適なプランを選択できます。",
      steps: [
        "サイドバーの「プラン管理」をクリックしてプラン管理ページを開きます",
        "「現在のプラン」カードで、現在加入中のプランと主要な機能を確認できます",
        "使用状況メーターで、SKU登録数・モール接続数・CSV出力回数・データ履歴の利用状況を確認できます",
        "プラン比較グリッドで、フリー・スタンダード・プロの機能差を一覧で比較できます",
        "「アップグレード」ボタンをクリックすると、選択したプランに変更されます",
        "ダッシュボード上部のプランバッジからも現在のプランを確認できます"
      ],
      tips: [
        "フリープラン: SKU 500件、モール2接続、CSV月1回、データ履歴90日。基本機能は無料で利用可能です",
        "スタンダードプラン: SKU・モール・CSV無制限、データ履歴365日。詳細利益分析や自動化ルールが利用可能になります",
        "プロプラン: 全機能無制限。AI予測機能、API連携、無制限のデータ履歴が利用可能です",
        "利用上限に達すると、アップグレードを案内するダイアログが表示されます",
        "分析ページの詳細利益分析は、スタンダード以上のプランで利用可能です（フリープランではロック表示）"
      ],
      warnings: [
        "ダウングレード時、上位プランで利用していた機能が制限される場合があります",
        "フリープランではCSV出力が月1回に制限されています。月初にリセットされます"
      ]
    }
  },
  {
    id: "staff-roles",
    title: "スタッフ権限管理",
    icon: UserCog,
    content: {
      overview: "ESCMSは4段階のロール（システム管理者・組織管理者・スタッフ・メンバー）を提供しています。スタッフロールでは、ページ単位でアクセス権限を細かく設定でき、担当業務に応じた最適なアクセス制御が可能です。メンバーロールは全ページを閲覧でき、注文のステータス変更など基本的な業務操作が行えますが、データの作成・削除などの管理操作は制限されます。",
      steps: [
        "サイドバーの「メンバー管理」をクリックします（組織管理者権限が必要）",
        "メンバー一覧で、各メンバーの現在のロールとアクセス可能ページを確認できます",
        "ロールを変更するには、対象メンバーの「ロール変更」ボタンをクリックします",
        "スタッフロールを選択した場合、アクセスを許可するページをチェックボックスで個別に設定できます",
        "ロール変更はシステム管理者または組織管理者のみ実行可能です",
        "スタッフは許可されたページのみ読み取り専用でアクセスできます",
        "メンバーは全ページにアクセス可能ですが、データの変更・削除はできません（注文処理は可能）"
      ],
      tips: [
        "システム管理者: 全機能へのフルアクセス。システム全体の管理が可能です",
        "組織管理者: 組織内のメンバー管理、データの作成・編集・削除が可能です",
        "スタッフ: 組織管理者が個別に許可したページのみ、読み取り専用でアクセスできます",
        "メンバー: 全ページの閲覧が可能。注文のステータス変更など基本的な処理操作が行えます",
        "パート・アルバイトスタッフには「スタッフ」ロールで必要なページのみアクセスを許可すると安全です",
        "正社員には「メンバー」ロールで全ページへの閲覧権限を付与するのがお勧めです"
      ],
      warnings: [
        "スタッフロールのページ権限変更は即座に反映されます。変更前にアクセス許可するページを確認してください",
        "組織管理者の退職時は、事前に別のメンバーに管理者権限を移譲してください"
      ]
    }
  },
];

const categories: Category[] = [
  {
    id: "basics",
    label: "基本操作",
    icon: LayoutDashboard,
    sections: sections.filter(s => ["dashboard", "orders", "shipments", "csv-export"].includes(s.id)),
  },
  {
    id: "ec-integration",
    label: "EC連携・データ管理",
    icon: Link2,
    sections: sections.filter(s => ["connections", "sync", "sku-mappings", "customers", "products", "automation", "email-templates", "webhooks"].includes(s.id)),
  },
  {
    id: "analytics-intelligence",
    label: "分析・インテリジェンス",
    icon: Brain,
    sections: sections.filter(s => ["analytics", "profit-ltv", "dependency-analysis", "alerts", "insights", "engine-config"].includes(s.id)),
  },
  {
    id: "admin-settings",
    label: "管理・設定",
    icon: Settings,
    sections: sections.filter(s => ["plan-management", "plugin-settings", "org-management", "staff-roles", "admin", "api-keys", "public-api", "security", "support"].includes(s.id)),
  },
];

const faqItems: FaqItem[] = [
  {
    id: "faq-1",
    question: "ESCMSは無料で利用できますか？",
    answer: "はい、フリープランで基本機能（ダッシュボード、受注管理、出荷管理、店舗接続、自動同期）を無料でご利用いただけます。フリープランではSKU 500件、モール2接続、CSV月1回、データ履歴90日の上限があります。より多くの機能や上限解除が必要な場合は、スタンダードプランまたはプロプランへのアップグレードをご検討ください。",
    relatedSection: "plan-management",
  },
  {
    id: "faq-2",
    question: "対応しているECプラットフォームは何ですか？",
    answer: "Amazon JP、Amazon US、Shopify、WIX、楽天市場、Yahoo!ショッピング、BASE、カラーミーショップ、Qoo10、eBay、Etsy、MakeShop、au PAY マーケット、メルカリShops、STORES、futureshopの16種類に対応しています。",
    relatedSection: "connections",
  },
  {
    id: "faq-3",
    question: "注文データの同期はどのくらいの頻度で行われますか？",
    answer: "接続済みの店舗に対して15分ごとに自動同期が実行されます。また、店舗接続画面から手動で同期を実行することも可能です。初回接続時は手動同期をお勧めします。",
    relatedSection: "sync",
  },
  {
    id: "faq-4",
    question: "APIキーやトークンのセキュリティは大丈夫ですか？",
    answer: "すべてのAPIキー・トークンはAES-256-GCM方式で暗号化して保存しています。通信はHTTPS経由で行われ、認証情報が平文で保存されることはありません。",
    relatedSection: "security",
  },
  {
    id: "faq-5",
    question: "複数のスタッフで利用できますか？",
    answer: "はい、組織（テナント）機能により、複数のスタッフで利用できます。メンバーごとに「システム管理者」「組織管理者」「スタッフ」「メンバー」の4段階のロールを設定できます。スタッフロールではページ単位でアクセス権限を細かく設定でき、パート・アルバイトにも安全にシステムを使ってもらえます。",
    relatedSection: "staff-roles",
  },
  {
    id: "faq-6",
    question: "CSVで注文データをエクスポートできますか？",
    answer: "はい、受注一覧ページの「CSVエクスポート」ボタンから、現在のフィルター条件を反映した注文データをCSVファイルとしてダウンロードできます。ExcelやGoogleスプレッドシートで開けます。なお、フリープランではCSV出力が月1回に制限されています。スタンダード以上のプランでは無制限にエクスポートできます。",
    relatedSection: "csv-export",
  },
  {
    id: "faq-6b",
    question: "プランをアップグレード・ダウングレードするにはどうすればいいですか？",
    answer: "サイドバーの「プラン管理」ページから変更できます。プラン比較グリッドで各プランの機能を比較し、「アップグレード」ボタンをクリックするとプランが変更されます。ダウングレードも同様に行えますが、上位プランで利用していた機能が制限される場合があります。",
    relatedSection: "plan-management",
  },
  {
    id: "faq-6c",
    question: "スタッフロールとメンバーロールの違いは何ですか？",
    answer: "メンバーは全ページを閲覧でき、注文処理などの基本操作が可能です。スタッフは組織管理者が個別に許可したページのみ閲覧できる、より制限されたロールです。パート・アルバイトなど、特定の業務のみ担当する方にはスタッフロールをお勧めします。",
    relatedSection: "staff-roles",
  },
  {
    id: "faq-7",
    question: "INSIGHTとアラートの違いは何ですか？",
    answer: "アラートはv1判断エンジンによるルールベースの検出（利益率低下、売上急減、依存度リスク）です。INSIGHTはv2.2判断エンジンによる統計的な異常検出で、MAD/robust_zスコアによる需要異常や欠品リスクを確信度付きで検出します。両方を併用することで、より網羅的なリスク管理が可能です。",
    relatedSection: "insights",
  },
  {
    id: "faq-8",
    question: "判断エンジンの検出感度を調整したい場合はどうすればいいですか？",
    answer: "「判断エンジン設定」ページで、robustZThresholdWarning（警告閾値）とrobustZThresholdCritical（重大閾値）を調整できます。閾値を大きくすると検出感度が下がり（異常と判定されにくくなり）、小さくすると感度が上がります。",
    relatedSection: "engine-config",
  },
  {
    id: "faq-9",
    question: "外部システムとAPIで連携できますか？",
    answer: "はい、公開REST API（v1）を提供しています。APIキーを発行し、X-API-Keyヘッダーで認証することで、受注・顧客・商品・分析データにプログラムからアクセスできます。Webhook機能で外部システムへのイベント通知も可能です。",
    relatedSection: "public-api",
  },
  {
    id: "faq-10",
    question: "接続テストが失敗する場合はどうすればいいですか？",
    answer: "APIキー・シークレット・トークンが正しく入力されているか確認してください。各プラットフォームの開発者アカウントが有効であること、APIの利用権限が付与されていることもご確認ください。認証情報の有効期限が切れている場合は、プラットフォーム側で再発行が必要です。",
    relatedSection: "connections",
  },
  {
    id: "faq-11",
    question: "SKUマッピングとは何ですか？",
    answer: "SKUマッピングは、異なるECプラットフォームで同一商品に異なるSKUコードが割り当てられている場合に、それらを1つの商品として紐付ける機能です。正しく設定すると、プラットフォーム横断の在庫管理や正確な売上分析が可能になります。",
    relatedSection: "sku-mappings",
  },
  {
    id: "faq-12",
    question: "サポートを受けたい場合はどうすればいいですか？",
    answer: "サポートはチケット制で提供しています。お問い合わせページからサポートチケットを作成していただくか、管理画面内のヘルプボタンからお問い合わせください。チケットパックをご購入いただくことで、優先的なサポートを受けられます。",
  },
];

export default function ManualPage() {
  const [expandedSection, setExpandedSection] = useState<string | null>("quick-start");
  const [expandedFaq, setExpandedFaq] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  useEffect(() => {
    const hash = window.location.hash.replace("#", "");
    if (hash) {
      const sectionExists = sections.some(s => s.id === hash);
      if (sectionExists) {
        setExpandedSection(hash);
        setTimeout(() => {
          document.getElementById(`section-${hash}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 300);
      }
    }
  }, []);

  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) {
      if (activeCategory) {
        return categories.filter(c => c.id === activeCategory);
      }
      return categories;
    }
    const query = searchQuery.toLowerCase();
    return categories
      .map(cat => ({
        ...cat,
        sections: cat.sections.filter(section => {
          const searchableText = [
            section.title,
            section.content.overview,
            ...(section.content.steps || []),
            ...(section.content.tips || []),
            ...(section.content.warnings || []),
          ].join(" ").toLowerCase();
          return searchableText.includes(query);
        }),
      }))
      .filter(cat => cat.sections.length > 0);
  }, [searchQuery, activeCategory]);

  const filteredFaqs = useMemo(() => {
    if (!searchQuery.trim()) return faqItems;
    const query = searchQuery.toLowerCase();
    return faqItems.filter(faq =>
      faq.question.toLowerCase().includes(query) || faq.answer.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  const totalResults = useMemo(() => {
    const sectionCount = filteredCategories.reduce((sum, cat) => sum + cat.sections.length, 0);
    return sectionCount + filteredFaqs.length;
  }, [filteredCategories, filteredFaqs]);

  const toggleSection = (id: string) => {
    setExpandedSection(prev => prev === id ? null : id);
  };

  const scrollToSection = (sectionId: string) => {
    setSearchQuery("");
    setActiveCategory(null);
    setExpandedSection(sectionId);
    setTimeout(() => {
      document.getElementById(`section-${sectionId}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon" data-testid="button-back-home">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-6 w-6 text-primary" />
              <span className="text-lg font-bold" data-testid="text-manual-logo">ESCMS</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Link href="/auth">
              <Button size="sm" data-testid="button-manual-login">ログイン</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="py-12 md:py-16 bg-muted/30 border-b">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <BookOpen className="h-12 w-12 text-primary mx-auto mb-4" />
              <h1 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-manual-title">ESCMSマニュアル</h1>
              <p className="text-muted-foreground leading-relaxed mb-6">
                EC受注一元管理システム ESCMSの各機能の使い方を解説します。
                基本操作から拡張機能まで、画面ごとに手順を説明しています。
              </p>
              <div className="max-w-md mx-auto relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="マニュアルを検索..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-10"
                  data-testid="input-manual-search"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    data-testid="button-clear-search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              {searchQuery && (
                <p className="text-sm text-muted-foreground mt-3" data-testid="text-search-results-count">
                  {totalResults}件の結果が見つかりました
                </p>
              )}
            </div>
          </div>
        </section>

        <div className="container mx-auto px-4 py-8">
          <div className="max-w-5xl mx-auto grid md:grid-cols-[260px_1fr] gap-8">
            <nav className="hidden md:block sticky top-24 self-start max-h-[calc(100vh-8rem)] overflow-y-auto">
              <button
                onClick={() => { setActiveCategory(null); scrollToSection("quick-start"); }}
                className={`w-full text-left px-3 py-2 rounded-md text-sm flex items-center gap-2 mb-2 font-medium hover-elevate ${
                  expandedSection === "quick-start" && !activeCategory ? "bg-primary/10 text-primary" : "text-muted-foreground"
                }`}
                data-testid="nav-manual-quick-start"
              >
                <Rocket className="h-4 w-4 shrink-0" />
                はじめに
              </button>

              <div className="border-t my-2" />

              {categories.map((cat) => (
                <div key={cat.id} className="mb-3">
                  <button
                    onClick={() => setActiveCategory(prev => prev === cat.id ? null : cat.id)}
                    className={`w-full text-left px-3 py-1.5 rounded-md text-xs font-semibold uppercase tracking-wide flex items-center gap-2 hover-elevate ${
                      activeCategory === cat.id ? "text-primary" : "text-muted-foreground"
                    }`}
                    data-testid={`nav-category-${cat.id}`}
                  >
                    <cat.icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{cat.label}</span>
                    <ChevronDown className={`h-3 w-3 shrink-0 ml-auto transition-transform ${activeCategory === cat.id ? "" : "-rotate-90"}`} />
                  </button>
                  {(activeCategory === cat.id || !activeCategory) && (
                    <ul className="mt-1 space-y-0.5 ml-2">
                      {cat.sections.map((section) => (
                        <li key={section.id}>
                          <button
                            onClick={() => scrollToSection(section.id)}
                            className={`w-full text-left px-3 py-1.5 rounded-md text-sm flex items-center gap-2 hover-elevate ${
                              expandedSection === section.id ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground"
                            }`}
                            data-testid={`nav-manual-${section.id}`}
                          >
                            <section.icon className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{section.title}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}

              <div className="border-t my-2" />
              <button
                onClick={() => {
                  setActiveCategory(null);
                  setExpandedSection(null);
                  setTimeout(() => {
                    document.getElementById("faq-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }, 100);
                }}
                className="w-full text-left px-3 py-2 rounded-md text-sm flex items-center gap-2 font-medium text-muted-foreground hover-elevate"
                data-testid="nav-manual-faq"
              >
                <HelpCircle className="h-4 w-4 shrink-0" />
                よくある質問
              </button>
            </nav>

            <div className="space-y-8">
              {!searchQuery && !activeCategory && (
                <Card id="section-quick-start" data-testid="card-quick-start">
                  <button
                    onClick={() => toggleSection("quick-start")}
                    className="w-full text-left"
                    data-testid="button-toggle-quick-start"
                  >
                    <CardHeader className="flex flex-row items-center justify-between gap-2 cursor-pointer">
                      <div className="flex items-center gap-3 flex-wrap">
                        <div className="flex items-center justify-center w-9 h-9 rounded-md bg-primary/10 shrink-0">
                          <Rocket className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <CardTitle className="text-base">はじめに（クイックスタートガイド）</CardTitle>
                        </div>
                        <Badge variant="secondary">初めての方</Badge>
                      </div>
                      {expandedSection === "quick-start" ? (
                        <ChevronDown className="h-5 w-5 text-muted-foreground shrink-0" />
                      ) : (
                        <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
                      )}
                    </CardHeader>
                  </button>
                  {expandedSection === "quick-start" && (
                    <CardContent className="pt-0 space-y-6">
                      <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-quick-start-overview">
                        ESCMSを使い始めるための5つのステップです。順番に進めることで、すぐにEC受注の一元管理を開始できます。
                      </p>
                      <div className="space-y-4">
                        {quickStartSteps.map((qs) => (
                          <div key={qs.step} className="flex items-start gap-4" data-testid={`quick-start-step-${qs.step}`}>
                            <span className="flex items-center justify-center w-8 h-8 rounded-md bg-primary text-primary-foreground text-sm font-bold shrink-0 mt-0.5">
                              {qs.step}
                            </span>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold mb-1">{qs.title}</p>
                              <p className="text-sm text-muted-foreground leading-relaxed">{qs.description}</p>
                              {qs.manualSection && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); scrollToSection(qs.manualSection!); }}
                                  className="text-xs text-primary mt-1 hover:underline"
                                  data-testid={`link-quick-start-detail-${qs.step}`}
                                >
                                  詳しくはこちら
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="bg-muted/50 rounded-md p-4">
                        <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                          <Info className="h-4 w-4 text-blue-500 dark:text-blue-400" />
                          ヒント
                        </h4>
                        <ul className="space-y-1.5">
                          <li className="flex items-start gap-2 text-sm text-muted-foreground">
                            <CheckCircle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-blue-500 dark:text-blue-400" />
                            <span>まずは1つのECプラットフォームで接続テストを行い、動作を確認してから他のプラットフォームを追加することをお勧めします</span>
                          </li>
                          <li className="flex items-start gap-2 text-sm text-muted-foreground">
                            <CheckCircle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-blue-500 dark:text-blue-400" />
                            <span>各画面の右上にあるヘルプボタンから、該当するマニュアルセクションに直接アクセスできます</span>
                          </li>
                        </ul>
                      </div>
                    </CardContent>
                  )}
                </Card>
              )}

              {filteredCategories.map((cat) => (
                <div key={cat.id}>
                  {!searchQuery && (
                    <div className="flex items-center gap-2 mb-4">
                      <cat.icon className="h-5 w-5 text-primary" />
                      <h2 className="text-lg font-semibold" data-testid={`text-category-${cat.id}`}>{cat.label}</h2>
                      <Badge variant="outline" className="text-xs">{cat.sections.length}</Badge>
                    </div>
                  )}
                  <div className="space-y-4">
                    {cat.sections.map((section) => {
                      const isExpanded = expandedSection === section.id;
                      return (
                        <Card key={section.id} id={`section-${section.id}`} data-testid={`card-manual-${section.id}`}>
                          <button
                            onClick={() => toggleSection(section.id)}
                            className="w-full text-left"
                            data-testid={`button-toggle-${section.id}`}
                          >
                            <CardHeader className="flex flex-row items-center justify-between gap-2 cursor-pointer">
                              <div className="flex items-center gap-3 flex-wrap">
                                <div className="flex items-center justify-center w-9 h-9 rounded-md bg-primary/10 shrink-0">
                                  <section.icon className="h-5 w-5 text-primary" />
                                </div>
                                <div>
                                  <CardTitle className="text-base">{section.title}</CardTitle>
                                </div>
                                {section.badge && (
                                  <Badge variant="secondary">{section.badge}</Badge>
                                )}
                              </div>
                              {isExpanded ? (
                                <ChevronDown className="h-5 w-5 text-muted-foreground shrink-0" />
                              ) : (
                                <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
                              )}
                            </CardHeader>
                          </button>

                          {isExpanded && (
                            <CardContent className="pt-0 space-y-6">
                              <p className="text-sm text-muted-foreground leading-relaxed" data-testid={`text-manual-overview-${section.id}`}>
                                {section.content.overview}
                              </p>

                              {section.content.steps && section.content.steps.length > 0 && (
                                <div>
                                  <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                                    <ClipboardList className="h-4 w-4 text-primary" />
                                    操作手順
                                  </h4>
                                  <ol className="space-y-2">
                                    {section.content.steps.map((step, i) => (
                                      <li key={i} className="flex items-start gap-3 text-sm">
                                        <span className="flex items-center justify-center w-6 h-6 rounded-md bg-primary/10 text-primary text-xs font-bold shrink-0 mt-0.5">
                                          {i + 1}
                                        </span>
                                        <span className="leading-relaxed" data-testid={`text-step-${section.id}-${i}`}>{step}</span>
                                      </li>
                                    ))}
                                  </ol>
                                </div>
                              )}

                              {section.content.tips && section.content.tips.length > 0 && (
                                <div className="bg-muted/50 rounded-md p-4">
                                  <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                                    <Info className="h-4 w-4 text-blue-500 dark:text-blue-400" />
                                    ヒント
                                  </h4>
                                  <ul className="space-y-1.5">
                                    {section.content.tips.map((tip, i) => (
                                      <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                                        <CheckCircle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-blue-500 dark:text-blue-400" />
                                        <span>{tip}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {section.content.warnings && section.content.warnings.length > 0 && (
                                <div className="bg-destructive/5 rounded-md p-4">
                                  <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                                    <AlertTriangle className="h-4 w-4 text-destructive" />
                                    注意事項
                                  </h4>
                                  <ul className="space-y-1.5">
                                    {section.content.warnings.map((warning, i) => (
                                      <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-destructive" />
                                        <span>{warning}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </CardContent>
                          )}
                        </Card>
                      );
                    })}
                  </div>
                </div>
              ))}

              {(!searchQuery || filteredFaqs.length > 0) && (
                <div id="faq-section">
                  <div className="flex items-center gap-2 mb-4">
                    <HelpCircle className="h-5 w-5 text-primary" />
                    <h2 className="text-lg font-semibold" data-testid="text-faq-title">よくある質問（FAQ）</h2>
                    <Badge variant="outline" className="text-xs">{filteredFaqs.length}</Badge>
                  </div>
                  <div className="space-y-3">
                    {filteredFaqs.map((faq) => {
                      const isOpen = expandedFaq === faq.id;
                      return (
                        <Card key={faq.id} data-testid={`card-faq-${faq.id}`}>
                          <button
                            onClick={() => setExpandedFaq(prev => prev === faq.id ? null : faq.id)}
                            className="w-full text-left"
                            data-testid={`button-toggle-faq-${faq.id}`}
                          >
                            <CardHeader className="flex flex-row items-center justify-between gap-2 cursor-pointer py-4">
                              <div className="flex items-center gap-3">
                                <HelpCircle className="h-4 w-4 text-primary shrink-0" />
                                <span className="text-sm font-medium">{faq.question}</span>
                              </div>
                              {isOpen ? (
                                <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                              ) : (
                                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                              )}
                            </CardHeader>
                          </button>
                          {isOpen && (
                            <CardContent className="pt-0 pb-4">
                              <p className="text-sm text-muted-foreground leading-relaxed" data-testid={`text-faq-answer-${faq.id}`}>
                                {faq.answer}
                              </p>
                              {faq.relatedSection && (
                                <button
                                  onClick={() => scrollToSection(faq.relatedSection!)}
                                  className="text-xs text-primary mt-2 hover:underline flex items-center gap-1"
                                  data-testid={`link-faq-related-${faq.id}`}
                                >
                                  <BookOpen className="h-3 w-3" />
                                  関連マニュアルを見る
                                </button>
                              )}
                            </CardContent>
                          )}
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}

              {searchQuery && totalResults === 0 && (
                <div className="text-center py-12" data-testid="text-no-results">
                  <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-lg font-medium mb-2">検索結果が見つかりませんでした</p>
                  <p className="text-sm text-muted-foreground mb-4">
                    別のキーワードで検索するか、目次からセクションを選択してください。
                  </p>
                  <Button variant="outline" onClick={() => setSearchQuery("")} data-testid="button-clear-search-results">
                    検索をクリア
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t py-8">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-primary" />
              <span className="font-semibold">ESCMS</span>
            </div>
            <div className="flex flex-wrap justify-center gap-4 text-sm">
              <Link href="/" className="text-muted-foreground hover:text-foreground" data-testid="link-home">トップページ</Link>
              <Link href="/contact" className="text-muted-foreground hover:text-foreground">お問い合わせ</Link>
              <Link href="/company" className="text-muted-foreground hover:text-foreground">会社概要</Link>
              <Link href="/privacy" className="text-muted-foreground hover:text-foreground">プライバシーポリシー</Link>
              <Link href="/terms" className="text-muted-foreground hover:text-foreground">利用規約</Link>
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
