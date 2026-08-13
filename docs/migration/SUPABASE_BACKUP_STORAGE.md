# Supabase encrypted backup storage

Database backups are created by a persistent API/worker process, encrypted before upload, and stored in a private Supabase Storage bucket. Vercel must not execute this job because its request runtime does not provide `pg_dump` and is not intended for long-running backup work.

## Provisioning

1. Create a private Storage bucket named `escms-backups` (or set `SUPABASE_BACKUPS_BUCKET`).
   Set its file-size limit above the largest expected compressed and encrypted dump, within the project's global Storage limit.
2. Restrict the bucket to server-side service-role access. Never make the bucket public and never expose the service-role key to Vite/client code.
3. Configure the worker/API runtime:

   ```text
   BACKUP_STORAGE_PROVIDER=supabase
   BACKUP_ENCRYPTION_KEY=<at least 32 random characters>
   SUPABASE_URL=https://<project-ref>.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=<server-only secret>
   SUPABASE_BACKUPS_BUCKET=escms-backups
   PG_DUMP_PATH=<optional absolute path>
   ```

4. Confirm the installed `pg_dump` major version is compatible with the source PostgreSQL server.

The worker streams `pg_dump` through gzip into temporary OS storage, encrypts it with AES-256-GCM, verifies authentication, uploads only the encrypted `.sql.gz.enc` object, and removes temporary plaintext and encrypted files. The database row records the storage provider so existing local backups remain downloadable after switching providers.

The current backend uses Supabase's standard streaming upload endpoint. Supabase supports standard uploads up to 5 GB but recommends TUS resumable uploads for files larger than 6 MB. Measure production dump size during the recovery drill; move the worker upload adapter to TUS or the S3-compatible API before relying on large backups or unstable network links.

## Recovery drill

The application deliberately does not restore a database automatically.

1. Download the encrypted object from the system-admin backup screen.
2. On an authorized offline restore host, provide the same `BACKUP_ENCRYPTION_KEY` and run:

   ```sh
   npm run backup:decrypt -- backup.sql.gz.enc restore.sql.gz
   ```

3. Validate the gzip archive and inspect the SQL before restoring it into an empty, disposable recovery database.
4. Record the drill result, recovery time, backup identifier, and operator. Delete decrypted plaintext immediately after the drill according to the incident/retention policy.

## Key and retention operations

- Store `BACKUP_ENCRYPTION_KEY` in an external secret manager and escrow it separately from Supabase. Losing it makes every backup encrypted with that key unrecoverable.
- A key change does not re-encrypt old objects. Retain each historical key until every backup protected by it has expired and completed a verified deletion cycle.
- The application retention job deletes both the object and its database row after 30 days. Object deletion failures leave the row in place and are logged for retry.
- Enable Supabase project monitoring and alerts for failed Storage requests and capacity limits. Run a restore drill after initial provisioning and on a regular schedule.
