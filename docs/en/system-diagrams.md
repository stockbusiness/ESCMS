# ESCMS — System Diagrams

All diagrams use [Mermaid](https://mermaid.js.org/) syntax. Render with GitHub, GitLab, VS Code (Mermaid extension), or [mermaid.live](https://mermaid.live).

---

## 1. System Architecture

```mermaid
graph TB
    subgraph Client["Client — React SPA (port 5000)"]
        UI["Pages (40+)\nDashboard / Orders / Inventory\nAnalytics / Decision OS / Admin"]
        Router["Wouter Router"]
        Query["TanStack Query v5\n(server state cache)"]
        UI --- Router
        UI --- Query
    end

    subgraph Server["Server — Express.js (port 5000, same process)"]
        Auth["Auth Middleware\nPassport.js + TOTP\nSession cookie __esid"]
        RBAC["RBAC Middleware\nrequireAuth / requireOrgAdmin\nrequirePlan(tier)"]
        Routes["API Routes /api/*\n10 domain-split files"]
        UseCases["Use Cases\nBusiness Logic Layer"]
        Services["Services\n16 EC APIs + Stripe\n+ Email + Webhooks"]
        OSEngine["Decision OS Engine\nserver/os/\nInsight / Decision / Dependency"]
        Storage["Storage Interface\nstorage.ts\nDrizzle ORM queries"]
        Scheduler["Scheduler\n15min sync\n08:00 low-stock alert\n03:00 profit batch"]
    end

    subgraph External["External Services"]
        PG[(PostgreSQL)]
        StripeAPI["Stripe API\nSubscriptions"]
        OpenAI["OpenAI GPT-4o\nPro AI Analysis"]
        EC16["16 EC Platforms\nAmazon / Shopify / Rakuten\neBay / Etsy / ..."]
        SMTP["SMTP Server\nEmail Delivery"]
    end

    Client -->|"REST JSON /api/*"| Auth
    Auth --> RBAC
    RBAC --> Routes
    Routes --> UseCases
    Routes --> OSEngine
    UseCases --> Services
    UseCases --> Storage
    OSEngine --> Storage
    Services --> Storage
    Services --> EC16
    Services --> StripeAPI
    Services --> OpenAI
    Services --> SMTP
    Storage --> PG
    Scheduler --> Services
    Scheduler --> OSEngine
```

---

## 2. Multi-Tenant Data Model

```mermaid
erDiagram
    users {
        varchar id PK
        text email UK
        text password
        text display_name
        text role
        text totp_secret
        boolean totp_enabled
    }

    organizations {
        varchar id PK
        text name
        text plan
        varchar owner_id FK
        text stripe_customer_id
        text stripe_subscription_id
        text stripe_subscription_status
    }

    organization_members {
        varchar id PK
        varchar user_id FK
        varchar organization_id FK
        text role
        jsonb allowed_pages
    }

    stores {
        varchar id PK
        varchar organization_id FK
        text name
        text platform
        boolean is_active
    }

    connections {
        varchar id PK
        varchar store_id FK
        text access_token
        text refresh_token
        text status
        timestamp last_synced_at
    }

    orders {
        varchar id PK
        varchar store_id FK
        varchar customer_id FK
        text platform_order_id
        text status
        numeric total_price
        timestamp ordered_at
    }

    order_items {
        varchar id PK
        varchar order_id FK
        text sku
        integer quantity
        numeric unit_price
    }

    customers {
        varchar id PK
        varchar organization_id FK
        text name
        text email
        numeric ltv
    }

    shipments {
        varchar id PK
        varchar order_id FK
        text carrier
        text tracking_number
        text status
    }

    products {
        varchar id PK
        varchar organization_id FK
        text name
        text sku
    }

    inventory {
        varchar id PK
        varchar product_id FK
        varchar store_id FK
        integer quantity
        integer low_stock_threshold
    }

    users ||--o{ organization_members : "belongs to"
    organizations ||--o{ organization_members : "has members"
    organizations ||--o{ stores : "owns"
    stores ||--o{ connections : "has"
    stores ||--o{ orders : "receives"
    orders ||--o{ order_items : "contains"
    orders ||--o| shipments : "shipped via"
    orders }o--|| customers : "placed by"
    organizations ||--o{ customers : "has"
    organizations ||--o{ products : "manages"
    products ||--o{ inventory : "tracked in"
    stores ||--o{ inventory : "stock at"
```

---

## 3. Authentication Flow

```mermaid
sequenceDiagram
    participant Browser
    participant Express
    participant Passport
    participant DB as PostgreSQL
    participant TOTP as TOTP Validator

    Browser->>Express: POST /api/auth/login {email, password}
    Express->>Passport: authenticate('local')
    Passport->>DB: SELECT user WHERE email=?
    DB-->>Passport: user row
    Passport->>Passport: bcrypt.compare(password, hash)

    alt TOTP not enabled
        Passport-->>Express: login success
        Express->>DB: INSERT session (connect-pg-simple)
        Express-->>Browser: 200 OK + Set-Cookie: __esid=...
    else TOTP enabled
        Express->>DB: session.totpPendingUserId = userId
        Express-->>Browser: 200 {requiresTOTP: true}
        Browser->>Express: POST /api/auth/totp/verify-login {code}
        Express->>TOTP: validateTOTPCode(secret, code)
        alt code valid
            Express->>DB: INSERT full session
            Express-->>Browser: 200 OK + Set-Cookie: __esid=...\n+ Set-Cookie: __td=... (30-day trusted device)
        else code invalid
            Express-->>Browser: 401 Invalid TOTP code
        end
    end

    Note over Browser,Express: All subsequent requests send __esid cookie
    Browser->>Express: GET /api/orders (with __esid)
    Express->>DB: SELECT session WHERE sid=?
    DB-->>Express: session (userId, organizationId)
    Express->>Express: requireAuth + requireOrgMembership
    Express-->>Browser: 200 {orders: [...]}
```

---

## 4. EC Platform Sync Flow

```mermaid
sequenceDiagram
    participant Scheduler
    participant SyncService as sync-service.ts
    participant PlatformAPI as EC Platform API\n(e.g. Shopify)
    participant DB as PostgreSQL

    Scheduler->>SyncService: runLowStockAlertCheck() at 08:00 JST
    Scheduler->>SyncService: syncAllStores() every 15min

    SyncService->>DB: SELECT stores WHERE isActive=true
    DB-->>SyncService: [store list]

    loop for each active store
        SyncService->>DB: SELECT connections WHERE storeId=?
        DB-->>SyncService: connection (encrypted tokens)
        SyncService->>SyncService: decrypt(accessToken)
        SyncService->>PlatformAPI: GET /orders?since=lastSyncedAt
        PlatformAPI-->>SyncService: [{order data}]
        SyncService->>DB: UPSERT orders (platform_order_id UNIQUE)
        SyncService->>DB: UPSERT order_items
        SyncService->>DB: UPSERT customers
        SyncService->>DB: UPDATE connections.last_synced_at
        SyncService->>DB: INSERT sync_logs
    end

    SyncService-->>Scheduler: sync complete (N new orders)
```

---

## 5. Stripe Subscription Flow

```mermaid
sequenceDiagram
    participant Browser
    participant API as Express API
    participant Stripe
    participant DB as PostgreSQL

    Browser->>API: POST /api/plan/checkout {planType: "standard"}
    API->>Stripe: checkout.sessions.create({\n  mode: "subscription",\n  price: STANDARD_PRICE_ID,\n  metadata: {organizationId}\n})
    Stripe-->>API: {url: "https://checkout.stripe.com/..."}
    API-->>Browser: {checkoutUrl: "..."}
    Browser->>Stripe: redirect to Stripe Checkout

    Note over Browser,Stripe: User completes payment on Stripe

    Stripe->>API: POST /api/stripe/webhook\nevent: checkout.session.completed
    API->>API: verifyStripeSignature()
    API->>Stripe: subscriptions.retrieve(subscriptionId)
    Stripe-->>API: subscription details
    API->>DB: UPDATE organizations SET plan='standard',\n  stripe_subscription_id=...,\n  stripe_subscription_status='active'
    API->>DB: INSERT subscriptions

    Stripe->>Browser: redirect to /plan?upgraded=1
    Browser->>API: GET /api/billing-info
    API-->>Browser: {plan: "standard", stripeSubscriptionStatus: "active"}
```

---

## 6. Feature Gating (Plan Enforcement)

```mermaid
flowchart TD
    Request["API Request"] --> AuthCheck{"Authenticated?"}
    AuthCheck -->|No| R401["401 Unauthorized"]
    AuthCheck -->|Yes| OrgCheck{"Org member?"}
    OrgCheck -->|No| R403a["403 Forbidden"]
    OrgCheck -->|Yes| RoleCheck{"Role check\n(if requireOrgAdmin)"}
    RoleCheck -->|Fail| R403b["403 Forbidden"]
    RoleCheck -->|Pass| PlanCheck{"Plan check\n(if requirePlan)"}
    PlanCheck -->|"org.plan < required"| R403c["403 Plan upgrade required\n{code: 'PLAN_REQUIRED', requiredPlan}"]
    PlanCheck -->|Pass| Handler["Route Handler\n(business logic)"]
    Handler --> Response["200 Response"]
```

---

## 7. Decision OS — Insight Engine Flow

```mermaid
flowchart LR
    subgraph Input["Input Data"]
        DailySummaries["daily_summaries\n(per store, per day)"]
        OsProfit["os_profit_summaries\n(pre-aggregated)"]
    end

    subgraph Engine["insight-engine.ts (MAD / robust Z-score)"]
        Fetch["Fetch last 90 days\nof daily revenue data"]
        MAD["Calculate MAD\n(Median Absolute Deviation)"]
        ZScore["Compute robust Z-score\nfor each data point"]
        Threshold["Compare vs\nconfigured threshold"]
        Classify["Classify: anomaly_high /\nanomaly_low / normal"]
    end

    subgraph Output["Output"]
        Insights["INSERT insights\n(type, value, score, description)"]
        UI["Decision OS Dashboard\n/insights"]
    end

    Input --> Engine
    DailySummaries --> Fetch
    OsProfit --> Fetch
    Fetch --> MAD
    MAD --> ZScore
    ZScore --> Threshold
    Threshold --> Classify
    Classify --> Insights
    Insights --> UI
```
