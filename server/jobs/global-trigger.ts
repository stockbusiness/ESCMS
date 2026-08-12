import { checkGlobalTriggers } from "../services/global-trigger-engine";

export async function runGlobalTrigger(): Promise<Awaited<ReturnType<typeof checkGlobalTriggers>>> {
  return checkGlobalTriggers("system");
}
