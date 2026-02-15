import { storage } from "../../storage";
import { osLogger } from "../logger";
import { db } from "../../db";
import { orders, orderItems, stores } from "@shared/schema";
import { eq, and, gte, lte, sql, desc, inArray } from "drizzle-orm";

const log = osLogger("report-generation");

export async function generateMonthlyReport(organizationId: string, year: number, month: number): Promise<any> {
  const existing = await storage.getMonthlyReportByPeriod(organizationId, year, month);
  if (existing && existing.status === "completed") {
    log.info(`Report already exists for ${year}-${month}, org=${organizationId}`);
    return existing;
  }

  let report: any;
  if (existing) {
    report = await storage.updateMonthlyReport(existing.id, { status: "generating" });
  } else {
    report = await storage.createMonthlyReport({
      organizationId,
      year,
      month,
      status: "generating",
    });
  }

  try {
    const monthStart = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
    const jstOffset = 9 * 60 * 60 * 1000;
    monthStart.setTime(monthStart.getTime() - jstOffset);
    const monthEnd = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
    monthEnd.setTime(monthEnd.getTime() - jstOffset - 1);

    const orgStores = await db.select({ id: stores.id, platform: stores.platform })
      .from(stores)
      .where(eq(stores.organizationId, organizationId));

    if (orgStores.length === 0) {
      await storage.updateMonthlyReport(report.id, {
        status: "completed",
        totalOrders: 0,
        generatedAt: new Date(),
      });
      return storage.getMonthlyReport(report.id);
    }

    const storeIds = orgStores.map(s => s.id);
    const storeMap = new Map(orgStores.map(s => [s.id, s.platform]));

    const monthOrders = await db.select()
      .from(orders)
      .where(
        and(
          inArray(orders.storeId, storeIds),
          gte(orders.orderDate, monthStart),
          lte(orders.orderDate, monthEnd),
        )
      );

    let totalRevenue = 0, totalProfit = 0, totalCost = 0;
    let totalPlatformFees = 0, totalShippingCost = 0;
    const platformMap = new Map<string, { revenue: number; profit: number; orders: number; adCost: number }>();

    for (const o of monthOrders) {
      const rev = parseFloat(o.totalAmount || "0");
      const prof = parseFloat(o.profit || "0");
      const cost = parseFloat(o.costTotal || "0");
      const fees = parseFloat(o.platformFee || "0");
      const ship = parseFloat(o.shippingCost || "0");

      totalRevenue += rev;
      totalProfit += prof;
      totalCost += cost;
      totalPlatformFees += fees;
      totalShippingCost += ship;

      const platform = storeMap.get(o.storeId) || o.platform || "unknown";
      const existing = platformMap.get(platform) || { revenue: 0, profit: 0, orders: 0, adCost: 0 };
      existing.revenue += rev;
      existing.profit += prof;
      existing.orders += 1;
      platformMap.set(platform, existing);
    }

    const adCostSummary = await storage.getAdCostSummary(
      organizationId,
      monthStart.toISOString(),
      monthEnd.toISOString(),
    );
    const totalAdCost = adCostSummary.totalAdCost;

    for (const breakdown of adCostSummary.platformBreakdown) {
      const existing = platformMap.get(breakdown.platform);
      if (existing) {
        existing.adCost = breakdown.total;
      }
    }

    const platformBreakdown = Array.from(platformMap.entries()).map(([platform, data]) => ({
      platform,
      ...data,
    }));

    const orderIds = monthOrders.map(o => o.id);
    let topProducts: { productName: string; revenue: number; quantity: number }[] = [];

    if (orderIds.length > 0) {
      const itemResults = await db.select({
        productName: orderItems.productName,
        totalRevenue: sql<string>`SUM(CAST(${orderItems.totalPrice} AS NUMERIC))`,
        totalQuantity: sql<number>`SUM(${orderItems.quantity})`,
      })
        .from(orderItems)
        .where(inArray(orderItems.orderId, orderIds))
        .groupBy(orderItems.productName)
        .orderBy(desc(sql`SUM(CAST(${orderItems.totalPrice} AS NUMERIC))`))
        .limit(10);

      topProducts = itemResults.map(r => ({
        productName: r.productName,
        revenue: parseFloat(r.totalRevenue || "0"),
        quantity: Number(r.totalQuantity) || 0,
      }));
    }

    let previousMonthComparison: { revenueChange: number; profitChange: number; orderChange: number } | null = null;
    const prevMonth = month === 1 ? 12 : month - 1;
    const prevYear = month === 1 ? year - 1 : year;
    const prevReport = await storage.getMonthlyReportByPeriod(organizationId, prevYear, prevMonth);

    if (prevReport && prevReport.status === "completed") {
      const prevRev = parseFloat(prevReport.totalRevenue || "0");
      const prevProf = parseFloat(prevReport.totalProfit || "0");
      const prevOrders = prevReport.totalOrders || 0;

      previousMonthComparison = {
        revenueChange: prevRev > 0 ? ((totalRevenue - prevRev) / prevRev) * 100 : 0,
        profitChange: prevProf > 0 ? ((totalProfit - prevProf) / prevProf) * 100 : 0,
        orderChange: prevOrders > 0 ? ((monthOrders.length - prevOrders) / prevOrders) * 100 : 0,
      };
    }

    const totalOrderCount = monthOrders.length;
    const avgOrderValue = totalOrderCount > 0 ? totalRevenue / totalOrderCount : 0;
    const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

    const updated = await storage.updateMonthlyReport(report.id, {
      totalRevenue: totalRevenue.toFixed(2),
      totalProfit: totalProfit.toFixed(2),
      totalCost: totalCost.toFixed(2),
      totalOrders: totalOrderCount,
      totalPlatformFees: totalPlatformFees.toFixed(2),
      totalShippingCost: totalShippingCost.toFixed(2),
      totalAdCost: totalAdCost.toFixed(2),
      avgOrderValue: avgOrderValue.toFixed(2),
      profitMargin: profitMargin.toFixed(4),
      platformBreakdown,
      topProducts,
      previousMonthComparison,
      status: "completed",
      generatedAt: new Date(),
    });

    log.info(`Monthly report generated for ${year}-${month}, org=${organizationId}, orders=${totalOrderCount}`);
    return updated;
  } catch (error: any) {
    log.error(`Failed to generate monthly report for ${year}-${month}, org=${organizationId}: ${error?.message || error}`);
    await storage.updateMonthlyReport(report.id, {
      status: "failed",
    });
    throw error;
  }
}
