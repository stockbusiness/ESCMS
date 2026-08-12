import { pool } from "../db";

const MAX_TOTP_ATTEMPTS = 5;
const TOTP_WINDOW_MS = 15 * 60 * 1000;
const TOTP_KEY_PREFIX = "totp:";

export type TotpRateLimitStatus = {
  allowed: boolean;
  remainingAttempts: number;
  remainingSeconds?: number;
};

function rateLimitKey(userId: string): string {
  return `${TOTP_KEY_PREFIX}${userId}`;
}

export async function checkTotpRateLimit(userId: string): Promise<TotpRateLimitStatus> {
  const result = await pool.query<{
    count: number;
    last_attempt: Date;
    locked_until: Date | null;
  }>(
    `SELECT count, last_attempt, locked_until
       FROM login_attempts
      WHERE email = $1`,
    [rateLimitKey(userId)],
  );
  const record = result.rows[0];
  if (!record) {
    return { allowed: true, remainingAttempts: MAX_TOTP_ATTEMPTS };
  }

  const now = Date.now();
  const resetAt = record.last_attempt.getTime() + TOTP_WINDOW_MS;
  if (now >= resetAt) {
    await clearTotpFailures(userId);
    return { allowed: true, remainingAttempts: MAX_TOTP_ATTEMPTS };
  }

  if (record.count >= MAX_TOTP_ATTEMPTS) {
    return {
      allowed: false,
      remainingAttempts: 0,
      remainingSeconds: Math.max(1, Math.ceil((resetAt - now) / 1000)),
    };
  }

  return {
    allowed: true,
    remainingAttempts: Math.max(0, MAX_TOTP_ATTEMPTS - record.count),
  };
}

export async function recordTotpFailure(userId: string): Promise<TotpRateLimitStatus> {
  const key = rateLimitKey(userId);
  const result = await pool.query<{
    count: number;
    last_attempt: Date;
  }>(
    `INSERT INTO login_attempts (email, count, last_attempt, locked_until)
     VALUES ($1, 1, NOW(), NULL)
     ON CONFLICT (email) DO UPDATE SET
       count = CASE
         WHEN login_attempts.last_attempt < NOW() - INTERVAL '15 minutes' THEN 1
         ELSE login_attempts.count + 1
       END,
       last_attempt = CASE
         WHEN login_attempts.last_attempt < NOW() - INTERVAL '15 minutes' THEN NOW()
         ELSE login_attempts.last_attempt
       END,
       locked_until = CASE
         WHEN (
           CASE
             WHEN login_attempts.last_attempt < NOW() - INTERVAL '15 minutes' THEN 1
             ELSE login_attempts.count + 1
           END
         ) >= $2
         THEN (
           CASE
             WHEN login_attempts.last_attempt < NOW() - INTERVAL '15 minutes' THEN NOW()
             ELSE login_attempts.last_attempt
           END
         ) + INTERVAL '15 minutes'
         ELSE NULL
       END
     RETURNING count, last_attempt`,
    [key, MAX_TOTP_ATTEMPTS],
  );

  const record = result.rows[0];
  const resetAt = record.last_attempt.getTime() + TOTP_WINDOW_MS;
  return {
    allowed: record.count < MAX_TOTP_ATTEMPTS,
    remainingAttempts: Math.max(0, MAX_TOTP_ATTEMPTS - record.count),
    ...(record.count >= MAX_TOTP_ATTEMPTS
      ? { remainingSeconds: Math.max(1, Math.ceil((resetAt - Date.now()) / 1000)) }
      : {}),
  };
}

export async function clearTotpFailures(userId: string): Promise<void> {
  await pool.query("DELETE FROM login_attempts WHERE email = $1", [rateLimitKey(userId)]);
}
