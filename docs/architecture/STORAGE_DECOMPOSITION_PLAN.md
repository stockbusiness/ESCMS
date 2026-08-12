# `server/storage.ts` decomposition plan

`server/storage.ts` combines a large interface and PostgreSQL implementation. Phase 1 leaves behavior intact. Extraction should proceed by interface slices with characterization tests, not by rewriting queries.

| Boundary | Representative responsibilities |
|---|---|
| identity | users, login/admin lookup |
| organizations | organizations, members, roles |
| commerce connections | stores, platform connections, sync logs |
| orders and customers | orders, line items, customer identity/merge |
| catalog and inventory | products, inventory, warehouses, purchase orders |
| fulfillment | shipments, carriers, returns/refunds |
| plugins and plans | plugin catalog, subscriptions, plan settings |
| messaging and reviews | messages, templates, reviews |
| automation | rules, executions, triggers, feature unlock state |
| analytics and OS | reports, metrics, profit, scoring, decisions |
| system administration | settings, audit logs, backups, downloads |

## Incremental target

1. Add narrow repository interfaces alongside the current `IStorage` and characterization tests for each method family.
2. Extract read-only query groups first into `server/repositories/*` while delegating from the existing storage facade.
3. Extract transactional write use cases into `server/usecases/*`; keep transactions in the use-case boundary.
4. Move provider orchestration and notifications into `server/services/*`, leaving repositories persistence-only.
5. Retire facade methods only after all callers migrate and API contract tests pass.

Avoid a generic base repository: tenant/organization guards, transaction boundaries, encryption, and audit writes must remain explicit. Start with plugins/settings or analytics reads; postpone orders/inventory and identity until coverage is strong.
