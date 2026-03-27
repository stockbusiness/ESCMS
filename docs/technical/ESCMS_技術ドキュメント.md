# ESCMS 技術ドキュメント

**EC受注一元管理システム（EC Sales Channel Management System）**
最終更新: 2026年3月26日

---

## 1. システム概要

ESCMSは、複数のECプラットフォーム（Amazon JP/US、Shopify、楽天市場など全16モール）の受注データを一元管理するマルチテナントSaaSです。「EC Data OS」として、モール横断のデータ正規化、利益分析、在庫管理、自動化を提供します。

### コンセプト

| 階層 | テーマ | 提供価値 |
|------|--------|----------|
| フリー | 事実を把握する | モール横断の売上可視化 |
| スタンダード | 判断を支援する | SKU別利益分析で意思決定支援 |
| プロ | 経営を自動化する | AI分析・経営判断OSで自動化 |

---

## 2. 技術スタック

### フロントエンド

| 要素 | 技術 |
|------|------|
| フレームワーク | React + TypeScript |
| UIコンポーネント | shadcn/ui（Radix UI） |
| スタイリング | Tailwind CSS（ライト/ダークモード対応） |
| 状態管理 | TanStack React Query v5 |
| ルーティング | wouter |

### バックエンド

| 要素 | 技術 |
|------|------|
| ランタイム | Node.js + Express.js |
| 言語 | TypeScript（ESM） |
| データベース | PostgreSQL |
| ORM | Drizzle ORM + drizzle-zod |
| 認証 | Email/Password + TOTP二要素認証（bcrypt + セッション） |
| セキュリティ | Helmet、レート制限、CORS |

---

## 3. プロジェクト構成

```
ESCMS/
├── client/                    # フロントエンド
│   └── src/
│       ├── components/        # UIコンポーネント
│       │   ├── ui/            # shadcn/ui基盤コンポーネント
│       │   ├── app-sidebar.tsx
│       │   ├── upsell-dialog.tsx
│       │   ├── csv-import-dialog.tsx
│       │   ├── connection-wizard.tsx
│       │   └── ...
│       ├── pages/             # 全40ページ
│       ├── hooks/             # カスタムフック
│       │   ├── use-auth.ts
│       │   ├── use-plan.ts
│       │   └── use-toast.ts
│       └── lib/               # ユーティリティ
├── server/                    # バックエンド
│   ├── routes/                # ルートハンドラ（10ファイル）
│   │   ├── index.ts           # ルート登録
│   │   ├── store-routes.ts
│   │   ├── order-routes.ts
│   │   ├── customer-routes.ts
│   │   ├── analytics-routes.ts
│   │   ├── product-routes.ts
│   │   ├── automation-routes.ts
│   │   ├── platform-routes.ts
│   │   ├── os-routes.ts       # → /api/os/v1/* にマウント
│   │   ├── admin-routes.ts
│   │   └── support-routes.ts
│   ├── os/                    # OS Engine（分析・検知・集計）
│   │   ├── engines/           # 分析・検知エンジン
│   │   │   ├── decision-engine.ts     # 決定エンジンv1
│   │   │   ├── insight-engine.ts      # INSIGHTエンジンv2.2
│   │   │   ├── dependency-analysis.ts # 依存度分析
│   │   │   ├── engine-config.ts       # エンジン設定管理
│   │   │   └── inventory-history.ts   # 在庫スナップショット
│   │   ├── usecases/          # OSビジネスロジック
│   │   │   ├── run-decision-engine.ts
│   │   │   ├── run-insight-engine.ts
│   │   │   ├── calculate-dependency.ts
│   │   │   └── get-profit-analysis.ts
│   │   ├── jobs/              # バッチジョブ
│   │   │   └── profit-aggregation.ts  # 日次/月次利益集計
│   │   └── logger.ts          # 構造化ロガー
│   ├── usecases/              # Front SaaS ビジネスロジック層
│   │   ├── store-usecases.ts
│   │   ├── order-usecases.ts
│   │   ├── import-export-usecases.ts
│   │   └── helpers/           # 共有ヘルパー
│   │       ├── credential-helpers.ts
│   │       ├── ownership-guards.ts
│   │       ├── connection-dispatch.ts
│   │       └── error-handler.ts
│   ├── services/              # 外部API・サービス層
│   │   ├── amazon-sp-api.ts
│   │   ├── shopify-api.ts
│   │   ├── rakuten-api.ts
│   │   ├── sync-service.ts
│   │   ├── scheduler.ts       # 同期オーケストレーター
│   │   └── ...（EC API連携 16ファイル）
│   ├── middleware.ts          # 認証・組織ミドルウェア
│   ├── storage.ts             # データアクセス層
│   ├── api-v1.ts              # 公開API v1（※一時停止中）
│   ├── encryption.ts          # トークン暗号化
│   └── routes.ts              # エントリポイント（42行）
└── shared/
    └── schema.ts              # DBスキーマ・型定義・プラン定数
```

---

## 4. アーキテクチャ

### 4.1 レイヤー構成

```
[クライアント] → [ルート] → [UseCase] → [サービス/ストレージ] → [DB/外部API]
```

| レイヤー | 責務 | ファイル例 |
|---------|------|-----------|
| ルート | リクエスト検証 + UseCase呼び出し + レスポンス | `server/routes/*.ts` |
| Front SaaS UseCase | テナント向けビジネスロジック（所有権検証・暗号化・エラー分類） | `server/usecases/*.ts` |
| OS Engine UseCase | 分析・検知のオーケストレーション | `server/os/usecases/*.ts` |
| OS Engine | データ分析・異常検知・集計ロジック | `server/os/engines/*.ts` |
| OS Jobs | バッチジョブ（日次/月次集計） | `server/os/jobs/*.ts` |
| サービス | 外部API連携・同期処理 | `server/services/*.ts` |
| ストレージ | DB操作（CRUD） | `server/storage.ts` |
| ミドルウェア | 認証・組織ID取得・プラン確認・権限制御 | `server/middleware.ts` |

### 4.2 マルチテナント設計

- 全テーブルに `organizationId` を付与し、データを完全分離
- ミドルウェアで自動的に組織スコーピングを適用
- 4階層のロールベースアクセス制御（RBAC）

| ロール | 権限 |
|--------|------|
| system_admin | 全組織の管理、システム設定 |
| org_admin | 自組織の全管理、メンバー管理、破壊的操作 |
| staff | ページ単位のアクセス制御（allowedPages） |
| member | 基本的な閲覧のみ |

### 4.3 エラーハンドリング

UseCaseレイヤーで型付きエラーをスローし、ルートレイヤーで統一的にHTTPレスポンスへ変換。

| エラークラス | HTTPステータス | 用途 |
|-------------|---------------|------|
| NotFoundError | 404 | リソース未検出 |
| ForbiddenError | 403 | アクセス権不足 |
| ValidationError | 400 | 入力値不正 |
| PlanLimitError | 403 | プラン制限超過 |
| その他 | 500 | 予期しないエラー |

---

## 5. データベーススキーマ

### 5.1 コアテーブル

| テーブル | 説明 | 主要カラム |
|---------|------|-----------|
| `users` | ユーザーアカウント | id, email, password, isAdmin |
| `organizations` | 組織（テナント） | id, name, planType, isActive |
| `organization_members` | 組織メンバーシップ | userId, organizationId, role, allowedPages |
| `stores` | EC店舗 | id, organizationId, name, platform |
| `connections` | 店舗の接続情報 | storeId, credentials（暗号化JSON） |

### 5.2 受注管理テーブル

| テーブル | 説明 | 主要カラム |
|---------|------|-----------|
| `orders` | 注文データ | id, storeId, platform, status, totalAmount, orderDate |
| `order_items` | 注文明細 | orderId, productName, quantity, unitPrice |
| `shipments` | 出荷データ | orderId, carrier, trackingNumber, status |
| `sync_logs` | 同期ログ | storeId, status, message, duration |

### 5.3 商品・在庫テーブル

| テーブル | 説明 |
|---------|------|
| `products` | 商品マスタ（SKU、カテゴリ、コスト） |
| `inventory` | 店舗別在庫（数量、安全在庫閾値） |
| `sku_mappings` | プラットフォーム別SKUマッピング |
| `customer_identifiers` | モール横断顧客識別子 |
| `inventory_snapshots` | 日次在庫スナップショット |
| `inventory_stockouts` | 欠品検知レコード |
| `change_history` | 変更履歴（エンティティ単位） |

### 5.4 分析・エンジンテーブル

| テーブル | 説明 |
|---------|------|
| `daily_summaries` | 日次売上集計 |
| `product_performance` | 商品パフォーマンス |
| `customer_lifetime_values` | 顧客LTV |
| `os_profit_summaries` | 利益事前集計（日次/月次） |
| `alerts` | 決定エンジンv1アラート |
| `insights` | INSIGHTエンジンv2検知結果 |
| `dependency_metrics` | 依存度分析メトリクス |
| `engine_configs` | エンジン設定パラメータ |

### 5.5 プラットフォーム・課金テーブル

| テーブル | 説明 |
|---------|------|
| `plugins` | プラグイン定義 |
| `organization_plugins` | 組織別プラグイン有効化 |
| `subscriptions` | Stripeサブスクリプション |
| `usage_counters` | 利用量カウンター |
| `billing_events` | アップセルイベント記録 |
| `api_keys` | 公開APIキー管理 |
| `api_key_usage` | APIキー利用量ログ |
| `webhook_subscriptions` | Webhook登録 |
| `webhook_deliveries` | Webhook配信ログ |

### 5.6 サポートテーブル

| テーブル | 説明 |
|---------|------|
| `support_tickets` | サポートチケット |
| `ticket_replies` | チケット返信 |
| `ticket_credits` | サポートクレジット |
| `support_menus` | サポートメニュー定義 |
| `credit_purchases` | クレジット購入履歴 |

### ER関係（主要リレーション）

```
organizations ─┬── organization_members ── users
               ├── stores ─┬── connections
               │            ├── orders ─┬── order_items
               │            │           └── shipments
               │            ├── sync_logs
               │            └── inventory
               ├── products ─┬── inventory
               │              ├── sku_mappings
               │              └── inventory_snapshots
               ├── customers ── customer_identifiers
               ├── automation_rules
               ├── api_keys ── api_key_usage
               ├── webhook_subscriptions ── webhook_deliveries
               ├── alerts
               ├── insights
               └── support_tickets ── ticket_replies
```

---

## 6. 対応ECプラットフォーム（全16モール）

| プラットフォーム | 内部ID | API |
|----------------|--------|-----|
| Amazon JP | `amazon_jp` | SP-API |
| Amazon US | `amazon_us` | SP-API |
| Shopify | `shopify` | Admin API |
| WIX | `wix` | eCommerce API |
| 楽天市場 | `rakuten` | RMS API |
| Yahoo!ショッピング | `yahoo_shopping` | Yahoo! Shopping API |
| BASE | `base` | BASE API |
| カラーミーショップ | `color_me` | ColorMe API |
| Qoo10 | `qoo10` | Qoo10 API |
| eBay | `ebay` | eBay REST API |
| Etsy | `etsy` | Etsy Open API |
| MakeShop | `makeshop` | MakeShop API |
| au PAY マーケット | `au_pay` | au PAY API |
| メルカリShops | `mercari_shops` | Mercari API |
| STORES | `stores_jp` | STORES API |
| futureshop | `futureshop` | futureshop API |

---

## 7. API一覧

### 7.1 マウント構成

| ベースパス | ルーター | 内容 |
|-----------|---------|------|
| `/api` | store-routes | ダッシュボード、店舗管理 |
| `/api` | order-routes | 受注、出荷、同期ログ |
| `/api` | customer-routes | 顧客管理、名寄せ |
| `/api` | product-routes | 商品、在庫、SKUマッピング |
| `/api` | automation-routes | 自動化ルール、メールテンプレート |
| `/api` | platform-routes | インポート/エクスポート、Stripe、プラン |
| `/api/os/v1` | os-routes | 決定エンジン、インサイト、依存度分析、エンジン設定 |
| `/api/analytics` | analytics-routes | 分析エンドポイント |
| `/api/admin` | admin-routes | システム管理 |
| `/api/support` | support-routes | サポート機能 |

### 7.2 主要エンドポイント

#### ダッシュボード・店舗管理

| メソッド | パス | 説明 |
|---------|------|------|
| GET | `/api/dashboard/stats` | ダッシュボード統計 |
| GET | `/api/dashboard/chart` | チャートデータ |
| GET | `/api/stores` | 店舗一覧 |
| POST | `/api/stores` | 店舗作成 |
| DELETE | `/api/stores/:id` | 店舗削除 |
| PUT | `/api/stores/:id/credentials` | 認証情報更新 |
| POST | `/api/stores/:id/test-connection` | 接続テスト |
| POST | `/api/stores/:id/sync` | 手動同期実行 |

#### 受注管理

| メソッド | パス | 説明 |
|---------|------|------|
| GET | `/api/orders` | 受注一覧（フィルタ・ページング対応） |
| GET | `/api/orders/:id` | 受注詳細 |
| POST | `/api/orders/bulk-status` | 一括ステータス更新 |
| POST | `/api/orders/:id/shipment` | 出荷登録 |
| POST | `/api/orders/bulk-shipment` | 一括出荷登録 |
| GET | `/api/shipments` | 出荷一覧 |
| GET | `/api/sync-logs` | 同期ログ |

#### 顧客管理

| メソッド | パス | 説明 |
|---------|------|------|
| GET | `/api/customers` | 顧客一覧 |
| GET | `/api/customers/stats` | 顧客統計 |
| GET | `/api/customers/duplicates/candidates` | 重複候補 |
| POST | `/api/customers/merge` | 顧客名寄せ |
| POST | `/api/customers/backfill` | データバックフィル |

#### 商品・在庫

| メソッド | パス | 説明 |
|---------|------|------|
| GET/POST | `/api/products` | 商品一覧/作成 |
| GET/PATCH/DELETE | `/api/products/:id` | 商品詳細/更新/削除 |
| PUT | `/api/products/:productId/inventory` | 在庫更新 |
| GET/POST | `/api/sku-mappings` | SKUマッピング |
| GET | `/api/change-history/:entityType/:entityId` | 変更履歴 |

#### 分析（`/api/analytics`）

| メソッド | パス | 説明 |
|---------|------|------|
| GET | `/platform-comparison` | プラットフォーム比較 |
| GET | `/revenue-trend` | 売上推移 |
| GET | `/summary` | サマリー |
| GET | `/top-products` | トップ商品 |
| GET | `/profit-analysis` | 利益分析 |
| GET | `/product-profit-ranking` | 商品利益ランキング |
| GET | `/customer-ltv` | 顧客LTV |
| GET | `/export-csv` | CSV出力 |

#### OS Engine（`/api/os/v1`）

| メソッド | パス | 説明 |
|---------|------|------|
| GET | `/api/os/v1/alerts` | アラート一覧 |
| POST | `/api/os/v1/alerts/run-detection` | アラート検知実行 |
| PATCH | `/api/os/v1/alerts/:id/status` | アラートステータス更新 |
| GET | `/api/os/v1/insights` | インサイト一覧 |
| POST | `/api/os/v1/insights/run-detection` | 異常検知実行 |
| PATCH | `/api/os/v1/insights/:id/status` | インサイトステータス更新 |
| GET | `/api/os/v1/dependency-analysis` | 依存度分析 |
| POST | `/api/os/v1/dependency-analysis/calculate` | 依存度計算実行 |
| GET | `/api/os/v1/engine-config` | エンジン設定取得 |
| PUT | `/api/os/v1/engine-config` | エンジン設定更新 |

#### インポート/エクスポート

| メソッド | パス | 説明 |
|---------|------|------|
| POST | `/api/import/customers` | 顧客CSVインポート |
| POST | `/api/import/orders` | 注文CSVインポート |
| GET | `/api/export/orders` | 注文CSV出力 |
| GET | `/api/export/customers` | 顧客CSV出力 |
| GET | `/api/export/shipments` | 出荷CSV出力 |

#### プラン管理

| メソッド | パス | 説明 |
|---------|------|------|
| GET | `/api/plan` | 現在のプラン情報 |
| GET | `/api/plan/usage` | 利用状況 |
| POST | `/api/plan/check-limit` | 制限チェック |
| POST | `/api/plan/csv-export-check` | CSV出力制限チェック |
| PATCH | `/api/plan/upgrade` | プランアップグレード |

### 7.3 公開API（v1）【一時停止中】

> **注意**: コスト・需要の観点から一時停止中。コード自体は `server/api-v1.ts` に残存、`platform-routes.ts` でコメントアウト。サイドバー・ルーティングも無効化済み。将来の有料プラン機能として再有効化予定。

認証: `X-API-Key` ヘッダー、またはクエリパラメータ `api_key`

エンドポイント: `/api/v1/*`（※現在無効）

キー形式: `esc_XXXX_XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX`
SHA-256ハッシュでDB保存。

| 制御 | 詳細 |
|------|------|
| レート制限 | デフォルト60回/分、10,000回/日 |
| 権限スコープ | read:orders, read:customers, read:products, read:analytics など |
| プラン制限 | 一時停止中（将来はProプランで提供予定） |

---

## 8. プラン別機能一覧（無料/有料の線引き）

### 8.1 プラン概要

| | フリー | スタンダード | プロ |
|---|--------|------------|------|
| **月額** | ¥0 | ¥9,800 | ¥29,800 |
| **コンセプト** | 事実を把握する（可視化） | 判断を支援する（利益分析） | 経営を自動化する（AI/経営判断OS） |

### 8.2 数量制限

| 制限項目 | フリー | スタンダード | プロ |
|---------|--------|------------|------|
| SKU管理数 | 500件まで | 3,000件まで | 無制限 |
| モール接続数 | 無制限 | 無制限 | 無制限 |
| CSV出力 | 無制限 | 無制限 | 無制限 |
| データ履歴 | 無制限 | 365日間 | 無制限 |
| 履歴粒度 | 日次 | 日次 | 日次 |
| 保存レポート数 | 3件まで | 無制限 | 無制限 |

### 8.3 機能別アクセス

| 機能カテゴリ | 機能 | フリー | スタンダード | プロ |
|------------|------|--------|------------|------|
| **可視化** | モール横断売上表示 | o | o | o |
| | SKU売上表示（利益情報なし） | o | o | o |
| | 概算粗利（固定率ベース） | o | o | o |
| **利益分析** | 詳細利益分析 | x | o | o |
| | SKU別利益ランキング | x | o | o |
| | 日次利益推移 | x | o | o |
| | 広告費按分 | x | o | o |
| | 在庫ロス按分 | x | o | o |
| | 手数料自動計算 | x | o | o |
| **自動化** | 自動化ルール | x | o | o |
| **AI・高度機能** | AI予測・需要予測 | x | x | o |
| | 自動レポート生成 | x | x | o |
| **最適化** | 在庫最適化提案 | x | o | o |
| | 広告費管理 | x | o | o |
| **外部連携** | 公開REST API | x | x | x（一時停止中） |
| | 外部BIツール接続 | x | x | o |

### 8.4 バックエンド制限の実装

制限はサーバーサイドで `planLimits` 定数に基づいて強制されます。

```
planLimits[planType] → {
  skuLimit: number        // -1 = 無制限
  mallLimit: number       // -1 = 無制限
  csvExportMonthly: number
  csvRowLimit: number
  historyDays: number     // -1 = 無制限
  historyGranularity: "monthly" | "daily"
  detailedProfitAnalysis: boolean
  apiAccess: boolean
  automationRules: boolean
  aiFeatures: boolean
  ...
}
```

制限超過時は `PlanLimitError`（HTTP 403）をスローし、フロントエンドの `UpsellDialog` コンポーネントでアップグレードを促進。

### 8.5 アップセルポイント（フロントエンド）

フロントエンドに5つのアップセルタッチポイントを配置:
1. SKU数上限到達時
2. モール接続数上限到達時
3. CSV出力制限到達時
4. 利益分析機能アクセス時
5. API/AI機能アクセス時

`usePlan()` フックでプラン状態を管理し、`checkLimit()` でリアルタイムに制限を検証。

---

## 9. 分析エンジン

### 9.1 決定エンジン v1（ルールベース）

ルールベースのアラートシステム。以下のリスクを検知:
- 利益率低下（profit_margin_decline）
- 売上急減（revenue_sudden_decline）
- 依存度リスク（dependency_risk）

優先度スコア（0-100）で重要度を評価。

### 9.2 INSIGHTエンジン v2.2（統計的異常検知）

MAD（中央絶対偏差）とrobust_zスコアによる統計的異常検知:
- 需要異常（demand_anomaly）
- 欠品リスク（stockout_risk）

信頼度スコア付きで結果を提供。

### 9.3 依存度分析

以下の指標を計算:
- モール依存度比率
- SKU集中度
- 顧客依存度
- 利益集中度（HHI: ハーフィンダール・ハーシュマン指数）

### 9.4 利益分析（差分戦略）

`getProfitAnalysisUseCase` の2段階戦略:
1. **過去分**: `os_profit_summaries` テーブルの事前集計データを使用
2. **当日分**: ライブSUMクエリで最新データを取得
3. **フォールバック**: 事前集計データがない場合はフルライブ計算

日次バッチ: JST 03:00に実行、月次確定は月初1日。

---

## 10. セキュリティ

### 認証・認可

| 項目 | 実装 |
|------|------|
| パスワード | bcryptハッシュ（SALT_ROUNDS=12） |
| 二要素認証 | TOTP（RFC 6238）。Google Authenticator等対応。バックアップコード10個（SHA-256ハッシュ保存）。30日デバイス記憶Cookie（`__td`）。失敗5回/15分レートリミット |
| セッション | Express Session（PostgreSQL永続化） |
| APIキー | SHA-256ハッシュ保存、プレフィクス表示のみ |
| CSRF | セッションベース |

### データ保護

| 項目 | 実装 |
|------|------|
| EC認証情報 | AES-256-GCM暗号化 |
| マルチテナント分離 | organizationIdスコーピング |
| Webhook署名 | HMAC-SHA256 |
| HTTPヘッダー | Helmet（CSP、X-Frame-Options等） |
| 破壊的操作 | requireOrgAdminミドルウェア |

### 暗号化対象フィールド

以下のクレデンシャルフィールドは自動的に暗号化/復号化:
`clientSecret`, `refreshToken`, `awsSecretAccessKey`, `accessToken`, `authToken`, `apiKey`, `serviceSecret`, `licenseKey`

---

## 11. 自動化・スケジューリング

### 定期タスク

| タスク | 間隔 | 説明 |
|--------|------|------|
| 自動同期 | 15分 | 全アクティブ店舗の注文同期 |
| 利益バッチ | 毎日 JST 03:00 | 日次利益集計の事前計算 |
| 月次確定 | 毎月1日 | 前月の利益集計を確定（is_finalized=true） |

### 自動化ルール（ノーコード）

注文処理の自動化ルールビルダー:
- トリガー条件の設定
- アクションの自動実行
- スタンダードプラン以上で利用可能

---

## 12. Webhook基盤

### 仕様

| 項目 | 詳細 |
|------|------|
| 署名 | HMAC-SHA256（`X-Webhook-Signature`ヘッダー） |
| リトライ | 配信失敗時の自動リトライ |
| ログ | 全配信を`webhook_deliveries`テーブルに記録 |
| イベント種別 | 注文作成、ステータス変更、出荷完了など |

### 設定

```json
{
  "name": "注文通知",
  "targetUrl": "https://example.com/webhook",
  "events": ["order.created", "order.shipped"],
  "isActive": true
}
```

---

## 13. フロントエンドページ一覧

| カテゴリ | ページ | パス |
|---------|--------|------|
| 公開 | ランディングページ | `/landing` |
| 公開 | パンフレット | `/brochure` |
| 公開 | 会社情報 | `/company` |
| 公開 | 問い合わせ | `/contact` |
| 公開 | 利用規約 | `/terms` |
| 公開 | プライバシーポリシー | `/privacy` |
| 公開 | マニュアル | `/manual` |
| 認証 | ログイン/登録 | `/auth` |
| 認証 | パスワードリセット | `/reset-password` |
| メイン | ダッシュボード | `/` |
| メイン | 受注一覧 | `/orders` |
| メイン | 受注詳細 | `/orders/:id` |
| メイン | 出荷管理 | `/shipments` |
| メイン | 顧客一覧 | `/customers` |
| メイン | 顧客詳細 | `/customers/:id` |
| メイン | 顧客名寄せ | `/customer-merge` |
| メイン | 商品管理 | `/products` |
| メイン | SKUマッピング | `/sku-mappings` |
| メイン | 分析 | `/analytics` |
| メイン | 同期ログ | `/sync-logs` |
| 設定 | 店舗接続管理 | `/connections` |
| 設定 | メンバー管理 | `/members` |
| 設定 | 設定 | `/settings` |
| 設定 | プラグイン設定 | `/plugin-settings` |
| 設定 | プラン管理 | `/plan` |
| 自動化 | 自動化ルール | `/automation-rules` |
| 自動化 | メールテンプレート | `/email-templates` |
| 分析 | アラート（v1） | `/alerts` |
| 分析 | インサイト（v2） | `/insights` |
| 分析 | 依存度分析 | `/dependency-analysis` |
| 分析 | エンジン設定 | `/engine-config` |
| API | APIキー管理 | `/api-keys` |
| API | APIドキュメント | `/api-docs` |
| API | Webhook管理 | `/webhooks` |
| サポート | サポート | `/support` |
| サポート | チケット詳細 | `/support/:id` |
| 管理者 | システム管理 | `/admin` |
| 管理者 | チケット管理 | `/admin/tickets` |
| 管理者 | サポートメニュー | `/admin/support-menus` |

---

## 14. 開発フェーズ履歴

### Phase 1: OS Engine分離基盤（2026年2月）
- 利益事前集計テーブル（`os_profit_summaries`）の導入
- ミドルウェアの共通化（`server/middleware.ts`）
- UseCase層の新設（決定エンジン、インサイト、依存度分析、利益分析）
- 利益分析の差分戦略（事前集計 + 当日ライブクエリ）

### Phase 2: ルート分割（2026年2月）
- モノリシック `routes.ts`（3,071行）を10ファイルに分割（42行へ）
- ドメイン別ルーターの独立化
- マウント設定の一元管理（`server/routes/index.ts`）

### Phase 3: サービスレイヤーリファクタリング（2026年2月）
- ビジネスロジックをルートからUseCaseに抽出
- store-routes.ts: 438行 → 127行（71%削減）
- order-routes.ts: 320行 → 115行（64%削減）
- platform-routes.ts: 1,339行 → 1,062行（21%削減）
- 4つの共有ヘルパー: 暗号化、所有権検証、接続ディスパッチ、エラーマッピング

### Phase 4: OS Engineフォルダ分離（2026年2月） ✓ COMPLETED
- OS Engine物理分離: `server/os/` に `engines/`, `usecases/`, `jobs/` を新設
- OS APIバージョニング: `/api/os/v1/*` にマウント、フロントエンド参照を更新
- データ責務テーブル: 全40+テーブルをOS Engine / Front SaaSに分類
- 構造化Observability: `[os-engine][module]` / `[front-saas][module]` プレフィックスロガー
- ジョブ戦略: 利益集計バッチを `server/os/jobs/` に分離、scheduler.tsを同期専用に軽量化
- 境界ドキュメント: `docs/OS_責務境界定義.md`（責務定義、データ所属、ジョブ戦略、移行方針）

---

## 15. 環境変数

| 変数 | 説明 | 必須 |
|------|------|------|
| `DATABASE_URL` | PostgreSQL接続文字列 | o |
| `SESSION_SECRET` | セッション署名キー | o |
| `ENCRYPTION_KEY` | AES-256暗号化キー | o |
| `STRIPE_SECRET_KEY` | Stripe秘密鍵 | 課金利用時 |
| `STRIPE_PUBLISHABLE_KEY` | Stripe公開鍵 | 課金利用時 |

---

## 16. 統計サマリー

| 項目 | 数値 |
|------|------|
| フロントエンドページ数 | 40 |
| APIルートファイル数 | 10 |
| OS Engineファイル数 | 11（engines 5 + usecases 4 + jobs 1 + logger 1） |
| Front SaaS UseCaseファイル数 | 3 + 4ヘルパー |
| サービスファイル数（EC API連携等） | 22 |
| 対応ECプラットフォーム数 | 16 |
| データベーステーブル数 | 40+ |
| バックエンドコード行数（サービス層） | 約12,000行 |
