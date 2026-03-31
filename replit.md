# ESCMS - Ecommerce Strategic Control Management System

## Overview
ESCMS (Ecommerce Strategic Control Management System) is a unified order management system for e-commerce platforms like Amazon, Shopify, and Rakuten. It consolidates orders, manages shipments, and provides automated synchronization. The system aims to be an "EC Data OS" by offering cross-platform data normalization, history tracking, profit analysis, inventory management, automation rules, and a public API. Its design emphasizes a modern admin dashboard with Japanese typography, focusing on professional, data-first operations for efficient multi-channel e-commerce and data-driven decision-making. The project vision is to become an "EC Data OS" by offering comprehensive data management and analytical tools to empower data-driven decisions for e-commerce businesses.

## User Preferences
Preferred communication style: Simple, everyday language.
Communication language: Japanese preferred.

## System Architecture

### Core Design Principles
- **Monorepo Structure**: Organized development with `client/`, `server/`, `shared/` directories.
- **Multi-Tenant Architecture**: Supports organizations with a 4-tier role-based access control system (system_admin, org_admin, staff, member) with page-level permissions.
- **Japanese-First Design**: UI, formatting, and typography optimized for the Japanese user experience.
- **Modular Service Layer**: Dedicated services for EC platform APIs, synchronization, shipments, automation, and scheduling.
- **EC Data OS Features**: Includes SKU mappings, customer identifiers, change history, order profit calculation, LTV analytics, and advanced decision engines.
- **Public API Infrastructure**: Versioned REST API (`/api/v1/*`) with API key authentication, permission scoping, and rate limiting.
- **Freemium Plan System**: Differentiated feature sets across Free, Standard, and Pro tiers, enabling data connection/visualization, detailed profit analysis, AI analysis, simulations, and automated reports.
- **OS Engine Separation**: Logical separation of OS Engine files (`server/os/`) into `engines/`, `usecases/`, `jobs/`, and `repositories/` for data analysis, anomaly detection, and computation.
- **Brand Separation (Dual Branding)**: Visual separation of ESCMS (blue) and EC判断OS (amber/orange) within a single application, controlled by domain-based environment variables.

### Frontend
- **Framework**: React with TypeScript.
- **UI Components**: shadcn/ui (Radix UI primitives).
- **Styling**: Tailwind CSS with custom CSS variables, supporting light/dark modes.
- **State Management**: TanStack React Query.

### Backend
- **Runtime**: Node.js with Express.js.
- **Language**: TypeScript (ESM).
- **API Pattern**: RESTful JSON API (`/api/*`).
- **Authentication**: Email/password with bcrypt hashing, session-based authentication, and TOTP-based two-factor authentication (Google Authenticator compatible, with backup codes and 30-day trusted device cookie `__td`).
- **Security**: Utilizes Helmet, global API authentication middleware, rate limiting, graceful shutdown, and multi-tenant data isolation.
- **Timezone**: System-wide configurable timezone via `system_settings` table (`system_timezone` key). Default: `Asia/Tokyo`.
- **Database**: PostgreSQL with Drizzle ORM.
- **Data Retention**: All data is stored indefinitely for long-term historical data.

### Key Features
- **Inventory Management**: CRUD for products, stock tracking, low-stock alerts, CSV import.
- **Automation Rules**: No-code rule builder for order processing.
- **Advanced Analytics**: Platform comparison, revenue trends, product performance.
- **Decision Engine**: Rule-based and statistical anomaly detection.
- **Webhook Infrastructure**: HMAC-signed event delivery with retry logic.
- **AI Analysis (Pro)**: OpenAI GPT-4o powered sales trend analysis.
- **Ad Cost Management (Standard+)**: CRUD for advertising costs.
- **EC判断OS (Pro)**: Comprehensive business decision OS.
- **Explainable AI (Pro)**: Template-based natural language explanations.
- **Decision Simulator (Pro)**: Scenario projection engine.
- **Multi-Platform Sync**: Bidirectional inventory sync, product listing, price updates, message integration, review management, return/refund management.
- **Hubsrev連携**: お問い合わせフォーム（`/contact`）・サポートチケット新規作成・顧客からのチケット返信をHubsrevの統合受信ボックスへWebhook自動転送。管理画面（`/admin/integrations`）でエンドポイントURL・API Key・署名シークレット・有効/無効を設定可能。API: `GET/PUT /api/admin/settings/hubsrev`, `POST /api/admin/settings/hubsrev/test`。設定は `system_settings` テーブル（`hubsrev_enabled`, `hubsrev_endpoint_url`, `hubsrev_api_key`（暗号化）, `hubsrev_signing_secret`（暗号化））に保存。SSRF対策: HTTPS必須・プライベートネットワーク拒否。Hubsrev Webhook API仕様準拠: エンドポイント `POST /api/webhook/inbox`、認証 `Authorization: Bearer {apiKey}`、転送sourceType: `form`（問い合わせ・チケット新規）、`ticket_reply`（顧客返信のみ。スタッフ返信は転送しない）。受信Webhook: `POST /api/webhooks/hubsrev`（公開エンドポイント）で`X-Hubsrev-Signature`ヘッダーをHMAC-SHA256検証。APIキー形式: `hbr_xxxxxxxxxxxxxxxxxxxx`。
- **管理画面ナビゲーション分割**: `/admin/settings`（基本設定: タイムゾーン+診断）、`/admin/api-settings`（APIキー: Stripe/OpenAI/EC連携API/倉庫）、`/admin/mail-notification`（メール: SMTP+自動返信）、`/admin/integrations`（外部連携: Hubsrev Webhook+ダウンロード+特定商取引法）に分割。
- **Carrier Integration**: Semi-automated and fully automated shipping label generation and tracking number synchronization with major Japanese carriers.
- **Purchase Order Management**: Supplier master, PO creation, receiving, inventory allocation.
- **Email Automation**: Dual-level SMTP settings, template-based email sending.
- **Warehouse Integration**: Support for FBA Multi-Channel, OpenLogi, StockCrew with shipment submission and tracking.
- **Automatic Pricing Rules (Standard+)**: Rules for price adjustment based on source platforms.
- **Listing Templates**: HTML templates with variable placeholders for product listings.
- **Feature Unlock System**: Progressive feature unlocking based on user activity and global triggers, managed via `feature_unlocks`, `activity_tracking`, `app_notifications`, `global_triggers`, `org_phase3_unlocks` tables.
- **Security Layer**: CSP + Helmet headers, strict auth rate limiting (20 req/15min), admin rate limiting (60 req/min), SALT_ROUNDS=12, session maxAge=8h with `sameSite=strict` in production, cookie name `__esid`.
- **Audit Logging**: `audit_logs` table tracks admin operations (org create/delete, timezone change, backup events) with userId, action, entityType, entityId, ipAddress, userAgent.
- **Database Backups**: `server/services/backup-service.ts` creates pg_dump + gzip backups to `backups/` directory with 30-day retention. API: `POST/GET/DELETE /api/admin/backups`, `/api/admin/backups/:id/download`. Admin UI at `/admin/security`.
- **Login Attempt Persistence**: `login_attempts` table (email, count, lastAttempt, lockedUntil) persists lockouts across server restarts. Max 5 attempts, 15-min lockout.
- **Password Reset Email**: `POST /api/auth/request-reset` generates a reset token and sends a reset link email via system SMTP (`EmailService.sendSystemEmail`). If no SMTP is configured, the failure is logged as a warning only.
- **User Profile Editing**: `PATCH /api/auth/profile` allows authenticated users to update their firstName/lastName. Available in Settings > アカウントタブ.
- **Org Settings (org_admin)**: `GET/PATCH /api/org/settings` allows org_admins to update their organization name and description. Available in Settings > 組織設定タブ.
- **SMTP Settings UI**: Settings page > メール設定タブ exposes the `GET/POST /api/smtp-settings` API with connection test.
- **Settings Page Tabs**: Settings page redesigned with 3 tabs: アカウント (profile + password), 組織設定 (org_admin only), メール設定 (org_admin only).
- **Health Check Endpoint**: `GET /api/health` returns `{status, uptime, timestamp, db}` — 200 if DB is OK, 503 if degraded. No authentication required.
- **Shipment Manual Edit**: `PATCH /api/shipments/:id` allows updating carrier and trackingNumber. Edit button added to shipment history table in the UI.
- **PII Log Masking**: Express response logger masks sensitive data for `/auth/`, `/customers`, `/orders`, `/shipments`, `/export/` paths — only counts/totals are logged, never personal data.
- **Export Security**: `/export/orders`, `/export/customers`, `/export/shipments`, `/carrier/export/:format` all require `requireOrgAdmin` + dedicated rate limiter (10 exports/hour). Customer/shipment exports now enforce monthly `csvExportMonthly` plan limits. All exports create audit log entries.
- **API Pagination Cap**: `/api/customers` and `/api/orders` enforce max `limit=200` per page to prevent bulk data scraping.
- **特定商取引法ページ**: 公開ページ `/tokusho` (認証不要) に特定商取引法に基づく表記を表示。管理画面 `/admin/integrations` の「特定商取引法に基づく表記」セクションから編集可能。データは `system_settings` テーブルの `tokusho_data` キー（JSON）に保存。公開API: `GET /api/tokusho`、管理API: `GET/PUT /api/admin/settings/tokusho`。
- **セキュリティ修正 (2026-03)**: CSVフォーミュラインジェクション対策（`=`/`+`/`-`/`@`プレフィックス変換）、carrier-automation-routesのエラーメッセージ漏洩修正、DBコネクションプール設定 (max:20、idleTimeout:30s、connectionTimeout:5s)、`ADMIN_EMAIL`/`ADMIN_PASSWORD` secretを本番値に設定。
- **2要素認証（TOTP）**: `shared/models/auth.ts` usersに`totpSecret`/`totpEnabled`/`totpBackupCodes`フィールド追加。`server/routes/totp-routes.ts`に6エンドポイント（GET status、POST setup/verify-setup/disable/backup-codes/regenerate + requireAuth、POST verify-login公開）。共通ユーティリティ: `server/lib/totp-utils.ts`（getSecretBase32/validateTOTPCode/hashBackupCode/generateBackupCodes/encodeBackupCodes）。ログイン時TOTP有効かつデバイス未信頼なら`totpPendingUserId`セッション経由で2ステップ認証。`auth.tsx`にTOTP確認画面・バックアップコードログイン・デバイス記憶（30日）追加。`settings.tsx` TotpCardにバックアップコード表示・コピー・再生成UIを追加。TOTPレートリミット（5失敗/15分）・デバイス記憶Cookie（`__td`・30日）を`server/auth.ts`に実装。営業資料（`/brochure`）のシステム構成表・セキュリティセクションにTOTP対応を反映済み。
- **漫画シリーズページナビゲーション**: `client/src/pages/manga.tsx`（元の20話 `/manga/:id`）のヘッダーに「← シリーズ一覧（`/manga`）」リンクを追加。新6シリーズ（`manga-series-page.tsx`）は既存済み。全漫画ページから `/manga` へ戻れる。
- **SNS連携機能**: Instagram / Facebook連携を実装。`sns_accounts`（接続アカウント）・`sns_posts`（投稿）・`sns_post_metrics`（メトリクス）・`attribution_links`（アトリビューションリンク）・`conversion_events`（コンバージョンイベント）・`sns_sync_jobs`（同期ジョブ）テーブルを追加。バックエンドAPI: `GET/POST/DELETE /api/sns/accounts`、`GET/POST /api/sns/posts`、`PATCH /api/sns/posts/:id/metrics`、`GET/POST/DELETE /api/sns/attribution-links`、`POST /api/sns/conversion`、`GET /api/sns/dashboard`、`GET /api/sns/posts/results`。フロントエンド: `/sns/settings`（アカウント管理・アトリビューションリンク管理）、`/sns/dashboard`（SNSダッシュボード・投稿別売上分析・クリックTOP5）。サイドバーの「分析・レポート」セクションに「SNSダッシュボード」、その他設定エリアに「SNS連携設定」を追加。アクセストークンはAES-256-GCMで暗号化保存。仕様書: `docs/sns-integration-spec.md`。

## External Dependencies

### Database
- PostgreSQL

### E-Commerce Platforms (API Integration)
- Amazon JP (SP-API)
- Amazon US (SP-API)
- Shopify (Admin API)
- WIX (eCommerce API)
- 楽天市場 (RMS API)
- Yahoo!ショッピング (Yahoo! Shopping API)
- BASE (BASE API)
- カラーミーショップ (ColorMe API)
- Qoo10 (Qoo10 API)
- eBay (eBay REST API)
- Etsy (Etsy Open API)
- MakeShop (MakeShop API)
- au PAY マーケット (au PAY API)
- メルカリShops (Mercari API)
- STORES (STORES API)
- futureshop (futureshop API)

### System-Level Credentials
- **Amazon SP-API**: Client ID, Client Secret, AWS Access Key, AWS Secret Key, Application ID.
- **BASE API**: Client ID/Client Secret.
- **Shopify API**: API Key/API Secret Key.
- **eBay API**: App ID/Cert ID/RuName.
- **Etsy API**: API Keystring.
- **ColorMe API**: OAuth app Client ID/Client Secret.
- **Unified Credential Merging**: Function for merging system-level credentials with tenant-specific ones.

### File Management
- **Downloadable Files**: Locally stored files (ZIP/EXE/MSI) for client download, accessed via API routes (e.g., `yupuri` category for ゆうプリR desktop app).