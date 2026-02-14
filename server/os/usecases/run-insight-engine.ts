import { runInsightEngine as executeEngine, collectDailyInventoryData as collectData } from "../engines/insight-engine";
import { getOsRepositories } from "../repositories";
import { osLogger } from "../logger";

const log = osLogger("insight-engine");

export async function runInsightEngineUseCase(organizationId: string) {
  const repos = getOsRepositories();
  const org = await repos.organization.getOrganization(organizationId);
  if (!org) {
    log.warn("Organization not found", organizationId);
    throw new Error("組織が見つかりません");
  }

  log.info("Starting insight detection", organizationId);
  const result = await executeEngine(organizationId, {
    insight: repos.insight,
    inventory: repos.inventory,
    product: repos.product,
    engineConfig: repos.engineConfig,
    analyticsQuery: repos.analyticsQuery,
  });
  log.info("Insight detection completed", organizationId, { newInsights: result.newInsights, resolvedInsights: result.resolvedInsights });
  return result;
}

export async function collectInventoryDataUseCase(organizationId: string) {
  const repos = getOsRepositories();
  const org = await repos.organization.getOrganization(organizationId);
  if (!org) {
    log.warn("Organization not found", organizationId);
    throw new Error("組織が見つかりません");
  }

  log.info("Collecting inventory data", organizationId);
  const count = await collectData(organizationId, {
    insight: repos.insight,
    inventory: repos.inventory,
    product: repos.product,
    engineConfig: repos.engineConfig,
    analyticsQuery: repos.analyticsQuery,
  });
  log.info("Inventory data collected", organizationId, { collected: count });
  return { collected: count };
}
