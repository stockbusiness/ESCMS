# File storage audit

| Category | Location | Behavior | Vercel compatibility / target |
|---|---|---|---|
| User/admin upload | `server/routes/download-routes.ts` | ZIP/EXE/MSI up to 500 MB; completed objects support local or private Supabase Storage, while chunk assembly remains temporary under `uploads/chunks` | Persistent object dependency resolved for Supabase. Multi-request chunk staging still requires a persistent/sticky API host or future direct multipart upload. |
| Database backup | `server/services/backup-service.ts` | Runs `pg_dump`, streams gzip files to `backups/`, lists/deletes local files | Requires a worker with `pg_dump`; stream to protected object storage. Do not expose backups through public buckets. |
| Generated download/CSV response | `server/routes/admin-routes.ts`, `carrier-csv-service.ts` and route modules | Primarily generated in memory or returned as response payload | Compatible if execution time and response-size limits are met; use object storage for large exports. |
| Static assets | `client`, `attached_assets`, `server/static.ts` | Build-time/read-only assets | Compatible with Vercel static deployment. |
| Build/dev filesystem | `script/build.ts`, `server/vite.ts`, `server/static.ts` | Build output and local development reads | Expected outside request runtime. |

No general-purpose user photo/media upload path was found. The software-distribution upload and backup paths are persistent local-disk dependencies and block a direct serverless API migration.
