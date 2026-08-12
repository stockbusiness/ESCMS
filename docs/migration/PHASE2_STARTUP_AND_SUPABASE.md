# Phase 2: startup tasks and Supabase staging preparation

## Runtime behavior

The HTTP API no longer runs seeds, data migrations, plugin seeding, or repair operations during process startup. This makes API replica startup read-only with respect to deployment/repair work and avoids duplicate writes during scaling or rolling deploys.

The scheduler remains part of the persistent Node process in this phase.

## Explicit startup-task CLI

Available tasks:

```text
seed-initial-admin
data-migrations
seed-default-plugins
repair-orphaned-stores
```

Examples:

```bash
npm run db:startup-tasks -- data-migrations seed-default-plugins
ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run db:startup-tasks -- seed-initial-admin
npm run db:startup-tasks -- repair-orphaned-stores
```

The CLI obtains a PostgreSQL advisory lock before executing any task. A second task runner exits rather than running concurrently. `repair-orphaned-stores` must be invoked separately after reviewing staging data; it is not part of a default deploy command.

Task errors propagate to a nonzero CLI exit code so deployment automation cannot report a failed seed or migration as successful.

`seed-initial-admin` requires explicit `ADMIN_EMAIL` and `ADMIN_PASSWORD`. The CLI does not permit the historical development defaults.

## Supabase staging verification

Set a staging or pooler connection string locally or in the API/worker host. Do not commit it.

```bash
DATABASE_URL=... DB_POOL_MAX=5 npm run db:verify
```

The command prints only non-secret connection facts:

- database name
- PostgreSQL version
- whether the current connection uses SSL
- configured pool maximum
- PostgreSQL application name

For staging acceptance, require a successful connection, SSL enabled, and a pool size budgeted across API replicas, worker replicas, deploy overlap, session connections, and administrative tools. The Phase 1 default of 20 remains for compatibility; hosted environments should explicitly select a smaller value based on their connection budget.

## Deployment order

1. Provision a Supabase staging project and obtain the appropriate connection/pooler URL.
2. Restore sanitized data or apply reviewed schema migrations outside API startup.
3. Run `npm run db:verify`.
4. Run reviewed tasks explicitly. Start with `data-migrations` and `seed-default-plugins`; handle admin provisioning and orphan repair separately.
5. Start two API replicas and verify login/session continuity and connection usage.
6. Start one worker/scheduler replica only and verify job overlap controls before scaling workers.

No production database should be used for initial verification.
