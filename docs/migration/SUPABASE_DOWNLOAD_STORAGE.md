# Supabase download storage

## Scope

The authenticated software-distribution endpoints can now persist completed ZIP, EXE, and MSI objects in either local storage or a private Supabase Storage bucket. API paths, size limits, metadata responses, and authorization middleware are unchanged.

Uploads and downloads stream between disk/network rather than loading a 500 MB object into process memory. Chunk assembly still uses temporary local disk; it is not persistent storage. Run this workload on the persistent API/worker host with sticky routing for multi-request chunk uploads, or replace chunk staging with direct object-storage multipart uploads in a later phase.

Database backups are intentionally outside this change. They require separate encryption, retention, restore-testing, and `pg_dump` worker design.

## Configuration

Create a **private** bucket, default name `escms-downloads`, in a staging Supabase project. Store the service-role key only in the API/worker secret store; never expose it to the Vite client or prefix it with `VITE_`.

```env
DOWNLOAD_STORAGE_PROVIDER=supabase
SUPABASE_URL=https://project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=...
SUPABASE_DOWNLOADS_BUCKET=escms-downloads
```

The API proxies authenticated downloads, so the bucket must remain private.

## Existing local files

Keep `DOWNLOAD_STORAGE_PROVIDER=local` until migration succeeds. First run a dry-run:

```bash
npm run storage:migrate-downloads
```

Then apply against staging:

```bash
npm run storage:migrate-downloads -- --apply
```

The apply flow uploads the object first, updates its existing system-setting metadata to `storageProvider: "supabase"`, and removes the local copy last. Existing metadata without `storageProvider` continues to resolve as local, allowing gradual migration and rollback.

## Staging acceptance

1. Upload a small allowed file through the existing admin endpoint.
2. Confirm no persistent copy remains under `uploads/downloads` when the Supabase provider is selected.
3. Confirm authenticated download, info, replacement, and delete operations.
4. Confirm unauthenticated access is rejected by the application and direct bucket URLs are not public.
5. Test a multi-chunk file on the intended Railway/Render topology.
6. Confirm service-role values never appear in client bundles, logs, API responses, or committed files.
