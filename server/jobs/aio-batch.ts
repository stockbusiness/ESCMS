import { runNightlyAioBatch } from "../services/aio-batch-service";

export async function runAioBatch(): Promise<void> {
  await runNightlyAioBatch();
}
