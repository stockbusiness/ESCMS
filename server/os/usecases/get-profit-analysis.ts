import { getOsRepositories } from "../repositories";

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
  const repos = getOsRepositories();

  const storePlatforms = await repos.analyticsQuery.getStorePlatforms(organizationId);
  if (storePlatforms.length === 0) {
    return {
      totalRevenue: "0", totalProfit: "0", totalCost: "0",
      totalPlatformFees: "0", totalShippingCost: "0",
      profitMargin: "0", orderCount: 0, platformBreakdown: [],
      source: "empty",
    };
  }

  const storeIds = storePlatforms.map(s => s.id);
  const todayStart = jstTodayStart();

  const effectiveTo = dateTo || undefined;
  const requestedTo = effectiveTo ? new Date(effectiveTo) : undefined;
  const needsTodayDiff = !requestedTo || requestedTo >= todayStart;

  const preAggDateTo = needsTodayDiff
    ? new Date(todayStart.getTime() - 1).toISOString()
    : effectiveTo;

  const preAggregated = await repos.profit.getOsProfitSummaries(
    organizationId,
    "daily",
    dateFrom,
    preAggDateTo,
    undefined,
  );

  if (preAggregated.length > 0) {
    const historicalTotals = preAggregated.filter((r: any) => r.platform === null);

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

      const platformRows = preAggregated.filter((r: any) => r.platform !== null);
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
        const todayEnd = new Date(todayStart);
        todayEnd.setHours(23, 59, 59, 999);

        const platformResults = await repos.analyticsQuery.getPlatformOrderAggregation(storeIds, todayStart, todayEnd);

        for (const row of platformResults) {
          const rev = parseFloat(row.revenue);
          const prof = parseFloat(row.profit);
          const cst = parseFloat(row.cost);
          const f = parseFloat(row.fees);
          const s = parseFloat(row.shipping);
          const o = Number(row.orderCount);

          aggRevenue += rev; aggProfit += prof; aggCost += cst; aggFees += f; aggShip += s; aggOrders += o;

          const platform = row.platform || "unknown";
          if (!platformMap[platform]) platformMap[platform] = { revenue: 0, profit: 0, cost: 0, fees: 0, shipping: 0, orders: 0 };
          platformMap[platform].revenue += rev;
          platformMap[platform].profit += prof;
          platformMap[platform].cost += cst;
          platformMap[platform].fees += f;
          platformMap[platform].shipping += s;
          platformMap[platform].orders += o;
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

  const summary = await repos.analyticsQuery.getOrderSummary(storeIds, dateFrom, dateTo);
  const revenue = parseFloat(summary.totalRevenue);
  const profit = parseFloat(summary.totalProfit);
  const profitMargin = revenue > 0 ? ((profit / revenue) * 100).toFixed(2) : "0";

  const platformBreakdown = await repos.analyticsQuery.getOrderPlatformBreakdown(storeIds, dateFrom, dateTo);

  return {
    ...summary,
    profitMargin,
    platformBreakdown,
    source: "live_calculation",
  };
}
