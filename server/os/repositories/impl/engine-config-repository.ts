import type { IOsEngineConfigRepository } from "../types";
import { storage } from "../../../storage";

export class OsEngineConfigRepository implements IOsEngineConfigRepository {
  async getEngineConfig(organizationId: string) {
    return storage.getEngineConfig(organizationId);
  }
}
