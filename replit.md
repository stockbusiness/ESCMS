# ESCMS - EC受注一元管理システム

## Overview
ESCMS (EC Sales Channel Management System) is a unified order management system for e-commerce platforms like Amazon, Shopify, and Rakuten. It consolidates orders, manages shipments, and provides automated synchronization. The system aims to be an "EC Data OS" by offering cross-platform data normalization, history tracking, profit analysis, inventory management, automation rules, and a public API. Its design emphasizes a modern admin dashboard with Japanese typography, focusing on professional, data-first operations for efficient multi-channel e-commerce and data-driven decision-making.

## User Preferences
Preferred communication style: Simple, everyday language.
Communication language: Japanese preferred.

## System Architecture

### Core Design Principles
- **Monorepo Structure**: Organized development with `client/`, `server/`, `shared/` directories.
- **Multi-Tenant Architecture**: Supports organizations with a 4-tier role-based access control system.
- **Japanese-First Design**: UI, formatting, and typography optimized for the Japanese user experience.
- **Modular Service Layer**: Dedicated services for EC platform APIs, synchronization, shipments, automation, and scheduling.
- **EC Data OS Features**: Includes SKU mappings, customer identifiers, change history, order profit calculation, LTV analytics, and advanced decision engines.
- **Public API Infrastructure**: Versioned REST API (`/api/v1/*`) with API key authentication, permission scoping, and rate limiting.
- **Freemium Plan System**: "EC統合は無料、経営判断は有料"。Free=データ接続・可視化・概算利益・基本LTV・簡易ROAS・簡易異常検知・依存度簡易表示（SKU500まで）、Standard=詳細利益分析（SKU別）・正確なLTV（セグメント別）・高精度ROAS・異常原因分析・SKU横断最適化・在庫最適化・CF分析（SKU3000まで）、Pro=経営判断OS・AI分析・シミュレーション・自動レポート（SKU無制限）。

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

### OS Engine Separation
- **Logical Separation**: OS Engine files are separated into `server/os/` with `engines/`, `usecases/`, `jobs/`, and `repositories/` subdirectories.
- **OS Engines**: Contains data analysis, anomaly detection, and computation logic (e.g., decision-engine, insight-engine). All engines receive data exclusively via repository interfaces passed as function parameters — direct `storage` or `db` imports are prohibited.
- **OS UseCases**: Orchestrates OS Engine calls with repository access. Does not import `storage` or `db` directly.
- **OS Jobs**: Handles scheduled tasks like profit aggregation and monthly report generation. Does not import `storage` or `db` directly — uses repository layer.
- **OS Repositories**: 13 repository implementations in `server/os/repositories/impl/` provide a typed interface layer isolating OS Engines from direct database access. Interfaces defined in `server/os/repositories/types.ts`, wired in `server/os/repositories/index.ts`.
  - `alert-repository`, `analytics-query-repository`, `decision-os-repository`, `dependency-repository`, `engine-config-repository`, `insight-repository`, `inventory-repository`, `job-repository`, `organization-repository`, `product-repository`, `profit-repository`, `report-repository`, `system-setting-repository`
- **Dependency Rule**: Front SaaS → OS Engine（呼び出し可能）、OS Engine → Front SaaS（呼び出し不可）。`engines/`, `jobs/`, `usecases/` から `storage` や `db` への直接importはゼロであることを検証済み。

### Brand Separation (Dual Branding)
- **Dual Brand Architecture**: ESCMS (フロントSaaS, blue) and EC判断OS (経営判断エンジン, amber/orange) are visually separated as distinct brands within a single application.
- **Domain-Based Switching**: Setting `VITE_ESCMS_DOMAIN` and `VITE_OS_DOMAIN` env vars enables domain-based brand detection. Each domain shows only its relevant menus. Without these vars, both brands are shown (default "both" mode).
- **Brand Context**: `client/src/hooks/use-brand.ts` provides `BrandContext` with mode detection (`escms` | `os` | `both`) and OS page detection.
- **Sidebar Sections**: Three branded groups — ESCMS (blue icon), EC判断OS (amber icon + Pro badge), Settings.
- **Header Brand Indicator**: When navigating to OS pages (`/decision-os`, `/ai-analysis`, `/inventory-optimization`, `/engine-config`, `/reports`), a brand indicator appears in the page header.
- **Dashboard Quick Access**: EC判断OS quick-access cards on the dashboard for admin users in "both" mode.
- **CSS Variables**: `--os-primary`, `--os-primary-foreground`, `--os-accent`, `--os-accent-foreground` for OS brand colors (light/dark mode).

### Key Features
- **Inventory Management**: Product CRUD, stock tracking, low-stock alerts, CSV import with flexible column mapping (supports Rakuten, Yahoo!, Amazon, Shopify, BASE, ColorMe, Qoo10, MakeShop presets + generic auto-detection).
- **Automation Rules**: No-code rule builder for order processing.
- **Advanced Analytics**: Platform comparison, revenue trends, product performance, with CSV export.
- **Decision Engine**: Rule-based alerts for profit decline, revenue drops, and dependency risk, including statistical anomaly detection (MAD, robust_z scoring) for demand and stockouts.
- **Inventory History Layer**: Daily snapshots for turnover/sell-through and stockout detection.
- **Dependency Analysis**: Calculates mall, SKU, customer, and profit concentration using HHI.
- **Webhook Infrastructure**: HMAC-signed event delivery with retry logic.
- **AI Analysis (Pro)**: OpenAI GPT-4o powered analysis for sales trends, profit optimization, platform strategy, and product recommendations.
- **Ad Cost Management (Standard+)**: CRUD for advertising costs with period filtering.
- **Inventory Optimization (Pro)**: ABC analysis, reorder point calculations, and recommendations.
- **Monthly Auto Reports (Pro)**: Automated monthly report generation.
- **EC判断OS (Pro)**: A comprehensive business decision OS with 6 core engines for Opportunity Loss, Cash Health Score, Pullback Decision, Trend Detection, Priority Ranking, and Decision Execution. Includes log event tracking (7 event types: issue_viewed, action_viewed, action_clicked, feedback_good, feedback_bad, upgrade_clicked, pdf_generated), meeting PDF export (html2canvas + jsPDF), and feedback buttons on pullback decision cards. DB: `osDecisionLogEvents`. Hook: `client/src/hooks/use-decision-log.ts`. API: `POST /api/os/v1/decision-os/log-event`.
- **Explainable AI (Pro)**: Template-based natural language explanation generator (`server/os/engines/explanation-generator.ts`) for all Decision OS results, showing factor-by-factor judgment rationale in Japanese. API: `GET /api/os/v1/decision-os/explanations`.
- **Decision Simulator (Pro)**: Scenario projection engine (`server/os/engines/simulation.ts`) accepting SKU reduction rate, ad reduction rate, and price increase rate (0-50% each). Calculates 90-day impact outputting 4 fixed items: ΔCF, Δ粗利, ΔScore, 推奨度 (Strong/Moderate/Watch). API: `POST /api/os/v1/decision-os/simulate`.
- **Growth Alert Teaser (Free/Standard)**: Dashboard teaser card (amber OS brand) showing estimated monthly opportunity loss and improvement point count for Free/Standard users (admin only). Calculated from 30-day revenue data. Includes "詳細を見る" (→/decision-os) and "Proで分析する" CTAs. Hidden for Pro users. Component: `GrowthAlertTeaser` in `client/src/pages/dashboard.tsx`. API: `GET /api/os/v1/decision-os/growth-alert`. UseCase: `getGrowthAlertPreviewUseCase` in `server/os/usecases/run-decision-os.ts`.
- **CommitRev連携**: パートナー紹介トラッキングシステムとの連携。HMAC-SHA256署名付きイベント送信（`/v1/events`、`/v1/track`）。組織ごとの設定管理（エンドポイントURL、テナントID、HMAC秘密鍵を暗号化保存）。送信ログ記録・確認UI。API: `GET/PUT/DELETE /api/commitrev/config`、`GET /api/commitrev/logs`、`POST /api/commitrev/test`、`POST /api/commitrev/send-event`、`POST /api/commitrev/track`。
- **在庫プッシュ同期 (Free)**: Bidirectional inventory sync — pushes ESCMS inventory changes to all connected EC platforms. Per-store push enable/disable settings, push log tracking (success/failed/skipped), automatic trigger on inventory update. Service: `server/services/inventory-push-service.ts`. Routes: `server/routes/inventory-sync-routes.ts`. Page: `/inventory-sync`. DB: `inventorySyncSettings`, `inventoryPushLogs`. All 15 platform API clients support `updateInventory()` (Amazon FBA returns unsupported).
- **マルチプラットフォーム商品出品 (Free)**: List ESCMS products to multiple EC platforms simultaneously. Store selection dialog for choosing target platforms, listing result logging (success/failed/unsupported). Service: `server/services/product-listing-service.ts`. Routes: `server/routes/product-listing-routes.ts`. Page: `/product-listing`. DB: `productListingLogs`. 9 platforms support `createProduct()` via API (Shopify, Rakuten, BASE, ColorMe, Qoo10, Etsy, MakeShop, STORES, WIX). 6 platforms return unsupported (Amazon, Yahoo, eBay, auPay, Mercari, futureshop).
- **Multi-Data Sync (Free)**: 5 sync types: orders, products (SKU dedup), customers (email dedup), inventory (SKU matching), shipments (tracking number dedup). Platform-specific support detection.
- **Alerts (Free)**: Rule-based alerts for profit decline, revenue drops, stockout risk. Severity filtering (critical/warning/info), status management, manual detection trigger.
- **Insights / Anomaly Detection (Free)**: Statistical anomaly detection (MAD, robust_z scoring) for demand spikes, stockout risks, sales anomalies. Suppression and status management.
- **Dependency Analysis (Free)**: HHI concentration analysis for mall, SKU, customer, and profit dependency. Historical tracking.
- **Support Tickets (Free)**: In-app support ticket system with category selection, status tracking, and threaded responses.
- **Member Management (Free)**: 4-tier RBAC (admin/manager/staff/viewer) with per-page access control for staff and viewer roles.
- **Public API / API Keys (一時停止中)**: Versioned REST API (`/api/v1/*`) with API key authentication, permission scoping, rate limiting. API documentation page. ※コスト・需要の観点から一時停止中。コード自体は `server/api-v1.ts` に残存、`platform-routes.ts` でコメントアウト。サイドバー・ルーティングも無効化済み。
- **Manual Page**: Comprehensive user manual at `/manual` documenting all free features across 5 categories (基本操作、EC連携・データ管理、拡張機能、監視・分析、システム管理・連携) with 25 sections, quick start guide, and 16 FAQ entries.
- **送り状連携 (Free)**: Carrier CSV integration for 3 major Japanese carriers (ヤマトB2, 佐川e飛伝, 日本郵便ゆうプリR). CSV export from shipments for carrier software, CSV import with tracking number auto-mapping via お客様管理番号→externalOrderId. Sender settings (差出人設定) management per carrier. Service: `server/services/carrier-csv-service.ts`. Routes: `server/routes/carrier-routes.ts`.
- **発注・仕入管理 (Free)**: Purchase order management with supplier master CRUD, PO creation with line items, status workflow (draft→ordered→partial_received→received→cancelled), item-level receiving (入荷処理) with quantity tracking, inventory allocation rules per product/store. Page: `/purchase-orders`. Routes: `server/routes/purchase-order-routes.ts`. Tables: suppliers, purchase_orders, purchase_order_items, inventory_allocation_rules.
- **メール自動配信 (Free)**: SMTP settings management with connection testing, template-based email sending (order confirmation, shipment notification, follow-up), email send logging with status tracking. Service: `server/services/email-service.ts`. SMTP/logs tabs added to email templates page (`/email-templates`).
- **プラン設定管理 (Admin)**: Dynamic plan configuration via DB (`plan_configurations` table). Admin UI at `/plan-config` for editing feature flags (ON/OFF), SKU limits, numeric constraints, display info (name/price/description/tagline) per plan tier. Service: `server/services/plan-config-service.ts` with 60s TTL in-memory cache. API: `GET /api/plan-config`, `PUT /api/plan-config/:planType`, `POST /api/plan-config/:planType/reset`, `POST /api/plan-config/seed`. Defaults fall back to hardcoded `defaultPlanLimits` in `shared/schema.ts` when DB has no entry.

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