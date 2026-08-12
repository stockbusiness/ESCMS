# Phase 1 result

## Outcome

The application now builds outside Replit as a standard Vite/Node project. Replit Vite plugins were removed, Express construction/bootstrap/listen responsibilities were separated, scheduler work has direct job entry points, CI was added, and migration audits were recorded. API/UI/auth routes and business logic were not intentionally changed.

The recommended near-term target remains:

- Vercel: React/Vite static frontend
- Railway or Render: persistent Express API and worker/scheduler
- Supabase: PostgreSQL (prefer the appropriate Supabase pooler)

Moving the existing API directly to Vercel functions is not Phase 1-ready because of process timers/state, local persistent files, startup writers, and connection/session lifecycle assumptions.

## Verification (2026-08-12, clean Replit variables)

| Command | Result |
|---|---|
| `npm install --package-lock-only --ignore-scripts` | Completed; lockfile updated after Replit package removal. |
| `npm ci` / lockfile install | Dependency graph is reproducible; `imapflow`, already imported by the LP mail route, is now declared. |
| `npm run build` | **PASS**. Vite transformed 3,673 modules and server bundle `dist/index.cjs` was produced. |
| `npm run check` | **PASS**. The 81-error baseline was resolved by aligning callers and persistence boundaries with current schema/storage contracts. |
| `npm run dev` | Startup requires a reachable `DATABASE_URL` and `SESSION_SECRET`; not run against any production or user database. Build validates the Node entrypoint bundle. |
| GitHub Actions | Workflow added but not run remotely (no push). Its local `check` and `build` commands pass. |

## Serverless incompatibilities

1. Scheduler and auth use `setTimeout`/`setInterval`.
2. TOTP failures use a process-local `Map`; the normal login limiter already demonstrates a PostgreSQL `loginAttempts` pattern. Phase 2 should add a TOTP-purpose DB key/table with atomic expiry/count updates without changing thresholds or responses.
3. Startup seeds, migration, and orphan repair execute on every process start without a distributed lock.
4. Multer chunk uploads and downloadable binaries persist under `uploads/`.
5. `pg_dump` backups persist under `backups/` and require a system binary.
6. A process-level pool is configured for 20 connections; this can multiply across serverless instances.
7. PostgreSQL sessions are compatible with multiple persistent replicas, but cookie hostname/proxy/TLS and session pruning must be tested after frontend/API origin separation.

The `ws` package and types are present, but no WebSocket server/client import or `WebSocketServer` construction was found. Treat them as removal candidates after dependency/feature regression testing.

## Scheduler inventory and direct entry points

| Existing cadence | Direct function |
|---|---|
| Every 15 minutes: store order sync | `runSyncOrders()` |
| Every hour: global trigger | `runGlobalTrigger()` |
| Daily: feature unlock | `runFeatureUnlock()` |
| 08:00 JST daily: low-stock alert | `runLowStockAlert()` |
| Monday 09:00 JST: weekly AI summary | `runWeeklyAiSummary()` |
| 02:00 JST daily: AIO batch | `runAioBatch()` |
| Daily profit aggregation | `runProfitAggregation()` |
| Daily upsell scoring | `runUpsellScoring()` |

These wrappers call the existing implementations; scheduling behavior remains in the persistent Node scheduler for this phase.

## External services

Stripe, OpenAI, Google Drive/OAuth, Shopify, Amazon SP-API, BASE, eBay, Etsy, Color Me Shop, Yahoo Shopping, Rakuten, Qoo10, Mercari Shops, MakeShop, FutureShop, au PAY, Wix, Yupuri, HubsRev, SMTP/email, warehouse/carrier services, and other store connections are represented in services/routes. Environment variables and credential-location details are in `ENVIRONMENT_VARIABLES.md`; secrets were not copied.

## Existing-function impact

- Middleware, route, startup-task, static/Vite setup, listen, and scheduler-start order are preserved.
- Scheduler stop and PostgreSQL pool close were added to graceful shutdown.
- Replit-only Vite overlays/banners are no longer loaded.
- No schema, API URL, webhook contract, authentication threshold, UI, or business-rule change was made.
- No production system, database, Replit deployment, remote branch, or provider configuration was changed.

## Unresolved / Phase 2

1. Keep the now-green type-check/build CI required and add route/service characterization tests.
2. Move startup data work to versioned deploy/manual commands with locks and audit logs.
3. Replace TOTP process memory and auth cleanup timers with atomic database-backed logic/jobs.
4. Move uploads/downloads and encrypted backups to private Supabase Storage; design signed access and lifecycle rules.
5. Provision Supabase staging, restore sanitized data, validate migrations/extensions, pool sizing, sessions, and two-replica concurrency.
6. Deploy Express plus worker to Railway/Render first; route Vercel frontend `/api` traffic without changing public API paths.
7. Convert wrappers to authenticated/idempotent external Cron commands and add overlap prevention, retries, metrics, and run history.
8. Remove legacy `REPLIT_DEPLOYMENT`, `.replit`, `replit.md`, and unused `ws` only after rollback and regression requirements expire.
9. Decompose `storage.ts` incrementally following the architecture plan and characterization tests.
10. Triage the current npm audit report (22 findings: 1 low, 4 moderate, 16 high, 1 critical) without applying breaking `--force` upgrades blindly.
