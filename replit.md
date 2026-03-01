# ESCMS - EC受注一元管理システム

## Overview
ESCMS (EC Sales Channel Management System) is a unified order management system for e-commerce platforms like Amazon, Shopify, and Rakuten. It consolidates orders, manages shipments, and provides automated synchronization. The system aims to be an "EC Data OS" by offering cross-platform data normalization, history tracking, profit analysis, inventory management, automation rules, and a public API. Its design emphasizes a modern admin dashboard with Japanese typography, focusing on professional, data-first operations for efficient multi-channel e-commerce and data-driven decision-making.

## User Preferences
Preferred communication style: Simple, everyday language.
Communication language: Japanese preferred.

## System Architecture

### Core Design Principles
- **Monorepo Structure**: Organized development with `client/`, `server/`, `shared/` directories.
- **Multi-Tenant Architecture**: Supports organizations with a 4-tier role-based access control system (system_admin, org_admin, staff, member). Staff role supports per-page permission levels (view/edit/full) stored in `pagePermissions` JSONB column on `organization_members`.
- **Japanese-First Design**: UI, formatting, and typography optimized for the Japanese user experience.
- **Modular Service Layer**: Dedicated services for EC platform APIs, synchronization, shipments, automation, and scheduling.
- **EC Data OS Features**: Includes SKU mappings (with CSV bulk import and auto-matching), customer identifiers, change history, order profit calculation, LTV analytics, and advanced decision engines.
- **Public API Infrastructure**: Versioned REST API (`/api/v1/*`) with API key authentication, permission scoping, and rate limiting.
- **Freemium Plan System**: Differentiated feature sets across Free, Standard, and Pro tiers, enabling data connection/visualization, detailed profit analysis, AI analysis, simulations, and automated reports.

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
- **Data Retention**: All data (orders, inventory, sync logs, change history) is stored indefinitely with no automatic purge. This allows long-term data preservation beyond EC platform limits (e.g., Amazon's 1-month order history).
- **FBA Support**: Orders table includes `fulfillmentChannel` column (AFN=FBA, MFN=Merchant Fulfilled, null=non-Amazon). FBA orders are automatically excluded from carrier CSV export, ゆうプリR batch creation, and bulk shipment registration. UI shows FBA badge and hides shipment buttons for FBA orders. `shippingAddress2` column stores AddressLine2 from Amazon.

### OS Engine Separation
- **Logical Separation**: OS Engine files are separated into `server/os/` with `engines/`, `usecases/`, `jobs/`, and `repositories/` subdirectories.
- **OS Engines**: Contains data analysis, anomaly detection, and computation logic, strictly receiving data via repository interfaces.
- **OS UseCases**: Orchestrates OS Engine calls with repository access.
- **OS Jobs**: Handles scheduled tasks like profit aggregation and monthly report generation via the repository layer.
- **OS Repositories**: 13 repository implementations provide a typed interface layer isolating OS Engines from direct database access.

### Brand Separation (Dual Branding)
- **Dual Brand Architecture**: ESCMS (Front SaaS, blue) and EC判断OS (Management Decision Engine, amber/orange) are visually separated within a single application.
- **Domain-Based Switching**: Environment variables (`VITE_ESCMS_DOMAIN`, `VITE_OS_DOMAIN`) control brand display based on domain.
- **Brand Context**: Provides brand mode detection (`escms` | `os` | `both`) and OS page detection.
- **Visual Cues**: Branded sidebar sections, header indicators for OS pages, and dashboard quick-access cards.

### Key Features
- **Inventory Management**: CRUD for products, stock tracking, low-stock alerts, CSV import with flexible column mapping, and CSV bulk inventory update (`POST /api/products/bulk-inventory-update`).
- **Automation Rules**: No-code rule builder for order processing with 4 action types: `change_status`, `add_note`, `send_email`, `add_tag`, `notify_webhook` (with SSRF protection). Service: `server/services/automation-engine.ts`.
- **Advanced Analytics**: Platform comparison, revenue trends, product performance, with CSV export.
- **Decision Engine**: Rule-based and statistical anomaly detection for profit, revenue, and stockout risks.
- **Inventory History Layer**: Daily snapshots for turnover/sell-through and stockout detection.
- **Dependency Analysis**: Calculates concentration using HHI for various entities.
- **Webhook Infrastructure**: HMAC-signed event delivery with retry logic.
- **AI Analysis (Pro)**: OpenAI GPT-4o powered analysis for sales trends and optimization.
- **Ad Cost Management (Standard+)**: CRUD for advertising costs with CSV bulk import (`POST /api/analytics/ad-costs/bulk-import`) and template CSV download.
- **Inventory Optimization (Pro)**: ABC analysis, reorder points, and recommendations.
- **Monthly Auto Reports (Pro)**: Automated report generation.
- **EC判断OS (Pro)**: Comprehensive business decision OS with 6 core engines, log event tracking, meeting PDF export, and feedback mechanisms.
- **Explainable AI (Pro)**: Template-based natural language explanations for Decision OS results.
- **Decision Simulator (Pro)**: Scenario projection engine for impact analysis.
- **Growth Alert Teaser (Free/Standard)**: Dashboard teaser for estimated opportunity loss.
- **CommitRev連携**: Integration with partner tracking system for event transmission.
- **在庫プッシュ同期 (Free)**: Bidirectional inventory sync with connected EC platforms.
- **マルチプラットフォーム商品出品 (Free)**: Simultaneous product listing across multiple EC platforms.
- **一括価格更新 (Free)**: Bulk price updates across multiple EC platforms.
- **メッセージ統合 (Free)**: Unified message sending to buyers across EC platforms. Compose messages with orderId/subject/body, select target stores, send to all selected platforms. Message logging (success/failed/unsupported). Service: `server/services/message-service.ts`. Routes: `server/routes/message-routes.ts`. Page: `/messages`. DB: `messageLogs`. 7 platforms support `sendMessage()` via API (Shopify, Rakuten, BASE, Qoo10, eBay, Etsy, MakeShop). 8 platforms return unsupported (Amazon, Yahoo, ColorMe, auPay, Mercari, STORES, futureshop, WIX).
- **レビュー管理 (Free)**: Unified review management across EC platforms. Fetch reviews from multiple stores, view ratings/reviewer/content, reply to reviews. Reply logging (success/failed/unsupported). Service: `server/services/review-service.ts`. Routes: `server/routes/review-routes.ts`. Page: `/reviews`. DB: `reviewReplyLogs`. 6 platforms support `getReviews()`/`replyToReview()` via API (Shopify, Rakuten, BASE, Qoo10, eBay, Etsy). 9 platforms return unsupported (Amazon, Yahoo, ColorMe, MakeShop, auPay, Mercari, STORES, futureshop, WIX).
- **返品・返金管理 (Free)**: Unified return/refund processing across EC platforms. Select return or refund action, enter orderId and reason, select target stores, process via platform APIs. Logging (success/failed/unsupported). Service: `server/services/return-refund-service.ts`. Routes: `server/routes/return-refund-routes.ts`. Page: `/returns`. DB: `returnRefundLogs`. 7 platforms support `processReturn()`/`processRefund()` via API (Amazon, Shopify, Rakuten, BASE, Qoo10, eBay, Etsy). 8 platforms return unsupported (Yahoo, ColorMe, MakeShop, auPay, Mercari, STORES, futureshop, WIX).
- **Multi-Data Sync (Free)**: Synchronization for orders, products, customers, inventory, and shipments.
- **Alerts (Free)**: Rule-based alerts with severity filtering and status management.
- **Insights / Anomaly Detection (Free)**: Statistical anomaly detection for various sales and inventory metrics.
- **Dependency Analysis (Free)**: HHI concentration analysis with historical tracking.
- **Support Tickets (Free)**: In-app support system.
- **Member Management (Free)**: 4-tier RBAC with page-level access control.
- **Manual Page**: Comprehensive user manual.
- **送り状連携 (Free)**: Semi-automated carrier CSV integration for major Japanese carriers (ヤマト運輸 B2, 佐川急便 e飛伝, 日本郵便 ゆうプリR). CSV import triggers automatic: shipment creation, order status update to "shipped", tracking number sync to EC platforms, change history logging. Dashboard shows processing order count badge with link to shipments page. Import result summary shows per-order platform sync status.
- **送り状自動化連携 (Free)**: Google Drive-based full automation for shipping labels across 3 carriers: ゆうプリR (Japan Post), ヤマトB2クラウド (Yamato), 佐川e飛伝 (Sagawa). Shared Google OAuth via `yupuri_drive_configs`. Per-carrier Drive folder structure (ESCMS/{yupuri,yamato,sagawa}/{inbox,processing,done,error,result,logs}). CSV batch generation → Drive inbox upload → EXE/PAD picks up, prints labels, writes result JSON → ESCMS polls results, auto-creates shipments, updates order status, syncs tracking to EC platforms. YupuriR uses existing routes (`/api/yupuri/*`). Yamato/Sagawa use new routes (`/api/carrier-auto/:carrierType/*`). Carrier-specific folders stored in `carrier_drive_folders` table. All batches tracked in `yupuri_batches` with `carrierType` column ('yupuri'|'yamato'|'sagawa'). Unified UI page at `/yupuri-settings` with tabs for Google connection (shared), ゆうプリR, ヤマトB2, 佐川e飛伝, and flow explanation. Sidebar label: "送り状自動化". Service: `server/services/google-drive-service.ts`. Routes: `server/routes/yupuri-routes.ts`, `server/routes/carrier-automation-routes.ts`. DB: `yupuri_drive_configs`, `yupuri_batches`, `carrier_drive_folders`. Spec doc: `docs/yupuri-exe-escms-integration-spec.md`.
- **発注・仕入管理 (Free)**: Purchase order management with supplier master, PO creation, receiving, and inventory allocation.
- **メール自動配信 (Free)**: SMTP settings, template-based email sending, and logging.
- **テナントアップセル分析 (Admin)**: Tenant health dashboard with upsell signal auto-detection. API: `GET /api/admin/tenant-health`. Collects SKU usage, store count, monthly orders/revenue, billing event frequency per org. Calculates upsell signals (sku_limit_approaching, order_growth, multi_store, revenue_threshold, feature_blocked) with severity and score. Admin UI: summary cards, filterable tenant table sorted by upsell score, detail Sheet panel with signals and recommendations.
- **プラン設定管理 (Admin)**: Dynamic plan configuration via UI for feature flags and limits.
- **申し込みワークフロー (Free→面談→成約)**: Gated signup flow. Public apply form at `/apply` collects company info, EC platform usage, and requirements. Admin manages applications via admin page "申し込み管理" tab with status tracking (applied → meeting_scheduled → contracted → rejected). "成約" action auto-creates organization + user account + org_admin membership, optionally sends invitation email via SMTP. CommitRev integration sends `lead_created` on application submit and `contract_signed` on contract. Rate-limited (5 per 15min). LP CTA buttons link to `/apply`. DB: `applications` table. Routes: `server/routes/application-routes.ts`. Public endpoint: `POST /api/applications`. Admin endpoints: `/api/admin/applications/*`. Frontend: `client/src/pages/apply.tsx`, admin tab in `client/src/pages/admin.tsx`. Calendly/external booking URL configurable via `VITE_MEETING_BOOKING_URL` env var.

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