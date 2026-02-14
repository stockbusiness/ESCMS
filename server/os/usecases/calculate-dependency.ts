import { calculateDependencyMetrics as calculateMetrics } from "../engines/dependency-analysis";
import { getOsRepositories } from "../repositories";
import { osLogger } from "../logger";

const log = osLogger("dependency-analysis");

export async function calculateDependencyUseCase(organizationId: string, periodDays: number = 30) {
  const repos = getOsRepositories();
  const org = await repos.organization.getOrganization(organizationId);
  if (!org) {
    log.warn("Organization not found", organizationId);
    throw new Error("組織が見つかりません");
  }

  log.info("Calculating dependency metrics", organizationId, { periodDays });
  const result = await calculateMetrics(organizationId, periodDays, {
    dependency: repos.dependency,
    analyticsQuery: repos.analyticsQuery,
  });
  log.info("Dependency calculation completed", organizationId, { hhi: result.hhi });
  return result;
}
