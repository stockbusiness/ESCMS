import { storage } from "../../storage";
import { runInsightEngine as executeEngine, collectDailyInventoryData as collectData } from "../engines/insight-engine";
import { osLogger } from "../logger";

const log = osLogger("insight-engine");

export async function runInsightEngineUseCase(organizationId: string) {
  const org = await storage.getOrganization(organizationId);
  if (!org) {
    log.warn("Organization not found", organizationId);
    throw new Error("組織が見つかりません");
  }

  log.info("Starting insight detection", organizationId);
  const result = await executeEngine(organizationId);
  log.info("Insight detection completed", organizationId, { newInsights: result.newInsights, resolvedInsights: result.resolvedInsights });
  return result;
}

export async function collectInventoryDataUseCase(organizationId: string) {
  const org = await storage.getOrganization(organizationId);
  if (!org) {
    log.warn("Organization not found", organizationId);
    throw new Error("組織が見つかりません");
  }

  log.info("Collecting inventory data", organizationId);
  const count = await collectData(organizationId);
  log.info("Inventory data collected", organizationId, { collected: count });
  return { collected: count };
}
