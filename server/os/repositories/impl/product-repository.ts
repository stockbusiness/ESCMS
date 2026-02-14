import type { IOsProductRepository } from "../types";
import { storage } from "../../../storage";

export class OsProductRepository implements IOsProductRepository {
  async getProducts(filter: { organizationId: string }) {
    return storage.getProducts(filter);
  }

  async getProduct(productId: string) {
    return storage.getProduct(productId);
  }

  async getCategorySalesMedian(organizationId: string, category: string) {
    return storage.getCategorySalesMedian(organizationId, category);
  }

  async getTenantSalesMedian(organizationId: string) {
    return storage.getTenantSalesMedian(organizationId);
  }
}
