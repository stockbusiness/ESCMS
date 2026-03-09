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
- **CommitRev連携**: Partner tracking system with webhook integration.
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
- **Manual Page**: Comprehensive user manual with 6 categories, 50+ sections (including dedicated system admin manual), and 29 FAQs.
- **送り状連携 (Free)**: Semi-automated carrier CSV integration (ヤマト運輸 B2, 佐川急便 e飛伝, 日本郵便 ゆうプリR) for shipment creation, status updates, and tracking number sync.
- **送り状自動化連携 (Free)**: Google Drive-based full automation for shipping labels across ゆうプリR, ヤマトB2クラウド, 佐川e飛伝, integrating with external EXEs/PADs and polling results for auto-shipment creation and tracking sync.
- **発注・仕入管理 (Free)**: Purchase order management with supplier master, PO creation, receiving, and inventory allocation.
- **メール自動配信 (Free)**: Dual-level SMTP settings (system default + tenant override), template-based email sending, and logging.
- **テナントアップセル分析 (Admin)**: Tenant health dashboard with upsell signal auto-detection based on SKU usage, store count, orders/revenue, and feature blocking.
- **アップセルモニター (Admin)**: Real-time upsell monitoring with automated offer system based on 12 trigger conditions, scoring engine, in-app notifications, and A/B testing.
- **プラン設定管理 (Admin)**: Dynamic plan configuration via UI for feature flags and limits.
- **プラットフォーム接続診断 (Free)**: Admin-side system-level API credential diagnostic dashboard (all 6 OAuth platforms) with completion rates, callback URLs, and per-item checks. Tenant-side per-store one-click diagnostic with credential validation, API connection test, sync history analysis, and actionable suggestions.
- **カラーミーアプリ設定ページ**: Public-facing app settings page (`/apps/colorme`) for ColorMe Shop app publication. Includes app description, connection guide, permissions info, and links to manual/terms/privacy/contact. Follows ColorMe's アプリ設定ページ等URL guidelines. Supports direct install from ColorMe app store via `/api/colorme/install` → OAuth → `/api/colorme/install/callback` → temporary token → `/apps/colorme/complete?token=xxx` → auto store creation via `/api/colorme/install/link` (auth required). Token valid for 30 minutes, consumed only after org validation passes. Auth page supports `?redirect=` parameter for post-login navigation.
- **倉庫連携 (Free)**: Warehouse integration with FBA Multi-Channel, OpenLogi, StockCrew support. Warehouse master CRUD, shipment submission, status tracking, tracking number retrieval, and retry for failed shipments. Management UI at `/warehouses`. Tenant-side API Key/Secret credential input with AES-256-GCM encryption (stored in `credentials` jsonb column). Admin-side system-level warehouse API settings (FBA/OpenLogi/StockCrew) in admin panel's システム設定.
- **出荷自動化パイプライン**: Automation rule extension with `warehouse_ship` action and `shipment_completed` trigger for full order→warehouse→tracking→platform sync automation.
- **価格自動ルール (Standard+)**: Automatic price adjustment rules based on source platform prices. Rule types: fixed_add, percentage, match_lowest, profit_margin. Min/max price bounds, manual execution, simulation, and execution logs. Management UI at `/price-rules`.
- **出品テンプレート (Free)**: Listing template management with HTML templates, variable placeholders ({{var}}), platform targeting, preview rendering, and copy-to-clipboard. Management UI at `/listing-templates`.
- **申し込みワークフロー**: Gated signup flow via a public application form, managed by admin, with status tracking and organization/user account auto-creation upon contract. Auto-reply confirmation email sent on form submission via system SMTP (`EmailService.sendSystemEmail`), with separate templates for application vs consultation. Non-blocking: form succeeds even if SMTP is unconfigured. Admin-editable auto-reply email templates (subject + HTML body) via system settings UI with variable placeholders ({{担当者名}}, {{会社名}}, {{メールアドレス}}, {{電話番号}}, {{受付番号}}, {{種別}}). Falls back to hardcoded default templates when custom templates are empty.
- **機能公開ロードマップ (Phase 1+2+3)**: Progressive feature unlock system. Phase 1 (9 core features unlocked immediately on signup: dashboard, orders, connections, shipments, products, members, support, manual, sync_logs). Phase 2 (8 features unlocked by user behavior: customers, analytics, reports, sku_mappings, csv_export, carrier, email_automation, alerts). Phase 3 (7 features unlocked by global active org count triggers: trigger_100→insights, trigger_300→dependency_analysis+inventory_history, trigger_500→warehouses, trigger_1000→listing_templates+purchase_orders+customer_merge). マルチテナント管理はアンロック対象外（開放しない方針）。Admin manual override via toggle UI. DB tables: `feature_unlocks`, `activity_tracking`, `app_notifications`, `global_triggers`, `org_phase3_unlocks`. Engines: `server/services/feature-unlock-engine.ts` (Phase 2), `server/services/global-trigger-engine.ts` (Phase 3). 1-hour batch check with cache. 72-hour announcement interval. Dashboard counter UI with referral link. Admin UI at `/admin/global-triggers`. Daily unlock check (`runDailyUnlockCheck`) runs every 24h to evaluate `days_since_first_sync`-dependent features (analytics, alerts) for all orgs.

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
- **Amazon SP-API**: System-wide configuration for Client ID, Client Secret, AWS Access Key, AWS Secret Key, Application ID. Supports OAuth for simplified tenant connection.
- **BASE API**: System-wide configuration for Client ID/Client Secret. Supports OAuth for simplified tenant connection.
- **Shopify API**: System-wide configuration for API Key/API Secret Key. Supports OAuth for simplified tenant connection.
- **eBay API**: System-wide configuration for App ID/Cert ID/RuName. Supports OAuth for simplified tenant connection.
- **Etsy API**: System-wide configuration for API Keystring. Supports OAuth 2.0 with PKCE for simplified tenant connection.
- **ColorMe API**: System-wide configuration for OAuth app Client ID/Client Secret. Supports OAuth for simplified tenant connection.
- **Unified Credential Merging**: A single function (`mergeSystemCredentialsForPlatform()`) handles merging system-level credentials with tenant-specific ones across all integrated platforms.

### File Management
- **Downloadable Files**: System admins can upload files (ZIP/EXE/MSI) for client download. Files are stored locally and accessed via dedicated API routes. Currently supports `yupuri` category for ゆうプリR desktop app.

### Roadmap Documentation
- **Competitive Feature Roadmap**: `docs/roadmap-competitive-features.md` — クロスマ（crossma.jp）との比較分析に基づく追加実装計画。倉庫連携（FBA/openlogi）、出荷完全自動化、価格自動ルール、出品テンプレート、コンプライアンスチェック（特許回避）、仕入れ連携の8機能をフェーズ分けで計画。