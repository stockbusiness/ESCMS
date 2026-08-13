# Environment variables and external services

Only variables referenced by code are listed; values are intentionally omitted. Many EC credentials are stored per organization/store in PostgreSQL rather than environment variables.

| Variable | Required | Purpose | Files | Production |
|---|---|---|---|---|
| `DATABASE_URL` | Yes | Drizzle pool, sessions, backup source, Drizzle CLI | `server/db.ts`, `server/auth.ts`, `server/services/backup-service.ts`, `drizzle.config.ts` | Yes |
| `SESSION_SECRET` | Yes | Session signing; Yupuri session state | `server/auth.ts`, `server/routes/yupuri-routes.ts` | Yes |
| `ENCRYPTION_KEY` | Conditional | Encrypt/decrypt stored secrets and tokens | `server/encryption.ts`, `server/routes/yupuri-routes.ts` | Yes when encrypted integrations are used |
| `OPENAI_API_KEY` | Optional | AIO routes and weekly AI summary | `server/routes/aio-routes.ts`, `server/services/scheduler.ts` | Feature-dependent |
| `GOOGLE_CLIENT_ID` | Optional | Google Drive/Yupuri OAuth | `server/integrations/google-drive.ts`, `server/routes/yupuri-routes.ts` | Feature-dependent |
| `GOOGLE_CLIENT_SECRET` | Optional | Google OAuth secret | same as above | Feature-dependent |
| `GOOGLE_REDIRECT_URI` | Optional | Google OAuth callback override | `server/integrations/google-drive.ts` | Feature-dependent |
| `ADMIN_EMAIL` | Optional/current default | Initial admin seed | `server/seed.ts` | Replace seed workflow before production |
| `ADMIN_PASSWORD` | Optional/current default | Initial admin seed | `server/seed.ts` | Must not rely on default in production |
| `NODE_ENV` | Runtime | Production cookies/static serving/log behavior | server and build files | Yes (`production`) |
| `PORT` | Optional | Express listen port (default 5000) | `server/index.ts` | Host-provided |
| `DB_POOL_MAX` | Optional (default 20) | Maximum connections per API/worker process | `server/db.ts` | Set explicitly per deployment |
| `DB_IDLE_TIMEOUT_MS` | Optional (default 30000) | Pool idle connection timeout | `server/db.ts` | Recommended |
| `DB_CONNECTION_TIMEOUT_MS` | Optional (default 5000) | Pool connection timeout | `server/db.ts` | Recommended |
| `DB_APPLICATION_NAME` | Optional (`escms-api`) | Identifies ESCMS connections in PostgreSQL activity | `server/db.ts` | Recommended; distinguish API/worker |
| `DOWNLOAD_STORAGE_PROVIDER` | Optional (`local`) | Selects `local` or `supabase` persistence for downloadable binaries | download storage service | Set to `supabase` after migration |
| `SUPABASE_URL` | Required for Supabase storage | Supabase project API base URL | download storage service | API/worker only |
| `SUPABASE_SERVICE_ROLE_KEY` | Required for Supabase storage | Server-side private bucket access | download storage service | Secret; never expose to Vite/client |
| `SUPABASE_DOWNLOADS_BUCKET` | Optional (`escms-downloads`) | Private software-download bucket | download storage service | Recommended |
| `BACKUP_STORAGE_PROVIDER` | Optional (`local`) | Selects `local` or `supabase` persistence for encrypted database backups | backup storage service | Set to `supabase` after migration |
| `BACKUP_ENCRYPTION_KEY` | Required for new backups | Encrypts and authenticates database backups with AES-256-GCM | backup encryption service and offline decrypt CLI | Secret; API/worker and authorized restore operator only |
| `SUPABASE_BACKUPS_BUCKET` | Optional (`escms-backups`) | Private encrypted database-backup bucket | backup storage service | Recommended; keep separate from downloads |
| `PG_DUMP_PATH` | Optional | Absolute `pg_dump` binary path when it is not discoverable on `PATH` | backup service | Worker-dependent |
| `REPLIT_DEPLOYMENT` | Legacy optional | Legacy production detection | `server/auth.ts`, `server/encryption.ts` | No on target platform |

## External service inventory

| Service | Credential/config source | Callback/webhook surface |
|---|---|---|
| Stripe | Encrypted system/database settings; webhook secret in service configuration | `/api/stripe/webhook` (rate-limit exemption confirms public webhook surface) |
| OpenAI | `OPENAI_API_KEY` | None |
| Google Drive / OAuth | Google environment variables plus stored tokens | OAuth redirect URI from `GOOGLE_REDIRECT_URI` or route default |
| Shopify, Amazon SP-API, BASE, eBay, Etsy, Color Me Shop, Yahoo Shopping, Rakuten, Qoo10, Mercari, MakeShop, FutureShop, au PAY, Wix | Store connection credentials in PostgreSQL, encrypted where supported | OAuth callbacks/webhooks are registered in platform and split route modules; preserve existing `/api` paths |
| Yupuri | Google OAuth variables, session/encrypted settings | Existing Yupuri routes; preserve configured callback URL |
| HubsRev | Organization/integration settings | `server/routes/hubsrev-webhook-routes.ts` webhook routes |
| SMTP / email | Encrypted database/system settings | No inbound callback |

Before DNS cutover, enumerate the deployed router with integration owners and update provider dashboards from the Replit hostname to final API hostname without changing route paths.
