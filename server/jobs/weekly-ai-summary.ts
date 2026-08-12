import { triggerWeeklyAiSummary } from "../services/scheduler";

export async function runWeeklyAiSummary(): Promise<void> {
  await triggerWeeklyAiSummary();
}
