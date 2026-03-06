import { useState, useMemo, useEffect } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  ShoppingBag,
  RefreshCw,
  BarChart3,
  FileDown,
  Search,
  Users,
  ClipboardList,
  Truck,
  LayoutDashboard,
  Link2,
  Boxes,
  Zap,
  Mail,
  TrendingUp,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  BookOpen,
  CheckCircle,
  AlertTriangle,
  Info,
  Layers,
  Rocket,
  HelpCircle,
  X,
  FileUp,
  Bell,
  PieChart,
  Lightbulb,
  Webhook,
  Headphones,
  UserCog,
  Shield,
  ArrowUpDown,
  Upload,
  DollarSign,
  MessageSquare,
  Star,
  RotateCcw,
  Warehouse,
  Package,
  Tag,
  FileText,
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
        "APIキーなどの認証情報は暗号化で安全に保存されます"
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
    content: {
      overview: "顧客情報を一元管理し、名寄せ（同一顧客の統合）、購入履歴の追跡を行います。リピーター分析に活用できます。",
      steps: [
        "サイドバーの「顧客管理」をクリックします",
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
    content: {
      overview: "商品マスターの管理、店舗別の在庫追跡、在庫低下アラートを提供します。SKU・JANコード管理に対応しています。",
      steps: [
        "サイドバーの「商品・在庫」をクリックします",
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
    content: {
      overview: "ノーコードで条件ベースのルールを作成し、注文処理を自動化します。手動作業を大幅に削減できます。",
      steps: [
        "サイドバーの「自動化ルール」をクリックします",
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
    content: {
      overview: "注文確認・発送通知・フォローアップメールのテンプレートを管理します。日本語・英語のバイリンガル対応で、注文情報の変数自動挿入に対応しています。",
      steps: [
        "サイドバーの「メールテンプレート」をクリックします",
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
    id: "analytics",
    title: "売上分析",
    icon: TrendingUp,
    content: {
      overview: "プラットフォーム比較、売上トレンド分析、売れ筋商品ランキングなど、詳細な分析を提供します。日付範囲フィルターとCSVエクスポートに対応。",
      steps: [
        "サイドバーの「分析」をクリックします",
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
    content: {
      overview: "クロスプラットフォームの利益分析、商品別利益ランキング、顧客LTV（生涯価値）分析を提供します。データドリブンな経営判断を支援する分析機能です。",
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
    id: "csv-import",
    title: "商品CSVインポート",
    icon: FileUp,
    content: {
      overview: "CSV形式の商品データを一括インポートできます。楽天・Yahoo!・Amazon・Shopify・BASE・カラーミー・Qoo10・MakeShopの8種類のASPプリセットに対応しており、各プラットフォームのエクスポートファイルをそのまま読み込めます。",
      steps: [
        "サイドバーの「商品・在庫」をクリックし、「CSVインポート」ボタンをクリックします",
        "CSVファイルをアップロードします",
        "プリセット選択で利用中のECプラットフォームを選ぶと、列の対応が自動設定されます",
        "「汎用（自動検出）」を選ぶとCSVヘッダーから列を自動推定します",
        "列マッピングを確認・調整し、「インポート実行」をクリックします",
        "インポート結果（成功件数・スキップ件数・エラー件数）が表示されます"
      ],
      tips: [
        "対応プリセット: 楽天市場、Yahoo!ショッピング、Amazon、Shopify、BASE、カラーミーショップ、Qoo10、MakeShop",
        "既存SKUと重複する商品は自動的にスキップされます",
        "列マッピングは手動でカスタマイズできるため、独自フォーマットのCSVにも対応できます"
      ],
      warnings: [
        "CSVファイルの文字コードはUTF-8を推奨します。Shift_JISの場合は事前に変換してください"
      ]
    }
  },
  {
    id: "data-sync",
    title: "マルチデータ自動同期",
    icon: RefreshCw,
    badge: "5種類",
    content: {
      overview: "注文データだけでなく、商品・顧客・在庫・出荷の5種類のデータを各ECプラットフォームから自動同期します。重複排除機能により、既存データとの整合性を自動で維持します。",
      steps: [
        "店舗接続画面で各データ種別の同期ボタンをクリックします",
        "商品同期: ECプラットフォームの商品マスタをSKU重複排除で取り込みます",
        "顧客同期: 顧客データをメールアドレスベースの重複排除で取り込みます（Shopify/WIX/カラーミー/MakeShop/futureshop対応）",
        "在庫同期: 在庫数をSKUマッチングで同期します",
        "出荷同期: 出荷データを追跡番号ベースの重複排除で取り込みます（Shopify/WIX/Qoo10対応）",
        "同期結果は同期ログに記録されます"
      ],
      tips: [
        "対応するAPIがないプラットフォームでは「未対応」と表示されます",
        "顧客同期では同一メールアドレスの顧客を自動統合します",
        "在庫同期はSKUマッピングと連動して、プラットフォーム横断の在庫を更新します"
      ],
      warnings: [
        "全プラットフォームが全データ種別に対応しているわけではありません。対応状況は接続画面で確認できます"
      ]
    }
  },
  {
    id: "inventory-push-sync",
    title: "在庫プッシュ同期",
    icon: ArrowUpDown,
    content: {
      overview: "ESCMSで在庫数を変更すると、接続済みの各ECモールに自動で在庫数を反映（プッシュ）します。店舗ごとにプッシュ同期のON/OFFを設定でき、同期結果はログで確認できます。",
      steps: [
        "サイドバーの「在庫プッシュ同期」をクリックします",
        "「在庫同期設定」タブで、各店舗のプッシュ同期をON/OFFに切り替えます",
        "プッシュ同期がONの店舗は、ESCMS側で在庫数を変更すると自動的にECモール側の在庫も更新されます",
        "「同期ログ」タブで、各プッシュの結果（成功/失敗/スキップ）を確認できます",
        "ログにはSKU、変更前後の在庫数、エラーメッセージなどが記録されます"
      ],
      tips: [
        "在庫プッシュ同期は管理者のみ設定できます",
        "Amazon FBAの在庫はAmazonが管理するため、プッシュ同期は非対応です",
        "SKUが設定されていない商品はプッシュ同期の対象外になります",
        "在庫数が変更されていない場合はプッシュがスキップされます"
      ],
      warnings: [
        "各ECモールのAPIキーが正しく設定されていないと同期に失敗します。EC接続設定で認証情報をご確認ください",
        "大量の在庫更新を行う場合、各モールのAPIレート制限に注意してください"
      ]
    }
  },
  {
    id: "product-listing",
    title: "マルチプラットフォーム商品出品",
    icon: Upload,
    content: {
      overview: "ESCMSに登録した商品を、接続済みの各ECモールに一括で出品できます。出品先のモールを選択して、商品情報をまとめて送信します。出品結果はログで確認できます。",
      steps: [
        "サイドバーの「マルチ出品」をクリックします",
        "「商品出品」タブで出品したい商品の「出品」ボタンをクリックします",
        "出品先のモールをチェックボックスで選択します（複数選択可）",
        "「出品する」ボタンをクリックすると、選択したモールに商品情報が送信されます",
        "「出品ログ」タブで各出品の結果（成功/失敗/非対応）を確認できます"
      ],
      tips: [
        "商品出品は管理者のみ実行できます",
        "Amazon・Yahoo!ショッピング・eBay・au PAY・メルカリ・futureshopは各プラットフォームの管理画面から出品してください",
        "Shopify・楽天・BASE・カラーミー・Qoo10・Etsy・MakeShop・STORES・WIXはAPI経由で出品可能です",
        "SKUを設定しておくと、出品先での商品識別がスムーズになります",
        "出品ログで外部商品IDを確認できます"
      ],
      warnings: [
        "出品前に各モールのEC接続設定で認証情報が正しく設定されていることを確認してください",
        "各モールごとに必要な商品情報（カテゴリ、画像など）が異なるため、出品が失敗する場合があります"
      ]
    }
  },
  {
    id: "price-update",
    title: "一括価格更新",
    icon: DollarSign,
    content: {
      overview: "ESCMSに登録した商品の価格を、接続済みの各ECモールに一括で反映できます。更新先のモールを選択して、新しい価格を送信します。更新結果はログで確認できます。",
      steps: [
        "サイドバーの「一括価格更新」をクリックします",
        "「商品価格」タブでSKUが設定された商品一覧が表示されます",
        "更新したい商品の「価格更新」ボタンをクリックします",
        "新しい価格を入力し、更新先のモールをチェックボックスで選択します",
        "「価格を更新する」ボタンをクリックすると、選択したモールに価格が送信されます",
        "「更新ログ」タブで各更新の結果（成功/失敗/非対応）を確認できます"
      ],
      tips: [
        "価格更新は管理者のみ実行できます",
        "SKUが設定されていない商品は一括更新の対象外です",
        "Amazon・Yahoo!ショッピング・eBay・au PAY・メルカリ・futureshopは各プラットフォームの管理画面から価格を更新してください",
        "Shopify・楽天・BASE・カラーミー・Qoo10・Etsy・MakeShop・STORES・WIXはAPI経由で価格更新可能です",
        "更新ログで変更前後の価格を確認できます"
      ],
      warnings: [
        "価格更新前に各モールのEC接続設定で認証情報が正しく設定されていることを確認してください",
        "各モールのAPI仕様により、反映までに時間がかかる場合があります"
      ]
    }
  },
  {
    id: "messages",
    title: "メッセージ統合",
    icon: MessageSquare,
    content: {
      overview: "各ECプラットフォームの購入者へメッセージを一括送信できます。注文IDに紐づけてメッセージを作成し、複数のモールへ同時に送信します。送信結果はログで確認できます。",
      steps: [
        "サイドバーの「メッセージ統合」をクリックします",
        "「メッセージ作成」タブで注文ID・件名・本文を入力します",
        "必要に応じて購入者メールアドレスを入力します",
        "「送信先を選択」ボタンをクリックすると、送信先店舗の選択ダイアログが表示されます",
        "送信先のモールをチェックボックスで選択し、「送信する」をクリックします",
        "「送信ログ」タブで各送信の結果（成功/失敗/非対応）を確認できます"
      ],
      tips: [
        "メッセージ送信は管理者のみ実行できます",
        "Shopify・楽天・BASE・Qoo10・eBay・Etsy・MakeShopはAPI経由でメッセージ送信可能です",
        "Amazon・Yahoo!ショッピング・カラーミー・au PAY・メルカリ・STORES・futureshop・WIXは各プラットフォームの管理画面から送信してください",
        "送信ログの詳細ボタンからメッセージ内容を確認できます"
      ],
      warnings: [
        "メッセージ送信前に各モールのEC接続設定で認証情報が正しく設定されていることを確認してください",
        "各モールのAPI仕様により、メッセージの送信形式や制限が異なる場合があります"
      ]
    }
  },
  {
    id: "reviews",
    title: "レビュー管理",
    icon: Star,
    content: {
      overview: "各ECプラットフォームのレビューを一元的に確認し、返信を行えます。取得先の店舗を選択してレビューを取得し、個別に返信できます。返信履歴はログで確認できます。",
      steps: [
        "サイドバーの「レビュー管理」をクリックします",
        "「レビュー一覧」タブで「レビューを取得」ボタンをクリックします",
        "取得先の店舗をチェックボックスで選択し、「取得する」をクリックします",
        "取得されたレビューが一覧表示されます（評価、レビュアー、内容）",
        "返信したいレビューの「返信」ボタンをクリックし、返信内容を入力します",
        "「返信ログ」タブで返信履歴を確認できます"
      ],
      tips: [
        "レビュー管理は管理者のみ実行できます",
        "Shopify・楽天・BASE・Qoo10・eBay・EtsyはAPI経由でレビュー取得・返信可能です",
        "Amazon・Yahoo!ショッピング・カラーミー・MakeShop・au PAY・メルカリ・STORES・futureshop・WIXは各プラットフォームの管理画面から確認してください",
        "レビューへの返信はショップの信頼性向上に繋がります"
      ],
      warnings: [
        "レビュー取得前に各モールのEC接続設定で認証情報が正しく設定されていることを確認してください",
        "レビューの返信内容は公開されるため、丁寧な対応を心がけてください"
      ]
    }
  },
  {
    id: "returns",
    title: "返品・返金管理",
    icon: RotateCcw,
    content: {
      overview: "各ECプラットフォームの返品・返金処理を一元管理できます。注文IDと理由を入力し、対象店舗を選択して返品または返金処理を実行します。処理履歴はログで確認できます。",
      steps: [
        "サイドバーの「返品・返金管理」をクリックします",
        "「返品処理」または「返金処理」ボタンで処理種別を選択します",
        "注文IDを入力します（必須）",
        "返金処理の場合、返金額を入力できます（空欄の場合は全額返金）",
        "理由を入力します（任意）",
        "「送信先店舗を選択」をクリックし、対象店舗を選択して実行します",
        "「処理ログ」タブで処理履歴を確認できます"
      ],
      tips: [
        "返品・返金管理は管理者のみ実行できます",
        "Amazon・Shopify・楽天・BASE・Qoo10・eBay・EtsyはAPI経由で返品・返金処理が可能です",
        "Yahoo!ショッピング・カラーミー・MakeShop・au PAY・メルカリ・STORES・futureshop・WIXは各プラットフォームの管理画面から処理してください",
        "返金額を指定しない場合は全額返金として処理されます"
      ],
      warnings: [
        "返品・返金処理は元に戻すことができません。実行前に内容をよく確認してください",
        "各モールのEC接続設定で認証情報が正しく設定されていることを確認してください"
      ]
    }
  },
  {
    id: "alerts",
    title: "アラート",
    icon: Bell,
    content: {
      overview: "利益低下・売上減少・在庫切れリスクなどのビジネスリスクを自動検知し、アラートとして通知します。判断エンジンが定期的にデータを分析し、対応が必要な状況を検出します。",
      steps: [
        "サイドバーの「アラート」をクリックします",
        "重要度（critical/warning/info）やステータス（active/acknowledged/resolved）でフィルタリングできます",
        "アラートをクリックすると詳細情報と推奨アクションを確認できます",
        "「確認済み」「解決済み」にステータスを変更して管理できます",
        "「検出実行」ボタンで手動でアラート検出を実行できます"
      ],
      tips: [
        "アラートは判断エンジンにより自動生成されます",
        "criticalアラートは即対応が推奨される重要な通知です",
        "アラート統計で未対応件数を一目で把握できます"
      ]
    }
  },
  {
    id: "dependency-analysis",
    title: "依存度分析",
    icon: PieChart,
    content: {
      overview: "モール依存度・SKU集中度・顧客集中度・利益集中度をHHI（ハーフィンダール・ハーシュマン指数）で算出し、事業リスクを可視化します。特定のプラットフォームや商品への過度な依存を検知します。",
      steps: [
        "サイドバーの「依存度分析」をクリックします",
        "モール依存度: 各ECプラットフォームの売上比率を確認できます",
        "SKU集中度: 売上が特定商品に集中していないかを分析します",
        "顧客集中度: 特定顧客への依存リスクを確認します",
        "利益集中度: 利益源泉の分散状況を把握できます",
        "「再計算」ボタンで最新データに基づく分析を実行できます"
      ],
      tips: [
        "HHI値が高いほど集中度が高く、リスクが大きいことを示します",
        "分析履歴から依存度の推移を時系列で確認できます",
        "新しいプラットフォームを追加した際は再計算をお勧めします"
      ]
    }
  },
  {
    id: "insights",
    title: "インサイト（異常検知）",
    icon: Lightbulb,
    content: {
      overview: "統計的異常検知（MAD、robust_zスコアリング）により、需要の急変動・在庫切れリスク・売上異常を自動検出します。通常の変動範囲から外れたデータパターンを発見し、事前に対策を打つことができます。",
      steps: [
        "サイドバーの「インサイト」をクリックします",
        "検出されたインサイト一覧が重要度順に表示されます",
        "各インサイトの詳細を確認し、推奨アクションを参照できます",
        "不要なインサイトは「抑制」機能で一定時間非表示にできます",
        "ステータスを「確認済み」「対応済み」に変更して管理できます",
        "「データ収集」と「検出実行」で手動で最新分析を実行できます"
      ],
      tips: [
        "インサイトは在庫スナップショットデータに基づいて生成されます",
        "日次の在庫データが蓄積されるほど、検出精度が向上します",
        "抑制機能を活用して、ノイズとなるインサイトを管理できます"
      ]
    }
  },
  {
    id: "webhooks",
    title: "Webhook管理",
    icon: Webhook,
    content: {
      overview: "ESCMSのイベント（注文作成・ステータス変更など）を外部システムにリアルタイム通知するWebhookを設定できます。HMAC-SHA256署名付きで安全な配信を行います。",
      steps: [
        "サイドバーの「Webhook」をクリックします",
        "「新規Webhook」ボタンでWebhookエンドポイントを登録します",
        "通知するイベントタイプを選択します（注文作成、ステータス変更など）",
        "配信先URLとシークレットキーを設定します",
        "Webhook一覧から配信履歴と成功/失敗の状況を確認できます"
      ],
      tips: [
        "HMAC-SHA256署名でリクエストの真正性を検証できます",
        "配信失敗時は自動リトライが行われます",
        "Webhookの有効/無効をワンクリックで切り替えられます"
      ]
    }
  },
  {
    id: "support",
    title: "サポートチケット",
    icon: Headphones,
    content: {
      overview: "システムの使い方や不具合についてサポートチケットを作成し、問い合わせができます。チケットの進行状況をリアルタイムで追跡できます。",
      steps: [
        "サイドバーの「サポート」をクリックします",
        "「新規チケット作成」ボタンをクリックします",
        "カテゴリ（使い方、不具合、機能要望など）を選択します",
        "件名と詳細を入力して送信します",
        "チケット一覧からステータス（未対応/対応中/解決済み）を確認できます",
        "チケット詳細画面で返信のやりとりを確認できます"
      ],
      tips: [
        "スクリーンショットを添付すると、問題の特定がスムーズになります",
        "過去のチケットから類似の問題と解決策を参照できます"
      ]
    }
  },
  {
    id: "members",
    title: "メンバー管理・権限設定",
    icon: UserCog,
    content: {
      overview: "組織内のメンバーを管理し、4段階のロールベースアクセス制御で権限を細かく設定できます。スタッフごとにアクセス可能なページを制限できます。",
      steps: [
        "サイドバーの「メンバー管理」をクリックします（管理者のみ）",
        "「メンバー招待」ボタンで新しいメンバーを追加します",
        "ロールを設定します（管理者/マネージャー/スタッフ/閲覧者）",
        "スタッフ・閲覧者に対してはページ単位のアクセス権限を設定できます",
        "メンバーのロール変更や削除もこの画面から行えます"
      ],
      tips: [
        "管理者: 全機能にアクセス可能。メンバー管理やシステム設定も操作できます",
        "マネージャー: 日常業務に必要な全ページにアクセスできます",
        "スタッフ: 許可されたページのみアクセス可能。管理者が個別に設定します",
        "閲覧者: データの閲覧のみ可能で、編集操作はできません"
      ]
    }
  },
  {
    id: "order-profit",
    title: "注文別利益管理",
    icon: BarChart3,
    content: {
      overview: "各注文に対して原価・手数料・利益を個別に設定・管理できます。プラットフォームごとの手数料体系に合わせた正確な利益計算を実現します。",
      steps: [
        "受注一覧から対象の注文をクリックして詳細画面を開きます",
        "「利益情報」セクションで原価・プラットフォーム手数料・送料を入力します",
        "利益は「売上 - 原価 - 手数料 - 送料」で自動計算されます",
        "保存すると全体の利益分析に反映されます"
      ],
      tips: [
        "商品マスタに原価を登録しておくと、注文時に自動で原価が設定されます",
        "原価未設定の場合は売上の30%を推定利益として計算します",
        "注文別の利益データは売上分析・利益分析に自動連携されます"
      ]
    }
  },
  {
    id: "carrier-csv",
    title: "送り状連携",
    icon: Truck,
    badge: "3社対応",
    content: {
      overview: "ヤマト運輸（B2クラウド）、佐川急便（e飛伝）、日本郵便（ゆうプリR）の3大キャリアに対応した送り状CSV連携機能です。出荷データを各キャリアソフト用のCSVフォーマットで出力し、追跡番号が記載された結果CSVを取り込むことで、追跡番号の一括登録が可能です。",
      steps: [
        "サイドバーの「出荷管理」をクリックします",
        "「送り状CSV」タブを選択します",
        "送り状フォーマット（ヤマトB2/佐川e飛伝/日本郵便ゆうプリR）を選択します",
        "エクスポート対象の出荷ステータスを選択し、「CSVエクスポート」をクリックします",
        "ダウンロードしたCSVファイルを各キャリアの送り状ソフトに取り込みます",
        "キャリアソフトで印刷・発送処理後、結果CSV（追跡番号入り）をダウンロードします",
        "「CSVインポート」タブから結果CSVをアップロードすると、追跡番号が自動的に注文に紐付けられます"
      ],
      tips: [
        "お客様管理番号（externalOrderId）をキーとして追跡番号が自動マッチングされます",
        "差出人設定は「差出人設定」タブで事前に登録しておくと、CSVに自動反映されます",
        "外部注文IDが未設定の注文はCSVエクスポート時にスキップされます",
        "CSVファイルはUTF-8（BOM付き）で出力されるため、Excelでも文字化けしません"
      ],
      warnings: [
        "各キャリアソフトのCSVフォーマット仕様が変更された場合、正しく読み込めない可能性があります",
        "インポート時にお客様管理番号が一致しない注文はスキップされます"
      ]
    }
  },
  {
    id: "yupuri-drive",
    title: "ゆうプリR自動化連携",
    icon: Truck,
    badge: "Drive連携",
    content: {
      overview: "Google Drive経由でゆうプリR送り状の印刷・出荷登録を自動化する機能です。ESCMSが注文データからCSVを生成してDriveにアップロードし、印刷PC（Power Automate Desktop）がCSVを取得して送り状を印刷、結果JSONをDriveに書き戻すことで、出荷登録・ステータス更新・ECプラットフォーム同期が自動実行されます。",
      steps: [
        "Google Cloud ConsoleでOAuth 2.0クライアントIDを作成し、環境変数（GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI）を設定します",
        "サイドバーの設定グループ「ゆうプリR連携」をクリックします",
        "Drive連携設定タブで「Googleアカウント接続」をクリックしてOAuth認証を完了します",
        "「Driveフォルダ作成」ボタンでESCMS/yupuri/配下にフォルダ構成を自動作成します",
        "バッチ管理タブで対象注文ステータスを選択し、「CSV生成 & Drive送信」をクリックします",
        "印刷PCのPower Automate Desktopがinboxフォルダを監視し、CSVを取得してゆうプリRで印刷します",
        "印刷完了後、PADが結果JSONをresultフォルダに出力します",
        "バッチ管理タブの「結果をDriveから取得」ボタンで結果を取り込み、出荷登録が自動実行されます"
      ],
      tips: [
        "印刷PCにはGoogle Driveデスクトップアプリ + Power Automate Desktopが必要です",
        "CSVアップロード時は.tmpファイルで一時保存後にリネームする原子処理を採用しています",
        "結果JSONはprocessedCount件ごとにバッチテーブルのステータスが更新されます",
        "結果取得時に自動的に出荷登録 → 注文ステータス更新 → ECプラットフォーム追跡番号同期が実行されます"
      ],
      warnings: [
        "Google OAuth認証情報の設定が必要です（Google Cloud Consoleで取得）",
        "印刷PC側のPADフロー構築は別途セットアップが必要です",
        "Drive APIの利用制限（1日あたりのリクエスト数）にご注意ください"
      ]
    }
  },
  {
    id: "purchase-orders",
    title: "発注・仕入管理",
    icon: ClipboardList,
    content: {
      overview: "仕入先マスタの管理、発注書の作成・管理、入荷処理（検品）、在庫配分ルールの設定を行う総合的な発注管理機能です。発注から入荷までのワークフローを一元管理できます。",
      steps: [
        "サイドバーの「発注・仕入管理」をクリックします",
        "「仕入先管理」タブで取引先を事前に登録します（名前・担当者・連絡先・住所）",
        "「発注一覧」タブの「新規発注」ボタンから発注書を作成します",
        "仕入先を選択し、発注番号・入荷予定日を入力します",
        "発注明細に商品名・SKU・数量・仕入単価を入力して保存します",
        "発注ステータスを「下書き→発注済→一部入荷→入荷完了」と更新していきます",
        "商品が届いたら各明細の「入荷処理」ボタンで受入数量を入力します",
        "「在庫配分ルール」タブで商品ごと・モールごとの在庫配分比率を設定できます"
      ],
      tips: [
        "発注ステータス: 下書き（編集中）→ 発注済（発注確定）→ 一部入荷 → 入荷完了",
        "入荷処理は明細ごとに行えるため、分割入荷にも対応しています",
        "在庫配分ルールを設定すると、総在庫をモール間で自動的に比率配分できます",
        "仕入先情報は発注書作成時にプルダウンから選択できます"
      ],
      warnings: [
        "入荷完了後のステータス変更は慎重に行ってください",
        "在庫配分の合計が100%を超えないようにご注意ください"
      ]
    }
  },
  {
    id: "email-delivery",
    title: "メール自動配信",
    icon: Mail,
    content: {
      overview: "SMTP設定を行うことで、注文確認・発送通知・フォローアップメールを自動配信できます。テンプレートに変数を埋め込むことで、顧客ごとにパーソナライズされたメールを送信します。送信結果はログとして記録されます。",
      steps: [
        "サイドバーの「メール通知」をクリックします",
        "「SMTP設定」タブでSMTPサーバーの接続情報を入力します（ホスト、ポート、ユーザー名、パスワード、送信元アドレス）",
        "「接続テスト」ボタンでSMTPサーバーへの接続を確認します",
        "「テンプレート」タブでメールテンプレートを作成・編集します",
        "テンプレートには {{customerName}}, {{orderNumber}}, {{trackingNumber}} などの変数が使えます",
        "テンプレートを有効化すると、対応するイベント発生時に自動送信されます",
        "「送信ログ」タブで送信結果（成功/失敗）を確認できます"
      ],
      tips: [
        "Gmail の場合: smtp.gmail.com / ポート 587 / アプリパスワードを使用",
        "テンプレートタイプ: 注文確認（order_confirmation）、発送通知（shipment_notification）、フォローアップ（follow_up）",
        "プレビュー機能でサンプルデータを適用した表示を確認できます",
        "送信失敗のログにはエラー内容が記録されるため、原因の特定が容易です"
      ],
      warnings: [
        "SMTP認証情報はセキュリティのため暗号化して保存されます",
        "大量送信を行う場合はSMTPサーバーの送信制限にご注意ください"
      ]
    }
  },
  {
    id: "inventory-history",
    title: "在庫履歴・回転率分析",
    icon: Boxes,
    content: {
      overview: "日次の在庫スナップショットを記録し、在庫推移・回転率・消化率・在庫切れリスクを可視化します。商品ごとの在庫トレンドを時系列で追跡できます。",
      steps: [
        "在庫スナップショットは日次で自動生成されます",
        "「データ収集」ボタンで手動でスナップショットを生成することもできます",
        "商品詳細画面で在庫推移のトレンドグラフを確認できます",
        "在庫切れリスクのある商品が自動検出されます"
      ],
      tips: [
        "データが蓄積されるほど、回転率や消化率の精度が向上します",
        "在庫切れ検出はインサイト機能と連動して通知されます",
        "定期的なスナップショット生成で正確なトレンド把握が可能です"
      ]
    }
  },
  {
    id: "warehouses",
    title: "倉庫連携",
    icon: Warehouse,
    content: {
      overview: "外部倉庫サービス（Amazon FBA マルチチャネル、OpenLogi、StockCrew）と連携し、出荷指示の送信・ステータス追跡・追跡番号の自動取得を行います。倉庫ごとにAPI認証情報を安全に管理できます。",
      steps: [
        "サイドバーの「倉庫連携」から倉庫管理ページを開きます",
        "「倉庫を追加」ボタンをクリックし、倉庫名・タイプ（FBA / OpenLogi / StockCrew / その他）を選択します",
        "APIエンドポイント（任意）を入力します",
        "API認証情報（API Key / API Secret）を入力します。これらは暗号化されて安全に保存されます",
        "登録後、倉庫一覧に「API認証」列でKey/Secretの設定状態がバッジで表示されます",
        "注文ページから「倉庫出荷」を選択すると、登録済みの倉庫に出荷指示を送信できます",
        "「出荷指示履歴」タブで送信済み・処理中・出荷済み・失敗のステータスを確認できます",
        "失敗した出荷指示は「リトライ」ボタンで再送信できます"
      ],
      tips: [
        "API認証情報は編集時にも変更が可能です。変更しない場合は空欄のままで既存設定が保持されます",
        "倉庫を「停止中」に設定すると、新しい出荷指示の送信を一時的に無効化できます",
        "FBA倉庫の場合、管理者がシステム設定でAWSのAPI設定を行っていれば、テナント側は自分のSeller IDだけで接続できます",
        "自動化ルールの「倉庫出荷」アクションと組み合わせると、注文受付から出荷までを完全自動化できます"
      ],
      warnings: [
        "API KeyやAPI Secretは一度保存すると画面上に表示されません。紛失した場合は再入力が必要です",
        "倉庫を削除すると、関連する出荷指示履歴も削除されます"
      ]
    }
  },
  {
    id: "warehouse-automation",
    title: "出荷自動化パイプライン",
    icon: Package,
    content: {
      overview: "自動化ルールと倉庫連携を組み合わせて、注文受付→倉庫出荷指示→追跡番号取得→注文ステータス更新→ECプラットフォーム同期までを完全自動化する出荷パイプラインです。",
      steps: [
        "自動化ルール設定ページで新しいルールを作成します",
        "トリガーに「新規注文」や「ステータス変更」などを設定します",
        "アクションに「倉庫出荷（warehouse_ship）」を選択し、出荷先の倉庫を指定します",
        "出荷完了後に追跡番号が自動取得され、注文にトラッキング番号が付与されます",
        "「出荷完了（shipment_completed）」トリガーを使って、出荷完了時にメール通知やステータス更新など追加の自動処理を設定できます"
      ],
      tips: [
        "複数の自動化ルールをチェーンすることで、注文→出荷→通知→ステータス更新の一連の流れを自動化できます",
        "FBA注文は出荷管理から自動的に除外されるため、自社出荷の注文のみがパイプラインの対象になります",
        "倉庫の出荷ステータスはポーリングで自動チェックされます"
      ],
      warnings: [
        "出荷自動化を有効にする前に、倉庫のAPI設定が正しく完了していることを確認してください",
        "テスト注文で動作を確認してから本番運用を開始することをおすすめします"
      ]
    }
  },
  {
    id: "price-rules",
    title: "価格自動ルール",
    icon: Tag,
    badge: "Standard+",
    content: {
      overview: "ソースプラットフォームの価格に基づいて、ターゲットプラットフォームの価格を自動調整するルールを設定できます。固定額上乗せ・割合調整・最安値合わせ・利益率確保の4種類のルールタイプに対応しています。",
      steps: [
        "サイドバーの「価格自動ルール」から管理ページを開きます",
        "「新規ルール作成」ボタンをクリックします",
        "ルール名、ソースプラットフォーム（参照元）、ターゲットプラットフォーム（適用先）を設定します",
        "ルールタイプを選択します：固定額上乗せ（fixed_add）、割合（percentage）、最安値合わせ（match_lowest）、利益率確保（profit_margin）",
        "調整値を入力し、必要に応じて最低価格・最高価格の上下限を設定します",
        "「シミュレーション」ボタンで適用結果をプレビューできます",
        "「実行」ボタンで価格変更を適用します。実行結果は変更ログに記録されます"
      ],
      tips: [
        "最低価格・最高価格の上下限を設定すると、意図しない極端な価格変動を防止できます",
        "シミュレーションで事前に結果を確認してから実行することをおすすめします",
        "実行ログで過去の価格変更履歴をいつでも確認できます",
        "ルールを「無効」に設定すると、削除せずに一時停止できます"
      ],
      warnings: [
        "価格ルールの実行は取り消しできません。実行前にシミュレーションで結果を確認してください",
        "複数のルールが同じターゲット商品に適用される場合、競合する可能性があります"
      ]
    }
  },
  {
    id: "listing-templates",
    title: "出品テンプレート",
    icon: FileText,
    content: {
      overview: "HTMLベースの出品テンプレートを作成・管理し、商品情報を変数（{{商品名}}、{{価格}}など）で自動展開できます。プラットフォーム別にテンプレートを用意し、統一された商品説明を効率的に作成できます。",
      steps: [
        "サイドバーの「出品テンプレート」から管理ページを開きます",
        "「新規テンプレート作成」ボタンをクリックします",
        "テンプレート名、対象プラットフォーム、HTML本文を入力します",
        "本文内で{{変数名}}の形式で変数を使用できます（例：{{product_name}}、{{price}}、{{description}}）",
        "「プレビュー」ボタンで変数にサンプル値を入れたレンダリング結果を確認できます",
        "完成したテンプレートは「コピー」ボタンでクリップボードにコピーして使用します"
      ],
      tips: [
        "よく使うHTML構造をテンプレート化しておくと、複数プラットフォームへの出品作業が効率化されます",
        "プラットフォームごとに異なるフォーマット要件に合わせてテンプレートを使い分けできます",
        "変数名は自由に設定できるため、独自のフィールドも追加可能です"
      ],
      warnings: [
        "HTMLの記述ミスがあると、ECプラットフォーム上で表示が崩れる場合があります。プレビューで確認してから使用してください"
      ]
    }
  },
];

const categories: Category[] = [
  {
    id: "basics",
    label: "基本操作",
    icon: LayoutDashboard,
    sections: sections.filter(s => ["dashboard", "orders", "shipments", "csv-export", "order-profit", "carrier-csv", "yupuri-drive", "warehouses", "warehouse-automation"].includes(s.id)),
  },
  {
    id: "ec-integration",
    label: "EC連携・データ管理",
    icon: Link2,
    sections: sections.filter(s => ["connections", "sync", "data-sync", "inventory-push-sync", "product-listing", "price-update", "price-rules", "listing-templates", "messages", "reviews", "returns", "csv-import", "sku-mappings"].includes(s.id)),
  },
  {
    id: "extensions",
    label: "拡張機能",
    icon: Boxes,
    sections: sections.filter(s => ["customers", "products", "inventory-history", "automation", "email-templates", "email-delivery", "analytics", "profit-ltv", "purchase-orders"].includes(s.id)),
  },
  {
    id: "monitoring",
    label: "監視・分析",
    icon: Bell,
    sections: sections.filter(s => ["alerts", "dependency-analysis", "insights"].includes(s.id)),
  },
  {
    id: "system",
    label: "システム管理・連携",
    icon: Shield,
    sections: sections.filter(s => ["members", "webhooks", "public-api", "support"].includes(s.id)),
  },
];

const faqItems: FaqItem[] = [
  {
    id: "faq-1",
    question: "ESCMSは無料で利用できますか？",
    answer: "はい、ESCMSのコア機能をすべて無料でご利用いただけます。ダッシュボード、受注管理、出荷管理、送り状連携（ヤマトB2・佐川e飛伝・日本郵便ゆうプリR）、倉庫連携（FBA・OpenLogi・StockCrew）、出荷自動化パイプライン、出品テンプレート、店舗接続、5種類の自動同期（注文・商品・顧客・在庫・出荷）、商品CSVインポート、在庫管理、在庫履歴、発注・仕入管理、顧客管理・名寄せ、売上分析、利益分析、顧客LTV、アラート、依存度分析、インサイト（異常検知）、自動化ルール、メール自動配信、Webhook、サポートチケットなど、データ接続・可視化・事実提示はすべて無制限で無料です。価格自動ルールはStandard以上のプランで利用可能です。",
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
    answer: "すべてのAPIキー・トークンは暗号化して保存しています。通信はHTTPS経由で行われ、認証情報が平文で保存されることはありません。",
    relatedSection: "connections",
  },
  {
    id: "faq-5",
    question: "複数のスタッフで利用できますか？",
    answer: "はい、組織（テナント）機能により、複数のスタッフで利用できます。メンバーごとに権限を設定でき、安全にシステムを共有できます。",
  },
  {
    id: "faq-6",
    question: "CSVで注文データをエクスポートできますか？",
    answer: "はい、受注一覧ページの「CSVエクスポート」ボタンから、現在のフィルター条件を反映した注文データをCSVファイルとしてダウンロードできます。ExcelやGoogleスプレッドシートで開けます。",
    relatedSection: "csv-export",
  },
  {
    id: "faq-7",
    question: "接続テストが失敗する場合はどうすればいいですか？",
    answer: "APIキー・シークレット・トークンが正しく入力されているか確認してください。各プラットフォームの開発者アカウントが有効であること、APIの利用権限が付与されていることもご確認ください。認証情報の有効期限が切れている場合は、プラットフォーム側で再発行が必要です。",
    relatedSection: "connections",
  },
  {
    id: "faq-8",
    question: "SKUマッピングとは何ですか？",
    answer: "SKUマッピングは、異なるECプラットフォームで同一商品に異なるSKUコードが割り当てられている場合に、それらを1つの商品として紐付ける機能です。正しく設定すると、プラットフォーム横断の在庫管理や正確な売上分析が可能になります。",
    relatedSection: "sku-mappings",
  },
  {
    id: "faq-9",
    question: "利益計算はどのように行われますか？",
    answer: "利益は「売上 - 原価 - プラットフォーム手数料 - 送料」で自動計算されます。原価は商品マスタに登録した値が使われます。原価未登録の場合は売上の30%を推定利益として計算します。",
    relatedSection: "profit-ltv",
  },
  {
    id: "faq-10",
    question: "サポートを受けたい場合はどうすればいいですか？",
    answer: "管理画面のサイドバーから「サポート」をクリックしてサポートチケットを作成できます。カテゴリを選択し、件名と詳細を記入して送信してください。チケットの進行状況はリアルタイムで追跡できます。",
    relatedSection: "support",
  },
  {
    id: "faq-11",
    question: "注文以外のデータも自動同期できますか？",
    answer: "はい、注文のほかに商品・顧客・在庫・出荷の4種類のデータも自動同期できます。それぞれ重複排除機能（SKU・メール・追跡番号ベース）が備わっており、既存データとの整合性が自動で維持されます。対応プラットフォームはデータ種別ごとに異なります。",
    relatedSection: "data-sync",
  },
  {
    id: "faq-12",
    question: "商品データをCSVで一括登録できますか？",
    answer: "はい、商品CSVインポート機能で一括登録できます。楽天・Yahoo!・Amazon・Shopify・BASE・カラーミー・Qoo10・MakeShopの8種類のプリセットに対応しており、各プラットフォームのエクスポートファイルをそのまま読み込めます。汎用の自動検出モードも利用可能です。",
    relatedSection: "csv-import",
  },
  {
    id: "faq-13",
    question: "依存度分析とは何ですか？",
    answer: "依存度分析は、売上・利益が特定のプラットフォーム・商品・顧客に偏っていないかをHHI（ハーフィンダール・ハーシュマン指数）で数値化する機能です。過度な集中リスクを早期に発見し、事業の安定性を高めるために活用できます。",
    relatedSection: "dependency-analysis",
  },
  {
    id: "faq-14",
    question: "インサイト（異常検知）はどのような仕組みですか？",
    answer: "統計的手法（MAD: 中央絶対偏差、robust_zスコアリング）を用いて、需要の急変動・在庫切れリスク・売上異常を自動検出します。日次の在庫スナップショットデータが蓄積されるほど検出精度が向上します。",
    relatedSection: "insights",
  },
  {
    id: "faq-15",
    question: "外部システムと連携できますか？",
    answer: "はい、Webhook機能でESCMSのイベント（注文作成・ステータス変更など）を外部システムにリアルタイム通知できます。",
    relatedSection: "webhooks",
  },
  {
    id: "faq-16",
    question: "メンバーの権限はどのように管理できますか？",
    answer: "4段階のロール（管理者・マネージャー・スタッフ・閲覧者）でアクセス権限を管理できます。スタッフと閲覧者にはページ単位でアクセス権限を個別設定でき、必要な情報だけを共有できます。",
    relatedSection: "members",
  },
  {
    id: "faq-17",
    question: "送り状ソフトとの連携はどのように行いますか？",
    answer: "出荷管理の「送り状CSV」タブから、ヤマトB2・佐川e飛伝・日本郵便ゆうプリRの3社向けCSVをエクスポートできます。各キャリアソフトで送り状を発行後、結果CSV（追跡番号入り）をインポートすると、お客様管理番号をキーに追跡番号が自動登録されます。",
    relatedSection: "carrier-csv",
  },
  {
    id: "faq-18",
    question: "発注書の作成や仕入先の管理はできますか？",
    answer: "はい、「発注・仕入管理」で仕入先マスタの登録、発注書の作成・管理、入荷処理が行えます。発注ステータス（下書き→発注済→一部入荷→入荷完了）の管理や、商品ごとの入荷数量追跡にも対応しています。",
    relatedSection: "purchase-orders",
  },
  {
    id: "faq-19",
    question: "メールの自動配信はどう設定しますか？",
    answer: "「メール通知」ページの「SMTP設定」タブでSMTPサーバー情報を登録し、接続テストを行います。その後「テンプレート」タブでメールテンプレートを作成・有効化すると、注文確認・発送通知などのメールが自動送信されます。送信結果は「送信ログ」タブで確認できます。",
    relatedSection: "email-delivery",
  },
  {
    id: "faq-20",
    question: "外部倉庫（FBA・OpenLogi等）と連携するにはどうすればいいですか？",
    answer: "「倉庫連携」ページで倉庫を追加し、タイプ（FBA / OpenLogi / StockCrew）を選択してAPI認証情報（API Key / API Secret）を入力します。認証情報は暗号化されて安全に保存されます。登録後、注文画面から倉庫出荷を指示でき、ステータスや追跡番号が自動で管理されます。",
    relatedSection: "warehouses",
  },
  {
    id: "faq-21",
    question: "注文から出荷までを完全自動化できますか？",
    answer: "はい、自動化ルールの「倉庫出荷（warehouse_ship）」アクションを使うと、注文受付→倉庫への出荷指示→追跡番号の取得→注文ステータスの更新まで自動化できます。さらに「出荷完了（shipment_completed）」トリガーで出荷完了時のメール通知なども自動設定できます。",
    relatedSection: "warehouse-automation",
  },
  {
    id: "faq-22",
    question: "プラットフォーム間で自動的に価格を調整できますか？",
    answer: "Standardプラン以上で「価格自動ルール」機能が使えます。ソースプラットフォームの価格をもとに、固定額上乗せ・割合調整・最安値合わせ・利益率確保の4種類のルールで自動計算し、ターゲットプラットフォームの価格を調整できます。シミュレーション機能で事前に結果を確認できます。",
    relatedSection: "price-rules",
  },
  {
    id: "faq-23",
    question: "出品テンプレートとは何ですか？",
    answer: "HTMLベースのテンプレートで、{{商品名}}や{{価格}}などの変数を使って商品説明を効率的に作成できます。プラットフォーム別にテンプレートを用意し、プレビューで確認してからコピー＆ペーストで各ECサイトに出品できます。",
    relatedSection: "listing-templates",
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
                基本操作からEC連携、拡張機能まで、画面ごとに手順を説明しています。
                すべての機能を無料でご利用いただけます。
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
                        ESCMSを使い始めるための4つのステップです。順番に進めることで、すぐにEC受注の一元管理を開始できます。すべての機能は無料でご利用いただけます。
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
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t py-8 bg-muted/30">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm text-muted-foreground">ESCMS - EC受注一元管理システム</p>
          <p className="text-xs text-muted-foreground mt-1">すべての機能を無料でご利用いただけます</p>
        </div>
      </footer>
    </div>
  );
}
