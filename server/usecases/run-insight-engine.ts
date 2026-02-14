import { storage } from "../storage";
import { runInsightEngine as executeEngine, collectDailyInventoryData as collectData } from "../services/decision-engine-v2";

export async function runInsightEngineUseCase(organizationId: string) {
  const org = await storage.getOrganization(organizationId);
  if (!org) {
    throw new Error("組織が見つかりません");
  }

  const result = await executeEngine(organizationId);
  return result;
}

export async function collectInventoryDataUseCase(organizationId: string) {
  const org = await storage.getOrganization(organizationId);
  if (!org) {
    throw new Error("組織が見つかりません");
  }

  const count = await collectData(organizationId);
  return { collected: count };
}
