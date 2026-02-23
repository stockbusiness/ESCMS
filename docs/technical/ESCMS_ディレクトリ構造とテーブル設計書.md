# ESCMS ディレクトリ構造・テーブル設計書

**作成日**: 2026年2月14日
**システム名**: ESCMS（EC受注一元管理システム）
**技術スタック**: React + TypeScript / Express.js / PostgreSQL / Drizzle ORM

---

## 目次

1. [ディレクトリ構造](#1-ディレクトリ構造)
2. [テーブル一覧](#2-テーブル一覧)
3. [テーブル詳細定義](#3-テーブル詳細定義)
4. [テーブル関連図（ER概要）](#4-テーブル関連図er概要)
5. [インデックス一覧](#5-インデックス一覧)

---

## 1. ディレクトリ構造

```
ESCMS/
│
├── client/                          # フロントエンド（React + TypeScript）
│   ├── public/
│   │   └── manifest.json               # PWAマニフェスト
│   ├── src/
│   │   ├── App.tsx                      # アプリケーションルート（ルーティング定義）
│   │   │
│   │   ├── components/                  # UIコンポーネント
│   │   │   ├── app-sidebar.tsx              # サイドバーナビゲーション
│   │   │   ├── bulk-shipment-dialog.tsx     # 一括出荷ダイアログ
│   │   │   ├── confirm-dialog.tsx           # 確認ダイアログ
│   │   │   ├── connection-wizard.tsx        # EC接続ウィザード
│   │   │   ├── csv-import-dialog.tsx        # CSVインポートダイアログ
│   │   │   ├── manual-help-button.tsx       # ヘルプボタン
│   │   │   ├── shipment-dialog.tsx          # 出荷ダイアログ
│   │   │   ├── status-badge.tsx             # ステータスバッジ
│   │   │   ├── store-selector.tsx           # 店舗セレクター
│   │   │   ├── store-settings-dialog.tsx    # 店舗設定ダイアログ
│   │   │   ├── theme-toggle.tsx             # ダークモード切替
│   │   │   ├── upsell-dialog.tsx            # アップセルダイアログ
│   │   │   │
│   │   │   └── ui/                      # shadcn/ui コンポーネント群
│   │   │       ├── accordion.tsx
│   │   │       ├── alert-dialog.tsx
│   │   │       ├── alert.tsx
│   │   │       ├── aspect-ratio.tsx
│   │   │       ├── avatar.tsx
│   │   │       ├── badge.tsx
│   │   │       ├── breadcrumb.tsx
│   │   │       ├── button.tsx
│   │   │       ├── calendar.tsx
│   │   │       ├── card.tsx
│   │   │       ├── carousel.tsx
│   │   │       ├── chart.tsx
│   │   │       ├── checkbox.tsx
│   │   │       ├── collapsible.tsx
│   │   │       ├── command.tsx
│   │   │       ├── context-menu.tsx
│   │   │       ├── dialog.tsx
│   │   │       ├── drawer.tsx
│   │   │       ├── dropdown-menu.tsx
│   │   │       ├── form.tsx
│   │   │       ├── hover-card.tsx
│   │   │       ├── input-otp.tsx
│   │   │       ├── input.tsx
│   │   │       ├── label.tsx
│   │   │       ├── menubar.tsx
│   │   │       ├── navigation-menu.tsx
│   │   │       ├── pagination.tsx
│   │   │       ├── popover.tsx
│   │   │       ├── progress.tsx
│   │   │       ├── radio-group.tsx
│   │   │       ├── resizable.tsx
│   │   │       ├── scroll-area.tsx
│   │   │       ├── select.tsx
│   │   │       ├── separator.tsx
│   │   │       ├── sheet.tsx
│   │   │       ├── sidebar.tsx
│   │   │       ├── skeleton.tsx
│   │   │       ├── slider.tsx
│   │   │       ├── switch.tsx
│   │   │       ├── table.tsx
│   │   │       ├── tabs.tsx
│   │   │       ├── textarea.tsx
│   │   │       ├── toast.tsx
│   │   │       ├── toaster.tsx
│   │   │       ├── toggle-group.tsx
│   │   │       ├── toggle.tsx
│   │   │       └── tooltip.tsx
│   │   │
│   │   ├── hooks/                   # カスタムフック
│   │   │   ├── use-auth.ts              # 認証状態管理
│   │   │   ├── use-mobile.tsx           # モバイル判定
│   │   │   ├── use-plan.ts             # プラン制限管理
│   │   │   └── use-toast.ts            # トースト通知
│   │   │
│   │   ├── lib/                     # ユーティリティ
│   │   │   ├── queryClient.ts           # TanStack Query 設定
│   │   │   └── utils.ts                # 共通ユーティリティ
│   │   │
│   │   ├── pages/                   # ページコンポーネント
│   │   │   ├── alerts.tsx               # アラート管理（Decision Engine v1）
│   │   │   ├── analytics.tsx            # 売上・利益分析
│   │   │   ├── api-keys.tsx             # 公開API キー管理
│   │   │   ├── auth-page.tsx            # ログイン/登録
│   │   │   ├── automation.tsx           # 自動化ルール
│   │   │   ├── customers.tsx            # 顧客管理
│   │   │   ├── dashboard.tsx            # ダッシュボード
│   │   │   ├── dependency-analysis.tsx  # 依存度分析
│   │   │   ├── engine-config.tsx        # エンジン設定
│   │   │   ├── home.tsx                 # ランディングページ
│   │   │   ├── insights.tsx             # インサイト（Decision Engine v2）
│   │   │   ├── inventory.tsx            # 在庫管理
│   │   │   ├── members.tsx              # メンバー管理
│   │   │   ├── not-found.tsx            # 404ページ
│   │   │   ├── order-detail.tsx         # 注文詳細
│   │   │   ├── orders.tsx               # 注文一覧
│   │   │   ├── organization.tsx         # 組織設定
│   │   │   ├── plan.tsx                 # プラン管理
│   │   │   ├── plugins.tsx              # プラグイン管理
│   │   │   ├── products.tsx             # 商品管理
│   │   │   ├── settings.tsx             # システム設定
│   │   │   ├── shipments.tsx            # 出荷管理
│   │   │   ├── stores.tsx               # 店舗管理
│   │   │   ├── support.tsx              # サポート
│   │   │   ├── sync.tsx                 # 同期管理
│   │   │   └── webhooks.tsx             # Webhook管理
│   │   │
│   │   ├── index.css                # グローバルCSS（Tailwind + カスタム変数）
│   │   └── main.tsx                 # エントリーポイント
│   │
│   └── index.html                   # HTMLテンプレート
│
├── server/                          # バックエンド（Express.js + TypeScript）
│   ├── index.ts                     # サーバー起動エントリー
│   ├── routes.ts                    # APIエントリポイント（42行、認証 + registerSplitRoutes）
│   ├── storage.ts                   # データアクセス層（ストレージインターフェース + 実装）
│   ├── middleware.ts                # 認証・組織ミドルウェア
│   ├── auth.ts                      # 認証設定
│   ├── db.ts                        # データベース接続
│   ├── encryption.ts                # 暗号化ユーティリティ
│   ├── seed.ts                      # 初期データ投入
│   ├── api-v1.ts                    # 公開REST API v1（/api/v1/*）※一時停止中
│   ├── static.ts                    # 静的ファイル配信
│   ├── vite.ts                      # Vite開発サーバー統合
│   │
│   ├── routes/                      # ルートハンドラ（10ファイル）
│   │   ├── index.ts                     # ルート登録（registerSplitRoutes）
│   │   ├── store-routes.ts              # ダッシュボード・店舗管理
│   │   ├── order-routes.ts              # 受注・出荷・同期ログ
│   │   ├── customer-routes.ts           # 顧客管理・名寄せ
│   │   ├── analytics-routes.ts          # 分析（/api/analytics）
│   │   ├── product-routes.ts            # 商品・在庫・SKUマッピング
│   │   ├── automation-routes.ts         # 自動化ルール・メールテンプレート
│   │   ├── platform-routes.ts           # インポート/エクスポート・Stripe・プラン
│   │   ├── os-routes.ts                 # OS Engine API（/api/os/v1/*）
│   │   ├── admin-routes.ts              # システム管理（/api/admin）
│   │   └── support-routes.ts            # サポート（/api/support）
│   │
│   ├── os/                          # OS Engine（分析・検知・集計）
│   │   ├── engines/                     # 分析・検知エンジン
│   │   │   ├── decision-engine.ts           # 決定エンジン v1
│   │   │   ├── insight-engine.ts            # INSIGHTエンジン v2.2（MAD/robust_z）
│   │   │   ├── dependency-analysis.ts       # 依存度分析（HHI・集中度）
│   │   │   ├── engine-config.ts             # エンジンパラメータ管理
│   │   │   └── inventory-history.ts         # 在庫スナップショット・回転率
│   │   ├── usecases/                    # OSビジネスロジック
│   │   │   ├── run-decision-engine.ts       # 決定エンジン実行
│   │   │   ├── run-insight-engine.ts        # インサイト実行
│   │   │   ├── calculate-dependency.ts      # 依存度計算
│   │   │   └── get-profit-analysis.ts       # 利益分析（差分戦略）
│   │   ├── jobs/                        # バッチジョブ
│   │   │   └── profit-aggregation.ts        # 日次/月次利益集計
│   │   └── logger.ts                    # 構造化ロガー（[os-engine]/[front-saas]）
│   │
│   ├── usecases/                    # Front SaaS ビジネスロジック
│   │   ├── store-usecases.ts            # 店舗CRUD・接続テスト・同期
│   │   ├── order-usecases.ts            # 一括ステータス更新・出荷登録
│   │   ├── import-export-usecases.ts    # CSV入出力
│   │   └── helpers/                     # 共有ヘルパー
│   │       ├── credential-helpers.ts        # 暗号化・復号化
│   │       ├── ownership-guards.ts          # 所有権検証（型付きエラー）
│   │       ├── connection-dispatch.ts       # 16プラットフォーム接続テスト
│   │       └── error-handler.ts             # UseCase→HTTPエラー変換
│   │
│   ├── services/                    # 外部API・サービス層
│   │   ├── automation-engine.ts         # 自動化ルールエンジン
│   │   ├── sync-service.ts              # EC同期サービス
│   │   ├── scheduler.ts                 # 同期オーケストレーター
│   │   ├── shipment-service.ts          # 出荷管理サービス
│   │   ├── webhook-service.ts           # Webhook配信サービス
│   │   ├── stripe-service.ts            # Stripe決済サービス
│   │   │
│   │   └── （EC API連携 16ファイル）
│   │       ├── amazon-sp-api.ts         # Amazon SP-API（JP/US）
│   │       ├── shopify-api.ts           # Shopify Admin API
│   │       ├── shopify-oauth.ts         # Shopify OAuth
│   │       ├── wix-api.ts              # WIX eCommerce API
│   │       ├── wix-oauth.ts            # WIX OAuth
│   │       ├── rakuten-api.ts           # 楽天市場 RMS API
│   │       ├── yahoo-shopping-api.ts    # Yahoo!ショッピング API
│   │       ├── base-api.ts             # BASE API
│   │       ├── colorme-api.ts           # カラーミーショップ API
│   │       ├── qoo10-api.ts            # Qoo10 API
│   │       ├── ebay-api.ts             # eBay REST API
│   │       ├── etsy-api.ts             # Etsy Open API
│   │       ├── makeshop-api.ts          # MakeShop API
│   │       ├── aupay-api.ts            # au PAY マーケット API
│   │       ├── mercari-api.ts           # メルカリShops API
│   │       ├── stores-api.ts            # STORES API
│   │       └── futureshop-api.ts        # futureshop API
│   │
│   └── replit_integrations/         # Replit統合
│       └── auth/
│           ├── index.ts
│           ├── replitAuth.ts
│           ├── routes.ts
│           └── storage.ts
│
├── shared/                          # フロント・バックエンド共有
│   ├── schema.ts                    # DBスキーマ定義（Drizzle ORM）
│   └── models/
│       └── auth.ts                  # 認証モデル型定義
│
├── docs/                            # ドキュメント
│   ├── README.md                        # ドキュメントナビゲーション目次
│   ├── sales/                           # 営業・機能資料
│   │   ├── ESCMS_ECデータ統合基盤_営業資料.md
│   │   ├── ESCMS_ECデータ統合基盤_機能資料.md
│   │   └── FEATURES.md                  # 全機能一覧
│   ├── technical/                       # 技術ドキュメント
│   │   ├── ESCMS_技術ドキュメント.md
│   │   ├── ESCMS_現状システム把握_回答書.md
│   │   ├── ESCMS_ディレクトリ構造とテーブル設計書.md
│   │   └── design_guidelines.md
│   ├── os-engine/                       # OS Engine設計資料
│   │   ├── ESCMS_OS分離設計_現状分析と改善計画.md
│   │   ├── ESCMS_OS分離_開発者議事録.md
│   │   ├── OS_責務境界定義.md
│   │   ├── DecisionOS_Phase1_実行固定ルール.md
│   │   ├── DecisionOS_段階的分離戦略.md
│   │   ├── 判断エンジン_ロジック設計書.md
│   │   └── os-consulting-manual.md
│   ├── api-setup/                       # ECプラットフォームAPI設定ガイド
│   │   ├── amazon-sp-api-setup.md
│   │   ├── shopify-api-setup.md
│   │   └── wix-api-setup.md
│   └── partner/                         # パートナー連携
│       ├── commitrev-api-guide.md
│       └── commitrev-setup-guide.md
│
├── script/
│   └── build.ts                     # ビルドスクリプト
│
├── drizzle.config.ts                # Drizzle ORM 設定
├── tailwind.config.ts               # Tailwind CSS 設定
├── tsconfig.json                    # TypeScript 設定
├── vite.config.ts                   # Vite 設定
├── package.json                     # パッケージ定義
└── replit.md                        # プロジェクト概要・開発ガイド
```

### 1.1 ディレクトリ概要

| ディレクトリ | 役割 | ファイル数 |
|---|---|---|
| `client/src/pages/` | ページコンポーネント（画面単位） | 25ファイル |
| `client/src/components/` | 共通コンポーネント | 12ファイル |
| `client/src/components/ui/` | shadcn/ui 基盤コンポーネント | 39ファイル |
| `client/src/hooks/` | カスタムフック | 4ファイル |
| `server/routes/` | ルートハンドラ（ドメイン別） | 11ファイル |
| `server/os/` | OS Engine（分析・検知・集計） | 11ファイル |
| `server/usecases/` | Front SaaS ビジネスロジック | 3 + 4ヘルパー |
| `server/services/` | 外部API連携・同期・自動化 | 22ファイル |
| `shared/` | フロント・バックエンド共有型定義 | 2ファイル |
| `docs/` | ドキュメント（5サブディレクトリ） | 20ファイル |

---

### 1.2 移行履歴と現状構成

Phase 1〜4 を経て、OS Engine とFront SaaS の論理分離が完了。

#### 移行履歴

| フェーズ | 完了時期 | 対象 | 成果 |
|---|---|---|---|
| Phase 1 | 2026年2月 | 基盤整備 | `os_profit_summaries`導入、`middleware.ts`共通化、UseCase層新設、利益差分戦略 |
| Phase 2 | 2026年2月 | ルート分割 | `routes.ts`（3,071行→42行）を10ファイルに分割、`routes/index.ts`でマウント管理 |
| Phase 3 | 2026年2月 | サービス層リファクタ | ビジネスロジックをルートからUseCaseに抽出、共有ヘルパー4種新設 |
| Phase 4 | 2026年2月 | OS Engine分離 | `server/os/`新設（engines/usecases/jobs）、APIバージョニング（/api/os/v1）、ロガー、ジョブ分離 |

#### 将来の移行候補

| フェーズ | 対象 | 方針 |
|---|---|---|
| Phase 5（将来） | sync-service | `server/os/sync/` に移動、同期ロジックをOS Engine側に集約 |
| Phase 6（将来） | ジョブ独立化 | scheduler.ts解体、BullMQ等のジョブキュー基盤導入、独立ワーカー化 |

---

## 2. テーブル一覧

全38テーブル（現存）＋ 4テーブル（OS基盤・計画中）。機能区分ごとに分類。

### 2.1 分類別テーブル一覧

#### マルチテナント・認証（4テーブル）

| テーブル名 | 用途 |
|---|---|
| `users` | ユーザーアカウント |
| `organizations` | 組織（テナント） |
| `organization_members` | 組織メンバーシップ（ロール管理） |
| `sessions` | セッション管理 |

#### EC店舗・接続（4テーブル）

| テーブル名 | 用途 |
|---|---|
| `stores` | EC店舗 |
| `connections` | EC接続情報（トークン等） |
| `sync_logs` | 同期ログ |
| `plugins` | プラグイン定義 |

#### 注文・顧客・出荷（7テーブル）

| テーブル名 | 用途 |
|---|---|
| `orders` | 注文 |
| `order_items` | 注文明細 |
| `customers` | 顧客マスタ |
| `customer_identifiers` | 顧客識別子（クロスプラットフォーム） |
| `shipments` | 出荷 |
| `sku_mappings` | SKUマッピング |
| `change_history` | 変更履歴 |

#### 商品・在庫（3テーブル）

| テーブル名 | 用途 |
|---|---|
| `products` | 商品マスタ |
| `inventory` | 在庫（現在値） |
| `product_performance` | 商品パフォーマンス |

#### 分析エンジン（OS系）（10テーブル現存 ＋ 4テーブル計画中）

| テーブル名 | 用途 | 状態 |
|---|---|---|
| `daily_summaries` | 日次売上集計 | 現存 |
| `alerts` | Decision Engine v1 アラート | 現存 |
| `insights` | Decision Engine v2 インサイト | 現存 |
| `dependency_metrics` | 依存度分析結果 | 現存 |
| `inventory_snapshots` | 在庫スナップショット | 現存 |
| `inventory_stockouts` | 欠品検知 | 現存 |
| `daily_inventory_data` | 日次在庫データ | 現存 |
| `mad_cache` | MAD計算キャッシュ | 現存 |
| `engine_config` | エンジン設定パラメータ | 現存 |
| `automation_rules` | 自動化ルール | 現存 |
| `os_profit_summaries` | 利益事前集計（日次/月次） | 現存（Phase 1実装済） |
| `os_score_runs` | OS系エンジン実行履歴 | **将来計画** |
| `os_benchmarks` | 業界ベンチマーク基準値 | **将来計画** |
| `os_opportunity_events` | 改善余地イベント（汎用） | **将来計画** |

#### 課金・プラン（5テーブル）

| テーブル名 | 用途 |
|---|---|
| `subscriptions` | サブスクリプション |
| `organization_plugins` | 組織別プラグイン有効化 |
| `usage_counters` | 利用量カウンター |
| `billing_events` | 課金イベント |
| `password_reset_tokens` | パスワードリセットトークン |

#### 公開API（2テーブル）※一時停止中

| テーブル名 | 用途 |
|---|---|
| `api_keys` | APIキー（※公開API一時停止中だがテーブルは残存） |
| `api_key_usage` | APIキー利用ログ |

#### Webhook（2テーブル）

| テーブル名 | 用途 |
|---|---|
| `webhook_subscriptions` | Webhookサブスクリプション |
| `webhook_deliveries` | Webhook配信ログ |

#### サポート（5テーブル）

| テーブル名 | 用途 |
|---|---|
| `support_tickets` | サポートチケット |
| `ticket_replies` | チケット返信 |
| `ticket_credits` | チケットクレジット |
| `support_menus` | サポートメニュー |
| `support_purchases` | サポート購入 |

#### システム（2テーブル）

| テーブル名 | 用途 |
|---|---|
| `system_settings` | システム設定（KVS） |
| `inquiries` | 問い合わせ |
| `email_templates` | メールテンプレート |

---

## 3. テーブル詳細定義

### 3.1 users（ユーザー）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| email | text | NO | - | メールアドレス（UNIQUE） |
| password | text | YES | - | パスワードハッシュ |
| display_name | text | YES | - | 表示名 |
| role | text | NO | 'user' | システムロール |
| is_active | boolean | NO | true | アクティブ状態 |
| created_at | timestamp | NO | now() | 作成日時 |

**制約**: `users_email_unique` (UNIQUE on email)

---

### 3.2 organizations（組織）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| name | text | NO | - | 組織名 |
| plan | text | NO | 'free' | プラン（free/standard/pro） |
| owner_id | varchar | NO | - | オーナーユーザーID |
| created_at | timestamp | NO | now() | 作成日時 |

---

### 3.3 organization_members（組織メンバー）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| user_id | varchar | NO | - | ユーザーID |
| organization_id | varchar | NO | - | 組織ID → organizations.id |
| role | text | NO | 'member' | ロール（admin/staff/member） |
| created_at | timestamp | NO | now() | 作成日時 |
| allowed_pages | jsonb | YES | - | Staff用ページ別権限 |

**FK**: organization_id → organizations.id

---

### 3.4 stores（EC店舗）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| organization_id | varchar | NO | - | 組織ID → organizations.id |
| name | text | NO | - | 店舗名 |
| platform | text | NO | - | プラットフォーム |
| is_active | boolean | NO | true | アクティブ状態 |
| settings | jsonb | YES | - | 店舗固有設定 |
| created_at | timestamp | NO | now() | 作成日時 |

**FK**: organization_id → organizations.id

---

### 3.5 connections（EC接続情報）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| store_id | varchar | NO | - | 店舗ID → stores.id |
| access_token | text | YES | - | アクセストークン（暗号化） |
| refresh_token | text | YES | - | リフレッシュトークン（暗号化） |
| token_expires_at | timestamp | YES | - | トークン有効期限 |
| webhook_secret | text | YES | - | Webhookシークレット |
| additional_data | jsonb | YES | - | 追加接続データ |
| last_sync_at | timestamp | YES | - | 最終同期日時 |
| created_at | timestamp | NO | now() | 作成日時 |
| updated_at | timestamp | NO | now() | 更新日時 |

**FK**: store_id → stores.id

---

### 3.6 orders（注文）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| store_id | varchar | NO | - | 店舗ID → stores.id |
| external_order_id | text | NO | - | 外部注文ID |
| platform | text | NO | - | プラットフォーム |
| status | text | NO | 'pending' | ステータス |
| customer_name | text | NO | - | 顧客名 |
| customer_email | text | YES | - | 顧客メール |
| customer_phone | text | YES | - | 顧客電話番号 |
| shipping_address | text | YES | - | 配送先住所 |
| shipping_postal_code | text | YES | - | 配送先郵便番号 |
| shipping_city | text | YES | - | 配送先都市 |
| shipping_country | text | YES | - | 配送先国 |
| total_amount | numeric | NO | - | 合計金額 |
| currency | text | NO | 'JPY' | 通貨 |
| order_date | timestamp | NO | - | 注文日 |
| created_at | timestamp | NO | now() | 作成日時 |
| updated_at | timestamp | NO | now() | 更新日時 |
| customer_id | varchar | YES | - | 顧客ID → customers.id |
| platform_fee | numeric | YES | - | プラットフォーム手数料 |
| shipping_cost | numeric | YES | - | 配送料 |
| cost_total | numeric | YES | - | 原価合計 |
| profit | numeric | YES | - | 利益 |

**FK**: store_id → stores.id, customer_id → customers.id

---

### 3.7 order_items（注文明細）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| order_id | varchar | NO | - | 注文ID → orders.id |
| product_name | text | NO | - | 商品名 |
| sku | text | YES | - | SKUコード |
| quantity | integer | NO | - | 数量 |
| unit_price | numeric | NO | - | 単価 |
| total_price | numeric | NO | - | 合計金額 |

**FK**: order_id → orders.id

---

### 3.8 customers（顧客）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| organization_id | varchar | YES | - | 組織ID → organizations.id |
| canonical_name | text | NO | - | 正規化名 |
| email | text | YES | - | メールアドレス |
| phone | text | YES | - | 電話番号 |
| address | text | YES | - | 住所 |
| postal_code | text | YES | - | 郵便番号 |
| city | text | YES | - | 都市 |
| country | text | YES | - | 国 |
| note | text | YES | - | 備考 |
| merged_into_id | varchar | YES | - | 統合先顧客ID |
| total_orders | integer | NO | 0 | 累計注文数 |
| total_spent | numeric | NO | 0 | 累計購入額 |
| total_profit | numeric | YES | 0 | 累計利益 |
| avg_order_value | numeric | YES | 0 | 平均注文単価 |
| first_order_date | timestamp | YES | - | 初回注文日 |
| last_order_date | timestamp | YES | - | 最終注文日 |
| ltv | numeric | YES | 0 | 顧客LTV |
| lifetime_days | integer | YES | 0 | 顧客期間（日） |
| created_at | timestamp | NO | now() | 作成日時 |
| updated_at | timestamp | NO | now() | 更新日時 |

**FK**: organization_id → organizations.id

---

### 3.9 products（商品）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| organization_id | varchar | YES | - | 組織ID → organizations.id |
| name | text | NO | - | 商品名 |
| sku | text | YES | - | SKUコード |
| barcode | text | YES | - | バーコード |
| category | text | YES | - | カテゴリ |
| description | text | YES | - | 説明 |
| cost_price | numeric | YES | - | 原価 |
| selling_price | numeric | YES | - | 販売価格 |
| weight | numeric | YES | - | 重量 |
| is_active | boolean | NO | true | アクティブ |
| image_url | text | YES | - | 画像URL |
| created_at | timestamp | NO | now() | 作成日時 |
| updated_at | timestamp | NO | now() | 更新日時 |

**FK**: organization_id → organizations.id

---

### 3.10 inventory（在庫）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| product_id | varchar | NO | - | 商品ID → products.id |
| store_id | varchar | YES | - | 店舗ID → stores.id |
| quantity | integer | NO | 0 | 在庫数量 |
| reserved_quantity | integer | NO | 0 | 引当数量 |
| low_stock_threshold | integer | YES | 5 | 低在庫閾値 |
| last_updated_at | timestamp | NO | now() | 最終更新日時 |

**FK**: product_id → products.id, store_id → stores.id

---

### 3.11 shipments（出荷）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| order_id | varchar | NO | - | 注文ID → orders.id |
| tracking_number | text | YES | - | 追跡番号 |
| carrier | text | YES | - | 配送業者 |
| status | text | NO | 'pending' | ステータス |
| shipped_at | timestamp | YES | - | 出荷日時 |
| delivered_at | timestamp | YES | - | 配達日時 |
| created_at | timestamp | NO | now() | 作成日時 |

**FK**: order_id → orders.id

---

### 3.12 daily_summaries（日次売上集計）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| organization_id | varchar | NO | - | 組織ID → organizations.id |
| date | timestamp | NO | - | 対象日 |
| platform | text | YES | - | プラットフォーム |
| total_orders | integer | NO | 0 | 注文件数 |
| total_revenue | numeric | NO | 0 | 売上合計 |
| total_profit | numeric | YES | 0 | 利益合計 |
| total_cost | numeric | YES | 0 | 原価合計 |
| total_platform_fees | numeric | YES | 0 | 手数料合計 |
| total_shipping_cost | numeric | YES | 0 | 配送料合計 |
| avg_order_value | numeric | YES | 0 | 平均注文単価 |
| new_customers | integer | YES | 0 | 新規顧客数 |
| returning_customers | integer | YES | 0 | リピート顧客数 |
| cancelled_orders | integer | YES | 0 | キャンセル件数 |
| created_at | timestamp | NO | now() | 作成日時 |

**FK**: organization_id → organizations.id

---

### 3.13 alerts（Decision Engine v1 アラート）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| organization_id | varchar | NO | - | 組織ID → organizations.id |
| type | text | NO | - | アラート種別 |
| severity | text | NO | 'warning' | 深刻度（info/warning/critical） |
| status | text | NO | 'active' | ステータス（active/acknowledged/resolved） |
| title | text | NO | - | タイトル |
| description | text | YES | - | 説明文 |
| metrics | jsonb | YES | - | 関連メトリクス |
| entity_type | text | YES | - | エンティティ種別 |
| entity_id | varchar | YES | - | エンティティID |
| platform | text | YES | - | 対象プラットフォーム |
| priority_score | integer | NO | 50 | 優先度スコア |
| acknowledged_at | timestamp | YES | - | 確認日時 |
| acknowledged_by | varchar | YES | - | 確認者 |
| resolved_at | timestamp | YES | - | 解決日時 |
| resolved_by | varchar | YES | - | 解決者 |
| created_at | timestamp | NO | now() | 作成日時 |

**FK**: organization_id → organizations.id

---

### 3.14 insights（Decision Engine v2 インサイト）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| organization_id | varchar | NO | - | 組織ID → organizations.id |
| product_id | varchar | YES | - | 商品ID → products.id |
| store_id | varchar | YES | - | 店舗ID → stores.id |
| rule_type | text | NO | - | ルール種別 |
| severity | text | NO | 'warning' | 深刻度 |
| status | text | NO | 'active' | ステータス |
| title | text | NO | - | タイトル |
| description | text | YES | - | 説明文 |
| confidence | integer | NO | 100 | 信頼度スコア |
| robust_z | numeric | YES | - | robust_zスコア |
| baseline_avg | numeric | YES | - | ベースライン平均 |
| current_value | numeric | YES | - | 現在値 |
| evidence | jsonb | YES | - | エビデンスデータ |
| metrics | jsonb | YES | - | メトリクス |
| acknowledged_at | timestamp | YES | - | 確認日時 |
| acknowledged_by | varchar | YES | - | 確認者 |
| resolved_at | timestamp | YES | - | 解決日時 |
| resolved_by | varchar | YES | - | 解決者 |
| suppressed_until | timestamp | YES | - | 抑制期限 |
| created_at | timestamp | NO | now() | 作成日時 |

**FK**: organization_id → organizations.id, product_id → products.id, store_id → stores.id

---

### 3.15 dependency_metrics（依存度分析）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| organization_id | varchar | NO | - | 組織ID → organizations.id |
| period_start | timestamp | NO | - | 分析期間開始 |
| period_end | timestamp | NO | - | 分析期間終了 |
| mall_dependency_ratio | numeric | YES | - | モール依存度（%） |
| top_mall_platform | text | YES | - | 最大依存モール |
| sku_concentration_ratio | numeric | YES | - | SKU集中度（%） |
| customer_dependency_ratio | numeric | YES | - | 顧客依存度（%） |
| profit_concentration_index | numeric | YES | - | 利益集中度指数 |
| top_profit_platform | text | YES | - | 最大利益モール |
| hhi | numeric | YES | - | HHI（ハーフィンダール指数） |
| details | jsonb | YES | - | 詳細データ |
| created_at | timestamp | NO | now() | 作成日時 |

**FK**: organization_id → organizations.id

---

### 3.16 inventory_snapshots（在庫スナップショット）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| organization_id | varchar | NO | - | 組織ID → organizations.id |
| product_id | varchar | NO | - | 商品ID → products.id |
| store_id | varchar | YES | - | 店舗ID → stores.id |
| date | timestamp | NO | - | スナップショット日 |
| quantity | integer | NO | 0 | 在庫数量 |
| reserved_quantity | integer | NO | 0 | 引当数量 |
| available_quantity | integer | NO | 0 | 利用可能数量 |
| turnover_rate | numeric | YES | - | 回転率 |
| sell_through_rate | numeric | YES | - | 消化率 |
| created_at | timestamp | NO | now() | 作成日時 |

**FK**: organization_id → organizations.id, product_id → products.id, store_id → stores.id

---

### 3.17 inventory_stockouts（欠品検知）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| organization_id | varchar | NO | - | 組織ID → organizations.id |
| product_id | varchar | NO | - | 商品ID → products.id |
| store_id | varchar | YES | - | 店舗ID → stores.id |
| started_at | timestamp | NO | - | 欠品開始日時 |
| ended_at | timestamp | YES | - | 欠品解消日時 |
| duration_days | integer | YES | - | 欠品期間（日） |

**FK**: organization_id → organizations.id, product_id → products.id, store_id → stores.id

---

### 3.18 daily_inventory_data（日次在庫データ）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| organization_id | varchar | NO | - | 組織ID → organizations.id |
| product_id | varchar | NO | - | 商品ID → products.id |
| store_id | varchar | YES | - | 店舗ID → stores.id |
| date | timestamp | NO | - | 対象日 |
| quantity_sold | integer | NO | 0 | 販売数量 |
| quantity_in_stock | integer | NO | 0 | 在庫数量 |
| is_in_stock | boolean | NO | true | 在庫あり |
| day_of_week | integer | NO | 0 | 曜日（0-6） |
| created_at | timestamp | NO | now() | 作成日時 |

**FK**: organization_id → organizations.id, product_id → products.id, store_id → stores.id

---

### 3.19 mad_cache（MAD計算キャッシュ）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| organization_id | varchar | NO | - | 組織ID → organizations.id |
| product_id | varchar | NO | - | 商品ID → products.id |
| store_id | varchar | YES | - | 店舗ID → stores.id |
| metric_type | text | NO | - | メトリクス種別 |
| date | timestamp | NO | - | 対象日 |
| mad_value | numeric | NO | - | MAD値 |
| median_value | numeric | NO | - | 中央値 |
| sample_size | integer | NO | 0 | サンプルサイズ |
| created_at | timestamp | NO | now() | 作成日時 |

**FK**: organization_id → organizations.id, product_id → products.id, store_id → stores.id

---

### 3.20 engine_config（エンジン設定）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| organization_id | varchar | NO | - | 組織ID → organizations.id |
| param_key | text | NO | - | パラメータキー |
| param_value | text | NO | - | パラメータ値 |
| description | text | YES | - | 説明 |
| updated_at | timestamp | NO | now() | 更新日時 |

**FK**: organization_id → organizations.id

---

### 3.21 automation_rules（自動化ルール）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| organization_id | varchar | YES | - | 組織ID → organizations.id |
| name | text | NO | - | ルール名 |
| description | text | YES | - | 説明 |
| is_active | boolean | NO | true | アクティブ |
| trigger_type | text | NO | - | トリガー種別 |
| conditions | jsonb | NO | - | 条件定義 |
| actions | jsonb | NO | - | アクション定義 |
| execution_count | integer | NO | 0 | 実行回数 |
| last_executed_at | timestamp | YES | - | 最終実行日時 |
| created_at | timestamp | NO | now() | 作成日時 |
| updated_at | timestamp | NO | now() | 更新日時 |

**FK**: organization_id → organizations.id

---

### 3.22 os_profit_summaries（利益事前集計）【Phase 1 計画】

`daily_summaries`を補完する利益特化の事前集計テーブル。リクエスト毎のordersフルスキャンを排除する。

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| organization_id | varchar | NO | - | 組織ID → organizations.id |
| period_type | text | NO | - | 集計期間種別（daily / monthly） |
| period_date | date | NO | - | 対象日（月次の場合は月初日） |
| platform | text | YES | - | プラットフォーム（NULLは全体合計） |
| total_revenue | numeric | NO | 0 | 売上合計 |
| total_profit | numeric | NO | 0 | 利益合計 |
| total_cost | numeric | NO | 0 | 原価合計 |
| platform_fees | numeric | NO | 0 | プラットフォーム手数料合計 |
| shipping_cost | numeric | NO | 0 | 配送料合計 |
| order_count | integer | NO | 0 | 注文件数 |
| profit_margin | numeric | YES | - | 利益率（%） |
| is_finalized | boolean | NO | false | 確定フラグ（月次締め後にtrue） |
| calculated_at | timestamp | NO | now() | 計算実行日時 |
| created_at | timestamp | NO | now() | 作成日時 |

**FK**: organization_id → organizations.id
**UNIQUE制約（推奨）**: (organization_id, period_type, period_date, platform)

**`daily_summaries`との関係**:
- `daily_summaries`: 注文件数・売上・新規/リピート顧客数など**概況データ**を保持（ダッシュボード表示用）
- `os_profit_summaries`: 利益・原価・手数料・利益率など**利益分析特化データ**を保持（OS分析エンジン用）
- 両テーブルは**併存**。`daily_summaries`はUI側の集計表示、`os_profit_summaries`はOS側の利益分析に使用

**当日差分仕様**:
- 前日以前: 日次バッチ（`scheduler.ts`）で確定値を計算・保存
- 当日分: UIリクエスト時に`orders`テーブルから差分計算し、事前集計値に加算して返す
- 月次確定: 月初に前月分の`is_finalized=true`を設定。確定後は再計算対象外

---

### 3.23 os_score_runs（スコア実行履歴）【Phase 2 計画】

OS系エンジンの実行履歴・状態を管理。監査対応・トラブルシュート・再実行の基盤。

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| organization_id | varchar | NO | - | 組織ID → organizations.id |
| engine_type | text | NO | - | エンジン種別（v1_decision / v2_insight / dependency / automation） |
| score_version | varchar | NO | - | スコアアルゴリズムバージョン（"v1.0", "v2.2"等） |
| started_at | timestamp | NO | now() | 実行開始日時 |
| completed_at | timestamp | YES | - | 実行完了日時 |
| status | text | NO | 'running' | 状態（running / completed / failed） |
| result_summary | jsonb | YES | - | 結果サマリ（新規/解決件数等） |
| error_message | text | YES | - | エラーメッセージ（失敗時） |
| triggered_by | text | NO | 'manual' | トリガー（manual / scheduler / webhook） |
| idempotency_key | varchar | YES | - | 冪等性キー（同一キーの再実行防止） |
| created_at | timestamp | NO | now() | 作成日時 |

**FK**: organization_id → organizations.id
**INDEX（推奨）**: (organization_id, engine_type, started_at)

---

### 3.24 os_benchmarks（業界ベンチマーク）【Phase 2 計画】

業界/カテゴリ別の基準値を保持し、相対評価を可能にする。

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| category | text | NO | - | カテゴリ（ec_general / fashion / electronics等） |
| metric_type | text | NO | - | 指標種別（profit_margin / turnover_rate / dependency_ratio等） |
| p50 | numeric | NO | - | パーセンタイル50（中央値） |
| p75 | numeric | NO | - | パーセンタイル75 |
| p90 | numeric | NO | - | パーセンタイル90 |
| sample_count | integer | NO | 0 | サンプル数 |
| period | text | NO | - | 対象期間（"2026-01"等、月次更新） |
| source | text | YES | - | データソース説明 |
| updated_at | timestamp | NO | now() | 更新日時 |
| created_at | timestamp | NO | now() | 作成日時 |

**UNIQUE制約（推奨）**: (category, metric_type, period)
**テナント非依存**: `organization_id`なし（全テナント共通の基準値）

---

### 3.25 os_opportunity_events（改善余地イベント）【Phase 2 計画】

v1/v2/依存度分析等の出力を統一的に扱う汎用イベントテーブル。

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| organization_id | varchar | NO | - | 組織ID → organizations.id |
| source_engine | text | NO | - | 発生元エンジン（v1 / v2 / dependency / custom） |
| source_alert_id | varchar | YES | - | 元alertsレコードID（v1経由時） |
| source_insight_id | varchar | YES | - | 元insightsレコードID（v2経由時） |
| event_type | text | NO | - | イベント種別（profit_decline / stockout_risk / dependency_warning等） |
| severity | text | NO | 'warning' | 深刻度（info / warning / critical） |
| title | text | NO | - | タイトル |
| description | text | YES | - | 説明文 |
| estimated_impact | jsonb | YES | - | 推定影響額（金額・割合等） |
| recommended_actions | jsonb | YES | - | 推奨アクションリスト |
| status | text | NO | 'open' | 状態（open / acknowledged / resolved / dismissed） |
| notified_at | timestamp | YES | - | 通知送信日時 |
| resolved_at | timestamp | YES | - | 解決日時 |
| created_at | timestamp | NO | now() | 作成日時 |

**FK**: organization_id → organizations.id, source_alert_id → alerts.id, source_insight_id → insights.id
**INDEX（推奨）**: (organization_id, status, created_at)

**既存テーブルとの関係**:
- `alerts`（v1）: 利益率低下・売上急落・依存リスクの**検知結果**を保存（正本）
- `insights`（v2）: 統計的異常（MAD/robust_z）の**検知結果**を保存（正本）
- `os_opportunity_events`: 上記の検知結果を**統合・加工**し、改善アクションとして提示するレイヤー
- **二重登録の回避方針**: `alerts`/`insights`が正本。`os_opportunity_events`は`source_alert_id`/`source_insight_id`で元データを参照し、付加情報（推定影響額・推奨アクション）を加えた上位レイヤー

---

### 3.26 subscriptions（サブスクリプション）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| organization_id | varchar | NO | - | 組織ID → organizations.id |
| plugin_id | varchar | NO | - | プラグインID → plugins.id |
| status | text | NO | 'active' | ステータス |
| plan | text | NO | 'free' | プラン |
| stripe_customer_id | text | YES | - | Stripe顧客ID |
| stripe_subscription_id | text | YES | - | StripeサブスクリプションID |
| current_period_start | timestamp | YES | - | 現在期間開始 |
| current_period_end | timestamp | YES | - | 現在期間終了 |
| created_at | timestamp | NO | now() | 作成日時 |

**FK**: organization_id → organizations.id, plugin_id → plugins.id

---

### 3.27 api_keys（公開APIキー）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| organization_id | varchar | NO | - | 組織ID → organizations.id |
| name | text | NO | - | キー名 |
| key_prefix | varchar(8) | NO | - | キープレフィックス |
| key_hash | text | NO | - | キーハッシュ |
| permissions | jsonb | NO | デフォルト権限 | 権限スコープ |
| rate_limit_per_minute | integer | NO | 60 | 分間レート制限 |
| rate_limit_per_day | integer | NO | 10000 | 日間レート制限 |
| is_active | boolean | NO | true | アクティブ |
| expires_at | timestamp | YES | - | 有効期限 |
| last_used_at | timestamp | YES | - | 最終使用日時 |
| total_requests | integer | NO | 0 | 累計リクエスト数 |
| created_at | timestamp | NO | now() | 作成日時 |

**FK**: organization_id → organizations.id

---

### 3.28 webhook_subscriptions（Webhook登録）

| カラム名 | 型 | NULL | デフォルト | 説明 |
|---|---|---|---|---|
| id | varchar | NO | gen_random_uuid() | PK |
| organization_id | varchar | NO | - | 組織ID → organizations.id |
| url | text | NO | - | 配信先URL |
| events | jsonb | NO | - | 購読イベント一覧 |
| secret | text | NO | - | HMACシークレット |
| is_active | boolean | NO | true | アクティブ |
| failure_count | integer | NO | 0 | 連続失敗回数 |
| last_delivery_at | timestamp | YES | - | 最終配信日時 |
| created_at | timestamp | NO | now() | 作成日時 |

**FK**: organization_id → organizations.id

---

### 3.29 その他テーブル（簡略）

| テーブル | PK | 主要FK | 概要 |
|---|---|---|---|
| `product_performance` | id | organization_id, product_id | 商品別パフォーマンス指標 |
| `sku_mappings` | id | product_id, store_id | SKU-商品マッピング |
| `customer_identifiers` | id | customer_id | 顧客クロスプラットフォーム識別子 |
| `change_history` | id | - | エンティティ変更履歴 |
| `sync_logs` | id | store_id | EC同期ログ |
| `plugins` | id | - | プラグイン定義マスタ |
| `organization_plugins` | id | organization_id, plugin_id | 組織別プラグイン有効化 |
| `usage_counters` | id | organization_id | 利用量カウンター（CSV出力等） |
| `billing_events` | id | organization_id | アップセル課金イベント |
| `email_templates` | id | organization_id | メールテンプレート |
| `inquiries` | id | - | 問い合わせ |
| `api_key_usage` | id | api_key_id | API利用ログ |
| `webhook_deliveries` | id | subscription_id | Webhook配信ログ |
| `support_tickets` | id | organization_id | サポートチケット |
| `ticket_replies` | id | ticket_id | チケット返信 |
| `ticket_credits` | id | organization_id | チケットクレジット |
| `support_menus` | id | - | サポートメニュー定義 |
| `support_purchases` | id | organization_id, menu_id | サポート購入履歴 |
| `password_reset_tokens` | id | - | パスワードリセットトークン |
| `sessions` | sid | - | セッション（connect-pg-simple） |
| `system_settings` | key | - | システム設定（KVS形式） |

---

## 4. テーブル関連図（ER概要）

### 4.1 テーブル間リレーション

```
                    ┌──────────────────┐
                    │     users        │
                    └────────┬─────────┘
                             │ owner_id
                    ┌────────▼─────────┐
              ┌─────┤  organizations   ├─────┐
              │     └────────┬─────────┘     │
              │              │               │
     ┌────────▼────────┐     │      ┌────────▼────────┐
     │ org_members      │     │      │ subscriptions    │
     └─────────────────┘     │      └─────────────────┘
                             │
         ┌───────────────────┼───────────────────┐
         │                   │                   │
┌────────▼────────┐ ┌────────▼────────┐ ┌────────▼────────┐
│    stores       │ │   products      │ │   customers     │
└───────┬─────────┘ └───────┬─────────┘ └───────┬─────────┘
        │                   │                   │
   ┌────▼────┐         ┌────▼────┐         ┌────▼──────────┐
   │connections│        │inventory│         │customer_ids   │
   └────┬────┘         └─────────┘         └───────────────┘
        │
   ┌────▼────┐
   │sync_logs│
   └─────────┘

        ┌─────────────────────────────────┐
        │          orders                  │
        │  FK: store_id, customer_id       │
        └──┬──────────────┬───────────────┘
           │              │
      ┌────▼────┐    ┌────▼────┐
      │order_   │    │shipments│
      │items    │    └─────────┘
      └─────────┘

  ── 分析エンジン（OS系） ─────────────────────────
        organizations
           │
    ┌──────┼──────────────────┬──────────┐
    │      │                 │          │
┌───▼───┐ ┌▼──────────┐ ┌───▼────┐ ┌───▼────────────┐
│daily  │ │ alerts     │ │insights│ │dependency      │
│summ.  │ │(Engine v1) │ │(Eng.v2)│ │metrics         │
└───────┘ └─────┬──────┘ └───┬────┘ └────────────────┘
                │             │
                └──────┬──────┘   source_alert_id /
                       │          source_insight_id
              ┌────────▼─────────────┐
              │ os_opportunity_events │  【Phase 2】
              └──────────────────────┘

    ┌───────────────────────────────────────┐
    │ os_profit_summaries  【Phase 1】      │
    │ os_score_runs        【Phase 2】      │
    │ os_benchmarks        【Phase 2】      │
    │ inventory_snapshots / stockouts       │
    │ daily_inventory_data / mad_cache      │
    │ engine_config / automation_rules      │
    └───────────────────────────────────────┘

  ── 公開API / Webhook ─────────────────────────────
        organizations
           │
    ┌──────┼──────────┐
    │      │          │
┌───▼───┐ ┌▼────────┐ ┌▼──────────────┐
│api    │ │api_key  │ │webhook        │
│keys   │ │usage    │ │subscriptions  │
└───────┘ └─────────┘ └──────┬────────┘
                              │
                        ┌─────▼───────┐
                        │webhook      │
                        │deliveries   │
                        └─────────────┘
```

### 4.2 OSエンジン データフロー図

OS分析エンジンにおけるデータの流れ：どこで生成し、どこに保存し、どこで表示するかを明示。

**凡例**: `【現存】`= 現在実装済み、`【Phase N】`= 計画中（該当Phaseで実装予定）

```
╔══════════════════════════════════════════════════════════════════════════╗
║  データ取込層（EC同期）【現存】                                          ║
║                                                                        ║
║  EC Platform APIs ──→ sync-service.ts ──→ orders / order_items         ║
║                                           products / inventory         ║
║                                           stores / connections         ║
╚══════════════════════════════════════════════╦═══════════════════════════╝
                                              ║ 入力データ
                                              ▼
╔══════════════════════════════════════════════════════════════════════════╗
║  日次集計層（バッチ処理）                                                ║
║                                                                        ║
║  scheduler.ts（日次バッチ）                                             ║
║    ├─→ orders + order_items ──集計──→ daily_summaries  【現存】         ║
║    ├─→ orders + stores ──利益集計──→ os_profit_summaries【Phase 1】     ║
║    └─→ inventory ──スナップショット──→ inventory_snapshots 【現存】     ║
║                                         daily_inventory_data 【現存】  ║
╚══════════════════════════════════════════════╦═══════════════════════════╝
                                              ║ 集計済データ
                                              ▼
╔══════════════════════════════════════════════════════════════════════════╗
║  分析エンジン層（OSコア）【現存】※os_score_runsのみ Phase 2               ║
║                                                                        ║
║  ┌─ Decision Engine v1 【現存】─────────────────────────┐              ║
║  │  decision-engine.ts                                   │              ║
║  │  入力: daily_summaries + os_profit_summaries【Ph1】   │              ║
║  │        + dependency_metrics                           │              ║
║  │  処理: 利益率低下/売上急落/依存リスク検知              │              ║
║  │  出力: alerts テーブル（正本）                         │              ║
║  └───────────────────────────────────────────────────────┘              ║
║                                                                        ║
║  ┌─ Decision Engine v2（INSIGHT）【現存】───────────────┐              ║
║  │  decision-engine-v2.ts                                │              ║
║  │  入力: daily_inventory_data + inventory_snapshots     │              ║
║  │  処理: MAD/robust_z統計的異常検知                     │              ║
║  │  中間: mad_cache テーブル（計算キャッシュ）            │              ║
║  │  出力: insights テーブル（正本）                       │              ║
║  └───────────────────────────────────────────────────────┘              ║
║                                                                        ║
║  ┌─ 依存度分析 【現存】─────────────────────────────────┐              ║
║  │  dependency-analysis.ts                               │              ║
║  │  入力: orders + stores（クロス集計）                   │              ║
║  │  処理: HHI/集中度/モール依存度計算                    │              ║
║  │  出力: dependency_metrics テーブル（正本）             │              ║
║  └───────────────────────────────────────────────────────┘              ║
║                                                                        ║
║  ┌─ 在庫分析 【現存】──────────────────────────────────┐              ║
║  │  inventory-history.ts                                 │              ║
║  │  入力: inventory_snapshots + daily_inventory_data     │              ║
║  │  処理: 回転率/消化率計算、欠品検知                    │              ║
║  │  出力: inventory_stockouts テーブル                    │              ║
║  └───────────────────────────────────────────────────────┘              ║
║                                                                        ║
║  【Phase 2】os_score_runs: 上記各エンジン実行のログ                     ║
╚══════════════════════════════════════════════╦═══════════════════════════╝
                                              ║ 分析結果
                                              ▼
╔══════════════════════════════════════════════════════════════════════════╗
║  統合・表示層                                                           ║
║                                                                        ║
║  【Phase 2】os_opportunity_events                                      ║
║    ← alerts（source_alert_id）                                         ║
║    ← insights（source_insight_id）                                     ║
║    付加情報: 推定影響額 + 推奨アクション                                ║
║                                                                        ║
║  UI表示先:                                                              ║
║    alerts ──→ pages/alerts.tsx（アラート画面）                          ║
║    insights ──→ pages/insights.tsx（インサイト画面）                    ║
║    dependency_metrics ──→ pages/dependency-analysis.tsx                 ║
║    os_profit_summaries ──→ pages/analytics.tsx（利益分析画面）          ║
║    daily_summaries ──→ pages/dashboard.tsx（ダッシュボード）            ║
║    inventory_snapshots ──→ pages/inventory.tsx（在庫画面）              ║
║                                                                        ║
║  【Phase 2】os_benchmarks: 各画面で業界比較表示に使用                   ║
╚══════════════════════════════════════════════════════════════════════════╝
```

### 4.3 既存テーブルと新規OSテーブルの役割分担

| テーブル | 区分 | 役割 | 正本/補助 |
|---|---|---|---|
| `alerts` | 現存（OS出力） | v1エンジンの検知結果を保存 | **正本** |
| `insights` | 現存（OS出力） | v2エンジンの検知結果を保存 | **正本** |
| `dependency_metrics` | 現存（OS出力） | 依存度分析の結果を保存 | **正本** |
| `daily_summaries` | 現存（集計） | ダッシュボード表示用の概況データ | **正本**（UI側） |
| `os_profit_summaries` | Phase 1（集計） | 利益分析エンジン用の利益特化データ | **正本**（OS側） |
| `os_score_runs` | Phase 2（監査） | エンジン実行の履歴・状態管理 | 監査ログ |
| `os_benchmarks` | Phase 2（基準） | 業界別ベンチマーク（テナント非依存） | 参照マスタ |
| `os_opportunity_events` | Phase 2（統合） | alerts/insightsを統合した改善アクション提示 | 補助（正本を参照） |

**二重登録の回避ルール**:
- 検知結果の正本は `alerts` / `insights` / `dependency_metrics` に1回のみ保存
- `os_opportunity_events` は正本テーブルの `id` を `source_alert_id` / `source_insight_id` で参照し、付加価値（推定影響額・推奨アクション）を加えるレイヤー
- 正本テーブルのレコードを削除・変更しても `os_opportunity_events` は独立して存続（参照切れ許容）

---

## 5. インデックス一覧

現在、全テーブルはPK（主キー）インデックスのみ設定。追加のセカンダリインデックスは以下のみ。

| テーブル | インデックス名 | カラム | 種別 |
|---|---|---|---|
| `users` | `users_email_unique` | email | UNIQUE |
| `password_reset_tokens` | `password_reset_tokens_token_unique` | token | UNIQUE |
| `sessions` | `IDX_session_expire` | expire | INDEX（TTL用） |

### 5.1 推奨追加インデックス（パフォーマンス改善）

| テーブル | 推奨インデックス | 理由 |
|---|---|---|
| `orders` | (store_id, order_date) | 店舗別日付範囲クエリの高速化 |
| `orders` | (customer_id) | 顧客別注文検索 |
| `daily_summaries` | (organization_id, date) | 組織別日付範囲集計 |
| `alerts` | (organization_id, status) | アクティブアラート検索 |
| `insights` | (organization_id, status) | アクティブインサイト検索 |
| `inventory_snapshots` | (organization_id, product_id, date) | 在庫推移取得 |
| `daily_inventory_data` | (organization_id, product_id, date) | 日次在庫検索 |
| `mad_cache` | (organization_id, product_id, metric_type) | MADキャッシュ検索 |
| `api_key_usage` | (api_key_id, timestamp) | API利用ログ検索 |
| `sync_logs` | (store_id, created_at) | 同期ログ検索 |
| `os_profit_summaries` | (organization_id, period_type, period_date, platform) | UNIQUE + 集計検索 |
| `os_score_runs` | (organization_id, engine_type, started_at) | 実行履歴検索 |
| `os_benchmarks` | (category, metric_type, period) | UNIQUE + 基準値検索 |
| `os_opportunity_events` | (organization_id, status, created_at) | アクティブイベント検索 |

---

*本書はスキーマ変更時に合わせて更新すること。`shared/schema.ts`が唯一の正とし、本書はその可読性向上版として位置づける。*
