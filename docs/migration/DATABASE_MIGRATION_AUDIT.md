# Database migration audit

## Current connection model

- `server/db.ts` uses `pg.Pool` and Drizzle with `DATABASE_URL`.
- Pool settings are `max: 20`, `idleTimeoutMillis: 30000`, and `connectionTimeoutMillis: 5000`.
- `connect-pg-simple` creates/uses the `sessions` table and periodically prunes sessions.
- This is protocol-compatible with Supabase PostgreSQL. No application code change is required to point a persistent Node API at Supabase.

## Supabase considerations

- For the recommended persistent Railway/Render API, use the Supabase pooler connection string and SSL parameters supplied by Supabase. Validate IPv4/IPv6 availability for the selected host.
- `max: 20` is intentionally unchanged in Phase 1. Size it against the Supabase plan, number of API/worker replicas, session-store connections, deploy overlap, and administrative connections.
- A future serverless API should use transaction-mode pooling and a much smaller per-instance pool. Verify prepared-statement compatibility before enabling it.
- The exported pool now closes during graceful Node shutdown. Request handlers otherwise share the process-level pool.

## PostgreSQL feature scan

- Transactions and PostgreSQL SQL expressions are used through Drizzle and are supported.
- JSON/JSONB, UUIDs, enums, indexes, upserts, `RETURNING`, and PostgreSQL session storage are expected and supported by Supabase.
- No runtime `LISTEN`/`NOTIFY` consumer was found.
- No advisory-lock usage was found. Startup writers therefore have no cross-instance serialization.
- No required nonstandard PostgreSQL extension was identified in application code; schema/migration SQL must be rechecked before provisioning.
- `backup-service.ts` shells out to `pg_dump`, assumes a long-lived host and local disk, and is unsuitable for Vercel functions.

## Validation before cutover

Restore a sanitized copy into a Supabase staging project, apply migrations outside application startup, run API/integration tests, test session persistence across two API replicas, and measure pool usage under deploy overlap. Do not run migrations against production from this repository during Phase 1.
