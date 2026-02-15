# ESCMS - EC受注一元管理システム

## Overview
ESCMS (EC Sales Channel Management System) is a unified order management system for e-commerce platforms (Amazon JP/US, Shopify, WIX, etc.). It consolidates orders, manages shipments, and provides automated synchronization. The system aims to be an "EC Data OS" by offering cross-platform data normalization, history tracking, profit analysis, inventory management, automation rules, and a public API for external integrations. Its design emphasizes a modern admin dashboard with Japanese typography, focusing on a professional, data-first approach for efficient multi-channel e-commerce operations and data-driven decision-making.

## User Preferences
Preferred communication style: Simple, everyday language.
Communication language: Japanese preferred.

## System Architecture

### Core Design Principles
- **Monorepo Structure**: `client/`, `server/`, `shared/` for organized development.
- **Multi-Tenant Architecture**: Supports organizations with a 4-tier role-based access control system (System Admin, Org Admin, Staff with per-page permissions, Member).
- **Japanese-First Design**: UI, formatting, and typography are optimized for the Japanese language and user experience.
- **Modular Service Layer**: Dedicated services for EC platform APIs, synchronization, shipments, automation, and scheduling ensure a scalable and maintainable codebase.
- **Plugin System**: Enables modular feature activation (e.g., EC integration, analytics) with a freemium model.
- **EC Data OS Features**: Includes SKU mappings, customer identifiers, change history, order profit calculation, daily/product/customer LTV analytics, and advanced decision engines.
- **Public API Infrastructure**: Versioned REST API (`/api/v1/*`) with API key authentication, permission scoping, and rate limiting.
- **Freemium Plan System**: Three tiers (free/standard/pro) with strategy "Free=問題を見つける(可視化), Standard=原因を特定する(利益分析), Pro=自動で最適化する(AI/API)". Free tier restricted to visualization (cross-mall sales, rough gross margin at fixed rate, monthly granularity, 90-day history, CSV 1000 rows/month). Standard unlocks detailed profit analysis (SKU ranking, daily trends, ad cost allocation). Pro adds API access, AI predictions, auto reports, inventory optimization. Backend enforces CSV row limits, API plan restrictions, history granularity limits. Frontend has 5 upsell touchpoints with UpsellDialog component.

### Frontend
- **Framework**: React with TypeScript
- **UI Components**: shadcn/ui (Radix UI primitives)
- **Styling**: Tailwind CSS with custom CSS variables, supporting light/dark modes.
- **State Management**: TanStack React Query

### Backend
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript (ESM)
- **API Pattern**: RESTful JSON API (`/api/*`)
- **Authentication**: Email/password with bcrypt hashing and session-based authentication.
- **Security**: Utilizes Helmet for security headers, global API authentication middleware, rate limiting, and graceful shutdown procedures. Multi-tenant data isolation is enforced via `organizationId` scoping, and destructive operations are protected by `requireOrgAdmin` middleware.

### Data Storage
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with `drizzle-zod` for schema definition and migrations.

### OS Engine Separation (Phase 1 - Feb 2026)
- **Profit Pre-Aggregation**: `os_profit_summaries` table stores daily/monthly aggregated profit data per organization and platform. Daily batch runs at JST 03:00, monthly finalization on 1st of month sets `is_finalized=true`.
- **Middleware Extraction**: `server/middleware.ts` contains shared auth/org middleware (getUserOrgId, getUserOrgRole, getUserOrgPlan, requireOrgAdmin, requireAuth, requireSystemAdmin).
- **UseCase Layer**: `server/usecases/` isolates business logic from route handlers. Contains store-usecases.ts, order-usecases.ts, import-export-usecases.ts. Helpers in `server/usecases/helpers/`: credential-helpers.ts (encrypt/decrypt credentials), ownership-guards.ts (org ownership checks with typed errors), connection-dispatch.ts (16-platform connection test dispatch), error-handler.ts (UseCase error → HTTP response mapping). UseCases validate organization existence before delegating to services.
- **Profit Analysis Differential Strategy**: `getProfitAnalysisUseCase` uses pre-aggregated data for historical days (excluding today) + live SUM query for today's orders. Falls back to full live calculation when no pre-aggregated data exists. Today's diff is included in both totals and per-platform breakdown.

### Route Splitting (Phase 2 - Feb 2026)
- **Complete Route Modularization**: All routes extracted from monolithic routes.ts (3071→42 lines) into 10 domain-specific route files under `server/routes/`.
- **Route Files**: store-routes.ts (dashboard/stores/sync), order-routes.ts (orders/shipments/sync-logs), customer-routes.ts (customers/merge/backfill), analytics-routes.ts (all analytics endpoints), product-routes.ts (products/inventory/SKU-mappings/customer-identifiers/change-history/order-profit), automation-routes.ts (rules/email-templates), platform-routes.ts (stripe/import-export/user-org/plugins/API-keys/webhooks/inventory-history/plan), os-routes.ts (decision-engine/insight/dependency/profit-summaries), admin-routes.ts (organizations/system-admin), support-routes.ts (tickets).
- **Mount Configuration**: `server/routes/index.ts` registers all routers via `registerSplitRoutes()`. OS router mounted at `/api/os/v1`, Analytics at `/api/analytics`, admin at `/api/admin`, support at `/api/support`, all others at `/api`.
- **routes.ts**: Now contains only auth setup, global API auth middleware (publicSubPaths), and `registerSplitRoutes()` call (~42 lines).

### Service Layer Refactoring (Phase 3 - Feb 2026)
- **UseCase Extraction**: Business logic extracted from route handlers into dedicated UseCase files. Routes are now thin: validation + UseCase call + response.
- **Store UseCases**: `store-usecases.ts` - createStoreUseCase, updateCredentialsUseCase, testConnectionUseCase, debugRawOrdersUseCase, syncStoreUseCase, deleteStoreUseCase. store-routes.ts reduced from 438→120 lines.
- **Order UseCases**: `order-usecases.ts` - bulkUpdateOrderStatusUseCase, createShipmentUseCase, bulkCreateShipmentsUseCase. order-routes.ts reduced from 320→110 lines.
- **Import/Export UseCases**: `import-export-usecases.ts` - importCustomersUseCase, importOrdersUseCase, exportOrdersCsv, exportCustomersCsv, exportShipmentsCsv. platform-routes.ts reduced from 1339→1062 lines.
- **Shared Helpers**: credential-helpers.ts (encrypt/decrypt credential maps), ownership-guards.ts (typed error classes + reusable store/order/customer ownership checks), connection-dispatch.ts (16-platform test dispatch table), error-handler.ts (UseCase error → HTTP response mapping).

### OS Engine Folder Separation (Phase 4 - Feb 2026) ✓ COMPLETED
- **Logical Separation**: OS Engine files physically separated into `server/os/` directory with `engines/`, `usecases/`, `jobs/`, and `repositories/` subdirectories.
- **OS Engines** (`server/os/engines/`): decision-engine.ts, insight-engine.ts, dependency-analysis.ts, engine-config.ts, inventory-history.ts. These contain data analysis, anomaly detection, and computation logic.
- **OS UseCases** (`server/os/usecases/`): run-decision-engine.ts, run-insight-engine.ts, calculate-dependency.ts, get-profit-analysis.ts. These orchestrate OS Engine calls with repository access.
- **OS Jobs** (`server/os/jobs/`): profit-aggregation.ts (daily/monthly profit batch), job-runner.ts (generic job runner with enqueue+read pattern and idempotency).
- **OS Repositories** (`server/os/repositories/`): 10 repository interfaces (Alert, Insight, Dependency, Inventory, Product, EngineConfig, Profit, Organization, AnalyticsQuery, Job) with implementations in `impl/`. All OS Engine files use dependency injection via `getOsRepositories()` — zero direct storage.ts/db imports in engines/usecases/jobs.
- **Front SaaS UseCases** (`server/usecases/`): store-usecases.ts, order-usecases.ts, import-export-usecases.ts, analytics-usecases.ts + helpers/. These handle tenant-facing business operations.
- **Dependency Rule**: Front SaaS → OS Engine (allowed via route handlers importing from `../os/`), OS Engine → Front SaaS (forbidden). OS Engine depends only on repositories and shared/schema.
- **OS API Versioning**: OS routes mounted at `/api/os/v1/*` (alerts, insights, dependency-analysis, engine-config, jobs). Frontend references updated accordingly.
- **Data Responsibility Table**: All 40+ tables classified as OS Engine or Front SaaS ownership in `docs/OS_責務境界定義.md` section 6.
- **Observability**: Structured logger (`server/os/logger.ts`) with `[os-engine][module]` and `[front-saas][module]` prefixes. Applied to OS UseCases and scheduler.
- **Job Strategy**: Profit aggregation batch extracted to `server/os/jobs/profit-aggregation.ts`. scheduler.ts reduced to sync-only orchestrator. Future migration path documented (Phase 5: sync-service to OS, Phase 6: independent workers).
- **Boundary Documentation**: `docs/OS_責務境界定義.md` defines clear separation rules, data ownership, job strategy, and migration candidates.

### Repository Interface & Job Structure (Phase 5 - Feb 2026) ✓ COMPLETED
- **P2: Repository Interface Pattern**: 10 repository interfaces isolate OS Engine from direct storage/db access. Interface definitions in `server/os/repositories/types.ts`, implementations in `server/os/repositories/impl/`. Factory function `getOsRepositories()` in `server/os/repositories/index.ts`.
- **P3: Job Structure Expansion**: `os_job_runs` table with idempotency keys (`{org_id}:{job_type}:{date}`). `job-runner.ts` provides `enqueueAndExecute()` (synchronous), `enqueueJob()` + `executeJob()` (async-ready), `getJobStatus()`, `getLatestJobRun()`, `getJobHistory()`. Supports 5 job types: decision_engine, insight_engine, dependency_analysis, profit_aggregation, inventory_collection. Failed jobs can be re-enqueued (reset to pending). API endpoints: `GET /api/os/v1/jobs`, `GET /api/os/v1/jobs/latest/:jobType`, `GET /api/os/v1/jobs/:jobId`.
- **P1 Residual: Analytics UseCase**: `analytics-usecases.ts` created with 12 UseCase functions. analytics-routes.ts now delegates to UseCases instead of calling storage directly.
- **P5: os_opportunity_events Schema**: Integration reference layer table defined. Columns: sourceEngine (v1/v2/dependency/custom), sourceAlertId, sourceInsightId, eventType, severity, title, estimatedImpact (jsonb), recommendedActions (jsonb), status (open/acknowledged/resolved/dismissed). No writes implemented — schema-only for future evaluation per D-04 decision.

### Key Features
- **Inventory Management**: Product CRUD, stock tracking per store, low-stock alerts.
- **Automation Rules**: No-code rule builder for order processing.
- **Advanced Analytics**: Platform comparison, revenue trends, product performance, with CSV export capabilities.
- **Decision Engine v1**: Rule-based alert system for profit margin decline, revenue sudden decline, and dependency risk, with priority scoring.
- **Decision Engine v2.2 (INSIGHT)**: Statistical anomaly detection using MAD (Median Absolute Deviation) and robust_z scoring for demand anomalies and stockout risks.
- **Inventory History Layer**: Daily snapshots for turnover/sell-through rate calculation and stockout detection.
- **Dependency Analysis**: Calculates mall dependency ratios, SKU concentration, customer dependency, and profit concentration using HHI.
- **Webhook Infrastructure**: HMAC-signed event delivery with retry logic and delivery logging.
- **AI Analysis (Pro)**: OpenAI GPT-4o powered analysis with 5 types (general, sales_trend, profit_optimization, platform_strategy, product_recommendation). API key managed by system admin via encrypted systemSettings. Engine at `server/os/engines/ai-analysis.ts`, endpoints at `analytics-routes.ts`, page at `client/src/pages/ai-analysis.tsx`.
- **Ad Cost Management (Standard+)**: CRUD for advertising costs with period filtering and platform breakdown. Schema, API, and UI for managing ad spend data.
- **Inventory Optimization (Pro)**: ABC analysis engine, reorder point calculations, summary dashboard with analysis and reorder recommendation tabs.
- **Monthly Auto Reports (Pro)**: Automated monthly report generation job, scheduler integration (runs 1st of month), report list/detail UI.
- **EC判断OS (Pro)**: 経営判断OS with 6 core engines: opportunity loss calculation (inventory holding, unprofitable SKU, ad waste, dependency risk), cash health score (0-100), pullback decision engine (TOP5 stop recommendations with confidence/improvement), deterioration trend detection (profit margin, inventory turnover, dependency HHI), priority ranking algorithm (impact × urgency × cash impact TOP10), decision execution management (execute → 30-day measure → accuracy score). Engines at `server/os/engines/opportunity-loss.ts`, `cash-health.ts`, `pullback-decision.ts`, `trend-detection.ts`, `priority-ranking.ts`. UseCase at `server/os/usecases/run-decision-os.ts`. API at `os-routes.ts` under `/api/os/v1/decision-os/*`. Frontend at `client/src/pages/decision-os.tsx`.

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