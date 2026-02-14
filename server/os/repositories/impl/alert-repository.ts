import type { IOsAlertRepository } from "../types";
import type { InsertAlert } from "@shared/schema";
import { storage } from "../../../storage";

export class OsAlertRepository implements IOsAlertRepository {
  async getActiveAlertsByType(organizationId: string, type: string) {
    return storage.getActiveAlertsByType(organizationId, type);
  }

  async createAlert(alert: InsertAlert) {
    return storage.createAlert(alert);
  }

  async resolveAlertsByType(organizationId: string, type: string) {
    return storage.resolveAlertsByType(organizationId, type);
  }
}
