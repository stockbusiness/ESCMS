# ESCMS — Architecture Overview

**Last updated**: 2026-03  
**Stack**: React + Express.js + PostgreSQL (monorepo, TypeScript throughout)

---

## 1. System Overview

ESCMS is a **multi-tenant SaaS** that unifies e-commerce operations across 16 platforms. Each customer is an **organization** (tenant). All data is strictly isolated per organization.

### Dual-Brand Design

The application ships a single codebase that renders as two distinct products depending on domain configuration:

| Brand | Theme | Target | Plan |
|-------|-------|--------|------|
| **ESCMS** | Blue | E-commerce operators | Free / Standard |
| **EC判断OS** | Amber/Orange | Business decision makers | Pro only |

---

## 2. Architecture Layers

```
┌─────────────────────────────────────────────────────────────┐
│                    Client (React SPA)                       │
│  Dashboard │ Orders │ Inventory │ Analytics │ Decision OS   │
│  ─────────────────────────────────────────────────────────  │
│  Wouter (routing) │ TanStack Query v5 │ Shadcn/UI           │
└──────────────────────────┬──────────────────────────────────┘
                           │ REST API (JSON) over HTTP
┌──────────────────────────┴──────────────────────────────────┐
│                 Server (Express.js + TypeScript)             │
│                                                             │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────────┐   │
│  │  API Routes │  │  Middleware  │  │  Auth (Passport) │   │
│  │ (10 files)  │  │ RBAC + Plan  │  │  Session + TOTP  │   │
│  └──────┬──────┘  └──────────────┘  └──────────────────┘   │
│         │                                                   │
│  ┌──────┴──────┐  ┌──────────────┐  ┌──────────────────┐   │
│  │  Use Cases  │  │  OS Engines  │  │    Scheduler     │   │
│  │ (Business   │  │ (Analytics,  │  │  (Cron, 15min    │   │
│  │  Logic)     │  │  Detection)  │  │   sync + 8am     │   │
│  └──────┬──────┘  └──────────────┘  │   low-stock)     │   │
│         │                           └──────────────────┘   │
│  ┌──────┴──────┐  ┌──────────────────────────────────────┐  │
│  │  Services   │  │         Storage (Drizzle ORM)        │  │
│  │ (16 EC APIs │  │  Single interface → PostgreSQL       │  │
│  │  + Stripe + │  └──────────────────────────────────────┘  │
│  │  Email + ..)│                                            │
│  └─────────────┘                                           │
└─────────────────────────────────────────────────────────────┘
                           │
                    ┌──────┴──────┐
                    │  PostgreSQL  │
                    └─────────────┘
```

---

## 3. Directory Structure

```
/
├── client/
│   └── src/
│       ├── pages/          # 40+ page components (one file per screen)
│       ├── components/     # Shared UI components
│       │   └── ui/         # Shadcn/UI primitives (39 files)
│       ├── hooks/          # use-auth, use-plan, use-mobile, use-toast
│       └── lib/            # queryClient.ts, utils.ts
│
├── server/
│   ├── routes/             # Domain-split API handlers (10 files)
│   │   ├── index.ts        # Route mount aggregator
│   │   ├── order-routes.ts
│   │   ├── product-routes.ts
│   │   ├── customer-routes.ts
│   │   ├── analytics-routes.ts
│   │   ├── platform-routes.ts   # Plans, Stripe, imports/exports
│   │   ├── store-routes.ts
│   │   ├── os-routes.ts         # Decision OS API (/api/os/v1/*)
│   │   ├── admin-routes.ts      # System admin (/api/admin/*)
│   │   └── support-routes.ts
│   │
│   ├── services/           # External integrations & core services
│   │   ├── sync-service.ts       # EC data sync orchestrator
│   │   ├── scheduler.ts          # Cron scheduler
│   │   ├── automation-engine.ts  # No-code automation rules engine
│   │   ├── email-service.ts      # SMTP email sender
│   │   ├── stripe-service.ts     # Stripe subscriptions + webhooks
│   │   ├── webhook-service.ts    # HMAC-signed outbound webhooks
│   │   ├── alert-notification-service.ts  # Low-stock + spike email alerts
│   │   └── [16 EC platform API files]
│   │
│   ├── os/                 # Decision OS analytics engine
│   │   ├── engines/        # decision-engine, insight-engine, dependency-analysis
│   │   ├── usecases/       # Engine execution use cases
│   │   └── jobs/           # profit-aggregation batch job
│   │
│   ├── usecases/           # Front SaaS business logic
│   │   └── helpers/        # credential-helpers, ownership-guards, error-handler
│   │
│   ├── auth.ts             # Passport.js setup + TOTP
│   ├── middleware.ts        # requireAuth, requireOrgAdmin, requirePlan
│   ├── storage.ts          # Data access layer (single interface + implementation)
│   ├── encryption.ts       # AES-256-GCM encrypt/decrypt
│   └── db.ts               # PostgreSQL connection pool
│
├── shared/
│   ├── schema.ts           # Drizzle ORM schema (all tables, ~2500 lines)
│   └── models/auth.ts      # Auth-related type definitions
│
└── docs/
    └── en/                 # ← This documentation package
```

---

## 4. Tech Stack

### Frontend

| Category | Technology | Version |
|----------|-----------|---------|
| Framework | React | 18.x |
| Build tool | Vite | 5.x |
| Language | TypeScript | 5.x |
| Routing | Wouter | 3.x |
| Server state | TanStack Query (React Query) | v5 |
| UI components | Shadcn/UI (Radix UI primitives) | — |
| Styling | Tailwind CSS | 3.x |
| Charts | Recharts | 2.x |
| Animation | Framer Motion | 11.x |
| Forms | React Hook Form + Zod resolver | — |
| Icons | Lucide React, react-icons/si | — |

### Backend

| Category | Technology | Notes |
|----------|-----------|-------|
| Runtime | Node.js | 20.x |
| Framework | Express.js | 4.x |
| Language | TypeScript (ESM) | 5.x |
| ORM | Drizzle ORM | Schema-first |
| Validation | Zod + drizzle-zod | Request body validation |
| Auth | Passport.js local strategy | Email/password + TOTP 2FA |
| Session | express-session + connect-pg-simple | Stored in PostgreSQL |
| Email | Nodemailer | Configurable SMTP per org |
| AI | OpenAI GPT-4o | Pro plan feature |
| Payments | Stripe SDK | Subscription billing |
| Security | Helmet, express-rate-limit | CSP headers + rate limits |
| Encryption | Node.js crypto (AES-256-GCM) | EC API tokens encrypted at rest |

---

## 5. Multi-Tenant Architecture

Every API request is scoped to an **organization**. Tenant isolation is enforced at the middleware level — data queries always include `organizationId` as a filter.

### 4-Tier RBAC

| Role | Scope | Capabilities |
|------|-------|-------------|
| `system_admin` | Global | Manage all orgs, system settings, admin panel |
| `org_admin` | Organization | Full org management, billing, member management |
| `staff` | Organization | Page-level permissions (defined per member in `allowed_pages` JSONB) |
| `member` | Organization | Read-only access to assigned pages |

### Plan-Based Feature Gating

Middleware `requirePlan('standard')` or `requirePlan('pro')` guards API endpoints and UI features. Plans are stored on the `organizations` table and enforced server-side on every request.

| Plan | Monthly Price | Key Features |
|------|-------------|--------------|
| Free | ¥0 | EC sync, orders, inventory, customers, shipments, automation |
| Standard | ¥9,800 | + Ad costs, auto-pricing, CSV exports, advanced analytics |
| Pro | ¥29,800 | + Decision OS, AI analysis, profit deep-dive, opportunity loss |

---

## 6. Authentication & Security

### Session-Based Auth Flow

1. `POST /api/auth/login` → Passport validates credentials → session cookie (`__esid`) set
2. All subsequent requests carry the session cookie (httpOnly, sameSite=strict in prod)
3. If 2FA (TOTP) is enabled: login sets `totpPendingUserId` in session → frontend shows TOTP prompt → `POST /api/auth/totp/verify-login` validates code → full session established

### TOTP 2FA

- Standard TOTP (RFC 6238), compatible with Google Authenticator, Authy, etc.
- Backup codes (8 one-time codes) stored as bcrypt hashes
- Trusted device cookie (`__td`, 30-day) skips TOTP on returning devices
- Rate limited: 5 failed attempts per 15 minutes

### Encryption

All EC platform API tokens (OAuth access tokens, refresh tokens, API keys) are encrypted at rest using **AES-256-GCM** before writing to the database. The `ENCRYPTION_KEY` secret is required for decryption. Losing this key makes all stored EC credentials unrecoverable.

### Security Headers

- Helmet.js with Content Security Policy
- Strict auth rate limiting: 20 req/15min on login endpoints
- Admin rate limiting: 60 req/min
- BCRYPT_ROUNDS = 12

### Login Lockout

- Max 5 failed login attempts
- 15-minute lockout, persisted in `login_attempts` table (survives server restarts)

---

## 7. Database Design

### Core Table Groups

| Group | Tables | Description |
|-------|--------|-------------|
| Auth | `users`, `sessions`, `password_reset_tokens` | User accounts and sessions |
| Multi-tenant | `organizations`, `organization_members` | Tenant and role management |
| EC Data | `stores`, `connections`, `orders`, `order_items`, `customers`, `shipments`, `inventory`, `products` | Core e-commerce data |
| Analytics | `insights`, `alerts`, `daily_summaries`, `os_profit_summaries`, `dependency_snapshots` | Decision OS data |
| Automation | `automation_rules`, `automation_logs`, `email_templates`, `webhook_subscriptions` | No-code automation |
| Billing | `subscriptions`, `usage_counters`, `billing_events` | Stripe billing |
| Support | `support_tickets`, `ticket_replies` | Customer support |
| System | `system_settings` (KV store), `audit_logs` | Global configuration |

### Primary Key Convention

All tables use **UUID primary keys** (`varchar` with `gen_random_uuid()` default), except session-related tables.

### Timezone

System-wide configurable timezone via `system_settings` table (`system_timezone` key). Default: `Asia/Tokyo`.

---

## 8. EC Platform Integration

### OAuth Flow (Shopify, BASE, eBay, Etsy, ColorMe, WIX)

1. System admin registers an OAuth app on each platform's developer portal
2. System-level credentials (Client ID + Client Secret) stored in `system_settings` (encrypted)
3. Tenant clicks "Connect" → ESCMS builds platform OAuth URL → redirect to platform
4. Platform redirects back to `/api/{platform}/oauth/callback` with auth code
5. ESCMS exchanges code for access token → encrypted and stored in `connections` table

### Direct API (Amazon SP-API, Rakuten, Yahoo, Qoo10, etc.)

Tenant enters their own API credentials directly. Credentials encrypted and stored per store connection.

### Sync Cycle

- **Auto-sync**: Every 15 minutes (scheduler) — fetches new/updated orders from all active stores
- **Manual sync**: `POST /api/stores/:id/sync` — on-demand per store
- **Inventory push**: Bidirectional — ESCMS inventory changes can push back to platforms

---

## 9. Decision OS Engine (Pro tier)

The `server/os/` directory contains the analytics engine, logically separated from the main SaaS.

| Engine | Description |
|--------|-------------|
| `decision-engine.ts` | Rule-based anomaly detection v1 — generates `alerts` |
| `insight-engine.ts` | Statistical detection v2.2 — MAD / robust Z-score — generates `insights` |
| `dependency-analysis.ts` | Platform dependency (HHI index), concentration risk |
| `profit-aggregation.ts` | Daily/monthly profit batch (runs at 03:00 JST) |

### API Namespace

All OS engine APIs are under `/api/os/v1/*` and require Pro plan.

---

## 10. Scheduled Jobs

| Job | Schedule | Description |
|-----|----------|-------------|
| EC sync | Every 15 min | Fetch orders from all connected stores |
| Low-stock alert | Daily 08:00 JST | Email alert for products below threshold |
| Profit aggregation | Daily 03:00 JST | Aggregate daily/monthly profit summaries |
| Upsell scoring | Daily 02:00 JST | Compute upsell opportunity scores |

---

## 11. Webhook Infrastructure

ESCMS can push events to tenant-registered URLs (outbound webhooks).

- Events: `order.created`, `order.updated`, `shipment.created`, `inventory.low_stock`, etc.
- Delivery: HMAC-SHA256 signed (`X-ESCMS-Signature` header)
- Retry: Exponential backoff, stored in `webhook_deliveries` table

### Inbound Webhooks

| Endpoint | Description |
|----------|-------------|
| `POST /api/stripe/webhook` | Stripe subscription events |
| `POST /api/webhooks/hubsrev` | Hubsrev inbox integration (HMAC verified) |

---

## 12. Stripe Billing

- **Plan checkout**: `POST /api/plan/checkout` → creates Stripe Checkout Session → redirect
- **Subscription management**: `POST /api/plan/cancel-subscription`
- **Webhook handler**: `POST /api/stripe/webhook` handles `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`
- Plan data synced to `organizations.plan` and `subscriptions` table on webhook receipt

---

## 13. Environment Variables (Required)

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `SESSION_SECRET` | Express session signing secret |
| `ENCRYPTION_KEY` | AES-256-GCM key for EC token encryption (**critical — do not lose**) |
| `ADMIN_EMAIL` | Initial system admin email |
| `ADMIN_PASSWORD` | Initial system admin password |
| `STRIPE_SECRET_KEY` | Stripe secret key (for billing) |
| `STRIPE_PUBLISHABLE_KEY` | Stripe publishable key (frontend) |
| `OPENAI_API_KEY` | OpenAI API key (Pro plan AI features) |
