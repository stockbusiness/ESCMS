# Replit dependency audit

## A. Removed from the portable runtime

| Item | Previous location | Decision |
|---|---|---|
| `@replit/vite-plugin-runtime-error-modal` | `vite.config.ts`, devDependencies | Removed; development convenience only. |
| `@replit/vite-plugin-cartographer` | `vite.config.ts`, devDependencies | Removed; Replit-only development tooling. |
| `@replit/vite-plugin-dev-banner` | `vite.config.ts`, devDependencies | Removed; Replit-only development tooling. |

## B. Replacement required

| Item | Location | Migration note |
|---|---|---|
| `REPLIT_DEPLOYMENT` production detection | `server/auth.ts`, `server/encryption.ts` | Retained for compatibility. Standard deployments must set `NODE_ENV=production`; remove the fallback after Replit retirement. |
| Replit run/deploy configuration | `.replit` | Not used by standard Node/Vercel builds. Keep only while rollback to Replit remains possible. |

## C. Harmless historical/reference material

| Item | Location | Note |
|---|---|---|
| Replit project notes | `replit.md` | Documentation only. |
| Example `*.replit.app` webhook URLs | `attached_assets/*webhook-integration-spec*.md` | Examples only; replace in production integration configuration. |
| Replit integration declarations | `.replit` | Replit environment metadata; ignored outside Replit. |

No active `REPL_ID`, `replit.dev`, Replit storage API, or Replit authentication SDK usage was found in application runtime code.
