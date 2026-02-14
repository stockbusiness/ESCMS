import type { IOsDependencyRepository } from "../types";
import type { InsertDependencyMetric } from "@shared/schema";
import { storage } from "../../../storage";

export class OsDependencyRepository implements IOsDependencyRepository {
  async getLatestDependencyMetrics(organizationId: string) {
    return storage.getLatestDependencyMetrics(organizationId);
  }

  async createDependencyMetrics(metrics: InsertDependencyMetric) {
    return storage.createDependencyMetrics(metrics);
  }
}
