import { storage } from "../storage";
import { syncStoreOrders } from "./sync-service";
import { db } from "../db";
import { orders, stores, osProfitSummaries } from "@shared/schema";
import { eq, and, gte, lte, count, sql, inArray } from "drizzle-orm";

let syncIntervalId: NodeJS.Timeout | null = null;
let dailyBatchTimeoutId: NodeJS.Timeout | null = null;

const SYNC_INTERVAL_MS = 15 * 60 * 1000; // 15 minutes

export function startScheduler(): void {
  if (syncIntervalId) {
    console.log("Scheduler already running");
    return;
  }

  console.log(`Starting auto-sync scheduler (interval: ${SYNC_INTERVAL_MS / 1000 / 60} minutes)`);

  // Run initial sync after a short delay
  setTimeout(() => {
    runScheduledSync().catch(console.error);
  }, 30000); // Wait 30 seconds after startup

  // Set up recurring sync
  syncIntervalId = setInterval(() => {
    runScheduledSync().catch(console.error);
  }, SYNC_INTERVAL_MS);

  scheduleDailyBatch();
}

export function stopScheduler(): void {
  if (syncIntervalId) {
    clearInterval(syncIntervalId);
    syncIntervalId = null;
  }
  if (dailyBatchTimeoutId) {
    clearTimeout(dailyBatchTimeoutId);
    dailyBatchTimeoutId = null;
  }
  console.log("Schedulers stopped");
}

async function runScheduledSync(): Promise<void> {
  console.log("Running scheduled sync for all stores...");

  try {
    const stores = await storage.getStores();
    const activeStores = stores.filter(store => store.isActive && store.connection);

    if (activeStores.length === 0) {
      console.log("No active stores with connections found, skipping sync");
      return;
    }

    for (const store of activeStores) {
      try {
        console.log(`Syncing store: ${store.name} (${store.platform})`);
        const startTime = Date.now();
        
        const result = await syncStoreOrders(store);
        
        const duration = Date.now() - startTime;

        // Update only the last sync time (preserves encrypted credentials)
        await storage.updateConnectionLastSyncAt(store.id);

        // Log the sync
        await storage.createSyncLog({
          storeId: store.id,
          action: "scheduled_sync",
          status: result.success ? "success" : "partial",
          message: result.success
            ? `${result.newOrdersCount}件の新規注文を取得しました（全${result.ordersCount}件）`
            : `同期に一部失敗しました: ${result.errors.length}件のエラー`,
          details: {
            ordersCount: result.ordersCount,
            newOrdersCount: result.newOrdersCount,
            errors: result.errors,
            triggered: "scheduler",
          },
          duration,
        });

        console.log(`Store ${store.name} synced: ${result.newOrdersCount} new orders`);
      } catch (error: any) {
        const errMsg = error?.message || String(error);
        console.warn(`Sync failed for store "${store.name}" (${store.platform}): ${errMsg}`);
        
        await storage.createSyncLog({
          storeId: store.id,
          action: "scheduled_sync",
          status: "error",
          message: "スケジュール同期に失敗しました",
          details: { error: String(error), triggered: "scheduler" },
          duration: null,
        });
      }
    }

    console.log("Scheduled sync completed");
  } catch (error) {
    console.error("Scheduled sync failed:", error);
  }
}

// Manual trigger for testing
export async function triggerManualSync(): Promise<void> {
  await runScheduledSync();
}

function getNextJST3AM(): Date {
  const nowUTC = Date.now();
  const jstOffset = 9 * 60 * 60 * 1000;
  const jstNow = new Date(nowUTC + jstOffset);

  const jstTarget = new Date(Date.UTC(jstNow.getUTCFullYear(), jstNow.getUTCMonth(), jstNow.getUTCDate(), 3, 0, 0, 0));
  if (jstTarget.getTime() <= jstNow.getTime()) {
    jstTarget.setUTCDate(jstTarget.getUTCDate() + 1);
  }

  return new Date(jstTarget.getTime() - jstOffset);
}

function scheduleDailyBatch(): void {
  const now = new Date();
  const nextRun = getNextJST3AM();

  const msUntilNextRun = nextRun.getTime() - now.getTime();
  console.log(`Daily profit batch scheduled at ${nextRun.toISOString()} (JST 03:00, in ${Math.round(msUntilNextRun / 60000)} min)`);

  dailyBatchTimeoutId = setTimeout(async () => {
    try {
      await runDailyProfitAggregation();
    } catch (error) {
      console.error("Daily profit aggregation failed:", error);
    }
    scheduleDailyBatch();
  }, msUntilNextRun);
}

export async function runDailyProfitAggregation(targetDate?: Date): Promise<void> {
  const jstOffset = 9 * 60 * 60 * 1000;
  const jstNow = new Date(Date.now() + jstOffset);
  const date = targetDate || (() => {
    const d = new Date(jstNow);
    d.setUTCDate(d.getUTCDate() - 1);
    return d;
  })();

  const dayStart = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, 0, 0, 0));
  dayStart.setTime(dayStart.getTime() - jstOffset);
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000 - 1);

  console.log(`Running daily profit aggregation for ${dayStart.toISOString().split('T')[0]}...`);

  try {
    const allOrgs = await storage.getOrganizations();

    for (const org of allOrgs) {
      try {
        await aggregateOrgProfitSummary(org.id, dayStart, dayEnd);
      } catch (error: any) {
        console.warn(`Profit aggregation failed for org ${org.id}: ${error?.message || error}`);
      }
    }

    const now = new Date();
    if (now.getDate() === 1) {
      await runMonthlyFinalization();
    }

    console.log("Daily profit aggregation completed");
  } catch (error) {
    console.error("Daily profit aggregation error:", error);
  }
}

async function aggregateOrgProfitSummary(organizationId: string, dayStart: Date, dayEnd: Date): Promise<void> {
  const orgStores = await db.select({ id: stores.id, platform: stores.platform }).from(stores).where(eq(stores.organizationId, organizationId));
  if (orgStores.length === 0) return;
  const storeIds = orgStores.map(s => s.id);

  const platformGroups = await db
    .select({
      platform: orders.platform,
      totalRevenue: sql<string>`COALESCE(SUM(CAST(${orders.totalAmount} AS NUMERIC)), 0)::text`,
      totalProfit: sql<string>`COALESCE(SUM(CAST(${orders.profit} AS NUMERIC)), 0)::text`,
      totalCost: sql<string>`COALESCE(SUM(CAST(${orders.costTotal} AS NUMERIC)), 0)::text`,
      platformFees: sql<string>`COALESCE(SUM(CAST(${orders.platformFee} AS NUMERIC)), 0)::text`,
      shippingCost: sql<string>`COALESCE(SUM(CAST(${orders.shippingCost} AS NUMERIC)), 0)::text`,
      orderCount: count(orders.id),
    })
    .from(orders)
    .where(and(
      inArray(orders.storeId, storeIds),
      gte(orders.orderDate, dayStart),
      lte(orders.orderDate, dayEnd),
    ))
    .groupBy(orders.platform);

  let totalRev = 0, totalProf = 0, totalCst = 0, totalFees = 0, totalShip = 0, totalOrders = 0;

  for (const row of platformGroups) {
    const rev = parseFloat(row.totalRevenue);
    const prof = parseFloat(row.totalProfit);
    const margin = rev > 0 ? ((prof / rev) * 100) : 0;

    await storage.upsertOsProfitSummary({
      organizationId,
      periodType: "daily",
      periodDate: dayStart,
      platform: row.platform,
      totalRevenue: row.totalRevenue,
      totalProfit: row.totalProfit,
      totalCost: row.totalCost,
      platformFees: row.platformFees,
      shippingCost: row.shippingCost,
      orderCount: Number(row.orderCount),
      profitMargin: margin.toFixed(4),
      isFinalized: false,
    });

    totalRev += rev;
    totalProf += prof;
    totalCst += parseFloat(row.totalCost);
    totalFees += parseFloat(row.platformFees);
    totalShip += parseFloat(row.shippingCost);
    totalOrders += Number(row.orderCount);
  }

  const totalMargin = totalRev > 0 ? ((totalProf / totalRev) * 100) : 0;
  await storage.upsertOsProfitSummary({
    organizationId,
    periodType: "daily",
    periodDate: dayStart,
    platform: null,
    totalRevenue: totalRev.toFixed(2),
    totalProfit: totalProf.toFixed(2),
    totalCost: totalCst.toFixed(2),
    platformFees: totalFees.toFixed(2),
    shippingCost: totalShip.toFixed(2),
    orderCount: totalOrders,
    profitMargin: totalMargin.toFixed(4),
    isFinalized: false,
  });
}

async function runMonthlyFinalization(): Promise<void> {
  const now = new Date();
  const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
  const prevMonthStart = new Date(prevMonthEnd.getFullYear(), prevMonthEnd.getMonth(), 1, 0, 0, 0, 0);

  console.log(`Running monthly finalization for ${prevMonthStart.toISOString().split('T')[0]} to ${prevMonthEnd.toISOString().split('T')[0]}`);

  try {
    const allOrgs = await storage.getOrganizations();

    for (const org of allOrgs) {
      try {
        const dailyRecords = await storage.getOsProfitSummaries(
          org.id,
          "daily",
          prevMonthStart.toISOString(),
          prevMonthEnd.toISOString(),
          null,
        );

        if (dailyRecords.length > 0) {
          let rev = 0, prof = 0, cst = 0, fees = 0, ship = 0, cnt = 0;
          for (const r of dailyRecords) {
            rev += parseFloat(r.totalRevenue || "0");
            prof += parseFloat(r.totalProfit || "0");
            cst += parseFloat(r.totalCost || "0");
            fees += parseFloat(r.platformFees || "0");
            ship += parseFloat(r.shippingCost || "0");
            cnt += r.orderCount || 0;
          }

          const margin = rev > 0 ? ((prof / rev) * 100) : 0;
          await storage.upsertOsProfitSummary({
            organizationId: org.id,
            periodType: "monthly",
            periodDate: prevMonthStart,
            platform: null,
            totalRevenue: rev.toFixed(2),
            totalProfit: prof.toFixed(2),
            totalCost: cst.toFixed(2),
            platformFees: fees.toFixed(2),
            shippingCost: ship.toFixed(2),
            orderCount: cnt,
            profitMargin: margin.toFixed(4),
            isFinalized: true,
          });
        }

        await storage.finalizeOsProfitSummaries(org.id, "daily", prevMonthStart, prevMonthEnd);
      } catch (error: any) {
        console.warn(`Monthly finalization failed for org ${org.id}: ${error?.message || error}`);
      }
    }

    console.log("Monthly finalization completed");
  } catch (error) {
    console.error("Monthly finalization error:", error);
  }
}

export async function triggerProfitAggregation(targetDate?: Date): Promise<void> {
  await runDailyProfitAggregation(targetDate);
}
