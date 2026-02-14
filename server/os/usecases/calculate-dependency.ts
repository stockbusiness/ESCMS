import { storage } from "../../storage";
import { calculateDependencyMetrics as calculateMetrics } from "../engines/dependency-analysis";
import { osLogger } from "../logger";

const log = osLogger("dependency-analysis");

export async function calculateDependencyUseCase(organizationId: string, periodDays: number = 30) {
  const org = await storage.getOrganization(organizationId);
  if (!org) {
    log.warn("Organization not found", organizationId);
    throw new Error("組織が見つかりません");
  }

  log.info("Calculating dependency metrics", organizationId, { periodDays });
  const result = await calculateMetrics(organizationId, periodDays);
  log.info("Dependency calculation completed", organizationId, { hhi: result.hhi });
  return result;
}
