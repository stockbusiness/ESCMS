# Startup task audit

Phase 2 removed these tasks from request-serving startup. They are now selected explicitly through `npm run db:startup-tasks -- <task...>` under a PostgreSQL advisory lock.

| Task | Current behavior | Idempotency | Target execution |
|---|---|---|---|
| `seedInitialAdmin()` | Creates an initial user/org/member if absent; also seeds plan config | Intended idempotent, but check-then-insert can race; insecure defaults exist | One-time/manual provisioning plus deploy-time plan seed |
| `runDataMigrations()` | Rewrites legacy Amazon customer names | Repeat-safe for current predicate | Versioned deploy migration |
| `storage.seedDefaultPlugins()` | Upserts/default-seeds plugin catalog | Intended idempotent; concurrent behavior needs constraint verification | Versioned deploy seed |
| `storage.repairOrphanedStores()` | Assigns stores without an organization | Data-dependent and potentially business-sensitive | Explicit, audited manual repair only |

None is intrinsically required for every process start. The dedicated CLI rejects default admin credentials and serializes task runners. Database uniqueness constraints and task-run history should still be reviewed before production cutover.
