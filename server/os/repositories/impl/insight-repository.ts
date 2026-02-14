import type { IOsInsightRepository } from "../types";
import type { InsertInsight } from "@shared/schema";
import { storage } from "../../../storage";

export class OsInsightRepository implements IOsInsightRepository {
  async getActiveInsightsByRule(organizationId: string, ruleType: string, productId?: string) {
    return storage.getActiveInsightsByRule(organizationId, ruleType, productId);
  }

  async createInsight(insight: InsertInsight) {
    return storage.createInsight(insight);
  }

  async resolveInsightsByRule(organizationId: string, ruleType: string, productId?: string) {
    return storage.resolveInsightsByRule(organizationId, ruleType, productId);
  }

  async upsertMadCache(data: {
    organizationId: string;
    productId: string;
    storeId: string | null;
    metricType: string;
    date: Date;
    madValue: string;
    medianValue: string;
    sampleSize: number;
  }) {
    await storage.upsertMadCache(data);
  }
}
