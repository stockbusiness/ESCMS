import { storage } from "../../storage";
import { db } from "../../db";
import { orders, stores } from "@shared/schema";
import { eq, and, gte, lte, lt, count, sql, inArray } from "drizzle-orm";

function toJSTDate(d: Date): Date {
  return new Date(d.toLocaleString("en-US", { timeZone: "Asia/Tokyo" }));
}

function jstTodayStart(): Date {
  const jstNow = toJSTDate(new Date());
  jstNow.setHours(0, 0, 0, 0);
  return jstNow;
}

export async function getProfitAnalysisUseCase(
  organizationId: string,
  dateFrom?: string,
  dateTo?: string,
): Promise<any> {
  const orgStores = await db.select({ id: stores.id }).from(stores).where(eq(stores.organizationId, organizationId));
  if (orgStores.length === 0) {
    return {
      totalRevenue: "0", totalProfit: "0", totalCost: "0",
      totalPlatformFees: "0", totalShippingCost: "0",
      profitMargin: "0", orderCount: 0, platformBreakdown: [],
      source: "empty",
    };
  }

  const storeIds = orgStores.map(s => s.id);
  const todayStart = jstTodayStart();

  const effectiveTo = dateTo || undefined;
  const requestedTo = effectiveTo ? new Date(effectiveTo) : undefined;
  const needsTodayDiff = !requestedTo || requestedTo >= todayStart;

  const preAggDateTo = needsTodayDiff
    ? new Date(todayStart.getTime() - 1).toISOString()
    : effectiveTo;

  const preAggregated = await storage.getOsProfitSummaries(
    organizationId,
    "daily",
    dateFrom,
    preAggDateTo,
    undefined,
  );

  if (preAggregated.length > 0) {
    const historicalTotals = preAggregated.filter(r => r.platform === null);

    if (historicalTotals.length > 0) {
      let aggRevenue = 0, aggProfit = 0, aggCost = 0, aggFees = 0, aggShip = 0, aggOrders = 0;

      for (const row of historicalTotals) {
        aggRevenue += parseFloat(row.totalRevenue || "0");
        aggProfit += parseFloat(row.totalProfit || "0");
        aggCost += parseFloat(row.totalCost || "0");
        aggFees += parseFloat(row.platformFees || "0");
        aggShip += parseFloat(row.shippingCost || "0");
        aggOrders += row.orderCount || 0;
      }

      const platformRows = preAggregated.filter(r => r.platform !== null);
      const platformMap: Record<string, { revenue: number; profit: number; cost: number; fees: number; shipping: number; orders: number }> = {};
      for (const row of platformRows) {
        const p = row.platform || "unknown";
        if (!platformMap[p]) platformMap[p] = { revenue: 0, profit: 0, cost: 0, fees: 0, shipping: 0, orders: 0 };
        platformMap[p].revenue += parseFloat(row.totalRevenue || "0");
        platformMap[p].profit += parseFloat(row.totalProfit || "0");
        platformMap[p].cost += parseFloat(row.totalCost || "0");
        platformMap[p].fees += parseFloat(row.platformFees || "0");
        platformMap[p].shipping += parseFloat(row.shippingCost || "0");
        platformMap[p].orders += row.orderCount || 0;
      }

      if (needsTodayDiff) {
        const todayDiff = await computeTodayDiff(storeIds, todayStart);
        aggRevenue += todayDiff.total.revenue;
        aggProfit += todayDiff.total.profit;
        aggCost += todayDiff.total.cost;
        aggFees += todayDiff.total.fees;
        aggShip += todayDiff.total.shipping;
        aggOrders += todayDiff.total.orders;

        for (const pd of todayDiff.byPlatform) {
          if (!platformMap[pd.platform]) platformMap[pd.platform] = { revenue: 0, profit: 0, cost: 0, fees: 0, shipping: 0, orders: 0 };
          platformMap[pd.platform].revenue += pd.revenue;
          platformMap[pd.platform].profit += pd.profit;
          platformMap[pd.platform].cost += pd.cost;
          platformMap[pd.platform].fees += pd.fees;
          platformMap[pd.platform].shipping += pd.shipping;
          platformMap[pd.platform].orders += pd.orders;
        }
      }

      const aggMargin = aggRevenue > 0 ? ((aggProfit / aggRevenue) * 100).toFixed(2) : "0";

      const platformBreakdown = Object.entries(platformMap).map(([platform, data]) => ({
        platform,
        totalRevenue: data.revenue.toFixed(2),
        totalProfit: data.profit.toFixed(2),
        totalCost: data.cost.toFixed(2),
        totalPlatformFees: data.fees.toFixed(2),
        totalShippingCost: data.shipping.toFixed(2),
        orderCount: data.orders,
      }));

      return {
        totalRevenue: aggRevenue.toFixed(2),
        totalProfit: aggProfit.toFixed(2),
        totalCost: aggCost.toFixed(2),
        totalPlatformFees: aggFees.toFixed(2),
        totalShippingCost: aggShip.toFixed(2),
        profitMargin: aggMargin,
        orderCount: aggOrders,
        platformBreakdown,
        source: "pre_aggregated",
      };
    }
  }

  return await fallbackLiveCalculation(organizationId, storeIds, dateFrom, dateTo);
}

interface PlatformDiff {
  platform: string;
  revenue: number;
  profit: number;
  cost: number;
  fees: number;
  shipping: number;
  orders: number;
}

async function computeTodayDiff(storeIds: string[], todayStart: Date): Promise<{
  total: { revenue: number; profit: number; cost: number; fees: number; shipping: number; orders: number };
  byPlatform: PlatformDiff[];
}> {
  const todayEnd = new Date(todayStart);
  todayEnd.setHours(23, 59, 59, 999);

  const platformResults = await db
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
      gte(orders.orderDate, todayStart),
      lte(orders.orderDate, todayEnd),
    ))
    .groupBy(orders.platform);

  let totalRev = 0, totalProf = 0, totalCst = 0, totalFees = 0, totalShip = 0, totalOrd = 0;
  const byPlatform: PlatformDiff[] = [];

  for (const row of platformResults) {
    const rev = parseFloat(row.revenue);
    const prof = parseFloat(row.profit);
    const cst = parseFloat(row.cost);
    const f = parseFloat(row.fees);
    const s = parseFloat(row.shipping);
    const o = Number(row.orderCount);

    totalRev += rev; totalProf += prof; totalCst += cst; totalFees += f; totalShip += s; totalOrd += o;

    byPlatform.push({
      platform: row.platform || "unknown",
      revenue: rev, profit: prof, cost: cst, fees: f, shipping: s, orders: o,
    });
  }

  return {
    total: { revenue: totalRev, profit: totalProf, cost: totalCst, fees: totalFees, shipping: totalShip, orders: totalOrd },
    byPlatform,
  };
}

async function fallbackLiveCalculation(organizationId: string, storeIds: string[], dateFrom?: string, dateTo?: string) {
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

  const revenue = parseFloat(summary.totalRevenue);
  const profit = parseFloat(summary.totalProfit);
  const profitMargin = revenue > 0 ? ((profit / revenue) * 100).toFixed(2) : "0";

  const platformBreakdown = await db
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

  return {
    ...summary,
    profitMargin,
    platformBreakdown,
    source: "live_calculation",
  };
}
