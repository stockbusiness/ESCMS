# ESCMS - EC受注一元管理システム

**Domain**: https://escms.work

## Overview

ESCMS (EC Sales Channel Management System) is a unified order management system designed to consolidate orders from multiple e-commerce platforms (Amazon JP, Amazon US, Shopify, and WIX) into a single dashboard. The system enables efficient order tracking, shipment registration, and automatic synchronization with external e-commerce platforms.

The application follows a modern admin dashboard pattern inspired by Linear and Notion, with a focus on Japanese typography and professional, data-first design. It provides functionality for viewing orders, managing shipments, configuring store connections, and monitoring synchronization logs.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming (light/dark mode support)
- **Build Tool**: Vite with React plugin

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript (ESM modules)
- **API Pattern**: RESTful JSON API endpoints under `/api/*`
- **Development**: Vite dev server with HMR proxied through Express

### Data Storage
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with drizzle-zod for schema validation
- **Schema Location**: `shared/schema.ts` (shared between frontend and backend)
- **Migrations**: Managed via `drizzle-kit push`

### Key Design Decisions

1. **Monorepo Structure**: Client code in `client/`, server code in `server/`, shared types in `shared/`
2. **Path Aliases**: `@/*` for client source, `@shared/*` for shared code
3. **Token Encryption**: AES-256-GCM encryption for storing OAuth tokens with development fallback
4. **Japanese-First Design**: UI text, formatting, and typography optimized for Japanese language

### Service Layer Architecture

The backend uses a modular service architecture for EC platform integrations:

- **`server/services/amazon-sp-api.ts`**: Amazon SP-API client with OAuth (LWA) authentication, AWS SigV4 signing, order fetching, and shipment confirmation
- **`server/services/shopify-api.ts`**: Shopify Admin API client with order fetching and fulfillment creation
- **`server/services/sync-service.ts`**: Unified sync service that uses real APIs when credentials exist, falls back to mock data otherwise
- **`server/services/shipment-service.ts`**: Automatically pushes tracking info to external platforms when shipments are registered
- **`server/services/automation-engine.ts`**: Rule execution engine that evaluates automation rules on order events (creation, status change), checking conditions and executing actions
- **`server/services/scheduler.ts`**: Auto-sync scheduler running every 15 minutes for periodic order fetching
- **`server/encryption.ts`**: AES-256-GCM encryption for sensitive credential storage

### Security Considerations

- Sensitive credentials (`clientSecret`, `refreshToken`, `accessToken`) are encrypted before storage
- The scheduler uses `updateConnectionLastSyncAt()` to update sync times without overwriting encrypted credentials
- Production deployment requires `ENCRYPTION_KEY` environment variable

### Plugin System Architecture
The system uses a modular plugin architecture for feature monetization:
- **Plugins Table**: Defines available modules with IDs like "amazon_jp", "customer_management", pricing, and categories
- **Organization Plugins Table**: Tracks which plugins are enabled per organization
- **Plugin Categories**: core (always enabled), ec_integration, operations, analytics, automation
- **Core Plugins**: Dashboard and Orders are always available (isCore=true, free)
- **Paid Plugins**: EC integrations (¥1,500/月), Customer Management (¥2,000/月), Shipment Management (¥1,000/月), Inventory Management (¥1,500/月), Automation Rules (¥2,000/月), Email Automation (¥1,500/月), Advanced Analytics (¥2,000/月)
- **Dynamic Sidebar**: Menu items show/hide based on active plugins via `/api/user/plugins`
- **Plugin Settings Page**: `/plugin-settings` allows org admins to toggle plugins on/off, with Stripe Checkout redirect for paid plugins
- **Stripe Payment Integration**: Paid plugins require Stripe Checkout subscription before activation
  - **stripe-service.ts**: Manages Stripe client (API keys from DB), checkout sessions, webhook processing
  - **system_settings table**: Stores encrypted Stripe API keys (publishable, secret, webhook secret)
  - **subscriptions table**: Tracks subscription status (pending → active → cancelled/past_due) per org/plugin
  - **Webhook flow**: `checkout.session.completed` → auto-enables plugin; `customer.subscription.deleted` → disables plugin
  - **Admin Settings Tab**: System admins configure Stripe keys via `/admin` → システム設定 tab
  - **Admin Plugin Management Tab**: System admins edit plugin names, descriptions, prices via `/admin` → プラグイン管理 tab
- **requirePlugin Middleware**: Available for gating API routes by plugin (not yet applied to routes)
- **Org Membership Check**: Plugin management routes verify user belongs to the target organization

### EC Data OS Infrastructure (2026-02)
The system is evolving from a feature SaaS to an "EC Data OS" — a data infrastructure layer for cross-platform e-commerce data normalization, history tracking, and profit analysis.

- **SKU Mappings** (`/sku-mappings`, `sku_mappings` table): Maps external platform SKUs to internal product IDs, enabling cross-platform product identification. API: CRUD at `/api/sku-mappings/*`
- **Customer Identifiers** (`customer_identifiers` table): Links multiple identifiers (email, phone, external_id, address, name) to a single customer record for cross-platform customer unification. API: CRUD at `/api/customers/:id/identifiers`
- **Change History** (`change_history` table): Event-sourcing style audit trail recording field-level changes to entities (orders, etc.). Auto-recorded on order status changes. API: GET at `/api/change-history/:entityType/:entityId`
- **Order Profit Calculation**: Orders have `platformFee`, `shippingCost`, `costTotal`, `profit` fields. Editable from order detail page with auto-calculation. API: PATCH at `/api/orders/:id/profit`
- **Daily Summaries** (`daily_summaries` table): Pre-computed daily aggregation per org/platform — orders, revenue, profit, costs, new/returning customers. API: GET/POST at `/api/analytics/daily-summaries`, `/api/analytics/aggregate-daily`
- **Product Performance** (`product_performance` table): Product-level daily metrics — quantity, revenue, profit, margin. API: GET/POST at `/api/analytics/product-performance`, `/api/analytics/aggregate-products`
- **Customer LTV**: Customers have `ltv`, `totalProfit`, `avgOrderValue`, `firstOrderDate`, `lifetimeDays` fields. Displayed on customer detail page with recalculation button. API: GET at `/api/analytics/customer-ltv`, POST at `/api/analytics/recalculate-ltv/:id`
- **Profit Analysis**: Cross-platform profit breakdown and product profit ranking. API: GET at `/api/analytics/profit-analysis`, `/api/analytics/product-profit-ranking`
- **Enhanced Analytics Page** (`/analytics`): Added profit analysis cards, per-platform profit table, product profit ranking, and customer LTV ranking sections

### New Feature Modules (2026-02)
- **Inventory Management** (`/products`): Product master CRUD, stock tracking per store, low-stock alerts, inventory stats dashboard
- **Automation Rules** (`/automation-rules`): No-code rule builder for auto-processing orders based on conditions (platform, amount, status, country) with actions (status change, note addition)
- **Email Templates** (`/email-templates`): Template management for order confirmation, shipment notification, follow-up emails with Japanese/English bilingual support and variable substitution
- **Advanced Analytics** (`/analytics`): Platform comparison charts, revenue trend analysis, top product ranking, date range filtering, CSV export

### Database Schema
The system models:
- **Organizations**: Client companies/tenants with isolated data
- **Organization Members**: User-to-organization mappings with roles (system_admin, org_admin, member)
- **Users**: Authenticated users via Replit Auth (OIDC)
- **Plugins**: Available feature modules with pricing and categories
- **Organization Plugins**: Plugin activation status per organization
- **Products**: Product master with SKU, JAN code, pricing, categories
- **Inventory**: Stock quantities per product per store with low-stock thresholds
- **Automation Rules**: Conditional rule engine with triggers, conditions (JSONB), and actions (JSONB)
- **Email Templates**: Notification templates with type, language, subject, body HTML, variable support
- **System Settings**: Key-value settings for system configuration (Stripe API keys, etc.)
- **Subscriptions**: Stripe subscription tracking per organization/plugin with status management
- **Stores**: E-commerce platform connections (Amazon JP/US, Shopify, WIX), scoped to organizations
- **Connections**: OAuth tokens and API credentials per store
- **Orders**: Unified order records with customer and shipping information, plus profit fields (platformFee, shippingCost, costTotal, profit)
- **Order Items**: Line items within orders
- **Shipments**: Tracking information linked to orders
- **Sync Logs**: Audit trail for platform synchronization
- **SKU Mappings**: External platform SKU to internal product mapping with platform and store scope
- **Customer Identifiers**: Multiple identifier types per customer for cross-platform unification
- **Change History**: Event-sourcing audit trail for entity field changes with metadata

### Multi-Tenant Architecture
The system supports multi-tenant operation with role-based access:
- **System Administrators (システム管理者)**: Full access to all organizations, users, and data
- **Organization Administrators (組織管理者)**: Manage their own organization's stores and members
- **Members (メンバー)**: Access their organization's orders and shipments
- Authentication is handled via Replit Auth (supports Google, GitHub, Apple, email)
- Admin panel available at `/admin` for system administrators

## External Dependencies

### Database
- PostgreSQL (required, configured via `DATABASE_URL` environment variable)

### E-Commerce Platforms (16 Platforms)
**API連携済み（注文同期・出荷連携・接続テスト対応）:**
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
- `DATABASE_URL`: PostgreSQL connection string (required)
- `ENCRYPTION_KEY`: Key for encrypting OAuth tokens (required in production, optional in development)

### Key NPM Packages
- `drizzle-orm` / `drizzle-kit`: Database ORM and migrations
- `@tanstack/react-query`: Server state management
- `@radix-ui/*`: Accessible UI primitives
- `react-hook-form` + `zod`: Form handling with validation
- `date-fns`: Date formatting with Japanese locale support
- `recharts`: Dashboard charts (sales and order trends)

## Documentation

### Setup Guides
- **Amazon SP-API設定マニュアル**: `docs/amazon-sp-api-setup.md` - Amazon SP-APIの開発者登録、IAM設定、認証情報取得の詳細手順
- **Shopify Admin API設定マニュアル**: `docs/shopify-api-setup.md` - Shopifyカスタムアプリの作成、APIスコープ設定、アクセストークン取得の詳細手順
- **WIX eCommerce API設定マニュアル**: `docs/wix-api-setup.md` - WIXアプリの作成、OAuth認証、アクセストークン取得の詳細手順

### API Features
- **接続テスト**: 店舗設定画面から「接続テスト」ボタンで認証情報の有効性を確認可能
- **自動同期**: 15分間隔で全店舗の注文を自動同期
- **出荷連携**: 出荷登録時に外部プラットフォームへ自動通知

### Dashboard Features
- **売上推移チャート**: 過去30日間の日別売上金額を棒グラフで表示
- **注文数推移チャート**: 過去30日間の日別注文件数を折れ線グラフで表示
- **統計カード**: 総受注数、未処理、出荷済み、総売上を表示
- **最近の受注**: 直近5件の注文を一覧表示
- **接続済み店舗**: ECプラットフォーム接続状況を表示