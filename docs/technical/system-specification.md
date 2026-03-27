# ESCMS システム全体技術仕様書

**プロジェクト名**: ESCMS (Ecommerce Strategic Control Management System)  
**最終更新**: 2026-03-08  
**対象読者**: 開発者・運用エンジニア・システムアーキテクト

---

## 目次

1. [システム概要](#1-システム概要)
2. [アーキテクチャ](#2-アーキテクチャ)
3. [ディレクトリ構成](#3-ディレクトリ構成)
4. [技術スタック](#4-技術スタック)
5. [データベース設計](#5-データベース設計)
6. [認証・認可](#6-認証認可)
7. [マルチテナント設計](#7-マルチテナント設計)
8. [APIエンドポイント一覧](#8-apiエンドポイント一覧)
9. [サービス層](#9-サービス層)
10. [EC判断OS エンジン](#10-ec判断os-エンジン)
11. [フロントエンド](#11-フロントエンド)
12. [外部プラットフォーム連携](#12-外部プラットフォーム連携)
13. [機能公開ロードマップ（Feature Unlock）](#13-機能公開ロードマップfeature-unlock)
14. [自動化・スケジューラ](#14-自動化スケジューラ)
15. [メール配信](#15-メール配信)
16. [送り状連携](#16-送り状連携)
17. [Webhook基盤](#17-webhook基盤)
18. [決済連携（Stripe）](#18-決済連携stripe)
19. [暗号化](#19-暗号化)
20. [セキュリティ](#20-セキュリティ)
21. [環境変数・シークレット](#21-環境変数シークレット)
22. [デプロイメント](#22-デプロイメント)

---

## 1. システム概要

ESCMSは、複数のECプラットフォームの注文・在庫・顧客・出荷を一元管理するマルチテナント型SaaSシステム。

**コア思想**: 「EC統合は無料、経営判断は有料」

| 階層 | 概要 |
|------|------|
| **ESCMS (Free)** | EC統合基盤 — 注文管理、在庫管理、出荷連携、顧客管理、同期 |
| **EC判断OS (Pro)** | 経営判断支援 — 機会損失計算、キャッシュヘルス、撤退判断、AI分析 |

**ブランド分離**: ESCMS（青テーマ）とEC判断OS（アンバー/オレンジテーマ）はドメインベースの環境変数で切り替え。単一アプリケーション内でのデュアルブランディング。

---

## 2. アーキテクチャ

### 2.1 全体構成図

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Client (React SPA)                          │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐              │
│  │Dashboard │ │ Orders   │ │ 判断OS   │ │ Admin    │ ...          │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘              │
│  Wouter Router │ TanStack Query │ Tailwind + Shadcn/UI            │
└───────────────────────────────┬─────────────────────────────────────┘
                                │ REST API (JSON)
┌───────────────────────────────┴─────────────────────────────────────┐
│                     Server (Express.js + TypeScript)                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│  │   Routes     │  │  Middleware   │  │   Auth       │              │
│  │ (API Layer)  │  │ (RBAC/Plan)  │  │ (Session)    │              │
│  └──────┬───────┘  └──────────────┘  └──────────────┘              │
│         │                                                           │
│  ┌──────┴───────┐  ┌──────────────┐  ┌──────────────┐              │
│  │  Services    │  │  OS Engines  │  │  Scheduler   │              │
│  │ (EC API連携) │  │ (分析・判断) │  │ (定時バッチ) │              │
│  └──────┬───────┘  └──────────────┘  └──────────────┘              │
│         │                                                           │
│  ┌──────┴───────┐                                                   │
│  │   Storage    │  ← Drizzle ORM                                    │
│  │ (Repository) │                                                   │
│  └──────┬───────┘                                                   │
└─────────┼───────────────────────────────────────────────────────────┘
          │
    ┌─────┴─────┐
    │ PostgreSQL │
    └───────────┘
```

### 2.2 レイヤー構成

| レイヤー | 責務 | 主要技術 |
|----------|------|---------|
| Presentation | SPA, UI/UX | React, Tailwind, Shadcn, Recharts |
| API / Controller | エンドポイント管理、認証 | Express, Passport, Zod |
| Business Logic | エンジン、ユースケース | TypeScript, OpenAI |
| Data Access | リポジトリパターン | Drizzle ORM, `storage.ts` |
| Persistence | データ保存 | PostgreSQL |
| Integration | 外部プラットフォーム同期 | Shopify, Amazon SP-API, Stripe |

---

## 3. ディレクトリ構成

```
/
├── client/                    # フロントエンド (React SPA)
│   └── src/
│       ├── pages/             # 各画面コンポーネント (40+ファイル)
│       ├── components/        # 共通UIコンポーネント
│       │   └── ui/            # Shadcn/UI プリミティブ
│       ├── hooks/             # カスタムフック
│       └── lib/               # ユーティリティ (queryClient, theme)
│
├── server/                    # バックエンド (Express)
│   ├── routes/                # APIルート定義 (ドメイン別分割)
│   │   ├── index.ts           # ルート集約・マウント
│   │   ├── order-routes.ts    # 注文・出荷
│   │   ├── product-routes.ts  # 商品・在庫
│   │   ├── analytics-routes.ts # 分析
│   │   ├── customer-routes.ts # 顧客
│   │   ├── os-routes.ts       # EC判断OS
│   │   ├── platform-routes.ts # プラットフォーム設定・管理者設定
│   │   ├── store-routes.ts    # ストア接続
│   │   ├── support-routes.ts  # サポートチケット
│   │   └── ...                # その他ドメインルート
│   ├── services/              # ビジネスロジック・外部API連携
│   │   ├── sync-service.ts    # データ同期エンジン
│   │   ├── amazon-sp-api.ts   # Amazon SP-API
│   │   ├── shopify-api.ts     # Shopify API
│   │   ├── rakuten-api.ts     # 楽天 RMS API
│   │   ├── scheduler.ts       # スケジューラ
│   │   ├── automation-engine.ts # 自動化エンジン
│   │   ├── email-service.ts   # メール送信
│   │   └── ...                # 16+ EC プラットフォーム
│   ├── os/                    # EC判断OS コアエンジン
│   │   ├── engines/           # 分析エンジン群
│   │   ├── jobs/              # バッチジョブ
│   │   └── repositories/     # OS専用データアクセス
│   ├── usecases/              # ユースケース層
│   │   └── helpers/           # オーナーシップガード等
│   ├── auth.ts                # 認証セットアップ
│   ├── middleware.ts          # RBAC・認可ミドルウェア
│   ├── storage.ts             # ストレージインターフェース・実装
│   ├── encryption.ts          # AES-256-GCM 暗号化
│   ├── db.ts                  # DB接続
│   ├── vite.ts                # Vite SSR統合
│   └── index.ts               # エントリーポイント
│
├── shared/                    # フロントエンド・バックエンド共有
│   ├── schema.ts              # Drizzle スキーマ定義 (2500+ 行)
│   └── models/
│       └── auth.ts            # 認証関連テーブル定義
│
├── docs/                      # ドキュメント
│   ├── technical/             # 技術仕様書
│   ├── api-setup/             # API設定ガイド
│   └── ...
│
├── drizzle.config.ts          # Drizzle 設定
├── vite.config.ts             # Vite 設定
├── tailwind.config.ts         # Tailwind 設定
├── tsconfig.json              # TypeScript 設定
└── package.json               # 依存関係定義
```

---

## 4. 技術スタック

### 4.1 フロントエンド

| カテゴリ | 技術 | バージョン |
|---------|------|-----------|
| フレームワーク | React | 18.x |
| ビルドツール | Vite | 5.x |
| 言語 | TypeScript | 5.x |
| ルーティング | Wouter | 3.x |
| 状態管理 | TanStack Query (React Query) | v5 |
| UIコンポーネント | Shadcn/UI (Radix UI) | - |
| スタイリング | Tailwind CSS | 3.x |
| アイコン | Lucide React, react-icons/si | - |
| グラフ | Recharts | 2.x |
| アニメーション | Framer Motion | 11.x |
| フォーム | React Hook Form + Zod resolver | - |

### 4.2 バックエンド

| カテゴリ | 技術 | バージョン |
|---------|------|-----------|
| ランタイム | Node.js | 20.x |
| フレームワーク | Express.js | 4.x |
| 言語 | TypeScript (ESM) | 5.x |
| ORM | Drizzle ORM | 0.x |
| バリデーション | Zod + drizzle-zod | 3.x |
| 認証 | Passport.js (Local strategy) | 0.7.x |
| セッション | express-session + connect-pg-simple | - |
| メール送信 | Nodemailer | 6.x |
| AI | OpenAI GPT-4o | - |
| 決済 | Stripe SDK | - |
| セキュリティ | Helmet, express-rate-limit | - |
| ファイル処理 | Multer | - |
| 暗号化 | Node.js crypto (AES-256-GCM) | 組み込み |

### 4.3 データベース

| 項目 | 値 |
|------|-----|
| DBMS | PostgreSQL |
| ORM | Drizzle ORM |
| マイグレーション | `drizzle-kit` (`db:push`) |
| セッション保存 | `connect-pg-simple` |

---

## 5. データベース設計

### 5.1 テーブル一覧（カテゴリ別）

#### コア・認証

| テーブル | 説明 | 主キー |
|---------|------|--------|
| `users` | ユーザーアカウント | `id` (varchar/UUID) |
| `sessions` | セッション保存 | `sid` (varchar) |
| `password_reset_tokens` | パスワードリセットトークン | `id` (varchar/UUID) |

#### 組織・管理

| テーブル | 説明 | 主キー |
|---------|------|--------|
| `organizations` | テナント組織 | `id` (varchar/UUID) |
| `organization_members` | ユーザー⇔組織紐付け | `id` (varchar/UUID) |
| `plan_configurations` | プラン設定 (Free/Standard/Pro) | `id` (varchar/UUID) |

#### ECデータ

| テーブル | 説明 | 主キー | FK |
|---------|------|--------|-----|
| `stores` | 接続済みECショップ | `id` | `organizationId` |
| `connections` | API認証情報・同期状態 | `id` | `storeId` |
| `orders` | 注文データ | `id` | `storeId`, `customerId` |
| `order_items` | 注文明細 | `id` | `orderId` |
| `products` | 商品マスタ | `id` | `organizationId` |
| `inventory` | 在庫情報 | `id` | `productId`, `storeId` |
| `customers` | 顧客マスタ | `id` | `organizationId` |
| `customer_identifiers` | 顧客識別子（プラットフォーム横断） | `id` | `customerId` |
| `shipments` | 出荷情報 | `id` | `orderId` |

#### 分析・判断OS

| テーブル | 説明 | 主キー |
|---------|------|--------|
| `insights` | 異常検知結果 (MAD/Z-score) | `id` |
| `alerts` | システムアラート | `id` |
| `os_profit_summaries` | 利益集計 | `id` |
| `os_opportunity_losses` | 機会損失計算結果 | `id` |
| `os_cash_health_scores` | キャッシュヘルススコア | `id` |
| `os_decision_actions` | 判断アクション推奨 | `id` |
| `os_trend_detections` | トレンド検知 | `id` |
| `daily_summaries` | 日次サマリー | `id` |
| `dependency_snapshots` | 依存度スナップショット (HHI) | `id` |
| `inventory_snapshots` | 在庫日次スナップショット | `id` |

#### 自動化・連携

| テーブル | 説明 | 主キー |
|---------|------|--------|
| `automation_rules` | 自動化ルール定義 | `id` |
| `automation_logs` | 自動化実行ログ | `id` |
| `email_templates` | メールテンプレート | `id` |
| `email_logs` | メール送信ログ | `id` |
| `sku_mappings` | SKUマッピング | `id` |
| `webhook_subscriptions` | Webhook購読設定 | `id` |
| `webhook_deliveries` | Webhook配信履歴 | `id` |
| `sync_logs` | 同期ログ | `id` |

#### 出荷・倉庫

| テーブル | 説明 | 主キー |
|---------|------|--------|
| `yupuri_batches` | ゆうプリRバッチ | `id` |
| `carrier_drive_folders` | 送り状自動化フォルダ設定 | `id` |
| `warehouses` | 倉庫マスタ | `id` |
| `warehouse_shipments` | 倉庫出荷依頼 | `id` |

#### 仕入・発注

| テーブル | 説明 | 主キー |
|---------|------|--------|
| `suppliers` | 仕入先マスタ | `id` |
| `purchase_orders` | 発注書 | `id` |
| `purchase_order_items` | 発注明細 | `id` |

#### サポート

| テーブル | 説明 | 主キー |
|---------|------|--------|
| `support_tickets` | サポートチケット | `id` |
| `ticket_replies` | チケット返信 | `id` |
| `support_menus` | サポート商品メニュー | `id` |
| `support_purchases` | サポート購入履歴 | `id` |

#### 広告・価格

| テーブル | 説明 | 主キー |
|---------|------|--------|
| `ad_costs` | 広告費用 | `id` |
| `price_rules` | 価格自動ルール | `id` |
| `price_rule_logs` | 価格ルール実行ログ | `id` |

#### 機能公開・アップセル

| テーブル | 説明 | 主キー |
|---------|------|--------|
| `feature_unlocks` | 機能解放状態 | `id` |
| `activity_tracking` | アクティビティ追跡 | `id` |
| `app_notifications` | アプリ内通知 | `id` |
| `global_triggers` | Phase 3 グローバルトリガー | `id` |
| `org_phase3_unlocks` | Phase 3 組織別解放状態 | `id` |
| `upsell_scores` | アップセルスコア | `id` |
| `upsell_offers` | アップセルオファー | `id` |

#### システム

| テーブル | 説明 | 主キー |
|---------|------|--------|
| `system_settings` | グローバル設定 (KVS) | `key` (varchar) |
| `applications` | 申し込み・相談フォーム | `id` |
| `inquiries` | 問い合わせ | `id` |
| `subscriptions` | Stripeサブスクリプション | `id` |
| `listing_templates` | 出品テンプレート | `id` |
| `commitrev_configs` | CommitRev連携設定 | `id` |

### 5.2 主要リレーション

```
organizations ──┬── organization_members ── users
                ├── stores ── connections
                │     ├── orders ── order_items
                │     │     └── shipments
                │     └── inventory
                ├── products ── sku_mappings
                ├── customers ── customer_identifiers
                ├── support_tickets ── ticket_replies
                ├── suppliers ── purchase_orders ── purchase_order_items
                └── warehouses ── warehouse_shipments
```

### 5.3 型定義パターン（Drizzle-Zod）

```typescript
// テーブル定義
export const orders = pgTable("orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  storeId: varchar("store_id").notNull(),
  // ...
});

// Insert スキーマ（自動生成フィールドを除外）
export const insertOrderSchema = createInsertSchema(orders)
  .omit({ id: true, createdAt: true, updatedAt: true });

// 型エクスポート
export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;

// 拡張型（フロントエンド用）
export type OrderWithItems = Order & {
  items: OrderItem[];
  shipment: Shipment | null;
  store: Store | null;
  customer: Customer | null;
};
```

---

## 6. 認証・認可

### 6.1 認証フロー

```
POST /api/auth/login
  │
  ├── Zodスキーマバリデーション (email, password)
  ├── レート制限チェック (5回/ウィンドウ)
  ├── アカウントロックチェック (15分間)
  ├── bcrypt パスワード照合
  ├── セッションID再生成 (session fixation 防止)
  └── セッション保存 (PostgreSQL connect-pg-simple)
```

- **セッション管理**: `express-session` + `connect-pg-simple` → `sessions` テーブル
- **パスワードハッシュ**: `bcrypt` (salt rounds: 10)
- **レート制限**: 最大5回/ウィンドウ
- **アカウントロック**: 15分間
- **公開登録**: 無効（`system_admin` のみがユーザー作成可能）

### 6.2 4階層ロールモデル

| ロール | スコープ | 権限 |
|--------|---------|------|
| `system_admin` | システム全体 | 全機能アクセス、テナント管理、ユーザー作成 |
| `org_admin` | 組織内 | 組織内全機能、メンバー管理、プラン管理 |
| `staff` | 組織内（ページ単位制限） | `allowedPages` + `pagePermissions` で制御 |
| `member` | 組織内（最小権限） | View権限のみ |

### 6.3 ページレベルパーミッション

`staff` ロールは `organization_members.pagePermissions` (JSONB) で詳細制御:

```typescript
type PagePermissions = {
  [pageKey: string]: "view" | "edit" | "full";
};

// 例:
{
  "orders": "full",
  "products": "edit",
  "analytics": "view",
  "members": null  // アクセス不可
}
```

### 6.4 認可ミドルウェア

| ミドルウェア | 用途 | チェック内容 |
|-------------|------|------------|
| `requireAuth` | 認証済みチェック | `req.isAuthenticated()` |
| `requireSystemAdmin` | システム管理者限定 | `role === "system_admin"` |
| `requireOrgAdmin` | 組織管理者限定 | `role in ["org_admin", "system_admin"]` |
| `requireStaffPermission(page, level)` | ページレベル権限 | `pagePermissions[page] >= level` |

### 6.5 プランベースアクセス制御

```typescript
const plan = await getUserOrgPlan(req);  // "free" | "standard" | "pro"

// Pro機能のガード例
if (plan !== "pro") {
  return res.status(403).json({ error: "Pro プランが必要です" });
}
```

---

## 7. マルチテナント設計

### 7.1 データ分離

全テナントデータテーブルに `organization_id` カラムを付与し、論理的に分離。

```typescript
// クエリ時の分離
const orders = await db.query.orders.findMany({
  where: eq(orders.organizationId, orgId),
});
```

### 7.2 オーナーシップガード

`server/usecases/helpers/ownership-guards.ts` で一元管理:

```typescript
// ストアの所有権チェック
export async function getStoreWithOwnershipCheck(storeId: string, orgId: string) {
  const store = await storage.getStore(storeId);
  if (!store || store.organizationId !== orgId) {
    throw new Error("アクセス権がありません");
  }
  return store;
}

// 注文の所有権チェック（ストア経由）
export async function getOrderWithOwnershipCheck(orderId: string, orgId: string) { ... }
```

### 7.3 組織ID取得

```typescript
// middleware.ts
export function getUserOrgId(req: Request): string {
  // 認証済みユーザーのメンバーシップから組織IDを取得
  const membership = req.user.memberships[0];
  return membership.organizationId;
}
```

---

## 8. APIエンドポイント一覧

### 8.1 認証

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| POST | `/api/auth/register` | ユーザー登録（管理者のみ） | SystemAdmin |
| POST | `/api/auth/login` | ログイン | 不要 |
| POST | `/api/auth/logout` | ログアウト | Auth |
| GET | `/api/auth/user` | 認証ユーザー情報取得 | Auth |
| POST | `/api/auth/change-password` | パスワード変更 | Auth |
| POST | `/api/auth/request-reset` | パスワードリセット要求 | 不要 |
| POST | `/api/auth/reset-password` | パスワードリセット実行 | 不要 |
| POST | `/api/auth/totp/verify-login` | TOTP認証コード検証（ログイン2段階目） | 不要 |
| GET | `/api/auth/totp/status` | TOTP有効状態取得 | Auth |
| POST | `/api/auth/totp/setup` | TOTP初期設定（QRコード生成） | Auth |
| POST | `/api/auth/totp/verify-setup` | TOTPセットアップ確認 | Auth |
| POST | `/api/auth/totp/disable` | TOTP無効化 | Auth |
| GET | `/api/auth/totp/backup-codes` | バックアップコード取得 | Auth |
| POST | `/api/auth/totp/backup-codes/regenerate` | バックアップコード再生成 | Auth |

### 8.2 注文・出荷

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/orders` | 注文一覧（フィルター対応） | Staff |
| GET | `/api/orders/:id` | 注文詳細 | Staff |
| POST | `/api/orders/bulk-status` | 一括ステータス更新 | Staff |
| GET | `/api/shipments` | 出荷一覧 | Staff |
| POST | `/api/orders/:id/shipment` | 出荷作成 | Staff |
| POST | `/api/orders/bulk-shipment` | 一括出荷作成 | Staff |
| GET | `/api/sync-logs` | 同期ログ | Staff |

### 8.3 商品・在庫

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/products` | 商品一覧 | Staff |
| GET | `/api/products/stats` | 商品統計 | Staff |
| GET | `/api/products/:id` | 商品詳細 | Staff |
| POST | `/api/products/import-csv` | CSV一括インポート | Staff |
| PATCH | `/api/products/:id` | 商品更新 | Staff |
| PUT | `/api/products/:productId/inventory` | 在庫更新 | Staff |
| GET | `/api/sku-mappings` | SKUマッピング一覧 | Feature Gate |

### 8.4 顧客

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/customers` | 顧客一覧 | Feature Gate |
| GET | `/api/customers/:id` | 顧客詳細 | Feature Gate |
| POST | `/api/customers/merge` | 顧客手動マージ | Feature Gate |
| GET | `/api/customers/duplicates/candidates` | 重複候補検出 | Feature Gate |
| POST | `/api/customers/auto-merge` | 自動マージ実行 | Feature Gate |

### 8.5 分析

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/analytics/summary` | サマリー | Feature Gate |
| GET | `/api/analytics/revenue-trend` | 売上推移 | Feature Gate |
| GET | `/api/analytics/top-products` | 売上上位商品 | Feature Gate |
| GET | `/api/analytics/profit-analysis` | 利益分析 | Standard+ |
| GET | `/api/analytics/customer-ltv` | 顧客LTV分析 | Standard+ |
| GET/POST | `/api/analytics/ad-costs` | 広告費用管理 | Standard+ |

### 8.6 EC判断OS

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/os/v1/alerts` | アラート一覧 | Staff |
| GET | `/api/os/v1/alerts/stats` | アラート統計 | Staff |
| PATCH | `/api/os/v1/alerts/:id/status` | アラートステータス更新 | Staff |
| POST | `/api/os/v1/alerts/run-detection` | 手動検知実行 | Staff |
| GET | `/api/os/v1/dependency-analysis` | 依存度分析 | Staff |
| POST | `/api/os/v1/dependency-analysis/calculate` | 依存度計算実行 | Staff |
| GET | `/api/os/v1/insights` | インサイト一覧 | Staff |
| GET/PUT | `/api/os/v1/engine-config` | エンジン設定 | OrgAdmin |
| POST | `/api/os/v1/decision-os/run` | 判断OS実行 | Pro |
| GET | `/api/os/v1/decision-os/latest` | 最新結果取得 | Pro |
| POST | `/api/os/v1/decision-os/actions/:id/execute` | アクション実行 | Pro |

### 8.7 ストア接続

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/stores` | ストア一覧 | Staff |
| POST | `/api/stores` | ストア接続追加 | Staff |
| POST | `/api/stores/:id/sync` | 手動同期実行 | Staff |
| POST | `/api/stores/:id/test-connection` | 接続テスト | Staff |
| GET | `/api/platforms` | 対応プラットフォーム一覧 | Staff |

### 8.8 自動化

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET | `/api/automation-rules` | ルール一覧 | Staff |
| POST | `/api/automation-rules` | ルール作成 | Staff |
| PATCH | `/api/automation-rules/:id/toggle` | ルール有効/無効 | Staff |
| GET | `/api/email-templates` | メールテンプレート一覧 | Staff |

### 8.9 管理者設定

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| GET/PUT | `/api/admin/settings/smtp` | SMTP設定 | SystemAdmin |
| POST | `/api/admin/settings/smtp/test` | SMTP接続テスト | SystemAdmin |
| GET/PUT | `/api/admin/settings/autoreply-templates` | 自動返信テンプレート | SystemAdmin |
| GET/PUT | `/api/admin/settings/amazon-sp-api` | Amazon SP-API設定 | SystemAdmin |
| GET | `/api/admin/applications` | 申し込み一覧 | SystemAdmin |
| POST | `/api/admin/applications/:id/contract` | 成約処理（アカウント自動作成） | SystemAdmin |
| GET | `/api/admin/tickets` | 全チケット一覧 | SystemAdmin |
| GET | `/api/admin/global-triggers` | Phase 3トリガー管理 | SystemAdmin |

### 8.10 公開API

| メソッド | パス | 説明 | 認証 |
|---------|------|------|------|
| POST | `/api/applications` | 申し込みフォーム送信 | 不要（レート制限） |
| GET | `/api/v1/*` | Public API (APIキー認証) | APIキー |

### 8.11 その他

| メソッド | パス | 説明 |
|---------|------|------|
| GET/POST | `/api/warehouses` | 倉庫管理 |
| GET/POST | `/api/inventory-sync/*` | 在庫プッシュ同期 |
| GET | `/api/feature-unlocks` | 機能解放状態取得 |
| GET | `/api/downloads/*` | CSV/Excelエクスポート |
| GET/POST | `/api/carrier-auto/*` | 送り状自動化 |
| GET/POST | `/api/upsell/*` | アップセル管理 |
| GET/POST | `/api/support/*` | サポートチケット |
| GET/POST | `/api/price-rules/*` | 価格自動ルール |

---

## 9. サービス層

### 9.1 ECプラットフォーム連携サービス

| サービス | ファイル | 対応プラットフォーム |
|---------|---------|-------------------|
| `AmazonSpApiClient` | `amazon-sp-api.ts` | Amazon JP / US |
| `ShopifyApiClient` | `shopify-api.ts` | Shopify |
| `RakutenApiClient` | `rakuten-api.ts` | 楽天市場 |
| `YahooShoppingApiClient` | `yahoo-shopping-api.ts` | Yahoo!ショッピング |
| `EbayApiClient` | `ebay-api.ts` | eBay |
| `EtsyApiClient` | `etsy-api.ts` | Etsy |
| `BaseApiClient` | `base-api.ts` | BASE |
| `ColorMeApiClient` | `colorme-api.ts` | カラーミーショップ |
| `Qoo10ApiClient` | `qoo10-api.ts` | Qoo10 |
| `WixApiClient` | `wix-api.ts` | WIX |
| `MakeShopApiClient` | `makeshop-api.ts` | MakeShop |
| `AuPayApiClient` | `aupay-api.ts` | au PAYマーケット |
| `MercariApiClient` | `mercari-api.ts` | メルカリShops |
| `StoresApiClient` | `stores-api.ts` | STORES |
| `FutureShopApiClient` | `futureshop-api.ts` | futureshop |

### 9.2 ビジネスロジックサービス

| サービス | ファイル | 機能 |
|---------|---------|------|
| `SyncService` | `sync-service.ts` | 外部プラットフォームからのデータ同期 |
| `AutomationEngine` | `automation-engine.ts` | イベントベース自動化ルール実行 |
| `EmailService` | `email-service.ts` | メール送信（テナント/システム） |
| `CarrierCsvService` | `carrier-csv-service.ts` | 送り状CSV生成・解析 |
| `ShipmentService` | `shipment-service.ts` | 出荷確認・外部連携 |
| `WarehouseService` | `warehouse-service.ts` | 倉庫連携 (FBA/OpenLogi/StockCrew) |
| `InventoryPushService` | `inventory-push-service.ts` | 在庫プッシュ同期 |
| `PriceRuleService` | `price-rule-service.ts` | 価格自動ルール計算 |
| `PriceUpdateService` | `price-update-service.ts` | プラットフォーム価格更新 |
| `ProductListingService` | `product-listing-service.ts` | マルチプラットフォーム商品出品 |
| `MessageService` | `message-service.ts` | 統合メッセージ送信 |
| `ReviewService` | `review-service.ts` | 統合レビュー管理 |
| `ReturnRefundService` | `return-refund-service.ts` | 返品・返金処理 |
| `WebhookService` | `webhook-service.ts` | HMAC署名付きWebhook配信 |
| `CommitRevService` | `commitrev-service.ts` | パートナー追跡連携 |
| `StripeService` | `stripe-service.ts` | 決済・サブスクリプション管理 |
| `GoogleDriveService` | `google-drive-service.ts` | ファイルストレージ連携 |
| `FeatureUnlockEngine` | `feature-unlock-engine.ts` | Phase 2 機能解放判定 |
| `GlobalTriggerEngine` | `global-trigger-engine.ts` | Phase 3 グローバルトリガー |
| `UpsellEngine` | `upsell-engine.ts` | アップセルスコアリング |
| `PlanConfigService` | `plan-config-service.ts` | プラン設定管理 |
| `Scheduler` | `scheduler.ts` | 定期バッチ・同期スケジューラ |

---

## 10. EC判断OS エンジン

`server/os/engines/` に配置。Proプラン向け高度分析機能。

### 10.1 エンジン一覧

| エンジン | ファイル | 機能 |
|---------|---------|------|
| Decision Engine | `decision-engine.ts` | 統合判断エンジン（全エンジン統合実行） |
| Opportunity Loss | `opportunity-loss.ts` | 欠品・広告停止による機会損失計算 |
| Cash Health | `cash-health.ts` | キャッシュフロー健全性スコア |
| Pullback Decision | `pullback-decision.ts` | 撤退判断（商品/広告の停止推奨） |
| Trend Detection | `trend-detection.ts` | 劣化トレンド検知 |
| Priority Ranking | `priority-ranking.ts` | 優先度ランキング |
| Insight Engine | `insight-engine.ts` | 異常検知 (Z-score, DOW調整) |
| Dependency Analysis | `dependency-analysis.ts` | 集中度分析 (HHI) |
| Inventory History | `inventory-history.ts` | 在庫日次スナップショット |
| Inventory Optimization | `inventory-optimization.ts` | ABC分析, 発注点計算 |
| AI Analysis | `ai-analysis.ts` | GPT-4o連携 自然言語分析 |
| Simulation | `simulation.ts` | What-ifシナリオシミュレーション |
| Explanation Generator | `explanation-generator.ts` | 結果→自然言語変換 (XAI) |
| Engine Config | `engine-config.ts` | 組織別パラメータ管理 |

### 10.2 エンジン実行フロー

```
POST /api/os/v1/decision-os/run
  │
  ├── Profit Aggregation (日次バッチ)
  ├── Opportunity Loss 計算
  ├── Cash Health スコアリング
  ├── Trend Detection (劣化検知)
  ├── Pullback Decision (撤退判断)
  ├── Priority Ranking
  ├── Explanation Generation (XAI)
  └── 結果保存 (os_* テーブル群)
```

### 10.3 Insight Engine 統計手法

```
異常検知:
  MAD (Median Absolute Deviation) ベース
  Robust Z-score = 0.6745 × (x - median) / MAD
  曜日調整 (DOW coefficient)
  severity判定: |Z| > 3.0 → critical, > 2.5 → high, > 2.0 → medium
```

---

## 11. フロントエンド

### 11.1 ページ一覧

| カテゴリ | ページ | ルート | アクセス制御 |
|---------|--------|--------|------------|
| **コア運用** | ダッシュボード | `/` | StaffGuard |
| | 注文管理 | `/orders` | StaffGuard |
| | 注文詳細 | `/orders/:id` | StaffGuard |
| | 出荷管理 | `/shipments` | StaffGuard |
| | 商品管理 | `/products` | StaffGuard |
| | 顧客管理 | `/customers` | FeatureGate |
| **EC判断OS** | Decision OS | `/decision-os` | StaffGuard (Pro) |
| | AI分析 | `/ai-analysis` | StaffGuard (Pro) |
| | 在庫最適化 | `/inventory-optimization` | StaffGuard (Pro) |
| **分析** | 売上分析 | `/analytics` | FeatureGate |
| | レポート | `/reports` | FeatureGate |
| | 広告費用 | `/ad-costs` | FeatureGate |
| | 依存度分析 | `/dependency-analysis` | FeatureGate |
| **接続・設定** | EC接続 | `/connections` | StaffGuard |
| | メンバー管理 | `/members` | AdminOnlyGuard |
| | 設定 | `/settings` | StaffGuard |
| | 自動化ルール | `/automation-rules` | StaffGuard |
| | Webhook | `/webhooks` | StaffGuard |
| **管理者** | 管理パネル | `/admin/:section` | SystemAdminGuard |
| **公開** | ランディングページ | `/landing` | 不要 |
| | ログイン | `/auth` | 不要 |
| | 申し込み | `/apply` | 不要 |
| | マニュアル | `/manual` | 不要 |

### 11.2 共通コンポーネント

| コンポーネント | ファイル | 機能 |
|--------------|---------|------|
| `AppSidebar` | `app-sidebar.tsx` | ナビゲーションメニュー（ロール・プラン対応） |
| `ConnectionWizard` | `connection-wizard.tsx` | EC接続ウィザード |
| `FeatureGate` | `feature-gate.tsx` | 機能ゲート |
| `StatusBadge` | `status-badge.tsx` | 注文ステータスバッジ |
| `NotificationBell` | `notification-bell.tsx` | 通知ベル |
| `UpsellNotification` | `upsell-notification.tsx` | アップセル通知 |
| `StoreSelector` | `store-selector.tsx` | ストア絞り込み |

### 11.3 状態管理パターン

```typescript
// データフェッチ (TanStack Query v5)
const { data, isLoading } = useQuery({
  queryKey: ["/api/orders"],
  // queryFn はデフォルトフェッチャーで自動設定
});

// ミューテーション
const mutation = useMutation({
  mutationFn: async (data) => {
    const res = await apiRequest("POST", "/api/orders/bulk-status", data);
    return res.json();
  },
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
  },
});
```

### 11.4 テーマ・スタイリング

- **ライト/ダークモード**: CSS変数 + `darkMode: ["class"]`
- **カラーパレット**:
  - ESCMS: 青系 (`#2563eb` ベース)
  - EC判断OS: アンバー/オレンジ系
- **タイポグラフィ**: 日本語フォント優先（Hiragino, Meiryo, sans-serif）

---

## 12. 外部プラットフォーム連携

### 12.1 対応プラットフォーム (16)

| # | プラットフォーム | API種別 | 認証方式 | OAuth対応 |
|---|----------------|---------|---------|-----------|
| 1 | Amazon JP | SP-API | OAuth2 + AWS Signature | システムOAuth |
| 2 | Amazon US | SP-API | OAuth2 + AWS Signature | システムOAuth |
| 3 | Shopify | Admin REST/GraphQL API | OAuth2 | システムOAuth |
| 4 | 楽天市場 | RMS API | Service Secret | なし |
| 5 | Yahoo!ショッピング | REST API | OAuth2 | なし |
| 6 | BASE | REST API | OAuth2 | システムOAuth |
| 7 | カラーミーショップ | REST API | OAuth2 | システムOAuth |
| 8 | eBay | REST API | OAuth2 | システムOAuth |
| 9 | Etsy | Open API v3 | OAuth2 + PKCE | システムOAuth |
| 10 | Qoo10 | REST API | API Key | なし |
| 11 | WIX | eCommerce API | OAuth2 | なし |
| 12 | MakeShop | REST API | API Key | なし |
| 13 | au PAYマーケット | REST API | API Key | なし |
| 14 | メルカリShops | REST API | API Key | なし |
| 15 | STORES | REST API | API Key | なし |
| 16 | futureshop | REST API | API Key | なし |

### 12.2 同期対象データ

| データ種別 | 同期方向 | 頻度 |
|-----------|---------|------|
| 注文 | プラットフォーム → ESCMS | 15分間隔 |
| 商品 | 双方向 | 手動/自動 |
| 在庫 | 双方向 | プッシュ同期 |
| 顧客 | プラットフォーム → ESCMS | 注文同期時 |
| 出荷 | ESCMS → プラットフォーム | 出荷確定時 |

### 12.3 システムレベル認証情報

`system_settings` テーブルに保存（暗号化対応）:

| プラットフォーム | システム設定キー |
|----------------|----------------|
| Amazon SP-API | `sp_api_client_id`, `sp_api_client_secret`, `sp_api_aws_access_key`, `sp_api_aws_secret_key`, `sp_api_application_id` |
| BASE | `base_client_id`, `base_client_secret` |
| Shopify | `shopify_api_key`, `shopify_api_secret` |
| eBay | `ebay_app_id`, `ebay_cert_id`, `ebay_ru_name` |
| Etsy | `etsy_api_keystring` |
| ColorMe | `colorme_client_id`, `colorme_client_secret` |

テナント固有の認証情報は `connections.additionalData` (JSONB) または `connections.accessToken` / `connections.refreshToken` に保存。

### 12.4 認証情報マージ

```typescript
// server/services/credential-merge.ts
export function mergeSystemCredentialsForPlatform(
  platform: string,
  tenantCredentials: Record<string, string>
): Record<string, string> {
  // システム設定 + テナント設定を統合
  // テナント設定が優先
}
```

---

## 13. 機能公開ロードマップ（Feature Unlock）

### 13.1 3フェーズ構成

```
Phase 1 (即時解放: 9機能)
  └─ dashboard, orders, connections, shipments, products,
     members, support, manual, sync_logs

Phase 2 (行動ベース解放: 8機能)
  └─ customers, analytics, reports, sku_mappings,
     csv_export, carrier, email_automation, alerts

Phase 3 (グローバルトリガー: 7機能)
  └─ trigger_100  → insights
     trigger_300  → dependency_analysis, inventory_history
     trigger_500  → warehouses
     trigger_1000 → listing_templates, purchase_orders, customer_merge
```

### 13.2 Phase 2 判定ロジック

`server/services/feature-unlock-engine.ts`:

```typescript
const ACTIVITY_FEATURE_MAP = {
  first_order_sync:    ["customers"],
  first_product_sync:  ["sku_mappings"],
  first_csv_export:    ["csv_export"],
  first_carrier_use:   ["carrier"],
  first_email_send:    ["email_automation"],
  store_count_3:       ["reports"],
  daily_check:         ["analytics", "alerts"],  // 24時間バッチ
};
```

`daily_check` は `days_since_first_sync` ベース:
- `analytics`: 初回同期から7日経過
- `alerts`: 初回同期から14日経過

### 13.3 Phase 3 判定ロジック

`server/services/global-trigger-engine.ts`:

```typescript
// 全アクティブ組織数 >= トリガー値 → 全組織に機能解放
async function checkGlobalTriggers() {
  const activeOrgCount = await getActiveOrganizationCount();
  // trigger_100, trigger_300, trigger_500, trigger_1000 を順次チェック
}
```

### 13.4 スケジュール

| チェック種別 | 間隔 | 初回実行 |
|-------------|------|---------|
| Phase 2 (行動ベース) | イベント発生時 + 1時間バッチ | - |
| Phase 2 (daily_check) | 24時間 | 起動90秒後 |
| Phase 3 (グローバル) | 1時間バッチ | - |

---

## 14. 自動化・スケジューラ

### 14.1 スケジューラ (`server/services/scheduler.ts`)

| ジョブ | 間隔 | 処理内容 |
|-------|------|---------|
| 自動同期 | 15分 | 全ストアの注文同期 |
| Feature Unlock チェック | 1時間 | Phase 2/3 解放判定 |
| Daily Unlock Check | 24時間 | `days_since_first_sync` ベース判定 |
| 利益集計バッチ | 毎日 JST 03:00 | `os_profit_summaries` 集計 |
| アップセルスコアリング | 毎日 JST 02:00 | テナントアップセルスコア計算 |
| Phase 3 トリガーシード | 起動時 | グローバルトリガーレコード初期化 |

### 14.2 自動化ルールエンジン

```typescript
// server/services/automation-engine.ts
// イベント駆動型ルール実行

トリガー:
  - order_created    (注文作成時)
  - order_updated    (注文更新時)
  - shipment_completed (出荷完了時)

アクション:
  - status_change     (ステータス変更)
  - add_note          (メモ追加)
  - send_email        (メール送信)
  - add_tag           (タグ追加)
  - webhook           (Webhook送信)
  - warehouse_ship    (倉庫出荷)

条件マッチ:
  - フィールド比較 (equals, contains, greater_than, etc.)
  - 複数条件 AND/OR 組み合わせ
```

---

## 15. メール配信

### 15.1 メール送信方式

| メソッド | 用途 | SMTP解決 | ログ記録 |
|---------|------|---------|---------|
| `EmailService.sendEmail(orgId, ...)` | テナント向けメール | テナント → システム(2段階) | `email_logs` テーブル |
| `EmailService.sendSystemEmail(...)` | システムメール（フォーム自動返信等） | システムのみ | なし（console.error） |
| `EmailService.sendTemplateEmail(orgId, ...)` | テンプレートメール | テナント → システム | `email_logs` テーブル |

### 15.2 自動返信テンプレート

申し込み・相談フォーム送信時の自動返信。管理画面から件名・本文を編集可能。

| system_settings キー | 用途 |
|---------------------|------|
| `autoreply_application_subject` | 申し込み自動返信 件名 |
| `autoreply_application_body` | 申し込み自動返信 本文(HTML) |
| `autoreply_consultation_subject` | 相談自動返信 件名 |
| `autoreply_consultation_body` | 相談自動返信 本文(HTML) |

利用可能変数: `{{担当者名}}`, `{{会社名}}`, `{{メールアドレス}}`, `{{電話番号}}`, `{{受付番号}}`, `{{種別}}`

詳細: [docs/technical/autoreply-email-spec.md](./autoreply-email-spec.md)

---

## 16. 送り状連携

### 16.1 対応キャリア

| キャリア | 方式 | CSV形式 |
|---------|------|---------|
| ヤマト運輸 | B2クラウド CSV | 半自動 / Google Drive自動化 |
| 佐川急便 | e飛伝 CSV | 半自動 / Google Drive自動化 |
| 日本郵便 | ゆうプリR CSV | 半自動 / Google Drive自動化 |

### 16.2 処理フロー

```
注文選択 → CSV出力 → 外部ソフト(B2/e飛伝/ゆうプリR)
  → 結果CSV取込 → 追跡番号抽出 → 出荷レコード作成
  → ECプラットフォームへ出荷通知
```

### 16.3 Google Drive自動化

```
ESCMS → CSV出力 → Google Drive (input/)
  → 外部EXE/PAD が処理
  → 結果CSV → Google Drive (output/)
  → ESCMS がポーリング → 自動取込
```

---

## 17. Webhook基盤

### 17.1 Webhook配信仕様

| 項目 | 値 |
|------|-----|
| 署名方式 | HMAC-SHA256 (`X-Webhook-Signature` ヘッダー) |
| ペイロード | JSON |
| リトライ | 最大3回（指数バックオフ） |
| タイムアウト | 30秒 |
| 配信ログ | `webhook_deliveries` テーブル |

### 17.2 イベント種別

```
order.created, order.updated, order.shipped,
shipment.created, shipment.completed,
product.updated, inventory.low_stock
```

---

## 18. 決済連携（Stripe）

### 18.1 機能

| 機能 | エンドポイント |
|------|--------------|
| チェックアウト | Stripe Checkout Session |
| サブスクリプション | Stripe Subscriptions |
| Webhook受信 | Stripe Webhook Events |

### 18.2 プラン体系

| プラン | 月額 | 主要機能 |
|-------|------|---------|
| Free | ¥0 | EC統合基盤、基本管理機能 |
| Standard | 有料 | 利益分析、広告費管理、価格ルール |
| Pro | 有料 | EC判断OS全機能、AI分析、シミュレーション |

---

## 19. 暗号化

### 19.1 方式

| 項目 | 値 |
|------|-----|
| アルゴリズム | AES-256-GCM |
| IV長 | 16バイト（ランダム生成） |
| 認証タグ | GCMモード自動生成 |
| キー導出 | `crypto.scryptSync(ENCRYPTION_KEY, "salt", 32)` |
| 保存形式 | `{iv_hex}:{authTag_hex}:{ciphertext_hex}` |

### 19.2 暗号化対象

| 対象 | 保存場所 |
|------|---------|
| SMTP パスワード | `system_settings` (`is_encrypted: true`) |
| EC プラットフォーム API シークレット | `system_settings` (`is_encrypted: true`) |
| ストア接続トークン | `connections.accessToken` / `refreshToken` |
| 倉庫 API キー | `warehouses.credentials` (JSONB) |

### 19.3 環境変数

```
ENCRYPTION_KEY  ... 暗号化キー (本番環境必須)
                    未設定時: 開発環境のみフォールバックキー使用
                    本番では起動時にエラーをスロー
```

---

## 20. セキュリティ

### 20.1 対策一覧

| 脅威 | 対策 | 実装 |
|------|------|------|
| ブルートフォース | レート制限 + アカウントロック | `express-rate-limit`, 15分ロック |
| セッション固定 | ログイン時セッションID再生成 | `req.session.regenerate()` |
| XSS | Helmit ヘッダー + HTMLエスケープ | `helmet()`, `esc()` |
| CSRF | Same-site Cookie | セッション設定 |
| SQLインジェクション | Drizzle ORM (パラメータ化クエリ) | ORM経由のみ |
| 認証情報漏洩 | AES-256-GCM暗号化 | `server/encryption.ts` |
| 権限昇格 | RBAC + オーナーシップガード | `middleware.ts` + `ownership-guards.ts` |
| API乱用 | レート制限 | エンドポイント別設定 |
| 情報漏洩 | テナントデータ分離 | `organizationId` フィルタリング |

### 20.2 HTTPセキュリティヘッダー

Helmet.js による自動設定:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Strict-Transport-Security`
- `X-XSS-Protection`
- CSP (Content Security Policy)

---

## 21. 環境変数・シークレット

### 21.1 必須環境変数

| 変数名 | 用途 | 必須 |
|--------|------|------|
| `DATABASE_URL` | PostgreSQL接続文字列 | 必須 |
| `SESSION_SECRET` | セッション署名キー | 必須 |
| `ENCRYPTION_KEY` | AES暗号化キー | 本番必須 |

### 21.2 オプション環境変数

| 変数名 | 用途 |
|--------|------|
| `OPENAI_API_KEY` | AI分析 (Pro) |
| `STRIPE_SECRET_KEY` | 決済連携 |
| `STRIPE_PUBLISHABLE_KEY` | フロントエンド決済 |
| `NODE_ENV` | 環境識別 (`development` / `production`) |
| `REPLIT_DEPLOYMENT` | Replitデプロイ検知 (`"1"`) |

---

## 22. デプロイメント

### 22.1 開発環境

```bash
npm run dev
# → tsx server/index.ts
# Express (API) + Vite (フロントエンド) 同一ポート (5000)
```

### 22.2 本番環境

```bash
npm run build    # Viteビルド (client) + esbuildバンドル (server)
npm run start    # Node.js 本番サーバー起動
```

### 22.3 データベースマイグレーション

```bash
npm run db:push       # Drizzleスキーマ → PostgreSQL同期
npm run db:push --force  # 破壊的変更を含む場合
```

### 22.4 ヘルスチェック

本番デプロイ時、Replitが自動的にヘルスチェックを実行。HTTPレスポンス 200 を返すことで正常稼働を確認。

### 22.5 Graceful Shutdown

```typescript
// server/index.ts
process.on("SIGTERM", async () => {
  // 進行中リクエストの完了を待機
  // DB接続クローズ
  // プロセス終了
});
```

---

## 付録

### A. 関連ドキュメント

| ドキュメント | パス |
|-------------|------|
| 自動返信メール技術仕様 | `docs/technical/autoreply-email-spec.md` |
| 機能公開ロードマップ仕様 | `docs/feature-unlock-spec.md` |
| 競合機能ロードマップ | `docs/roadmap-competitive-features.md` |
| 開発者セットアップガイド | `docs/developer-setup-guide.md` |
| アップセルモニターガイド | `docs/upsell-monitor-guide.md` |
| ゆうプリR連携仕様 | `docs/yupuri-exe-escms-integration-spec.md` |
| CommitRev Webhookガイド | `docs/commitrev-webhook-guide.md` |

### B. Storage インターフェース

`server/storage.ts` の `IStorage` インターフェースがDBアクセスの全CRUDメソッドを定義。各ルートはこのインターフェース経由でのみDBを操作する（直接クエリ禁止）。

```typescript
interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(data: InsertUser): Promise<User>;

  // Organizations
  getOrganization(id: string): Promise<Organization | undefined>;
  createOrganization(data: InsertOrganization): Promise<Organization>;

  // Orders
  getOrders(orgId: string, filters?: OrderFilters): Promise<OrderWithItems[]>;
  getOrder(id: string): Promise<OrderWithItems | undefined>;

  // Products
  getProducts(orgId: string): Promise<ProductWithInventory[]>;

  // System Settings
  getSystemSetting(key: string): Promise<SystemSetting | undefined>;
  setSystemSetting(key: string, value: string | null, isEncrypted?: boolean): Promise<SystemSetting>;

  // ... 200+ メソッド
}
```

### C. Public API (v1)

`/api/v1/*` パスで提供。APIキー認証、パーミッションスコーピング、レート制限対応。

```
Authorization: Bearer {api_key}
Content-Type: application/json
```
