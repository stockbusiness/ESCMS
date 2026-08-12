import { runDailyUpsellScoring } from "../os/jobs/upsell-scoring";

export async function runUpsellScoring(): Promise<void> {
  await runDailyUpsellScoring();
}
