import { storage } from "../../storage";
import { runDecisionEngine as executeEngine } from "../engines/decision-engine";
import { osLogger } from "../logger";

const log = osLogger("decision-engine");

export async function runDecisionEngineUseCase(organizationId: string) {
  const org = await storage.getOrganization(organizationId);
  if (!org) {
    log.warn("Organization not found", organizationId);
    throw new Error("組織が見つかりません");
  }

  log.info("Starting detection run", organizationId);
  const result = await executeEngine(organizationId);
  log.info("Detection completed", organizationId, { newAlerts: result.newAlerts, resolvedAlerts: result.resolvedAlerts });
  return result;
}
