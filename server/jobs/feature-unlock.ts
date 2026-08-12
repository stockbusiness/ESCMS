import { runDailyUnlockCheck } from "../services/feature-unlock-engine";

export async function runFeatureUnlock(): Promise<Awaited<ReturnType<typeof runDailyUnlockCheck>>> {
  return runDailyUnlockCheck();
}
