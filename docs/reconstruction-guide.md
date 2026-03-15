# ESCMS — ゼロからの再構築ガイド

> このドキュメントは、コードとデータが完全に失われた最悪の状況からでも  
> ESCMS を再構築できるよう記録したものです。  
> 作成日: 2026-03

---

## 目次

1. [システム概要](#1-システム概要)
2. [技術スタック一覧](#2-技術スタック一覧)
3. [ディレクトリ構成](#3-ディレクトリ構成)
4. [データベース設計（全91テーブル）](#4-データベース設計全91テーブル)
5. [主要機能の実装仕様](#5-主要機能の実装仕様)
6. [外部サービス連携一覧](#6-外部サービス連携一覧)
7. [環境変数・シークレット一覧](#7-環境変数シークレット一覧)
8. [ゼロからのセットアップ手順](#8-ゼロからのセットアップ手順)
9. [重要な設計決定と理由](#9-重要な設計決定と理由)
10. [データバックアップから復元](#10-データバックアップから復元)

---

## 1. システム概要

**ESCMS（Ecommerce Strategic Control Management System）**

EC事業者向けの統合受注管理・経営判断支援 SaaS。

### コアコンセプト

- **EC統合は無料、経営判断は有料**  
  全16プラットフォームへの接続・データ同期・基本管理は Free プランで無制限提供。  
  詳細分析・AI分析・経営判断OS は Standard / Pro の有料機能。

- **対象ユーザー**: 日本の EC 事業者（Amazon JP、楽天市場、Shopify 等を運用する個人・中小企業）

- **マルチテナント SaaS**: 1つのアプリで複数の組織（テナント）を管理。  
  組織間のデータは完全分離。

### プラン構成

| プラン | 月額 | 主な機能 |
|--------|------|----------|
| Free | 無料 | 全EC接続、基本管理、CSVエクスポート |
| Standard | ¥9,800 | 詳細利益分析、LTV、ROAS、広告費管理 |
| Pro | ¥29,800 | 経営判断OS、AI分析（GPT-4o）、シミュレーション |

---

## 2. 技術スタック一覧

### フロントエンド

| カテゴリ | 技術 | バージョン |
|----------|------|-----------|
| フレームワーク | React | 18.x |
| 言語 | TypeScript | 5.x |
| ルーティング | Wouter | 3.x |
| 状態管理 | TanStack React Query | 5.x |
| フォーム | react-hook-form + zodResolver | - |
| UIコンポーネント | shadcn/ui (Radix UI) | - |
| スタイリング | Tailwind CSS | 3.x |
| チャート | Recharts | 2.x |
| アイコン | lucide-react + react-icons | - |
| ビルドツール | Vite | 6.x |

### バックエンド

| カテゴリ | 技術 | バージョン |
|----------|------|-----------|
| ランタイム | Node.js | 20.x |
| フレームワーク | Express.js | 4.x |
| 言語 | TypeScript (ESM) | 5.x |
| ORM | Drizzle ORM | - |
| DB | PostgreSQL | 15+ |
| 認証 | express-session + bcrypt | - |
| 2FA | otpauth (TOTP) + qrcode | - |
| メール | nodemailer | - |
| 決済 | Stripe | - |
| AI | OpenAI GPT-4o | - |
| セキュリティ | Helmet, express-rate-limit | - |

### インフラ（Replit）

- **ホスティング**: Replit VM（常時起動）
- **DB**: Replit PostgreSQL
- **ビルド**: `npm run build` → `dist/index.cjs`
- **起動**: `NODE_ENV=production node dist/index.cjs`

---

## 3. ディレクトリ構成

```
escms/
├── client/                    # フロントエンド (React + Vite)
│   └── src/
│       ├── App.tsx            # ルーティング定義（全63ページ）
│       ├── pages/             # ページコンポーネント（63ファイル）
│       ├── components/        # 共通コンポーネント
│       ├── hooks/             # カスタムフック
│       └── lib/               # ユーティリティ
├── server/                    # バックエンド (Express)
│   ├── index.ts               # エントリポイント
│   ├── auth.ts                # 認証・セッション管理・TOTP
│   ├── routes.ts              # グローバルミドルウェア
│   ├── storage.ts             # DB アクセス層 (IStorage インターフェース)
│   ├── db.ts                  # Drizzle ORM 接続
│   ├── encryption.ts          # AES-256 暗号化
│   ├── middleware.ts          # requireAuth / requireOrgAdmin 等
│   ├── routes/                # ルートファイル（34ファイル）
│   │   ├── index.ts           # ルート登録
│   │   ├── admin-routes.ts    # システム管理者 API
│   │   ├── platform-routes.ts # EC プラットフォーム連携
│   │   ├── order-routes.ts    # 受注管理
│   │   ├── customer-routes.ts # 顧客管理
│   │   ├── product-routes.ts  # 商品・在庫管理
│   │   ├── analytics-routes.ts# 分析
│   │   ├── totp-routes.ts     # 2FA
│   │   └── ...（30ファイル）
│   ├── services/              # ビジネスロジック（44ファイル）
│   │   ├── stripe-service.ts  # Stripe 決済
│   │   ├── email-service.ts   # メール送信
│   │   ├── sync-service.ts    # EC 同期
│   │   ├── alert-notification-service.ts  # アラートメール
│   │   ├── scheduler.ts       # cron スケジューラー
│   │   └── ...（各 EC プラットフォーム API）
│   ├── lib/
│   │   └── totp-utils.ts      # TOTP ユーティリティ
│   └── os/                    # EC判断OS エンジン
│       ├── engines/           # 分析エンジン
│       ├── usecases/          # ユースケース
│       ├── jobs/              # バッチジョブ
│       └── repositories/      # データアクセス
├── shared/                    # 共有型定義
│   ├── schema.ts              # Drizzle スキーマ（全テーブル）
│   └── models/
│       └── auth.ts            # ユーザー・認証モデル
├── script/
│   └── build.ts               # ビルドスクリプト
├── docs/                      # このドキュメント
├── backups/                   # DB バックアップ（自動生成）
├── uploads/                   # アップロードファイル
├── package.json
├── drizzle.config.ts          # Drizzle 設定
├── vite.config.ts             # Vite 設定
└── tsconfig.json
```

---

## 4. データベース設計（全91テーブル）

### 認証・組織系

| テーブル | 説明 |
|----------|------|
| `users` | ユーザー（email, bcrypt hash, totpSecret, totpEnabled, totpBackupCodes） |
| `sessions` | express-session のセッションストア |
| `organizations` | テナント組織（name, planType, stripeCustomerId 等） |
| `organization_members` | ユーザー↔組織の紐付け（role: system_admin/org_admin/staff/member） |
| `login_attempts` | ログイン試行記録（ロックアウト管理） |
| `password_reset_tokens` | パスワードリセットトークン |

### EC データ系

| テーブル | 説明 |
|----------|------|
| `stores` | EC ストア（platform, name, credentials 暗号化） |
| `connections` | EC プラットフォーム接続状態 |
| `orders` | 受注（platform, 顧客情報, 金額, ステータス） |
| `order_items` | 受注明細 |
| `customers` | 顧客マスタ |
| `customer_identifiers` | 顧客の複数プラットフォーム ID |
| `products` | 商品マスタ |
| `inventory` | 在庫（storeId, sku, quantity） |
| `shipments` | 出荷情報（carrier, trackingNumber） |
| `sku_mappings` | SKU の名寄せ |
| `sync_logs` | 同期ログ |
| `change_history` | データ変更履歴 |

### 分析・計算系

| テーブル | 説明 |
|----------|------|
| `daily_summaries` | 日次売上サマリー |
| `product_performance` | 商品別パフォーマンス |
| `subscriptions` | Stripe サブスクリプション情報 |
| `ad_costs` | 広告費（platform, amount, date） |

### 機能・設定系

| テーブル | 説明 |
|----------|------|
| `system_settings` | key-value 設定（タイムゾーン, Hubsrev, 特定商取引法 等） |
| `automation_rules` | 自動化ルール（ノーコード） |
| `email_templates` | メールテンプレート |
| `plugins` / `organization_plugins` | プラグイン管理 |
| `webhooks` | 外部 Webhook 設定 |
| `api_keys` | 公開 API キー（v1 API） |
| `plan_configurations` | プラン設定 |

### フィーチャーアンロック系

| テーブル | 説明 |
|----------|------|
| `feature_unlocks` | 機能解放状態（Phase 1/2/3） |
| `activity_tracking` | ユーザー行動トラッキング |
| `app_notifications` | アプリ内通知 |
| `global_triggers` | グローバルトリガー |
| `org_phase3_unlocks` | Phase3 機能解放 |

### 業務系

| テーブル | 説明 |
|----------|------|
| `purchase_orders` | 発注書 |
| `purchase_order_items` | 発注明細 |
| `suppliers` | 仕入先マスタ |
| `inquiries` | お問い合わせ |
| `applications` | ユーザー申込 |
| `audit_logs` | 管理操作ログ |
| `system_backups` | バックアップ記録 |

---

## 5. 主要機能の実装仕様

### 認証フロー

```
ログイン → パスワード照合 → TOTP 有効？
  ├─ Yes & デバイス未信頼 → TOTP 確認画面（セッション pending）
  │   └─ コード検証 → ログイン完了（オプション: 30日デバイス記憶）
  └─ No or 信頼済み → ログイン完了
```

- **セッション**: PostgreSQL ストア（connect-pg-simple）、8時間有効
- **Cookie 名**: `__esid`
- **パスワードハッシュ**: bcrypt（SALT_ROUNDS=12）
- **TOTP**: SHA1 / 6桁 / 30秒ウィンドウ（otpauth ライブラリ）
- **バックアップコード**: 8コード、SHA-256 ハッシュで DB 保存、1回使い切り
- **デバイス記憶 Cookie**: `__td`、AES-256 暗号化、30日間

### 暗号化

`server/encryption.ts` — AES-256-GCM

```typescript
// ENCRYPTION_KEY 環境変数から 32バイトキーを生成
// IV は 12バイトランダム、認証タグ付き
// 出力: "iv_hex:auth_tag_hex:encrypted_hex"
encryptToken(plainText: string): string | null
decryptToken(encrypted: string): string | null
```

EC プラットフォームの API キー、Stripe キー、SMTP パスワード等は暗号化して DB 保存。

### マルチテナント分離

- 全 API は `requireAuth` ミドルウェアでセッション確認
- `getUserOrgId(req)` で現在のユーザーの組織 ID を取得
- 全 DB クエリに `where orgId = ...` が必須
- `system_admin` ロールのみが全組織データにアクセス可能

### ロール定義

| ロール | 権限 |
|--------|------|
| `system_admin` | 全組織管理、システム設定 |
| `org_admin` | 組織管理、メンバー管理、全機能 |
| `staff` | ページ別権限設定（個別に edit/view/full） |
| `member` | 読み取り専用 |

### スケジューラー（`server/services/scheduler.ts`）

| ジョブ | 実行時間 |
|--------|----------|
| 低在庫アラートメール | 毎朝 8:00 JST |
| 利益集計バッチ | 毎日 3:00 JST |
| アップセルスコアリング | 毎日 2:00 JST |
| EC 自動同期 | 15分ごと |

### Stripe 決済フロー

```
プランページ → POST /api/plan/checkout
  → Stripe Checkout Session 作成
  → ユーザーが Stripe でカード入力
  → Stripe → POST /api/stripe/webhook
  → checkout.session.completed
  → organizations.planType を更新
```

Webhook エンドポイント: `POST /api/stripe/webhook`  
Secret: `system_settings` テーブルの `stripe_webhook_secret` キー（暗号化保存）

---

## 6. 外部サービス連携一覧

### EC プラットフォーム（16プラットフォーム）

| プラットフォーム | API 種別 | 接続情報 |
|----------|---------|----------|
| Amazon JP / US | SP-API | Client ID/Secret, AWS Key, App ID |
| 楽天市場 | RMS API | Service Secret, License Key |
| Yahoo!ショッピング | Yahoo Shopping API | App ID, Secret |
| Shopify | Admin API | API Key, Secret（OAuth） |
| WIX | eCommerce API | API Key |
| BASE | BASE API | Client ID/Secret（OAuth） |
| カラーミーショップ | ColorMe API | Client ID/Secret（OAuth） |
| Qoo10 | Qoo10 API | QSM Token |
| eBay | eBay REST | App ID, Cert ID, RuName（OAuth） |
| Etsy | Etsy Open API | API Keystring（OAuth PKCE） |
| MakeShop | MakeShop API | API Key |
| au PAY マーケット | au PAY API | API Key |
| メルカリShops | Mercari API | API Key |
| STORES | STORES API | API Key |
| futureshop | futureshop API | API Key |

### 決済

| サービス | 用途 |
|---------|------|
| Stripe | プランのサブスクリプション決済 |

### AI / メール

| サービス | 用途 |
|---------|------|
| OpenAI GPT-4o | AI 分析（Pro プラン） |
| SMTP（任意） | メール通知、パスワードリセット |

### 外部 Webhook

| サービス | 用途 |
|---------|------|
| Hubsrev | お問い合わせ・チケットの統合受信ボックス転送 |

---

## 7. 環境変数・シークレット一覧

| 変数名 | 必須 | 説明 |
|--------|------|------|
| `DATABASE_URL` | ✅ | PostgreSQL 接続 URL |
| `SESSION_SECRET` | ✅ | セッション署名（失うと全ログアウト） |
| `ENCRYPTION_KEY` | ✅ | DB 暗号化キー（失うと EC API キーが復号不可） |
| `ADMIN_EMAIL` | ✅ | 初期管理者メール（初回起動時のみ使用） |
| `ADMIN_PASSWORD` | ✅ | 初期管理者パスワード |
| `STRIPE_SECRET_KEY` | 決済利用時 | Stripe 秘密キー |
| `STRIPE_PUBLISHABLE_KEY` | 決済利用時 | Stripe 公開キー |
| `OPENAI_API_KEY` | Pro プラン | OpenAI API キー |
| `GOOGLE_CLIENT_ID` | ゆうプリR利用時 | Google OAuth |
| `GOOGLE_CLIENT_SECRET` | ゆうプリR利用時 | Google OAuth |
| `GOOGLE_REDIRECT_URI` | ゆうプリR利用時 | Google OAuth コールバック URL |
| `PORT` | - | リッスンポート（デフォルト 5000） |
| `NODE_ENV` | - | `production` または `development` |

> ⚠️ **特に重要**: `ENCRYPTION_KEY` と `SESSION_SECRET` は DB に保存された暗号化データと紐付いています。  
> これを変更・紛失すると、全 EC プラットフォームの API キー（DB に暗号化保存）が復号できなくなり、  
> 全組織が接続設定を再入力する必要があります。**必ず安全な場所に保管してください。**

---

## 8. ゼロからのセットアップ手順

### Step 1: リポジトリのクローン

```bash
git clone https://github.com/<your-org>/escms.git
cd escms
npm install
```

### Step 2: 環境変数の設定

```bash
cp .env.example .env  # なければ手動作成
# 上記の環境変数を設定
```

### Step 3: データベースの初期化

```bash
# Drizzle でスキーマを DB に反映
npm run db:push

# 初期管理者アカウントが自動作成される（server/seed.ts）
# ADMIN_EMAIL / ADMIN_PASSWORD の環境変数が使われる
```

### Step 4: ビルドと起動

```bash
# 開発環境
npm run dev

# 本番環境
npm run build
npm run start
```

### Step 5: 初回ログイン後の設定

1. `/auth` でログイン（ADMIN_EMAIL / ADMIN_PASSWORD）
2. `/admin` で組織を作成
3. `/admin/api-settings` で Stripe キー・OpenAI キーを設定
4. `/admin/mail-notification` で SMTP を設定
5. 組織の `/connections` で EC プラットフォームを接続

---

## 9. 重要な設計決定と理由

### なぜ Drizzle ORM を使うか

Prisma よりも軽量でパフォーマンスが高く、型安全な SQL を生成できる。  
`shared/schema.ts` が型定義のシングルソースオブトゥルースとなっており、  
フロントエンド・バックエンド両方で型を共有できる。

### なぜ Express + Vite を同一ポートで動かすか

開発時は Vite の HMR を活かしつつ、本番では静的ファイルを Express が配信。  
`server/vite.ts` で開発/本番を切り替えている。  
これにより CORS 問題が発生しない。

### なぜ system_settings テーブルで key-value 保存するか

タイムゾーン・Hubsrev 設定・特定商取引法テキスト等、  
スキーマ変更なしで新しい設定を追加できる柔軟性のため。  
暗号化が必要な値は `encryptedValue` カラムに保存。

### プログレッシブフィーチャーアンロック（Phase 1/2/3）

ユーザーが特定のアクションを行うと自動的に機能が解放される仕組み。  
`activity_tracking` でアクション数を計測し、閾値を超えると `feature_unlocks` に記録。  
管理者は `global_triggers` でシステム全体への一斉解放もできる。

### TOTP の実装

- シークレットは AES-256-GCM で暗号化して DB に保存
- バックアップコードは SHA-256 ハッシュで保存（平文は初回のみ表示）
- デバイス記憶は Cookie にランダムトークンを暗号化して保存
- レートリミットはサーバーのインメモリマップで管理（再起動でリセット）

---

## 10. データバックアップから復元

### 自動バックアップの仕組み

`server/services/backup-service.ts` が pg_dump + gzip でバックアップを生成。  
`backups/` ディレクトリに保存、30日で自動削除。  
管理画面（`/admin/security`）からダウンロード可能。

### 復元手順

```bash
# バックアップファイルを解凍
gunzip backups/backup_20260315_120000.sql.gz

# PostgreSQL にリストア
psql $DATABASE_URL < backups/backup_20260315_120000.sql

# または pg_restore（カスタム形式の場合）
pg_restore -d $DATABASE_URL --no-owner --no-acl backup.dump
```

### 復元後の確認

```bash
# テーブル数の確認（91テーブルあるはず）
psql $DATABASE_URL -c "SELECT count(*) FROM information_schema.tables WHERE table_schema='public';"

# 組織数の確認
psql $DATABASE_URL -c "SELECT count(*) FROM organizations;"

# ユーザー数の確認
psql $DATABASE_URL -c "SELECT count(*) FROM users;"
```

### 暗号化データについて

EC プラットフォームの API キー等は暗号化されて DB に保存されている。  
**同じ `ENCRYPTION_KEY` を使えば正常に復号できる。**  
異なるキーを使うと復号できず、再設定が必要になる。

---

## 付録: 主要な API エンドポイント一覧

| カテゴリ | エンドポイント | 説明 |
|----------|-----------|------|
| 認証 | `POST /api/auth/login` | ログイン |
| 認証 | `POST /api/auth/totp/verify-login` | TOTP 検証 |
| 認証 | `GET /api/auth/me` | ログインユーザー情報 |
| 受注 | `GET /api/orders` | 受注一覧（paginated, max 200） |
| 顧客 | `GET /api/customers` | 顧客一覧（paginated, max 200） |
| 在庫 | `GET /api/products` | 商品一覧 |
| 出荷 | `GET /api/shipments` | 出荷一覧 |
| 分析 | `GET /api/analytics/revenue-trend` | 売上トレンド |
| プラン | `POST /api/plan/checkout` | Stripe チェックアウト |
| Webhook | `POST /api/stripe/webhook` | Stripe イベント受信 |
| 管理 | `GET /api/admin/organizations` | 全組織一覧（system_admin のみ） |
| 公開 API | `GET /api/v1/*` | APIキー認証の公開 REST API |
| ヘルスチェック | `GET /api/health` | サーバー状態確認（認証不要） |
