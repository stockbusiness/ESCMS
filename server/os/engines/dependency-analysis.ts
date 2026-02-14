import { storage } from "../../storage";
import { type InsertDependencyMetric } from "@shared/schema";
import { db } from "../../db";
import { sql } from "drizzle-orm";

export async function calculateDependencyMetrics(organizationId: string, periodDays: number = 30): Promise<any> {
  const periodEnd = new Date();
  const periodStart = new Date();
  periodStart.setDate(periodStart.getDate() - periodDays);

  const storeIds = await db.execute(sql`SELECT id FROM stores WHERE "organizationId" = ${organizationId}`);
  const orgStoreIds = (storeIds.rows as any[]).map(r => r.id);

  if (orgStoreIds.length === 0) {
    const emptyMetrics: InsertDependencyMetric = {
      organizationId,
      periodStart,
      periodEnd,
      mallDependencyRatio: '0',
      topMallPlatform: '',
      skuConcentrationRatio: '0',
      customerDependencyRatio: '0',
      profitConcentrationIndex: '0',
      hhi: '0',
    };
    return storage.createDependencyMetrics(emptyMetrics);
  }

  const platformRevenue = await db.execute(sql`
    SELECT platform, 
      COALESCE(SUM(CAST("totalAmount" AS numeric)), 0) as revenue,
      COALESCE(SUM(CAST(COALESCE(profit, '0') AS numeric)), 0) as profit,
      COUNT(*)::integer as order_count
    FROM orders
    WHERE "orderDate" >= ${periodStart} AND "orderDate" <= ${periodEnd}
    AND "storeId" = ANY(${orgStoreIds})
    GROUP BY platform
    ORDER BY revenue DESC
  `);

  const rows = platformRevenue.rows as any[];
  const totalRevenue = rows.reduce((sum: number, r: any) => sum + parseFloat(r.revenue || '0'), 0);
  const totalProfit = rows.reduce((sum: number, r: any) => sum + parseFloat(r.profit || '0'), 0);

  let mallDependencyRatio = 0;
  let topMallPlatform = '';
  let profitConcentrationIndex = 0;
  let topProfitPlatform = '';
  let hhi = 0;

  if (totalRevenue > 0) {
    const topRevenueRow = rows[0];
    mallDependencyRatio = (parseFloat(topRevenueRow?.revenue || '0') / totalRevenue) * 100;
    topMallPlatform = topRevenueRow?.platform || '';

    for (const row of rows) {
      const share = (parseFloat(row.revenue || '0') / totalRevenue) * 100;
      hhi += share * share;
    }
  }

  if (totalProfit > 0) {
    let maxProfit = 0;
    for (const row of rows) {
      const p = parseFloat(row.profit || '0');
      if (p > maxProfit) {
        maxProfit = p;
        topProfitPlatform = row.platform;
      }
    }
    profitConcentrationIndex = (maxProfit / totalProfit) * 100;
  }

  const skuRevenue = await db.execute(sql`
    SELECT oi."productName", COALESCE(SUM(CAST(oi.price AS numeric) * oi.quantity), 0) as revenue
    FROM order_items oi
    JOIN orders o ON oi."orderId" = o.id
    WHERE o."orderDate" >= ${periodStart} AND o."orderDate" <= ${periodEnd}
    AND o."storeId" = ANY(${orgStoreIds})
    GROUP BY oi."productName"
    ORDER BY revenue DESC
    LIMIT 5
  `);

  const allSkuRevenue = await db.execute(sql`
    SELECT COALESCE(SUM(CAST(oi.price AS numeric) * oi.quantity), 0)::numeric as total
    FROM order_items oi
    JOIN orders o ON oi."orderId" = o.id
    WHERE o."orderDate" >= ${periodStart} AND o."orderDate" <= ${periodEnd}
    AND o."storeId" = ANY(${orgStoreIds})
  `);

  const totalSkuRevenue = parseFloat((allSkuRevenue.rows[0] as any)?.total || '0');
  const top5SkuRevenue = (skuRevenue.rows as any[]).reduce((s: number, r: any) => s + parseFloat(r.revenue || '0'), 0);
  const skuConcentrationRatio = totalSkuRevenue > 0 ? (top5SkuRevenue / totalSkuRevenue) * 100 : 0;

  const customerRevenue = await db.execute(sql`
    SELECT "customerName", COALESCE(SUM(CAST("totalAmount" AS numeric)), 0) as revenue
    FROM orders
    WHERE "orderDate" >= ${periodStart} AND "orderDate" <= ${periodEnd}
    AND "storeId" = ANY(${orgStoreIds})
    GROUP BY "customerName"
    ORDER BY revenue DESC
    LIMIT 10
  `);

  const allCustomerRevenue = await db.execute(sql`
    SELECT COALESCE(SUM(CAST("totalAmount" AS numeric)), 0)::numeric as total
    FROM orders
    WHERE "orderDate" >= ${periodStart} AND "orderDate" <= ${periodEnd}
    AND "storeId" = ANY(${orgStoreIds})
  `);

  const totalCustomerRevenue = parseFloat((allCustomerRevenue.rows[0] as any)?.total || '0');
  const top10CustomerRevenue = (customerRevenue.rows as any[]).reduce((s: number, r: any) => s + parseFloat(r.revenue || '0'), 0);
  const customerDependencyRatio = totalCustomerRevenue > 0 ? (top10CustomerRevenue / totalCustomerRevenue) * 100 : 0;

  const metrics: InsertDependencyMetric = {
    organizationId,
    periodStart,
    periodEnd,
    mallDependencyRatio: mallDependencyRatio.toFixed(4),
    topMallPlatform,
    skuConcentrationRatio: skuConcentrationRatio.toFixed(4),
    customerDependencyRatio: customerDependencyRatio.toFixed(4),
    profitConcentrationIndex: profitConcentrationIndex.toFixed(4),
    topProfitPlatform,
    hhi: hhi.toFixed(2),
    details: {
      platformBreakdown: rows.map((r: any) => ({
        platform: r.platform,
        revenue: parseFloat(r.revenue || '0'),
        profit: parseFloat(r.profit || '0'),
        orderCount: r.order_count,
        revenueShare: totalRevenue > 0 ? ((parseFloat(r.revenue || '0') / totalRevenue) * 100).toFixed(2) : '0',
      })),
      topSkus: (skuRevenue.rows as any[]).map((r: any) => ({
        name: r.productName,
        revenue: parseFloat(r.revenue || '0'),
      })),
      topCustomers: (customerRevenue.rows as any[]).map((r: any) => ({
        name: r.customerName,
        revenue: parseFloat(r.revenue || '0'),
      })),
    },
  };

  const saved = await storage.createDependencyMetrics(metrics);

  return {
    ...saved,
    riskLevel: getHHIRiskLevel(hhi),
    mallDependencyRatio,
    skuConcentrationRatio,
    customerDependencyRatio,
    profitConcentrationIndex,
    hhi,
  };
}

function getHHIRiskLevel(hhi: number): string {
  if (hhi < 1500) return 'low';
  if (hhi < 2500) return 'moderate';
  return 'high';
}
