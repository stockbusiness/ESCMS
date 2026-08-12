# TOTP rate-limit database migration

## Result

TOTP failure counters are no longer stored in a process-local `Map`. All API replicas now share counters through the existing PostgreSQL `login_attempts` table.

The externally visible policy is unchanged:

- maximum five failed attempts
- fifteen-minute window
- the same HTTP statuses and Japanese response messages
- a successful TOTP or backup-code verification clears the counter

## Storage model

Normal password attempts continue to use a normalized email as the `login_attempts.email` primary key. TOTP attempts use the reserved key namespace `totp:<userId>`. User IDs cannot collide with email keys because of the prefix.

No schema migration is required. The TOTP increment uses one PostgreSQL `INSERT ... ON CONFLICT DO UPDATE` statement, so simultaneous failures handled by separate API replicas cannot lose increments.

Expired counters are cleared lazily during the next check. The process-local hourly cleanup timer was removed; stale rows are bounded by the number of login/TOTP identities and can later be pruned by an external maintenance job if desired.

## Staging verification

1. Start two API replicas against the same staging database.
2. Begin a TOTP login and alternate invalid codes between the replicas.
3. Confirm attempts 1–4 report decreasing remaining attempts and attempt 5 blocks for the remaining window.
4. Confirm the block is visible from both replicas.
5. After expiry, confirm the next attempt starts a new five-attempt window.
6. Confirm a successful TOTP and a successful backup code each delete the `totp:<userId>` row.

Do not use production accounts for initial verification.
