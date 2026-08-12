import { runDailyProfitAggregation } from "../os/jobs/profit-aggregation";

export async function runProfitAggregation(targetDate?: Date): Promise<void> {
  await runDailyProfitAggregation(targetDate);
}
