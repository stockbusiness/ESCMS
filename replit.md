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
- **Route Splitting**: `server/routes/` directory contains domain-separated routers (os-routes.ts, admin-routes.ts, support-routes.ts) mounted via `registerSplitRoutes()` in index.ts. Main routes.ts retains store/order/customer/analytics/product routes.
- **Middleware Extraction**: `server/middleware.ts` contains shared auth/org middleware (getUserOrgId, getUserOrgRole, getUserOrgPlan, requireOrgAdmin, requireAuth, requireSystemAdmin).
- **UseCase Layer**: `server/usecases/` isolates OS service orchestration from route handlers. Contains run-decision-engine.ts, run-insight-engine.ts, calculate-dependency.ts, get-profit-analysis.ts. UseCases validate organization existence before delegating to services.
- **Profit Analysis Differential Strategy**: `getProfitAnalysisUseCase` uses pre-aggregated data for historical days (excluding today) + live SUM query for today's orders. Falls back to full live calculation when no pre-aggregated data exists. Today's diff is included in both totals and per-platform breakdown.

### Key Features
- **Inventory Management**: Product CRUD, stock tracking per store, low-stock alerts.
- **Automation Rules**: No-code rule builder for order processing.
- **Advanced Analytics**: Platform comparison, revenue trends, product performance, with CSV export capabilities.
- **Decision Engine v1**: Rule-based alert system for profit margin decline, revenue sudden decline, and dependency risk, with priority scoring.
- **Decision Engine v2.2 (INSIGHT)**: Statistical anomaly detection using MAD (Median Absolute Deviation) and robust_z scoring for demand anomalies and stockout risks.
- **Inventory History Layer**: Daily snapshots for turnover/sell-through rate calculation and stockout detection.
- **Dependency Analysis**: Calculates mall dependency ratios, SKU concentration, customer dependency, and profit concentration using HHI.
- **Webhook Infrastructure**: HMAC-signed event delivery with retry logic and delivery logging.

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