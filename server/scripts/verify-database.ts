import { databasePoolConfig, pool } from "../db";

async function main(): Promise<void> {
  const client = await pool.connect();
  try {
    const result = await client.query<{
      database_name: string;
      postgres_version: string;
      ssl: boolean;
    }>(`
      SELECT
        current_database() AS database_name,
        current_setting('server_version') AS postgres_version,
        EXISTS (
          SELECT 1 FROM pg_stat_ssl WHERE pid = pg_backend_pid() AND ssl
        ) AS ssl
    `);
    const info = result.rows[0];
    console.log(JSON.stringify({
      status: "ok",
      database: info.database_name,
      postgresVersion: info.postgres_version,
      ssl: info.ssl,
      poolMax: databasePoolConfig.max,
      applicationName: databasePoolConfig.application_name,
    }, null, 2));
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error("Database verification failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
