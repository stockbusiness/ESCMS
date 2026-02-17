import { storage } from "../../../storage";
import { db } from "../../../db";
import { orders, orderItems, stores } from "@shared/schema";
import { eq, and, gte, lte, sql, desc, inArray } from "drizzle-orm";
import type { InsertMonthlyReport } from "@shared/schema";

export class OsReportRepository {
  async getMonthlyReportByPeriod(organizationId: string, year: number, month: number) {
    return storage.getMonthlyReportByPeriod(organizationId, year, month);
  }

  async getMonthlyReport(id: string) {
    return storage.getMonthlyReport(id);
  }

  async createMonthlyReport(data: InsertMonthlyReport) {
    return storage.createMonthlyReport(data);
  }

  async updateMonthlyReport(id: string, data: Partial<any>) {
    return storage.updateMonthlyReport(id, data);
  }

  async getAdCostSummary(organizationId: string, dateFrom: string, dateTo: string) {
    return storage.getAdCostSummary(organizationId, dateFrom, dateTo);
  }

  async getOrgStores(organizationId: string): Promise<{ id: string; platform: string }[]> {
    return db.select({ id: stores.id, platform: stores.platform })
      .from(stores)
      .where(eq(stores.organizationId, organizationId));
  }

  async getOrdersInPeriod(storeIds: string[], monthStart: Date, monthEnd: Date) {
    return db.select()
      .from(orders)
      .where(
        and(
          inArray(orders.storeId, storeIds),
          gte(orders.orderDate, monthStart),
          lte(orders.orderDate, monthEnd),
        )
      );
  }

  async getTopProductsByOrders(orderIds: string[], limit: number = 10) {
    if (orderIds.length === 0) return [];
    const itemResults = await db.select({
      productName: orderItems.productName,
      totalRevenue: sql<string>`SUM(CAST(${orderItems.totalPrice} AS NUMERIC))`,
      totalQuantity: sql<number>`SUM(${orderItems.quantity})`,
    })
      .from(orderItems)
      .where(inArray(orderItems.orderId, orderIds))
      .groupBy(orderItems.productName)
      .orderBy(desc(sql`SUM(CAST(${orderItems.totalPrice} AS NUMERIC))`))
      .limit(limit);

    return itemResults.map(r => ({
      productName: r.productName,
      revenue: parseFloat(r.totalRevenue || "0"),
      quantity: Number(r.totalQuantity) || 0,
    }));
  }
}
