import type { IOsInventoryRepository } from "../types";
import type { InsertInventorySnapshot, InsertInventoryStockout } from "@shared/schema";
import { storage } from "../../../storage";

export class OsInventoryRepository implements IOsInventoryRepository {
  async getInStockDays(organizationId: string, productId: string, storeId: string | null, dateFrom: Date, dateTo: Date) {
    return storage.getInStockDays(organizationId, productId, storeId, dateFrom, dateTo);
  }

  async getDailyInventoryData(organizationId: string, productId: string, storeId: string | null, dateFrom: Date, dateTo: Date) {
    return storage.getDailyInventoryData(organizationId, productId, storeId, dateFrom, dateTo);
  }

  async bulkCreateDailyInventoryData(records: any[]) {
    await storage.bulkCreateDailyInventoryData(records);
  }

  async createInventorySnapshot(snapshot: InsertInventorySnapshot) {
    return storage.createInventorySnapshot(snapshot);
  }

  async getInventorySnapshots(organizationId: string, productId: string, dateFrom: string, dateTo: string) {
    return storage.getInventorySnapshots(organizationId, productId, dateFrom, dateTo);
  }

  async getInventoryStockouts(organizationId: string, productId: string) {
    return storage.getInventoryStockouts(organizationId, productId);
  }

  async createInventoryStockout(stockout: InsertInventoryStockout) {
    return storage.createInventoryStockout(stockout);
  }

  async resolveInventoryStockout(id: string) {
    await storage.resolveInventoryStockout(id);
  }
}
