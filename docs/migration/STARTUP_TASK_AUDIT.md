# Startup task audit

The tasks remain in their original order in `runStartupTasks()` for compatibility. They must be removed from request-serving startup before horizontal or serverless deployment.

| Task | Current behavior | Idempotency | Target execution |
|---|---|---|---|
| `seedInitialAdmin()` | Creates an initial user/org/member if absent; also seeds plan config | Intended idempotent, but check-then-insert can race; insecure defaults exist | One-time/manual provisioning plus deploy-time plan seed |
| `runDataMigrations()` | Rewrites legacy Amazon customer names | Repeat-safe for current predicate | Versioned deploy migration |
| `storage.seedDefaultPlugins()` | Upserts/default-seeds plugin catalog | Intended idempotent; concurrent behavior needs constraint verification | Versioned deploy seed |
| `storage.repairOrphanedStores()` | Assigns stores without an organization | Data-dependent and potentially business-sensitive | Explicit, audited manual repair only |

None is intrinsically required for every process start. Phase 2 should provide a dedicated deploy command, add database-level locking/constraints where appropriate, and eliminate default production admin credentials.
