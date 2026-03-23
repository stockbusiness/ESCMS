# ESCMS — English Documentation Package

**Project**: ESCMS (Ecommerce Strategic Control Management System)  
**Version**: 2026-03  
**Audience**: Overseas engineers, system architects, onboarding developers

---

## What is ESCMS?

ESCMS is a multi-tenant SaaS platform for unified e-commerce order management across 16 platforms (Amazon, Shopify, Rakuten, eBay, Etsy, and more). It consolidates orders, inventory, customers, and shipments into a single dashboard.

**Core philosophy**: *"EC integration is free. Business intelligence is paid."*

| Tier | Name | Price | Description |
|------|------|-------|-------------|
| Free | ESCMS | ¥0 | Full EC integration — orders, inventory, shipping, customers, sync |
| Standard | ESCMS Standard | ¥9,800/mo | + Ad cost management, auto-pricing rules, advanced exports |
| Pro | EC判断OS (Decision OS) | ¥29,800/mo | + AI analysis, decision engine, profit analytics, opportunity loss calculation |

---

## Document Index

| File | Description |
|------|-------------|
| [architecture-overview.md](./architecture-overview.md) | System architecture, tech stack, layer breakdown, security model |
| [system-diagrams.md](./system-diagrams.md) | Mermaid diagrams — system architecture, ER diagram, data flow, auth flow |
| [developer-onboarding.md](./developer-onboarding.md) | Environment setup, local dev, EC platform OAuth configuration |

---

## Quick Reference

### Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + TypeScript, Vite, TanStack Query v5, Shadcn/UI, Tailwind CSS |
| Backend | Node.js 20, Express.js, TypeScript (ESM) |
| Database | PostgreSQL + Drizzle ORM |
| Auth | Passport.js (local strategy) + session (connect-pg-simple) + TOTP 2FA |
| Payments | Stripe (subscriptions + webhooks) |
| AI | OpenAI GPT-4o |
| Encryption | AES-256-GCM (Node.js built-in crypto) |

### Repository Structure

```
/
├── client/          # React SPA (frontend)
├── server/          # Express API (backend)
│   ├── routes/      # Domain-split API route handlers
│   ├── services/    # EC platform integrations + business services
│   ├── os/          # Decision OS analytics engine
│   └── usecases/    # Business logic layer
├── shared/          # Shared types (schema.ts, models/)
└── docs/
    └── en/          # ← You are here
```

### Key URLs (local dev)

| Path | Description |
|------|-------------|
| `http://localhost:5000` | App (frontend + API, same port) |
| `/api/*` | REST API |
| `/api/stripe/webhook` | Stripe webhook (public) |
| `/api/os/v1/*` | Decision OS engine API |
| `/admin/*` | System admin pages |

---

## Supported EC Platforms (16)

Amazon JP, Amazon US, Shopify, WIX, Rakuten, Yahoo! Shopping, BASE, ColorMe, Qoo10, eBay, Etsy, MakeShop, au PAY Market, Mercari Shops, STORES, futureshop
