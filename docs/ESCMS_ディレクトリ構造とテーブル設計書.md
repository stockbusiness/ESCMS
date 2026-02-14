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
│   ├── routes.ts                    # APIルート定義（全エンドポイント）
│   ├── storage.ts                   # データアクセス層（ストレージインターフェース + 実装）
│   ├── auth.ts                      # 認証ミドルウェア
│   ├── db.ts                        # データベース接続
│   ├── encryption.ts                # 暗号化ユーティリティ
│   ├── seed.ts                      # 初期データ投入
│   ├── api-v1.ts                    # 公開REST API v1（/api/v1/*）
│   ├── static.ts                    # 静的ファイル配信
│   ├── vite.ts                      # Vite開発サーバー統合
│   │
│   ├── services/                    # ビジネスロジック
│   │   ├── decision-engine.ts           # 判断エンジン v1（利益率低下・売上急落・依存リスク）
│   │   ├── decision-engine-v2.ts        # 判断エンジン v2（MAD/robust_z 統計的異常検知）
│   │   ├── dependency-analysis.ts       # 依存度分析（HHI・集中度計算）
│   │   ├── inventory-history.ts         # 在庫履歴（スナップショット・回転率）
│   │   ├── engine-config.ts             # エンジンパラメータ管理
│   │   ├── automation-engine.ts         # 自動化ルールエンジン
│   │   ├── sync-service.ts              # EC同期サービス
│   │   ├── scheduler.ts                # 定期実行スケジューラー
│   │   ├── shipment-service.ts          # 出荷管理サービス
│   │   ├── webhook-service.ts           # Webhook配信サービス
│   │   ├── stripe-service.ts            # Stripe決済サービス
│   │   │
│   │   └── （EC API連携）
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
│   ├── ESCMS_ECデータ統合基盤_営業資料.md
│   ├── ESCMS_ECデータ統合基盤_機能資料.md
│   ├── ESCMS_サービス資料.md
│   ├── ESCMS_OS分離設計_現状分析と改善計画.md
│   ├── 判断エンジン_ロジック設計書.md
│   ├── amazon-sp-api-setup.md
│   ├── shopify-api-setup.md
│   └── wix-api-setup.md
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
| `server/services/` | ビジネスロジック・EC API連携 | 27ファイル |
| `shared/` | フロント・バックエンド共有型定義 | 2ファイル |
| `docs/` | ドキュメント | 8ファイル |

---

## 2. テーブル一覧

全38テーブル。機能区分ごとに分類。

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

#### 分析エンジン（OS系）（10テーブル）

| テーブル名 | 用途 |
|---|---|
| `daily_summaries` | 日次売上集計 |
| `alerts` | Decision Engine v1 アラート |
| `insights` | Decision Engine v2 インサイト |
| `dependency_metrics` | 依存度分析結果 |
| `inventory_snapshots` | 在庫スナップショット |
| `inventory_stockouts` | 欠品検知 |
| `daily_inventory_data` | 日次在庫データ |
| `mad_cache` | MAD計算キャッシュ |
| `engine_config` | エンジン設定パラメータ |
| `automation_rules` | 自動化ルール |

#### 課金・プラン（5テーブル）

| テーブル名 | 用途 |
|---|---|
| `subscriptions` | サブスクリプション |
| `organization_plugins` | 組織別プラグイン有効化 |
| `usage_counters` | 利用量カウンター |
| `billing_events` | 課金イベント |
| `password_reset_tokens` | パスワードリセットトークン |

#### 公開API（2テーブル）

| テーブル名 | 用途 |
|---|---|
| `api_keys` | APIキー |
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

### 3.22 subscriptions（サブスクリプション）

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

### 3.23 api_keys（公開APIキー）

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

### 3.24 webhook_subscriptions（Webhook登録）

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

### 3.25 その他テーブル（簡略）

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
└───────┘ └────────────┘ └────────┘ └────────────────┘
    │
    │      ┌────────────────────────────────┐
    │      │ inventory_snapshots            │
    │      │ inventory_stockouts            │
    │      │ daily_inventory_data           │
    │      │ mad_cache                      │
    │      │ engine_config                  │
    │      │ automation_rules               │
    │      └────────────────────────────────┘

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

---

*本書はスキーマ変更時に合わせて更新すること。`shared/schema.ts`が唯一の正とし、本書はその可読性向上版として位置づける。*
