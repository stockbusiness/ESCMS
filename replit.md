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