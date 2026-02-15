import type { IOsAnalyticsQueryRepository } from "../types";
import { db } from "../../../db";
import { orders, stores } from "@shared/schema";
import { eq, and, gte, lte, count, sql, inArray } from "drizzle-orm";

export class OsAnalyticsQueryRepository implements IOsAnalyticsQueryRepository {
  async getPlatformProfitByPeriod(
    organizationId: string,
    daysFrom: number,
    daysTo: number,
  ): Promise<{ platform: string; profit: number; revenue: number }[]> {
    const result = await db.execute(sql`
      SELECT platform,
        COALESCE(SUM(CAST("totalProfit" AS numeric)), 0) as profit,
        COALESCE(SUM(CAST("totalRevenue" AS numeric)), 0) as revenue
      FROM daily_summaries
      WHERE "organizationId" = ${organizationId}
      AND date >= NOW() - interval '${sql.raw(String(daysFrom))} days'
      ${daysTo > 0 ? sql`AND date < NOW() - interval '${sql.raw(String(daysTo))} days'` : sql``}
      GROUP BY platform
    `);
    return (result.rows as any[]).map(r => ({
      platform: r.platform,
      profit: parseFloat(r.profit),
      revenue: parseFloat(r.revenue),
    }));
  }

  async getDailyRevenueAvg(
    organizationId: string,
    daysRecent: number,
    daysPreviousFrom: number,
    daysPreviousTo: number,
  ): Promise<{ recentAvg: number; previousAvg: number }> {
    const recentData = await db.execute(sql`
      SELECT COALESCE(SUM(CAST("totalRevenue" AS numeric)), 0) / ${daysRecent} as avg_daily
      FROM daily_summaries
      WHERE "organizationId" = ${organizationId}
      AND date >= NOW() - interval '${sql.raw(String(daysRecent))} days'
    `);

    const previousData = await db.execute(sql`
      SELECT COALESCE(SUM(CAST("totalRevenue" AS numeric)), 0) / ${daysPreviousFrom - daysPreviousTo} as avg_daily
      FROM daily_summaries
      WHERE "organizationId" = ${organizationId}
      AND date >= NOW() - interval '${sql.raw(String(daysPreviousFrom))} days'
      AND date < NOW() - interval '${sql.raw(String(daysPreviousTo))} days'
    `);

    return {
      recentAvg: parseFloat((recentData.rows[0] as any)?.avg_daily || '0'),
      previousAvg: parseFloat((previousData.rows[0] as any)?.avg_daily || '0'),
    };
  }

  async getStoreIdsForOrg(organizationId: string): Promise<string[]> {
    const result = await db.execute(sql`SELECT id FROM stores WHERE "organizationId" = ${organizationId}`);
    return (result.rows as any[]).map(r => r.id);
  }

  async getPlatformRevenue(storeIds: string[], periodStart: Date, periodEnd: Date) {
    const result = await db.execute(sql`
      SELECT platform, 
        COALESCE(SUM(CAST("totalAmount" AS numeric)), 0) as revenue,
        COALESCE(SUM(CAST(COALESCE(profit, '0') AS numeric)), 0) as profit,
        COUNT(*)::integer as order_count
      FROM orders
      WHERE "orderDate" >= ${periodStart} AND "orderDate" <= ${periodEnd}
      AND "storeId" = ANY(${storeIds})
      GROUP BY platform
      ORDER BY revenue DESC
    `);
    return result.rows as any[];
  }

  async getTopSkuRevenue(storeIds: string[], periodStart: Date, periodEnd: Date, limit: number) {
    const result = await db.execute(sql`
      SELECT oi."productName", COALESCE(SUM(CAST(oi.price AS numeric) * oi.quantity), 0) as revenue
      FROM order_items oi
      JOIN orders o ON oi."orderId" = o.id
      WHERE o."orderDate" >= ${periodStart} AND o."orderDate" <= ${periodEnd}
      AND o."storeId" = ANY(${storeIds})
      GROUP BY oi."productName"
      ORDER BY revenue DESC
      LIMIT ${limit}
    `);
    return (result.rows as any[]).map(r => ({
      productName: r.productName,
      revenue: parseFloat(r.revenue || '0'),
    }));
  }

  async getTotalSkuRevenue(storeIds: string[], periodStart: Date, periodEnd: Date): Promise<number> {
    const result = await db.execute(sql`
      SELECT COALESCE(SUM(CAST(oi.price AS numeric) * oi.quantity), 0)::numeric as total
      FROM order_items oi
      JOIN orders o ON oi."orderId" = o.id
      WHERE o."orderDate" >= ${periodStart} AND o."orderDate" <= ${periodEnd}
      AND o."storeId" = ANY(${storeIds})
    `);
    return parseFloat((result.rows[0] as any)?.total || '0');
  }

  async getTopCustomerRevenue(storeIds: string[], periodStart: Date, periodEnd: Date, limit: number) {
    const result = await db.execute(sql`
      SELECT "customerName", COALESCE(SUM(CAST("totalAmount" AS numeric)), 0) as revenue
      FROM orders
      WHERE "orderDate" >= ${periodStart} AND "orderDate" <= ${periodEnd}
      AND "storeId" = ANY(${storeIds})
      GROUP BY "customerName"
      ORDER BY revenue DESC
      LIMIT ${limit}
    `);
    return (result.rows as any[]).map(r => ({
      customerName: r.customerName,
      revenue: parseFloat(r.revenue || '0'),
    }));
  }

  async getTotalCustomerRevenue(storeIds: string[], periodStart: Date, periodEnd: Date): Promise<number> {
    const result = await db.execute(sql`
      SELECT COALESCE(SUM(CAST("totalAmount" AS numeric)), 0)::numeric as total
      FROM orders
      WHERE "orderDate" >= ${periodStart} AND "orderDate" <= ${periodEnd}
      AND "storeId" = ANY(${storeIds})
    `);
    return parseFloat((result.rows[0] as any)?.total || '0');
  }

  async getSalesByStore(storeIds: string[], productName: string, dateFrom: Date) {
    const result = await db.execute(sql`
      SELECT o."storeId" as store_id, COALESCE(SUM(oi.quantity), 0)::integer as qty_sold
      FROM order_items oi
      JOIN orders o ON oi."orderId" = o.id
      WHERE oi."productName" ILIKE ${`%${productName}%`}
      AND o."orderDate" >= ${dateFrom}
      AND o."storeId" = ANY(${storeIds})
      GROUP BY o."storeId"
    `);
    return (result.rows as any[]).map(r => ({
      storeId: r.store_id,
      qtySold: parseInt(r.qty_sold),
    }));
  }

  async getSalesTotal(storeIds: string[], productName: string, dateFrom: Date): Promise<number> {
    const result = await db.execute(sql`
      SELECT COALESCE(SUM(oi.quantity), 0)::integer as total_sold
      FROM order_items oi
      JOIN orders o ON oi."orderId" = o.id
      WHERE oi."productName" ILIKE ${`%${productName}%`}
      AND o."orderDate" >= ${dateFrom}
      AND o."storeId" = ANY(${storeIds})
    `);
    return (result.rows[0] as any)?.total_sold || 0;
  }

  async getStorePlatforms(organizationId: string) {
    const result = await db.select({ id: stores.id, platform: stores.platform }).from(stores).where(eq(stores.organizationId, organizationId));
    return result.map(r => ({ id: r.id, platform: r.platform || '' }));
  }

  async getPlatformOrderAggregation(storeIds: string[], dateFrom: Date, dateTo: Date) {
    return db
      .select({
        platform: orders.platform,
        revenue: sql<string>`COALESCE(SUM(CAST(${orders.totalAmount} AS NUMERIC)), 0)::text`,
        profit: sql<string>`COALESCE(SUM(CAST(${orders.profit} AS NUMERIC)), 0)::text`,
        cost: sql<string>`COALESCE(SUM(CAST(${orders.costTotal} AS NUMERIC)), 0)::text`,
        fees: sql<string>`COALESCE(SUM(CAST(${orders.platformFee} AS NUMERIC)), 0)::text`,
        shipping: sql<string>`COALESCE(SUM(CAST(${orders.shippingCost} AS NUMERIC)), 0)::text`,
        orderCount: count(orders.id),
      })
      .from(orders)
      .where(and(
        inArray(orders.storeId, storeIds),
        gte(orders.orderDate, dateFrom),
        lte(orders.orderDate, dateTo),
      ))
      .groupBy(orders.platform);
  }

  async getOrderSummary(storeIds: string[], dateFrom?: string, dateTo?: string) {
    const conditions: any[] = [inArray(orders.storeId, storeIds)];
    if (dateFrom) conditions.push(gte(orders.orderDate, new Date(dateFrom)));
    if (dateTo) {
      const endDate = new Date(dateTo);
      endDate.setHours(23, 59, 59, 999);
      conditions.push(lte(orders.orderDate, endDate));
    }

    const [summary] = await db
      .select({
        totalRevenue: sql<string>`COALESCE(SUM(CAST(${orders.totalAmount} AS NUMERIC)), 0)::text`,
        totalProfit: sql<string>`COALESCE(SUM(CAST(${orders.profit} AS NUMERIC)), 0)::text`,
        totalCost: sql<string>`COALESCE(SUM(CAST(${orders.costTotal} AS NUMERIC)), 0)::text`,
        totalPlatformFees: sql<string>`COALESCE(SUM(CAST(${orders.platformFee} AS NUMERIC)), 0)::text`,
        totalShippingCost: sql<string>`COALESCE(SUM(CAST(${orders.shippingCost} AS NUMERIC)), 0)::text`,
        orderCount: count(orders.id),
      })
      .from(orders)
      .where(and(...conditions));

    return summary;
  }

  async getOrderPlatformBreakdown(storeIds: string[], dateFrom?: string, dateTo?: string) {
    const conditions: any[] = [inArray(orders.storeId, storeIds)];
    if (dateFrom) conditions.push(gte(orders.orderDate, new Date(dateFrom)));
    if (dateTo) {
      const endDate = new Date(dateTo);
      endDate.setHours(23, 59, 59, 999);
      conditions.push(lte(orders.orderDate, endDate));
    }

    return db
      .select({
        platform: orders.platform,
        totalRevenue: sql<string>`COALESCE(SUM(CAST(${orders.totalAmount} AS NUMERIC)), 0)::text`,
        totalProfit: sql<string>`COALESCE(SUM(CAST(${orders.profit} AS NUMERIC)), 0)::text`,
        totalCost: sql<string>`COALESCE(SUM(CAST(${orders.costTotal} AS NUMERIC)), 0)::text`,
        totalPlatformFees: sql<string>`COALESCE(SUM(CAST(${orders.platformFee} AS NUMERIC)), 0)::text`,
        totalShippingCost: sql<string>`COALESCE(SUM(CAST(${orders.shippingCost} AS NUMERIC)), 0)::text`,
        orderCount: count(orders.id),
      })
      .from(orders)
      .where(and(...conditions))
      .groupBy(orders.platform);
  }

  async getAdCostsByCampaign(organizationId: string, dateFrom: Date): Promise<{ campaignName: string; platform: string; totalCost: number }[]> {
    const result = await db.execute(sql`
      SELECT "campaignName", platform, COALESCE(SUM(CAST("costAmount" AS numeric)), 0) as total_cost
      FROM ad_costs
      WHERE "organizationId" = ${organizationId}
      AND "periodStart" >= ${dateFrom}
      GROUP BY "campaignName", platform
    `);
    return (result.rows as any[]).map(r => ({
      campaignName: r.campaignName || '',
      platform: r.platform || '',
      totalCost: parseFloat(r.total_cost || '0'),
    }));
  }

  async getTotalAdCost(organizationId: string, dateFrom: Date): Promise<number> {
    const result = await db.execute(sql`
      SELECT COALESCE(SUM(CAST("costAmount" AS numeric)), 0) as total
      FROM ad_costs
      WHERE "organizationId" = ${organizationId}
      AND "periodStart" >= ${dateFrom}
    `);
    return parseFloat((result.rows[0] as any)?.total || '0');
  }

  async getRevenueAndProfitByStores(storeIds: string[], dateFrom: Date): Promise<{ monthlyRevenue: number; monthlyProfit: number }> {
    if (storeIds.length === 0) {
      return { monthlyRevenue: 0, monthlyProfit: 0 };
    }
    const result = await db.execute(sql`
      SELECT
        COALESCE(SUM(CAST("totalAmount" AS numeric)), 0) as revenue,
        COALESCE(SUM(CAST(COALESCE(profit, '0') AS numeric)), 0) as profit
      FROM orders
      WHERE "storeId" = ANY(${storeIds})
      AND "orderDate" >= ${dateFrom}
    `);
    const row = result.rows[0] as any;
    return {
      monthlyRevenue: parseFloat(row?.revenue || '0'),
      monthlyProfit: parseFloat(row?.profit || '0'),
    };
  }

  async getDailyRevenue(storeIds: string[], dateFrom: Date, dateTo: Date): Promise<{ date: string; revenue: number; profit: number }[]> {
    if (storeIds.length === 0) return [];
    const result = await db.execute(sql`
      SELECT
        DATE("orderDate") as date,
        COALESCE(SUM(CAST("totalAmount" AS numeric)), 0) as revenue,
        COALESCE(SUM(CAST(COALESCE(profit, '0') AS numeric)), 0) as profit
      FROM orders
      WHERE "storeId" = ANY(${storeIds})
      AND "orderDate" >= ${dateFrom}
      AND "orderDate" <= ${dateTo}
      GROUP BY DATE("orderDate")
      ORDER BY date
    `);
    return (result.rows as any[]).map(r => ({
      date: String(r.date),
      revenue: parseFloat(r.revenue || '0'),
      profit: parseFloat(r.profit || '0'),
    }));
  }

  async getOrderCountByPeriod(storeIds: string[], dateFrom: Date, dateTo: Date): Promise<number> {
    if (storeIds.length === 0) return 0;
    const result = await db.execute(sql`
      SELECT COUNT(*)::integer as cnt
      FROM orders
      WHERE "storeId" = ANY(${storeIds})
      AND "orderDate" >= ${dateFrom}
      AND "orderDate" <= ${dateTo}
    `);
    return parseInt((result.rows[0] as any)?.cnt || '0');
  }

  async getUnprofitableCustomers(storeIds: string[], periodStart: Date, periodEnd: Date, limit: number): Promise<{ customerName: string; customerId: string | null; orderCount: number; totalRevenue: number; totalProfit: number }[]> {
    if (storeIds.length === 0) return [];
    const result = await db.execute(sql`
      SELECT
        "customerName",
        "customerId",
        COUNT(*)::integer as order_count,
        COALESCE(SUM(CAST("totalAmount" AS numeric)), 0) as total_revenue,
        COALESCE(SUM(CAST(COALESCE(profit, '0') AS numeric)), 0) as total_profit
      FROM orders
      WHERE "storeId" = ANY(${storeIds})
      AND "orderDate" >= ${periodStart}
      AND "orderDate" <= ${periodEnd}
      GROUP BY "customerName", "customerId"
      HAVING COALESCE(SUM(CAST(COALESCE(profit, '0') AS numeric)), 0) < 0
      ORDER BY total_profit ASC
      LIMIT ${limit}
    `);
    return (result.rows as any[]).map(r => ({
      customerName: r.customerName || '',
      customerId: r.customerId || null,
      orderCount: parseInt(r.order_count),
      totalRevenue: parseFloat(r.total_revenue || '0'),
      totalProfit: parseFloat(r.total_profit || '0'),
    }));
  }
}
