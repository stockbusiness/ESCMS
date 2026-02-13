# ESCMS - EC受注一元管理システム

## Overview
ESCMS (EC Sales Channel Management System) is a unified order management system for e-commerce platforms (Amazon JP/US, Shopify, WIX, etc.). It consolidates orders, manages shipments, and provides automated synchronization. The system aims to be an "EC Data OS" by offering cross-platform data normalization, history tracking, profit analysis, inventory management, automation rules, and a public API for external integrations. Its design is a modern admin dashboard focusing on Japanese typography and a professional, data-first approach, enabling efficient multi-channel e-commerce operations and data-driven decision-making.

## User Preferences
Preferred communication style: Simple, everyday language.
Communication language: Japanese preferred.

## System Architecture

### Frontend
- **Framework**: React with TypeScript
- **Routing**: Wouter
- **State Management**: TanStack React Query
- **UI Components**: shadcn/ui (Radix UI primitives)
- **Styling**: Tailwind CSS with custom CSS variables (light/dark mode)
- **Build Tool**: Vite

### Backend
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript (ESM)
- **API Pattern**: RESTful JSON API (`/api/*`)
- **Development**: Vite dev server proxied through Express
- **Authentication**: Email/password with bcrypt hashing, session-based auth
- **Security**: Helmet headers, global API auth middleware, rate limiting (120 req/min), graceful shutdown

### Security Architecture
- **Global Auth Middleware**: All `/api/*` routes require session authentication except: auth routes, Stripe webhook, contact form (`/api/inquiries`), and public API v1 (has API key auth).
- **Security Headers**: Helmet (X-Frame-Options, X-Content-Type-Options, HSTS, etc.) with CSP disabled for Vite compatibility.
- **Rate Limiting**: 120 requests/min per IP for `/api/*` routes. Stripe webhooks and v1 API exempted.
- **Login Rate Limiting**: In-memory, 5 attempts max, 15-minute lockout per email.
- **Password Reset**: Token-based with 24hr expiry, one-time use, transactional DB update.
- **Graceful Shutdown**: SIGTERM/SIGINT handlers, uncaught exception logging.
- **Multi-Tenant Data Isolation**: All core storage methods filter by organizationId. Routes extract user's org via `getUserOrgId()` helper. Individual resource access includes ownership verification. Admin routes remain unscoped for system-wide management.
- **Org Scoping Strategy**: Stores have direct `organizationId`. Orders/shipments/syncLogs scoped via store's org. Customers have direct `organizationId`. Analytics scoped via store chain.
- **Role-Based Access Control**: Four roles (system_admin, org_admin, staff, member). `requireOrgAdmin` middleware protects all destructive operations (blocks staff and member). org_admin can manage org members. system_admin has full system access. Members have read-only + order processing across all pages. Staff have read-only access to individually configured pages only (per-user `allowedPages` in organization_members).

### Data Storage
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with drizzle-zod
- **Schema Location**: `shared/schema.ts`
- **Migrations**: `drizzle-kit push`

### Key Design Decisions
- **Monorepo Structure**: `client/`, `server/`, `shared/`
- **Path Aliases**: `@/*` for client, `@shared/*` for shared
- **Token Encryption**: AES-256-GCM for OAuth tokens
- **Japanese-First Design**: UI, formatting, typography optimized for Japanese
- **Modular Service Layer**: Dedicated services for EC platform APIs, sync, shipments, automation, and scheduling.
- **Multi-Tenant Architecture**: Supports organizations with role-based access (System Admin, Org Admin, Member).
- **Plugin System**: Modular feature activation (core, EC integration, operations, analytics, automation) with Stripe for paid plugins.
- **EC Data OS Features**: SKU mappings, customer identifiers, change history, order profit calculation, daily/product/customer LTV analytics.
- **Public API Infrastructure**: Versioned REST API (`/api/v1/*`) with API key authentication, permission scoping, and rate limiting.
- **Dual Decision Engine**: v1 (rule-based alerts) coexists with v2.2 (statistical anomaly detection INSIGHTs).
- **Freemium Plan System**: Three tiers (free/standard/pro) with usage tracking, backend limit enforcement, and upsell dialogs.

### Core Feature Specifications
- **Inventory Management**: Product CRUD, stock tracking per store, low-stock alerts.
- **Automation Rules**: No-code rule builder for order processing based on conditions and actions.
- **Email Templates**: Customizable, bilingual templates with variable substitution.
- **Advanced Analytics**: Platform comparison, revenue trends, top products, date filtering, CSV export.
- **Decision Engine v1**: Rule-based alert system detecting profit margin decline, revenue sudden decline, dependency risk. Priority scoring with severity levels (info/warning/critical).
- **Decision Engine v2.2 (INSIGHT)**: Statistical anomaly detection engine using MAD (Median Absolute Deviation) and robust_z scoring. Features: baseline_instock_ratio calculation with multi-stage fallback (window extension → category average → tenant median), DOW (day-of-week) variable sampling (4/8 samples), confidence scoring with penalty system, suppression logic with cooldown. Detects demand anomalies and stockout risk.
- **Inventory History Layer**: Daily snapshots with turnover rate & sell-through rate calculation. Stockout detection and duration tracking.
- **Dependency Analysis**: Mall dependency ratio, SKU concentration (top 5), customer dependency (top 10), profit concentration, HHI calculation.
- **Webhook Infrastructure**: HMAC-signed event delivery with subscription management, retry logic, and delivery logging.

### Database Schema Highlights
- **Organizations**: Multi-tenant data isolation.
- **Users**: Email/password auth with bcrypt, roles.
- **Plugins**: Feature modules and activation status per organization.
- **Stores & Connections**: E-commerce platform OAuth/API credentials.
- **Orders**: Unified records with profit fields.
- **SKU Mappings**: Cross-platform product identification.
- **Customer Identifiers**: Cross-platform customer unification.
- **Change History**: Event-sourcing audit trail.
- **Subscriptions**: Stripe subscription tracking.
- **API Keys**: Scoped and rate-limited API access.
- **Inventory Snapshots**: Daily quantity/turnover/sell-through snapshots per product/store.
- **Inventory Stockouts**: Stockout event records with start/end timestamps and duration.
- **Webhook Subscriptions**: Org-scoped webhook endpoints with event filtering and HMAC secrets.
- **Webhook Deliveries**: Delivery attempt logs with status, response codes, retry tracking.
- **Dependency Metrics**: Periodic mall/SKU/customer/profit concentration metrics with HHI.
- **Usage Counters**: Per-org SKU/mall/CSV usage tracking with recalculation support.
- **Billing Events**: Upsell interaction logging for conversion analytics.
- **Alerts**: Decision engine v1 alerts with severity, status lifecycle (active→acknowledged→resolved), and priority scoring.
- **Daily Inventory Data** (v2.2): Daily sales quantity and in-stock status per product/store for statistical analysis.
- **MAD Cache** (v2.2): Pre-computed MAD (Median Absolute Deviation) values per product/store with population window and eps flag.
- **Engine Config** (v2.2): Tenant-customizable engine parameters (17 params) with key-value storage.
- **Insights** (v2.2): INSIGHT results with ruleType (demand_anomaly/stockout_risk), severity, confidence score, robust_z, baseline values, evidence JSON, suppression timestamps.

### OS Strategy Services (server/services/)
- **inventory-history.ts**: Snapshot generation, turnover/sell-through calculation, stockout detection/resolution.
- **dependency-analysis.ts**: Platform revenue/profit aggregation, SKU/customer concentration, HHI calculation.
- **decision-engine.ts**: v1 engine - Profit margin decline, revenue sudden decline, dependency risk detection. Priority scoring. Auto-resolution.
- **decision-engine-v2.ts**: v2.2 engine - Statistical anomaly detection with MAD/robust_z, baseline calculation with quality fallback, DOW sampling, confidence scoring with penalties (quality_low -30, short_data -20, eps_applied -10, category_fallback -15, tenant_fallback -25, small_sample -15), suppression cooldown logic. Generates INSIGHT records.
- **engine-config.ts**: v2.2 engine parameter management - 17 parameters (10 configurable, 7 fixed) with defaults, validation (min/max ranges), tenant customization, metadata for UI display.
- **webhook-service.ts**: HMAC-signed dispatch, delivery logging, failure tracking, auto-disable after 10 failures.

### v2.2 Engine Parameters (17 total)
- Configurable (10): baselineWindow (7), baselineWindowMax (90), baselineInStockThreshold (0.5), madPopulationWindow (90), robustZThresholdWarning (2.5), robustZThresholdCritical (3.5), dowSampleMinShort (4), dowSampleMinLong (8), suppressionCooldownHours (24), outOfStockRatioThreshold (0.3)
- Fixed (7): madK (1.4826), epsValue (1.0), dowMaxSamples (12), dowLongDataThreshold (56), confidenceBase (100), confidencePenaltyQualityLow (30), confidencePenaltyShortData (20)

### API Endpoints
- **Alerts (v1)**: `/api/alerts`, `/api/alerts/stats`, `/api/alerts/:id/status`, `/api/alerts/run-detection`
- **Webhooks**: `/api/webhooks`, `/api/webhooks/:id`, `/api/webhooks/:id/deliveries`
- **Inventory**: `/api/inventory/snapshots`, `/api/inventory/snapshots/generate`, `/api/inventory/trend/:productId`, `/api/inventory/stockouts`
- **Dependency Analysis**: `/api/dependency-analysis`, `/api/dependency-analysis/history`, `/api/dependency-analysis/calculate`
- **INSIGHT (v2.2)**: `/api/insights` (GET list, POST create), `/api/insights/stats`, `/api/insights/:id/status` (PATCH), `/api/insights/:id/suppress` (POST), `/api/insights/run-detection` (POST), `/api/insights/collect-data` (POST)
- **Engine Config (v2.2)**: `/api/engine-config` (GET all params+meta), `/api/engine-config/:key` (PUT update param)
- **Plan Management**: `/api/plan` (GET plan+limits+usage), `/api/plan/upgrade` (POST change plan), `/api/plan/upsell` (POST record upsell event), `/api/plan/usage` (GET usage counters)
- **Public v1**: `/api/v1/alerts`, `/api/v1/alerts/stats`, `/api/v1/inventory/snapshots`, `/api/v1/inventory/stockouts`, `/api/v1/dependency-analysis`

### UI Pages
- `/` - Dashboard with stats cards, sales/order charts, recent orders, connected stores
- `/orders` - Order list with search, filters, bulk actions, CSV export
- `/orders/:id` - Order detail with customer info, items, shipping
- `/customers` - Customer management with search (plugin)
- `/customers/:id` - Customer detail with purchase history, LTV
- `/customers/merge` - 名寄せ管理: duplicate detection, customer merge, identifier management
- `/connections` - EC platform connection wizard (16 platforms)
- `/shipments` - Shipment management
- `/logs` - Sync log history (plugin)
- `/admin` - System admin: org/user/plugin/Stripe management
- `/products` - Product & inventory management (plugin)
- `/sku-mappings` - Cross-platform SKU mapping
- `/members` - Org member management (org_admin only): member list, role changes, member removal
- `/plan` - Plan management: current plan display, usage meters, plan comparison grid, upgrade/downgrade
- `/plugin-settings` - Plugin activation/subscription management
- `/automation-rules` - No-code automation rule builder (plugin)
- `/email-templates` - Bilingual email template management (plugin)
- `/analytics` - Advanced analytics with charts, CSV export (plugin)
- `/api-keys` - API key CRUD with permissions and rate limits
- `/api-docs` - API documentation viewer
- `/settings` - User account settings
- `/alerts` - Alert management with filtering, acknowledge/resolve, run detection
- `/dependency-analysis` - Dependency metrics visualization with charts
- `/webhooks` - Webhook subscription CRUD and delivery history
- `/insights` - INSIGHT dashboard: stats cards, severity/status/ruleType filters, confidence bars, robust_z display, data collection, detection execution
- `/engine-config` - Engine parameter config: 17 params table, inline editing, min/max validation, custom/default badges, reset to default
- `/manual` - User manual (public page, 22 sections covering all features)
- `/auth` - Login/register page
- `/contact`, `/company`, `/privacy`, `/terms`, `/brochure` - Public information pages

### Initial Admin Account
- **Email**: `admin@test.com`
- **Password**: `admin123`
- **Role**: system_admin in "システム管理" organization
- Seeded automatically on first startup via `server/seed.ts`

## External Dependencies

### Database
- PostgreSQL

### E-Commerce Platforms (API Integration for Order/Shipment Sync & Connection Tests)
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

### Environment Variables
- `DATABASE_URL` - PostgreSQL connection string
- `ENCRYPTION_KEY` - AES-256-GCM encryption key for API tokens
- `SESSION_SECRET` - Express session secret

### Key NPM Packages
- `drizzle-orm` / `drizzle-kit`
- `@tanstack/react-query`
- `@radix-ui/*`
- `react-hook-form` + `zod`
- `date-fns`
- `recharts`
- `bcrypt` - Password hashing
