import { storage } from "../../storage";
import { runDecisionEngine as executeEngine } from "../engines/decision-engine";

export async function runDecisionEngineUseCase(organizationId: string) {
  const org = await storage.getOrganization(organizationId);
  if (!org) {
    throw new Error("組織が見つかりません");
  }

  const result = await executeEngine(organizationId);
  return result;
}
