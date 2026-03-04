# ESCMS - Ecommerce Strategic Control Management System

## Overview
ESCMS (Ecommerce Strategic Control Management System) is a unified order management system for e-commerce platforms like Amazon, Shopify, and Rakuten. It consolidates orders, manages shipments, and provides automated synchronization. The system aims to be an "EC Data OS" by offering cross-platform data normalization, history tracking, profit analysis, inventory management, automation rules, and a public API. Its design emphasizes a modern admin dashboard with Japanese typography, focusing on professional, data-first operations for efficient multi-channel e-commerce and data-driven decision-making. The project vision is to become an "EC Data OS" by offering comprehensive data management and analytical tools to empower data-driven decisions for e-commerce businesses.

## User Preferences
Preferred communication style: Simple, everyday language.
Communication language: Japanese preferred.

## System Architecture

### Core Design Principles
- **Monorepo Structure**: Organized development with `client/`, `server/`, `shared/` directories.
- **Multi-Tenant Architecture**: Supports organizations with a 4-tier role-based access control system (system_admin, org_admin, staff, member) with page-level permissions. System admins see a dedicated admin-only sidebar (テナント管理, 運用設定, 分析, サポート categories) instead of regular ESCMS menus. Admin page uses route-based sections (`/admin`, `/admin/users`, `/admin/plugins`, `/admin/settings`, `/admin/inquiries`, `/admin/applications`, `/admin/tenant-analysis`, `/admin/upsell-monitor`).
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
- **Authentication**: Email/password with bcrypt hashing and session-based authentication.
- **Security**: Utilizes Helmet, global API authentication middleware, rate limiting, graceful shutdown, and multi-tenant data isolation.

### Data Storage
- **Database**: PostgreSQL.
- **ORM**: Drizzle ORM with `drizzle-zod`.
- **Data Retention**: All data is stored indefinitely to provide long-term historical data beyond EC platform limits.
- **FBA Support**: Orders table includes `fulfillmentChannel` column for FBA identification, enabling automatic exclusion from carrier CSV exports and shipment processes, and display of FBA badges in the UI.

### Key Features
- **Inventory Management**: CRUD for products, stock tracking, low-stock alerts, and CSV import/bulk update.
- **Automation Rules**: No-code rule builder for order processing with actions like status changes, notes, emails, tags, and webhooks.
- **Advanced Analytics**: Platform comparison, revenue trends, product performance, with CSV export.
- **Decision Engine**: Rule-based and statistical anomaly detection for profit, revenue, and stockout risks.
- **Inventory History Layer**: Daily snapshots for turnover/sell-through and stockout detection.
- **Dependency Analysis**: Calculates concentration using HHI for various entities.
- **Webhook Infrastructure**: HMAC-signed event delivery with retry logic.
- **AI Analysis (Pro)**: OpenAI GPT-4o powered sales trend analysis.
- **Ad Cost Management (Standard+)**: CRUD for advertising costs with CSV bulk import.
- **Inventory Optimization (Pro)**: ABC analysis, reorder points, and recommendations.
- **Monthly Auto Reports (Pro)**: Automated report generation.
- **EC判断OS (Pro)**: Comprehensive business decision OS with core engines, log tracking, meeting PDF export, and feedback.
- **Explainable AI (Pro)**: Template-based natural language explanations for Decision OS results.
- **Decision Simulator (Pro)**: Scenario projection engine.
- **Growth Alert Teaser (Free/Standard)**: Dashboard teaser for estimated opportunity loss.
- **CommitRev連携**: Partner tracking system with webhook integration. Supports `order.completed` and `order.refunded` events sent to CommitRev (`/v1/webhooks/escms`) with HMAC-SHA256 signing, `X-Event-Type` header, exponential backoff retry (1s→4s→16s, max 3 retries), and per-event enable/disable. Auto-fires on order shipped/completed status change and refund processing. Products mapped via `commitrevProductCode` column. Admin UI: connection settings, enabled event checkboxes, test webhook send, log viewer with status filter and manual retry. DB: `commitrev_configs` (with `enabledEvents` array), `commitrev_event_logs` (with `retryCount`). Service: `server/services/commitrev-service.ts`. Routes: `server/routes/commitrev-routes.ts`. Frontend: `client/src/pages/commitrev-settings.tsx`. Auto-fire hooks: `server/usecases/order-usecases.ts`, `server/services/return-refund-service.ts`.
- **在庫プッシュ同期 (Free)**: Bidirectional inventory sync with connected EC platforms.
- **マルチプラットフォーム商品出品 (Free)**: Simultaneous product listing across multiple EC platforms.
- **一括価格更新 (Free)**: Bulk price updates across multiple EC platforms.
- **メッセージ統合 (Free)**: Unified message sending to buyers across multiple EC platforms with logging.
- **レビュー管理 (Free)**: Unified review management (fetching and replying) across EC platforms with logging.
- **返品・返金管理 (Free)**: Unified return/refund processing across EC platforms with logging.
- **Multi-Data Sync (Free)**: Synchronization for orders, products, customers, inventory, and shipments.
- **Alerts (Free)**: Rule-based alerts with severity filtering.
- **Insights / Anomaly Detection (Free)**: Statistical anomaly detection for sales and inventory metrics.
- **Dependency Analysis (Free)**: HHI concentration analysis with historical tracking.
- **Support Tickets (Free)**: In-app support system.
- **Member Management (Free)**: 4-tier RBAC with page-level access control.
- **Manual Page**: Comprehensive user manual.
- **送り状連携 (Free)**: Semi-automated carrier CSV integration (ヤマト運輸 B2, 佐川急便 e飛伝, 日本郵便 ゆうプリR) for shipment creation, status updates, and tracking number sync.
- **送り状自動化連携 (Free)**: Google Drive-based full automation for shipping labels across ゆうプリR, ヤマトB2クラウド, 佐川e飛伝, integrating with external EXEs/PADs and polling results for auto-shipment creation and tracking sync.
- **発注・仕入管理 (Free)**: Purchase order management with supplier master, PO creation, receiving, and inventory allocation.
- **メール自動配信 (Free)**: Dual-level SMTP settings (system default + tenant override), template-based email sending, and logging. System admin configures default SMTP in `/admin/settings`. Tenants can override with their own SMTP in `/email-templates`. EmailService automatically falls back to system default when tenant has no SMTP configured. Service: `server/services/email-service.ts`. System SMTP stored in `system_settings` table (keys: `smtp_host`, `smtp_port`, `smtp_secure`, `smtp_username`, `smtp_password`, `smtp_from_email`, `smtp_from_name`). Tenant SMTP stored in `smtp_settings` table.
- **テナントアップセル分析 (Admin)**: Tenant health dashboard with upsell signal auto-detection based on SKU usage, store count, orders/revenue, and feature blocking.
- **アップセルモニター (Admin)**: Real-time upsell monitoring with automated offer system based on 12 trigger conditions, scoring engine, in-app notifications, and A/B testing.
- **プラン設定管理 (Admin)**: Dynamic plan configuration via UI for feature flags and limits.
- **申し込みワークフロー**: Gated signup flow via a public application form, managed by admin, with status tracking and organization/user account auto-creation upon contract. Supports two inquiry types: "application"（申し込み）and "consultation"（相談）via `inquiryType` column. Landing page has both "無料で申し込む" (`/apply`) and "まずは相談する" (`/apply?type=consultation`) CTAs. Admin UI shows inquiry type badges in applications list and detail view.

## 検討中: OEM/ホワイトラベル対応

ESCMSをOEM（ホワイトラベル）で他社に提供するための段階的な拡張案。

### レベル1: テナントごとのブランドカスタマイズ（最小限）
- `organizations`テーブルにブランド設定カラム追加（ロゴURL、アプリ名、テーマカラー）
- テナント管理者がロゴ・名前・色を設定できるUI
- サイドバー・ヘッダーにテナントのブランド情報を反映

### レベル2: ドメインベースの完全ブランド分離
- ドメインとテナントの紐付けテーブル追加
- アクセスドメインでブランドを自動判別するミドルウェア
- ログイン画面・ランディングページのブランド差し替え（ロゴ・色・テキスト）
- ファビコン・OGP画像のカスタマイズ
- メール送信元のブランドごと切り替え

### レベル3: リセラー（OEMパートナー）管理
- OEMパートナーロール追加（system_adminとorg_adminの間）
- パートナーが自分のテナント群を作成・管理できるダッシュボード
- パートナーごとの課金管理
- パートナー専用の申し込みフロー

### 既存の基盤（活用可能）
- マルチテナントのデータ分離（実装済み）
- プランによる機能制御（実装済み）
- ESCMS/EC判断OSのブランド分離ロジック（参考可能）
- デフォルトSMTP + テナント個別SMTPのフォールバック（実装済み）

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

### System-Level SP-API Credentials
Amazon SP-API app credentials (Client ID, Client Secret, AWS Access Key, AWS Secret Key, Application ID) can be configured system-wide via admin settings (`/api/admin/settings/amazon-sp-api`). When configured, tenants only need to provide Seller ID to connect their Amazon stores. Application IDが設定されている場合、OAuth認可フロー（`/api/amazon/oauth/initiate` → Amazon認可画面 → `/api/amazon/oauth/callback`）によりRefresh Tokenが自動取得される。Application ID未設定の場合は従来のSeller ID + 手動Refresh Token入力のフォールバックあり。Stored in `system_settings` table with encryption for secrets. Credential merging happens in `mergeSystemAmazonCredentials()` in `server/services/sync-service.ts`. Connection wizard auto-detects via `/api/settings/amazon-sp-api/status` and shows OAuth button when `oauthSupported: true`.

### System-Level BASE API Credentials
BASE開発者アプリのClient ID/Client Secretをシステム全体で一括管理。Admin settings (`/api/admin/settings/base-api`) で設定。設定後、テナントはOAuth認可ボタン（接続ウィザード）を押すだけでBASEショップを接続可能。OAuth flow: `/api/base/oauth/initiate` → BASE認可画面 → `/api/base/oauth/callback` でaccess_token/refresh_token自動取得。未設定の場合は従来の手動入力フォールバック。System settings keys: `base_api_client_id`, `base_api_client_secret`(暗号化). Credential merging: `mergeSystemBaseCredentials()` in `server/services/sync-service.ts`. Connection wizard: BASE専用ウィザード in `client/src/components/connection-wizard.tsx`. Status endpoint: `/api/settings/base-api/status`.

### ダウンロードファイル管理
System admins can upload files (ZIP/EXE/MSI, max 500MB) for client download via admin settings → ダウンロードファイル管理. Metadata stored in `system_settings` as `download_{category}`. Files stored in `uploads/downloads/`. Routes: `server/routes/download-routes.ts`. Admin upload: `POST /api/admin/downloads/upload` (multipart). Admin info: `GET /api/admin/downloads/:category`. Admin delete: `DELETE /api/admin/downloads/:category`. Client download: `GET /api/downloads/:category`. Client info: `GET /api/downloads/:category/info`. Currently supports `yupuri` category for ゆうプリR desktop app. Download link available in yupuri-settings page under "アプリDL" tab.