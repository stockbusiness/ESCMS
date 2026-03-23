# ESCMS — Developer Onboarding Guide

**Audience**: New engineers joining the project  
**Prerequisites**: Node.js 20+, PostgreSQL, Git

---

## 1. Quick Start

### 1.1 Clone & Install

```bash
git clone <repository-url>
cd escms
npm install
```

### 1.2 Environment Variables

Create a `.env` file in the project root (or configure via your hosting provider's secret manager):

```env
DATABASE_URL=postgresql://user:password@localhost:5432/escms
SESSION_SECRET=<random 64-char string>
ENCRYPTION_KEY=<random 32-byte hex string>
ADMIN_EMAIL=admin@yourcompany.com
ADMIN_PASSWORD=<strong password>

# Optional (required for payment features)
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Optional (required for AI features, Pro plan only)
OPENAI_API_KEY=sk-...
```

> **Critical**: Never change or lose `ENCRYPTION_KEY` after initial setup. All EC platform OAuth tokens are encrypted with this key. Changing it makes all stored credentials permanently unrecoverable.

### 1.3 Database Setup

```bash
# Push schema to database (creates all tables)
npm run db:push

# The first server start auto-creates the system admin account
# using ADMIN_EMAIL and ADMIN_PASSWORD from environment
```

### 1.4 Start Development Server

```bash
npm run dev
```

This starts both the Express backend and Vite frontend on **port 5000** (same process). Open `http://localhost:5000`.

---

## 2. Project Structure Explained

### How a Request Flows

```
Browser → /api/orders
  → server/routes.ts (global auth middleware)
  → server/routes/order-routes.ts (route handler)
  → server/usecases/order-usecases.ts (business logic)
  → server/storage.ts (database query via Drizzle)
  → PostgreSQL
```

### Key Files

| File | Role |
|------|------|
| `shared/schema.ts` | **Single source of truth** for all database tables and TypeScript types |
| `server/storage.ts` | All database operations. Add new queries here |
| `server/routes/index.ts` | Route mount aggregator — all routers registered here |
| `server/middleware.ts` | `requireAuth`, `requireOrgAdmin`, `requirePlan` middleware |
| `server/auth.ts` | Passport.js setup, TOTP logic, login lockout |
| `server/encryption.ts` | `encrypt()` / `decrypt()` for EC API credentials |
| `client/src/lib/queryClient.ts` | TanStack Query client + `apiRequest()` helper |
| `client/src/hooks/use-auth.ts` | Current user + organization state |
| `client/src/hooks/use-plan.ts` | Plan tier checks for UI gating |

---

## 3. Adding a New Feature

### Step 1: Update the schema (if needed)

Edit `shared/schema.ts` to add/modify tables. Then run:

```bash
npm run db:push
```

### Step 2: Add storage methods

Add query methods to `server/storage.ts`:
- Extend the `IStorage` interface
- Implement the method in the `DatabaseStorage` class

### Step 3: Add API route

Create or edit a route file in `server/routes/`:

```typescript
// server/routes/example-routes.ts
import { requireAuth, requireOrgMembership } from "../middleware";

router.get("/example", requireAuth, requireOrgMembership, async (req, res) => {
  const orgId = req.session.organizationId!;
  const data = await storage.getExampleData(orgId);
  res.json(data);
});
```

Register the router in `server/routes/index.ts`:

```typescript
import exampleRouter from "./example-routes";
app.use("/api", exampleRouter);
```

### Step 4: Add frontend page

Create `client/src/pages/example.tsx`. Use TanStack Query for data fetching:

```tsx
import { useQuery } from "@tanstack/react-query";

const { data, isLoading } = useQuery({
  queryKey: ["/api/example"],
});
```

Register the route in `client/src/App.tsx`:

```tsx
import { lazy } from "react";
const ExamplePage = lazy(() => import("./pages/example"));
// Inside <Switch>:
<Route path="/example" component={ExamplePage} />
```

---

## 4. EC Platform OAuth Setup

To enable tenant connections to EC platforms, you need to register OAuth apps on each platform's developer portal and add the credentials via the system admin panel (`/admin/api-settings`).

### Callback URL Pattern

All OAuth callbacks follow this pattern:

```
https://your-escms-domain.com/api/{platform}/oauth/callback
```

| Platform | Callback URL |
|----------|-------------|
| Amazon SP-API | `/api/amazon/oauth/callback` |
| Shopify | `/api/shopify/oauth/callback` |
| BASE | `/api/base/oauth/callback` |
| eBay | `/api/ebay/oauth/callback` |
| Etsy | `/api/etsy/oauth/callback` |
| ColorMe | `/api/colorme/oauth/callback` |
| WIX | `/api/wix/oauth/callback` |

### Platform Setup Guides

| Platform | Developer Portal | Notes |
|----------|----------------|-------|
| Amazon SP-API | https://developer.amazonservices.jp/ | Requires IAM user + LWA app. Needs AWS Access Key + Secret + Client ID + Client Secret + Application ID |
| Shopify | https://partners.shopify.com/ | Create app manually, set Admin API scopes: `read_orders`, `write_orders`, `read_products`, `write_products`, `read_inventory`, `write_inventory`, `read_customers` |
| BASE | https://developers.thebase.in/ | Scopes: `read_orders`, `read_items`, `write_items`, `read_users` |
| eBay | https://developer.ebay.com/ | Requires RuName (Redirect URL Name) in addition to App ID + Cert ID |
| Etsy | https://www.etsy.com/developers/ | Uses OAuth 2.0 with PKCE (handled automatically by ESCMS) |
| ColorMe | https://api.shop-pro.jp/developers/ | Standard OAuth 2.0 |
| WIX | https://dev.wix.com/ | OAuth 2.0 |

### Rakuten, Yahoo, Qoo10, MakeShop, au PAY, Mercari, STORES, futureshop

These platforms use direct API key authentication (not OAuth). Tenants enter their own API keys directly in the store connection form — no system-level credential setup required.

---

## 5. Stripe Setup (Billing)

### 5.1 Get API Keys

1. Create account at https://stripe.com
2. Dashboard → Developers → API Keys
3. Copy **Publishable key** and **Secret key**
4. Add to environment: `STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`

### 5.2 Create Products & Prices

In Stripe Dashboard (or via Stripe CLI):

```bash
# Standard plan — ¥9,800/month
stripe products create --name="ESCMS Standard"
stripe prices create \
  --product=prod_XXX \
  --unit-amount=9800 \
  --currency=jpy \
  --recurring[interval]=month

# Pro plan — ¥29,800/month
stripe products create --name="EC判断OS Pro"
stripe prices create \
  --product=prod_YYY \
  --unit-amount=29800 \
  --currency=jpy \
  --recurring[interval]=month
```

Add the Price IDs to `server/services/stripe-service.ts`:
```typescript
const PLAN_PRICE_IDS = {
  standard: "price_XXXXXXXXXXXXXXXX",
  pro:      "price_YYYYYYYYYYYYYY",
};
```

### 5.3 Webhook Setup

```bash
# Install Stripe CLI
stripe listen --forward-to localhost:5000/api/stripe/webhook
```

For production, add webhook in Stripe Dashboard:
- URL: `https://your-domain.com/api/stripe/webhook`
- Events: `checkout.session.completed`, `checkout.session.expired`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`
- Copy the **Webhook Signing Secret** → `STRIPE_WEBHOOK_SECRET`

---

## 6. Database Schema Conventions

### Primary Keys

All tables use UUID primary keys:
```typescript
id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
```

### Multi-Tenant Filtering

Every query that returns tenant data **must** filter by `organizationId`:
```typescript
// Always filter by orgId — never query without it
const orders = await db.select().from(ordersTable)
  .where(eq(ordersTable.organizationId, orgId));
```

### Encrypted Fields

EC platform credentials must be encrypted before storage:
```typescript
import { encrypt, decrypt } from "../encryption";

// Store
const encrypted = encrypt(accessToken);  // Returns "iv:authTag:ciphertext"
await db.update(connections).set({ accessToken: encrypted });

// Read
const raw = decrypt(connection.accessToken);
```

### Adding a New Table

1. Add table definition to `shared/schema.ts`
2. Add `insertSchema` (drizzle-zod) and TypeScript types
3. Run `npm run db:push`
4. Add storage interface methods to `server/storage.ts`

---

## 7. Frontend Patterns

### Data Fetching

```tsx
// GET request (auto-fetched)
const { data: orders, isLoading } = useQuery<Order[]>({
  queryKey: ["/api/orders"],
});

// POST/PATCH/DELETE mutation
const createOrder = useMutation({
  mutationFn: (data: NewOrder) => apiRequest("POST", "/api/orders", data),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
    toast({ title: "Order created" });
  },
});
```

### Plan-Gated UI

```tsx
import { usePlan } from "@/hooks/use-plan";

const { isPro, isStandard } = usePlan();

{isPro && <DecisionOSWidget />}
{!isStandard && <UpgradeBanner requiredPlan="standard" />}
```

### Form Pattern

```tsx
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertOrderSchema } from "@shared/schema";

const form = useForm({
  resolver: zodResolver(insertOrderSchema),
  defaultValues: { status: "pending", ... },
});
```

---

## 8. Common Gotchas

| Issue | Solution |
|-------|----------|
| API returns 401 | Cookie not sent — check `credentials: "include"` or verify session |
| API returns 403 with `PLAN_REQUIRED` | Feature requires higher plan tier |
| EC sync returns "Failed to refresh token" | Access token expired and refresh failed — tenant needs to reconnect the store |
| `decrypt()` throws | `ENCRYPTION_KEY` mismatch — ensure same key used to encrypt |
| Schema change not reflected | Run `npm run db:push` after editing `schema.ts` |
| Frontend query not updating | Call `queryClient.invalidateQueries({ queryKey: ["/api/..."] })` after mutation |
| `process.env` undefined on frontend | Use `import.meta.env.VITE_*` for frontend env vars |

---

## 9. Testing

```bash
# No automated test suite currently configured.
# Manual testing:
# 1. Start dev server: npm run dev
# 2. Login at http://localhost:5000
# 3. Connect a test store (use platform sandbox credentials)
# 4. Trigger manual sync to import orders
```

---

## 10. Deployment

The application is a standard Node.js server serving both the Express API and compiled React SPA from the same process.

### Build

```bash
npm run build   # Compiles TypeScript + Vite frontend bundle
npm start       # Starts production server
```

### Production Requirements

- Node.js 20+
- PostgreSQL 14+
- All environment variables set (see section 1.2)
- Stripe webhook endpoint registered with correct `STRIPE_WEBHOOK_SECRET`
- HTTPS required (session cookie uses `sameSite=strict`, Stripe requires HTTPS for webhooks)

### Health Check

```
GET /api/health
→ 200 { status: "ok", uptime: 1234, timestamp: "...", db: "ok" }
→ 503 { status: "degraded", db: "error" }
```

Use this endpoint for load balancer or uptime monitoring health checks (no authentication required).
