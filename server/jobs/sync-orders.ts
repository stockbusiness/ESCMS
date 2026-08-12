import { triggerManualSync } from "../services/scheduler";

export async function runSyncOrders(): Promise<void> {
  await triggerManualSync();
}
