# ESCMS - EC受注一元管理システム

## Overview
ESCMS (EC Sales Channel Management System) is a unified order management system for e-commerce platforms (Amazon JP/US, Shopify, WIX, etc.). It consolidates orders, manages shipments, and provides automated synchronization. The system aims to be an "EC Data OS" by offering cross-platform data normalization, history tracking, profit analysis, inventory management, automation rules, and a public API for external integrations. Its design is a modern admin dashboard focusing on Japanese typography and a professional, data-first approach, enabling efficient multi-channel e-commerce operations and data-driven decision-making.

## User Preferences
Preferred communication style: Simple, everyday language.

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

### Core Feature Specifications
- **Inventory Management**: Product CRUD, stock tracking per store, low-stock alerts.
- **Automation Rules**: No-code rule builder for order processing based on conditions and actions.
- **Email Templates**: Customizable, bilingual templates with variable substitution.
- **Advanced Analytics**: Platform comparison, revenue trends, top products, date filtering, CSV export.
- **Decision Engine**: Rule-based alert system detecting profit margin decline, revenue sudden decline, dependency risk. Priority scoring with severity levels (info/warning/critical).
- **Inventory History Layer**: Daily snapshots with turnover rate & sell-through rate calculation. Stockout detection and duration tracking.
- **Dependency Analysis**: Mall dependency ratio, SKU concentration (top 5), customer dependency (top 10), profit concentration, HHI calculation.
- **Webhook Infrastructure**: HMAC-signed event delivery with subscription management, retry logic, and delivery logging.

### Database Schema Highlights
- **Organizations**: Multi-tenant data isolation.
- **Users**: Replit Auth integration with roles.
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
- **Alerts**: Decision engine alerts with severity, status lifecycle (active→acknowledged→resolved), and priority scoring.

### OS Strategy Services (server/services/)
- **inventory-history.ts**: Snapshot generation, turnover/sell-through calculation, stockout detection/resolution.
- **dependency-analysis.ts**: Platform revenue/profit aggregation, SKU/customer concentration, HHI calculation.
- **decision-engine.ts**: Profit margin decline, revenue sudden decline, dependency risk detection. Priority scoring. Auto-resolution.
- **webhook-service.ts**: HMAC-signed dispatch, delivery logging, failure tracking, auto-disable after 10 failures.

### New API Endpoints
- Internal: `/api/alerts`, `/api/alerts/stats`, `/api/alerts/:id/status`, `/api/alerts/run-detection`
- Internal: `/api/webhooks`, `/api/webhooks/:id`, `/api/webhooks/:id/deliveries`
- Internal: `/api/inventory/snapshots`, `/api/inventory/snapshots/generate`, `/api/inventory/trend/:productId`, `/api/inventory/stockouts`
- Internal: `/api/dependency-analysis`, `/api/dependency-analysis/history`, `/api/dependency-analysis/calculate`
- Public v1: `/api/v1/alerts`, `/api/v1/alerts/stats`, `/api/v1/inventory/snapshots`, `/api/v1/inventory/stockouts`, `/api/v1/dependency-analysis`

### New UI Pages
- `/alerts` - Alert management with filtering, acknowledge/resolve, run detection
- `/dependency-analysis` - Dependency metrics visualization with charts
- `/webhooks` - Webhook subscription CRUD and delivery history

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
- `DATABASE_URL`
- `ENCRYPTION_KEY`

### Key NPM Packages
- `drizzle-orm` / `drizzle-kit`
- `@tanstack/react-query`
- `@radix-ui/*`
- `react-hook-form` + `zod`
- `date-fns`
- `recharts`