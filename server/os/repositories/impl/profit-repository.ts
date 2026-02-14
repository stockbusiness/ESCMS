import type { IOsProfitRepository } from "../types";
import { storage } from "../../../storage";

export class OsProfitRepository implements IOsProfitRepository {
  async getOsProfitSummaries(
    organizationId: string,
    periodType: string,
    dateFrom?: string,
    dateTo?: string,
    platform?: string | null,
  ) {
    return storage.getOsProfitSummaries(organizationId, periodType, dateFrom, dateTo, platform);
  }

  async upsertOsProfitSummary(data: any) {
    await storage.upsertOsProfitSummary(data);
  }

  async finalizeOsProfitSummaries(organizationId: string, periodType: string, dateFrom: Date, dateTo: Date) {
    await storage.finalizeOsProfitSummaries(organizationId, periodType, dateFrom, dateTo);
  }
}
