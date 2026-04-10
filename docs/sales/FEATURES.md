# ESCMS 全機能一覧

> **設計思想**: 「EC統合は無料、経営判断は有料」
> データ接続・可視化・事実提示はすべて無料・無制限。経営判断・最適化ロジックは有料プラン。

---

## Part 1: フロントSaaS機能（日常業務レイヤー）

EC運営の日常業務を支える基盤機能。特記のない機能は **Free プラン** で無料・無制限に利用可能。【Standard+】表記はStandard以上のプランで利用可能。

---

### 1. 基本操作

| # | 機能名 | 説明 | ページ |
|---|--------|------|--------|
| 1 | ダッシュボード | 売上推移チャート、注文数推移、総受注数・未処理・出荷済みなどの統計情報をリアルタイムで表示 | `/` |
| 2 | 受注管理 | 全店舗の注文を一元表示。ステータス管理、フィルター・検索、注文詳細の確認 | `/orders` |
| 3 | 出荷管理・一括出荷登録 | 個別・一括で出荷登録。配送業者・追跡番号を登録すると各ECプラットフォームへ自動通知 | `/shipments` |
| 4 | 在庫管理・CSV取込 | 商品マスター管理、店舗別在庫追跡、在庫低下アラート。楽天・Yahoo!・Amazon・Shopify・BASE・カラーミー・Qoo10・MakeShopの8プリセット＋汎用自動検出対応のCSV取込 | `/products` |

### 2. EC連携・データ管理

| # | 機能名 | 説明 | ページ |
|---|--------|------|--------|
| 5 | マルチチャネル接続（16プラットフォーム） | Amazon JP/US、Shopify、WIX、楽天市場、Yahoo!ショッピング、BASE、カラーミーショップ、Qoo10、eBay、Etsy、MakeShop、au PAYマーケット、メルカリShops、STORES、futureshop に対応。店舗数・接続数の制限なし | `/connections` |
| 6 | マルチデータ同期（5種類） | 注文・商品（SKU重複排除）・顧客（メール重複排除）・在庫（SKUマッチング）・出荷（追跡番号重複排除）の5種類を15分間隔で自動同期 | `/connections` |
| 7 | SKUマッピング | 異なるプラットフォーム間のSKU紐付け管理。同一商品の横断的な把握を実現 | `/sku-mappings` |
| 8 | 同期ログ | 各店舗の同期実行履歴・エラーログの確認 | `/logs` |
| 9 | CSVエクスポート | 注文・商品・分析データなどのCSV出力。回数無制限 | 各ページ |

### 3. 顧客・販売管理

| # | 機能名 | 説明 | ページ |
|---|--------|------|--------|
| 10 | 顧客管理・名寄せ | メールアドレスベースの顧客名寄せ（同一顧客の統合）、購入履歴追跡、リピーター分析 | `/customers` |
| 11 | 顧客マージ | 重複顧客の手動統合。購入履歴を維持したまま顧客レコードを統合 | `/customers/merge` |
| 12 | 利益分析・LTV | クロスプラットフォームの利益分析、商品別利益ランキング、顧客LTV分析。原価・手数料・送料を考慮した利益率の自動計算 | `/analytics` |
| 13 | 高度な分析・レポート | プラットフォーム比較チャート、売上トレンド分析、売れ筋商品ランキング | `/analytics`, `/reports` |

### 4. 業務自動化

| # | 機能名 | 説明 | ページ |
|---|--------|------|--------|
| 14 | 送り状連携（3社対応） | ヤマトB2・佐川e飛伝・日本郵便ゆうプリRに対応。送り状CSVの出力・取込で追跡番号を一括登録。差出人設定管理 | `/shipments` |
| 15 | 発注・仕入管理 | 仕入先マスタ管理、発注書作成、ステータスワークフロー（下書き→発注済→一部入荷→入荷完了→キャンセル）、品目単位の入荷処理、在庫配分ルール | `/purchase-orders` |
| 16 | メール自動配信【Standard+】 | SMTP連携でメールを自動送信。注文確認・発送通知・フォローアップのテンプレート管理、接続テスト、送信ログの確認 | `/email-templates` |
| 17 | 倉庫連携（FBA・OpenLogi・StockCrew） | 外部倉庫サービスと連携し、出荷指示の送信・ステータス追跡・追跡番号の自動取得を実現。倉庫マスタCRUD、API認証情報はAES-256-GCM暗号化で安全に管理。テナント側ワンクリック接続、管理者側システムレベル設定の二層構造 | `/warehouses` |
| 17a | 出荷自動化パイプライン | 自動化ルールの `warehouse_ship` アクションと `shipment_completed` トリガーにより、注文受付→倉庫出荷指示→追跡番号取得→ステータス更新→ECプラットフォーム同期まで完全自動化。失敗時のリトライ機能搭載 | `/warehouses` |
| 17b | 出品テンプレート | HTMLベースのテンプレートで商品説明を効率作成。`{{変数}}`プレースホルダーで商品情報を自動展開し、プラットフォーム別にテンプレートを管理。プレビューレンダリング、コピー機能対応 | `/listing-templates` |

### 5. 監視・分析

| # | 機能名 | 説明 | ページ |
|---|--------|------|--------|
| 18 | アラートシステム【Standard+】 | 利益率低下・売上急減・欠品リスクをルールベースで自動検知。重要度（critical/warning/info）でフィルター。ステータス管理、手動検知トリガー | `/alerts` |
| 19 | 異常検知（INSIGHT）【Phase3: 100社達成で全員解放】 | MAD/robust_zスコアによる統計的異常検知。Free＝「異常を検知した」事実のみ表示。Standard以上＝原因・対策・詳細分析も表示。需要スパイク・欠品リスク・売上異常を自動検出。曜日パターン考慮、信頼度スコア付き。抑制・ステータス管理 | `/insights` |
| 20 | 依存度分析【Standard+】 | モール・SKU・顧客・利益のHHI集中度分析で、特定チャネルへの依存リスクを定量評価。履歴追跡 | `/dependency-analysis` |
| 21 | 在庫履歴・回転率 | 日次スナップショット蓄積、在庫回転率・消化率の自動算出、欠品検知と期間記録で在庫トレンドを可視化 | `/products` |
| 22 | 広告費管理【Standard+】 | プラットフォーム別の広告費を登録・管理し、利益分析に反映。広告投資対効果（ROAS）を表示 | `/ad-costs` |

### 5a. AI最適化（AIO）【Standard+/Pro】

ChatGPT・Gemini・Claudeなどの生成AIが商品を正確に認識・推薦できるよう、商品情報を構造化・補完する機能群。AI検索時代の新しい集客チャネル開拓を支援。

| # | 機能名 | プラン | 説明 | ページ |
|---|--------|--------|------|--------|
| AIO-1 | AIOダッシュボード | Standard以上 | 全商品のAIO健全度スコア平均・診断数・未処理FAQ数・改善提案数をサマリー表示。Free = 数値「—」表示＋アップグレード案内 | `/aio` |
| AIO-2 | 商品データ整備チェック | Standard以上 | 商品ごとに8項目（商品名・SKU・カテゴリ・説明文・FAQ・属性・価格在庫・配送）をチェック。チェックスコアと改善指摘をJSON形式で記録 | `/aio/audits` |
| AIO-3 | FAQ自動補完 | Standard以上 | 商品ページへの掲載FAQ候補を自動生成。Pro: GPT-4oによる質問・回答生成。Standard: テンプレートベース生成。承認・却下・編集ワークフロー付き | `/aio/faqs` |
| AIO-4 | AIOヘルススコア | Standard以上 | 診断結果を8指標の加重平均で100点満点スコア化。重み：属性充実度25%・FAQ20%・説明文20%・ブランド10%・比較情報10%・価格在庫7%・配送5%・レビュー3%。商品別スコア一覧・平均・最低スコア表示 | `/aio/health` |
| AIO-5 | 改善提案一覧 | Standard以上 | 診断と連動して自動生成される改善タスク。優先度（high/medium/low）・カテゴリ別に管理。ステータス管理（open/in_progress/resolved/dismissed）対応 | `/aio/suggestions` |
| AIO-6 | AI流入計測 | **Pro専用** | リファラールールを設定してAI経由の訪問・売上を計測。判定方法：完全一致・含む・正規表現。期間別（7/14/30/90日）集計チャート表示 | `/aio/traffic` |
| AIO-7 | 商品説明再構成 | **Pro専用** | ターゲットユーザー・利用シーン・比較ポイントを設定し、AIが最適な商品説明文を再構成。複数バリエーション管理。GPT-4o使用（OpenAI APIキー必要） | `/aio/rewrites` |
| AIO-8 | 競合比較分析 | **Pro専用** | 競合商品を登録し、自社商品との差別化ポイント・強み・弱みをAIが分析。比較結果のJSON保存・閲覧 | `/aio/competitors` |

**バックエンド**: `server/routes/aio-routes.ts`  
**DBテーブル（12本）**: `aio_product_audits`, `aio_faq_items`, `aio_description_rewrites`, `aio_health_scores`, `aio_improvement_suggestions`, `aio_referrer_rules`, `aio_traffic_events`, `aio_traffic_daily_summaries`, `aio_competitors`, `aio_competitor_comparisons`, `aio_settings`, `aio_batch_jobs`

---

### 6. システム管理・連携

| # | 機能名 | 説明 | ページ |
|---|--------|------|--------|
| 23 | メンバー管理（4段階ロール） | 管理者・マネージャー・スタッフ・閲覧者の4段階RBAC。スタッフ・閲覧者にはページ単位のアクセス権限設定 | `/members` |
| 24 | マルチテナント・組織管理 | 組織ごとにデータを完全分離。複数事業部門やクライアント企業を独立環境で管理 | `/settings` |
| 25 | 公開API・APIキー管理【一時停止中】 | バージョニングされたREST API（`/api/v1/*`）。コスト・需要の観点から一時停止中。コードは `server/api-v1.ts` に残存し、将来の有料プラン機能として再有効化予定 | - |
| 26 | Webhook通知【Standard+】 | HMAC-SHA256署名付きイベント配信。リトライ機能搭載。アラート・在庫変動等を外部システムにリアルタイム通知 | `/webhooks` |
| 27 | CommitRev連携 | パートナー紹介トラッキングシステムとの連携。HMAC-SHA256署名付きイベント送信（`/v1/events`、`/v1/track`）、組織ごとの設定管理（エンドポイントURL・テナントID・HMAC秘密鍵を暗号化保存）、接続テスト、送信ログ記録・確認UI | `/commitrev` |
| 28 | サポートチケット | アプリ内からサポートチケットを送信。カテゴリ選択、ステータス追跡、スレッド形式でのやり取り | `/support` |
| 29 | マニュアル・FAQ | 6カテゴリ50セクション超の包括的なユーザーマニュアル（システム管理者マニュアル含む）。クイックスタートガイドと29件のFAQ | `/manual` |
| 30 | セキュリティ・2FA | API認証情報はAES-256-GCM暗号化で保護。bcryptハッシュ化によるパスワード管理。TOTP二要素認証（Google Authenticator等対応・バックアップコード・30日デバイス記憶）。HTTPS/TLS通信 | - |

### 7. システム管理者機能（system_admin専用）

| # | 機能名 | 説明 | ページ |
|---|--------|------|--------|
| A1 | テナント管理 | テナント（組織）のCRUD、メンバー管理、ロール設定、プランタイプ変更 | `/admin` |
| A2 | 機能アンロック管理 | テナントごとのPhase 2機能（8機能）のトグル切替、手動アンロック/ロック、Phase 1初期化 | `/admin` |
| A3 | ユーザー管理 | 全ユーザーの横断管理。作成・編集・削除 | `/admin/users` |
| A4 | 申し込み管理 | 公開フォームからの利用申請の審査・面談設定・契約処理。契約時にテナント＆ユーザー自動作成 | `/admin/applications` |
| A5 | システム設定 | EC APIシステムレベル認証（Amazon/Shopify/BASE/eBay/Etsy/カラーミー）、Stripe/OpenAI APIキー、SMTP設定、倉庫API設定、ダウンロード管理 | `/admin/settings` |
| A6 | プラットフォーム接続診断 | 6プラットフォームのシステムレベルAPI設定完了率・コールバックURL・個別チェック結果を一覧表示 | `/admin/settings` |
| A7 | プラン設定管理 | Free/Standard/Proの機能フラグ・SKU上限等をUI上で動的設定 | `/plan-config` |
| A8 | テナントアップセル分析 | テナントヘルスダッシュボード。SKU使用率・注文成長率・アップセルスコアによる候補検出 | `/admin/tenant-analysis` |
| A9 | アップセルモニター | 自動オファーのパフォーマンス監視、A/Bテスト、オファー抑制設定、テンプレート編集 | `/admin/upsell-monitor` |
| A10 | 問い合わせ管理 | 公開フォームからの問い合わせ確認、サポートチケットへの変換 | `/admin/inquiries` |
| A11 | サポートチケット管理（管理者） | 全テナント横断のチケット管理、返信、ステータス更新、サポートメニュー設定 | `/admin/tickets` |
| A12 | 全体トリガー管理 | アクティブ組織数に基づく機能一斉解放の監視・手動実行。4段階トリガー（100/300/500/1,000社）の達成状況・告知送信状況を管理 | `/admin/global-triggers` |

### 8. Phase 3: 全体トリガー機能（全ユーザー向け・自動解放）

アクティブ組織数の達成を起点に、全ユーザーへ機能を一斉解放する仕組み。解放後はプランを問わず全ユーザーが利用可能になるが、**表示内容はプランで分岐する機能もある**（INSIGHTを参照）。

| # | 機能名 | 解放条件 | featureKey | 解放後のプラン分岐 |
|---|--------|----------|------------|--------------------|
| G1 | 異常検知（INSIGHT） | 100社達成 | `insights` | Free＝検知事実のみ表示 / Standard以上＝原因・対策・詳細も表示 |
| G2 | 在庫履歴・回転率 | 300社達成 | `inventory_history` | 全プランで表示 |
| G3 | 倉庫連携 | 500社達成 | `warehouses` | 全プランで表示 |
| G4 | 出品テンプレート | 1,000社達成 | `listing_templates` | 全プランで表示 |
| G5 | 発注・仕入管理 | 1,000社達成 | `purchase_orders` | 全プランで表示 |
| G6 | 顧客マージ | 1,000社達成 | `customer_merge` | 全プランで表示 |

> **注記**: 依存度分析（HHI集中度）はPhase3トリガーから除外。Standard以上のプラン機能として最初から提供。

---

## Part 2: 判断OS機能（経営判断レイヤー）

フロントSaaSが蓄積したデータを基に、経営判断・最適化を支援するエンジン群。
OS Engine は `server/os/` に分離配置され、フロントSaaSとは独立した依存関係を持つ。

---

### Standard プラン機能

データの「最適化ロジック」を追加。Freeの可視化に「どうすべきか」の提案レイヤーを付加。

| # | 機能名 | 説明 | ページ |
|---|--------|------|--------|
| S0 | 自動化ルール（ノーコード） | ルールを構築し注文処理を自動化。プラットフォーム・金額・ステータスなどの条件で自動実行 | `/automation-rules` |
| S1 | SKU横断最適化 | 複数プラットフォームにまたがるSKUの横断的な在庫配分最適化レコメンド | `/inventory-optimization` |
| S2 | 在庫最適化（ABC分析・発注点計算） | ABC分析による商品ランク分類、発注点（ROP）計算、在庫最適化レコメンド | `/inventory-optimization` |
| S3 | ROAS最適化分析 | 広告効果レポート、ROAS最適化提案。広告投資の費用対効果を深掘り分析 | `/ad-costs` |
| S4 | キャッシュフロー分析 | 在庫拘束日数、粗利キャッシュ推定、広告前払いインパクトを含むCF健全度評価 | `/decision-os` |
| S5 | 価格自動ルール | ソースプラットフォーム価格に基づく自動価格調整。固定額上乗せ（fixed_add）・割合（percentage）・最安値合わせ（match_lowest）・利益率確保（profit_margin）の4種類。最小/最大価格制限、シミュレーション、実行ログ | `/price-rules` |

### Pro プラン機能

#### EC判断OS（6つのコアエンジン）

経営判断を6つの独立したエンジンで構造化。すべてのエンジンはデータドリブンで、判断根拠を「説明可能」な形で提示。

| # | エンジン名 | 説明 | エンジンファイル |
|---|-----------|------|-----------------|
| P1 | 機会損失エンジン (Opportunity Loss) | 在庫保有コスト・不採算SKU損失・広告浪費・依存リスク損失を算出し、「見えない損失」を可視化 | `server/os/engines/opportunity-loss.ts` |
| P2 | キャッシュ健全度エンジン (Cash Health) | 在庫拘束日数・粗利キャッシュ推定・広告前払いインパクトから総合スコア（0-100）を算出 | `server/os/engines/cash-health.ts` |
| P3 | 撤退判断エンジン (Pullback Decision) | SKU別の撤退推奨判断。利益率・トレンド・在庫回転率・依存度を総合的に評価し、撤退/縮小/維持を提案。フィードバックボタン付き | `server/os/engines/pullback-decision.ts` |
| P4 | トレンド検知エンジン (Trend Detection) | 売上・利益・注文数の時系列トレンドを検知。上昇/下降/安定/急変を分類し、変化率・信頼度を算出 | `server/os/engines/trend-detection.ts` |
| P5 | 優先順位エンジン (Priority Ranking) | 全SKUを利益貢献度・成長性・リスクの3軸でスコアリングし、経営注力すべきSKUを優先順位付け | `server/os/engines/priority-ranking.ts` |
| P6 | 判断説明エンジン (Explainable AI) | 全エンジンの結果に対し、要因ごとの判断根拠をテンプレートベースの自然言語（日本語）で生成。「なぜそう判断したか」を因子分解して説明 | `server/os/engines/explanation-generator.ts` |

#### 判断シミュレーション

| # | 機能名 | 説明 | エンジンファイル |
|---|--------|------|-----------------|
| P7 | シミュレーション（Before/After予測） | SKU停止・広告停止・モール分散の3アクションについて、30日間のBefore/After予測を生成。機会損失・キャッシュ健全度・月間利益への影響を試算 | `server/os/engines/simulation.ts` |

#### 判断アクション管理

| # | 機能名 | 説明 | ページ |
|---|--------|------|--------|
| P8 | 判断アクション実行・効果測定 | 判断OSが提案したアクションの実行・効果測定・キャンセル管理。アクション実行履歴の追跡 | `/decision-os` |
| P9 | 判断ログ・イベント追跡 | 7種類のイベント（issue_viewed, action_viewed, action_clicked, feedback_good, feedback_bad, upgrade_clicked, pdf_generated）を記録し、判断プロセスの利用分析を支援 | `/decision-os` |

#### AI分析・レポート

| # | 機能名 | 説明 | ページ |
|---|--------|------|--------|
| P10 | AI分析（GPT-4o搭載） | OpenAI GPT-4o による売上トレンド分析・利益最適化提案・プラットフォーム戦略・商品推奨のAIレポート生成 | `/ai-analysis` |
| P11 | 会議用PDFレポート出力 | 経営判断OSの分析結果をA4レポートとしてPDF出力（html2canvas + jsPDF） | `/decision-os` |
| P12 | 月次自動レポート生成 | 月次の経営レポートを自動生成。売上・利益・トレンドのサマリーを定期出力 | `/reports` |

#### その他

| # | 機能名 | 説明 | ページ |
|---|--------|------|--------|
| P13 | Growth Alert（Free/Standard向けティーザー） | 非Proユーザーに推定改善ポテンシャルを表示し、Pro導入のROIを事前に可視化 | ダッシュボード |
| P14 | エンジン設定管理 | 各OS Engineのパラメータ（閾値・検知感度等）をUI上から調整可能 | `/engine-config` |

---

## アーキテクチャ補足

### OS Engine の分離設計

```
server/os/
├── engines/          ... 分析・計算ロジック（storage/db直接参照禁止・リポジトリ経由のみ）
│   ├── opportunity-loss.ts       ... 機会損失エンジン (Pro)
│   ├── cash-health.ts            ... キャッシュ健全度エンジン (Standard+)
│   ├── pullback-decision.ts      ... 撤退判断エンジン (Pro)
│   ├── trend-detection.ts        ... トレンド検知エンジン (Pro)
│   ├── priority-ranking.ts       ... 優先順位エンジン (Pro)
│   ├── explanation-generator.ts  ... 判断説明エンジン (Pro)
│   ├── simulation.ts             ... シミュレーションエンジン (Pro)
│   ├── ai-analysis.ts            ... AI分析エンジン (Pro)
│   ├── inventory-optimization.ts ... 在庫最適化エンジン (Standard+)
│   ├── decision-engine.ts        ... アラート検知エンジン (Standard+)
│   ├── insight-engine.ts         ... 統計的異常検知エンジン (Free)
│   ├── dependency-analysis.ts    ... 依存度分析エンジン (Standard+)
│   ├── inventory-history.ts      ... 在庫履歴エンジン (Free)
│   ├── engine-config.ts          ... エンジン設定管理
│   └── constants.ts              ... 共通定数
├── usecases/         ... OS Engine呼び出しのオーケストレーション（storage/db直接参照禁止）
├── jobs/             ... スケジュールタスク（storage/db直接参照禁止・リポジトリ経由のみ）
│   ├── profit-aggregation.ts     ... 日次利益集計バッチ
│   └── report-generation.ts      ... 月次レポート自動生成
└── repositories/     ... DBアクセス抽象化レイヤー（13リポジトリ実装）
    ├── types.ts                  ... リポジトリインターフェース定義
    ├── index.ts                  ... リポジトリ一括初期化・エクスポート
    └── impl/                     ... 実装（storage/dbへの唯一のアクセスポイント）
        ├── alert-repository.ts
        ├── analytics-query-repository.ts
        ├── decision-os-repository.ts
        ├── dependency-repository.ts
        ├── engine-config-repository.ts
        ├── insight-repository.ts
        ├── inventory-repository.ts
        ├── job-repository.ts
        ├── organization-repository.ts
        ├── product-repository.ts
        ├── profit-repository.ts
        ├── report-repository.ts
        └── system-setting-repository.ts
```

**依存ルール**: フロントSaaS → OS Engine（呼び出し可能）、OS Engine → フロントSaaS（呼び出し不可）

**分離の完全性**: `engines/`、`jobs/`、`usecases/` から `storage` や `db` への直接importは **ゼロ** であることを検証済み。すべてのデータアクセスは `repositories/` 経由で行われる。

### Free / Standard / Pro のティア設計

| レイヤー | Free | Standard | Pro |
|---------|------|----------|-----|
| データ接続 | 16プラットフォーム・無制限 | 同左 | 同左 |
| データ保存 | SKU数・履歴・CSV 無制限 | 同左 | 同左 |
| 可視化・事実提示 | ダッシュボード・分析・INSIGHT検知事実（Phase3解放後） | INSIGHT原因・対策・詳細も追加 | 同左 |
| 倉庫連携・出荷自動化 | FBA・OpenLogi・StockCrew連携、自動パイプライン | 同左 | 同左 |
| 出品テンプレート | HTMLテンプレート・変数展開・プレビュー | 同左 | 同左 |
| アラート・依存度分析 | - | アラートシステム・依存度分析（HHI） | 同左 |
| 自動化・メール | - | 自動処理ルール・価格自動ルール・メール自動配信 | 同左 |
| 最適化ロジック | - | SKU横断・在庫ABC・ROAS・CF分析 | 同左 |
| 経営判断エンジン | - | - | 6エンジン + シミュレーション |
| AI分析 | - | - | GPT-4o レポート |
| 自動レポート | - | - | 月次自動 + PDF出力 |
| AI最適化（AIO）| AIOダッシュボード閲覧（数値非表示） | 診断・FAQ・ヘルススコア・改善提案 | + AI流入計測・説明文再構成・競合比較 |

---

## API エンドポイント一覧

### フロントSaaS API

| メソッド | エンドポイント | 説明 |
|---------|---------------|------|
| GET/POST | `/api/orders` | 注文の取得・作成 |
| GET/POST | `/api/products` | 商品の取得・作成 |
| GET/POST | `/api/customers` | 顧客の取得・作成 |
| POST | `/api/customers/backfill` | 顧客データのバックフィル |
| GET/POST | `/api/shipments` | 出荷の取得・作成 |
| GET/POST | `/api/stores` | 店舗接続の管理 |
| POST | `/api/stores/:id/sync` | 手動同期トリガー |
| GET/POST | `/api/automation-rules` | 自動化ルールの管理 |
| GET/POST | `/api/sku-mappings` | SKUマッピングの管理 |
| GET | `/api/analytics/*` | 分析データの取得 |
| GET/POST | `/api/alerts` | アラートの管理 |
| GET/POST | `/api/insights` | 異常検知結果の管理 |
| GET | `/api/dependency-analysis` | 依存度分析の取得 |
| GET/POST | `/api/ad-costs` | 広告費の管理 |
| GET/POST | `/api/webhooks` | Webhook設定の管理 |
| GET/POST | `/api/api-keys` | APIキーの管理 |
| GET/POST | `/api/members` | メンバーの管理 |
| GET/POST | `/api/support/tickets` | サポートチケットの管理 |
| GET/POST | `/api/email-templates` | メールテンプレートの管理 |
| GET/POST/PUT | `/api/purchase-orders` | 発注・仕入管理 |
| GET/POST | `/api/carrier/*` | 送り状連携 |
| GET/POST/PUT/DELETE | `/api/warehouses` | 倉庫マスタの管理 |
| POST | `/api/warehouses/:warehouseId/ship/:orderId` | 倉庫出荷指示の送信 |
| GET | `/api/warehouse-shipments` | 倉庫出荷一覧の取得 |
| POST | `/api/warehouse-shipments/:id/retry` | 倉庫出荷のリトライ |
| GET/POST/PUT/DELETE | `/api/price-rules` | 価格自動ルールの管理 |
| POST | `/api/price-rules/:id/execute` | 価格ルールの手動実行 |
| POST | `/api/price-rules/simulate` | 価格ルールのシミュレーション |
| GET | `/api/price-rules/:id/logs` | 価格ルール実行ログの取得 |
| PATCH | `/api/price-rules/:id/toggle` | 価格ルールの有効/無効切替 |
| GET/POST/PUT/DELETE | `/api/listing-templates` | 出品テンプレートの管理 |
| POST | `/api/listing-templates/:id/preview` | テンプレートのプレビューレンダリング |
| GET/PUT/DELETE | `/api/commitrev/config` | CommitRev連携設定 |
| GET | `/api/commitrev/logs` | CommitRev送信ログ取得 |
| POST | `/api/commitrev/test` | CommitRev接続テスト |
| POST | `/api/commitrev/send-event` | CommitRevイベント送信 |
| POST | `/api/commitrev/track` | CommitRevトラッキング送信 |
| GET/PUT | `/api/admin/settings/warehouse-api` | 倉庫APIシステム設定（管理者） |
| GET | `/api/v1/*` | 公開API（APIキー認証）**【一時停止中】** |

### 判断OS API（`/api/os/v1/*`）

#### Free ティア（可視化・事実提示）

| メソッド | エンドポイント | 説明 |
|---------|---------------|------|
| GET | `/api/os/v1/insights` | 異常検知結果一覧（INSIGHT） |
| GET | `/api/os/v1/insights/stats` | 異常検知統計 |
| PATCH | `/api/os/v1/insights/:id/status` | 異常検知ステータス更新 |
| POST | `/api/os/v1/insights/:id/suppress` | 異常検知の抑制 |
| POST | `/api/os/v1/insights/run-detection` | 異常検知の手動実行 |
| POST | `/api/os/v1/insights/collect-data` | 異常検知用データ収集 |
| GET | `/api/os/v1/jobs` | OSジョブ一覧 |
| GET | `/api/os/v1/jobs/latest/:jobType` | 最新ジョブ取得 |
| GET | `/api/os/v1/jobs/:jobId` | ジョブ詳細取得 |

#### Standard+ ティア（監視・最適化エンジン）

| メソッド | エンドポイント | 説明 |
|---------|---------------|------|
| GET | `/api/os/v1/alerts` | アラート一覧取得 |
| GET | `/api/os/v1/alerts/stats` | アラート統計 |
| PATCH | `/api/os/v1/alerts/:id/status` | アラートステータス更新 |
| POST | `/api/os/v1/alerts/run-detection` | アラート検知の手動実行 |
| GET | `/api/os/v1/dependency-analysis` | 依存度分析の取得 |
| GET | `/api/os/v1/dependency-analysis/history` | 依存度分析の履歴 |
| POST | `/api/os/v1/dependency-analysis/calculate` | 依存度分析の計算実行 |
| GET/PUT | `/api/os/v1/engine-config` | エンジン設定の取得・更新（SysAdmin専用） |
| GET | `/api/os/v1/inventory-optimization` | 在庫最適化（ABC分析・発注点計算） |
| GET | `/api/os/v1/cash-health` | キャッシュ健全度の取得 |

#### Pro ティア（経営判断エンジン）

| メソッド | エンドポイント | 説明 |
|---------|---------------|------|
| GET | `/api/os/v1/opportunity-loss` | 機会損失の取得 |
| GET | `/api/os/v1/pullback-decisions` | 撤退判断の取得 |
| GET | `/api/os/v1/trend-detection` | トレンド検知の取得 |
| GET | `/api/os/v1/priority-ranking` | 優先順位の取得 |
| POST | `/api/os/v1/decision-os/run` | 判断OS一括実行 |
| GET | `/api/os/v1/decision-os/latest` | 判断OS最新結果取得 |
| GET | `/api/os/v1/decision-os/explanations` | 判断説明の取得 |
| POST | `/api/os/v1/decision-os/simulate` | シミュレーション実行 |
| POST | `/api/os/v1/decision-os/actions/:id/execute` | 判断アクション実行 |
| POST | `/api/os/v1/decision-os/actions/:id/measure` | 判断アクション効果測定 |
| POST | `/api/os/v1/decision-os/actions/:id/cancel` | 判断アクションキャンセル |
| GET | `/api/os/v1/decision-os/actions/history` | 判断アクション履歴 |
| POST | `/api/os/v1/decision-os/log-event` | 判断ログ記録 |
| GET | `/api/os/v1/decision-os/growth-alert` | Growth Alertティーザー（Free利用可） |
| POST | `/api/os/v1/ai-analysis` | AI分析実行 |

### AIO API（`/api/admin/aio/*`）

#### Standard+ ティア

| メソッド | エンドポイント | 説明 |
|---------|---------------|------|
| GET | `/api/admin/aio/dashboard` | AIOダッシュボード統計取得 |
| GET | `/api/admin/aio/products` | AIO対象商品一覧取得 |
| POST | `/api/admin/aio/products/:id/audit` | 商品診断実行 |
| GET | `/api/admin/aio/audits` | 診断履歴一覧取得 |
| GET | `/api/admin/aio/products/:id/faqs` | 商品FAQ一覧取得 |
| POST | `/api/admin/aio/products/:id/faqs/generate` | FAQ自動生成 |
| PUT | `/api/admin/aio/faqs/:id` | FAQ更新（編集・承認・却下） |
| DELETE | `/api/admin/aio/faqs/:id` | FAQ削除 |
| GET | `/api/admin/aio/health-scores` | AIOヘルススコア一覧取得 |
| POST | `/api/admin/aio/health-scores/calculate` | ヘルススコア再計算 |
| GET | `/api/admin/aio/improvement-suggestions` | 改善提案一覧取得 |
| PATCH | `/api/admin/aio/improvement-suggestions/:id/status` | 改善提案ステータス更新 |

#### Pro ティア

| メソッド | エンドポイント | 説明 |
|---------|---------------|------|
| GET | `/api/admin/aio/referrer-rules` | AI流入リファラールール一覧取得 |
| POST | `/api/admin/aio/referrer-rules` | リファラールール作成 |
| PUT | `/api/admin/aio/referrer-rules/:id` | リファラールール更新 |
| DELETE | `/api/admin/aio/referrer-rules/:id` | リファラールール削除 |
| GET | `/api/admin/aio/traffic-summary` | AI流入計測集計取得 |
| POST | `/api/admin/aio/traffic-events` | 流入イベント記録 |
| GET | `/api/admin/aio/description-rewrites` | 説明文再構成一覧取得 |
| POST | `/api/admin/aio/products/:id/description-rewrites/generate` | 説明文再構成生成（GPT-4o） |
| DELETE | `/api/admin/aio/description-rewrites/:id` | 説明文再構成削除 |
| GET | `/api/admin/aio/competitors` | 競合商品一覧取得 |
| POST | `/api/admin/aio/competitors` | 競合商品追加 |
| PUT | `/api/admin/aio/competitors/:id` | 競合商品更新 |
| DELETE | `/api/admin/aio/competitors/:id` | 競合商品削除 |
| POST | `/api/admin/aio/competitors/:id/compare` | 競合比較分析実行（GPT-4o） |
| GET | `/api/admin/aio/competitors/:id/comparisons` | 競合比較結果一覧取得 |
