import { storage } from "../../storage";
import { calculateDependencyMetrics as calculateMetrics } from "../engines/dependency-analysis";

export async function calculateDependencyUseCase(organizationId: string, periodDays: number = 30) {
  const org = await storage.getOrganization(organizationId);
  if (!org) {
    throw new Error("組織が見つかりません");
  }

  const result = await calculateMetrics(organizationId, periodDays);
  return result;
}
