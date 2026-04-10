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
- **Authentication**: Email/password with bcrypt hashing, session-based authentication, and TOTP-based two-factor authentication.
- **Security**: Utilizes Helmet, global API authentication middleware, rate limiting, graceful shutdown, and multi-tenant data isolation.
- **Timezone**: System-wide configurable timezone via `system_settings` table (`system_timezone` key). Default: `Asia/Tokyo`.
- **Database**: PostgreSQL with Drizzle ORM.
- **Data Retention**: All data is stored indefinitely for long-term historical data.

### Key Features
- **Inventory Management**: CRUD for products, stock tracking, low-stock alerts, CSV import.
- **Automation Rules**: No-code rule builder for order processing.
- **Advanced Analytics**: Platform comparison, revenue trends, product performance.
- **Decision Engine**: Rule-based and statistical anomaly detection.
- **Webhook Infrastructure**: HMAC-signed event delivery with retry logic.
- **AI Analysis (Pro)**: OpenAI GPT-4o powered sales trend analysis.
- **Ad Cost Management (Standard+)**: CRUD for advertising costs.
- **EC判断OS (Pro)**: Comprehensive business decision OS.
- **Explainable AI (Pro)**: Template-based natural language explanations.
- **Decision Simulator (Pro)**: Scenario projection engine.
- **Multi-Platform Sync**: Bidirectional inventory sync, product listing, price updates, message integration, review management, return/refund management.
- **Hubsrev Integration**: Automated webhook forwarding to Hubsrev for contact forms and support tickets.
- **Carrier Integration**: Semi-automated and fully automated shipping label generation and tracking number synchronization with major Japanese carriers.
- **Purchase Order Management**: Supplier master, PO creation, receiving, inventory allocation.
- **Email Automation**: Dual-level SMTP settings, template-based email sending.
- **Warehouse Integration**: Support for FBA Multi-Channel, OpenLogi, StockCrew with shipment submission and tracking.
- **Automatic Pricing Rules (Standard+)**: Rules for price adjustment based on source platforms.
- **Listing Templates**: HTML templates with variable placeholders for product listings.
- **Feature Unlock System**: Progressive feature unlocking based on user activity and global triggers.
- **Security Layer**: CSP + Helmet headers, strict authentication rate limiting, admin rate limiting, strong password hashing, and secure session management.
- **Audit Logging**: Tracks admin operations with user, action, entity, IP, and user agent details.
- **Database Backups**: Automated pg_dump + gzip backups with 30-day retention.
- **Login Attempt Persistence**: Persists lockouts across server restarts for security.
- **User Profile and Org Settings**: Admin UI for managing user profiles and organization-specific settings (name, description, SMTP).
- **Health Check Endpoint**: Provides system status, uptime, and database connectivity check.
- **Shipment Manual Edit**: Allows manual updates to carrier and tracking numbers for shipments.
- **PII Log Masking**: Masks sensitive data in logs for privacy and security.
- **Export Security**: Enforces access control and rate limits for data exports, including plan-based limits.
- **API Pagination Cap**: Limits results per page for customer and order APIs to prevent bulk data scraping.
- **特定商取引法ページ (Commercial Transactions Law Page)**: Public page with editable content via admin UI, accessed by a dedicated API.
- **Two-Factor Authentication (TOTP)**: Implemented with setup, verification, backup codes, and device memory features.
- **Partner Program (URL Unification)**: `/affiliate*` URLs redirect to `/partner*` URLs. Pages now use "パートナー制度/パートナープログラム" terminology throughout.
- **SNS Integration**: Manages Instagram/Facebook accounts, posts, metrics, attribution links, and conversion events with a dedicated dashboard.
- **AIO (AI Indexing Optimization) (Standard+)**: Optimizes product information for AI chatbot discovery (ChatGPT, Gemini, Claude). Features: product data audit (8 quality checks), FAQ auto-generation (GPT-4o or template), description restructuring, AIO health score (100-point, 8 weighted metrics), improvement suggestions, AI traffic referrer tracking, and competitor comparison analysis. Routes: `/aio`, `/aio/audits`, `/aio/faqs`, `/aio/health`, `/aio/suggestions`, `/aio/traffic`, `/aio/rewrites`, `/aio/competitors`. Backend: `server/routes/aio-routes.ts`. DB: 12 tables (`aio_product_audits`, `aio_faq_items`, `aio_description_rewrites`, `aio_health_scores`, `aio_improvement_suggestions`, `aio_referrer_rules`, `aio_traffic_events`, `aio_traffic_daily_summaries`, `aio_competitors`, `aio_competitor_comparisons`, `aio_settings`, `aio_batch_jobs`).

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
- Amazon SP-API: Client ID, Client Secret, AWS Access Key, AWS Secret Key, Application ID.
- BASE API: Client ID/Client Secret.
- Shopify API: API Key/API Secret Key.
- eBay API: App ID/Cert ID/RuName.
- Etsy API: API Keystring.
- ColorMe API: OAuth app Client ID/Client Secret.

### File Management
- Downloadable Files: Locally stored files (ZIP/EXE/MSI) for client download, accessed via API routes (e.g., `yupuri` category for ゆうプリR desktop app).