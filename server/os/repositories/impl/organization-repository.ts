import type { IOsOrganizationRepository } from "../types";
import { storage } from "../../../storage";

export class OsOrganizationRepository implements IOsOrganizationRepository {
  async getOrganization(organizationId: string) {
    return storage.getOrganization(organizationId);
  }

  async getOrganizations() {
    return storage.getOrganizations();
  }
}
