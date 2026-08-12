import { pool } from "../db";
import { runStartupTask, startupTaskNames, type StartupTaskName } from "../startup-tasks";

const ADVISORY_LOCK_KEY = 1_946_520_261;

function parseTasks(args: string[]): StartupTaskName[] {
  const requested = args.filter((arg) => !arg.startsWith("--"));
  if (requested.length === 0 || args.includes("--help")) {
    console.log(`Usage: npm run db:startup-tasks -- <task> [task...]

Tasks:
  ${startupTaskNames.join("\n  ")}

Run repair-orphaned-stores separately and only after reviewing affected data.`);
    process.exit(args.includes("--help") ? 0 : 1);
  }

  for (const task of requested) {
    if (!startupTaskNames.includes(task as StartupTaskName)) {
      throw new Error(`Unknown startup task: ${task}`);
    }
  }
  return requested as StartupTaskName[];
}

async function main(): Promise<void> {
  const tasks = parseTasks(process.argv.slice(2));
  const client = await pool.connect();
  let locked = false;
  try {
    const result = await client.query<{ locked: boolean }>(
      "SELECT pg_try_advisory_lock($1) AS locked",
      [ADVISORY_LOCK_KEY],
    );
    locked = result.rows[0]?.locked === true;
    if (!locked) {
      throw new Error("Another ESCMS startup-task process currently holds the database lock");
    }

    for (const task of tasks) {
      console.log(`[startup-task] Starting ${task}`);
      await runStartupTask(task);
      console.log(`[startup-task] Completed ${task}`);
    }
  } finally {
    if (locked) {
      await client.query("SELECT pg_advisory_unlock($1)", [ADVISORY_LOCK_KEY]);
    }
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error("Startup task failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
