import { getOsRepositories } from "../repositories";
import { osLogger } from "../logger";

const log = osLogger("profit-aggregation");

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

let dailyBatchTimeoutId: NodeJS.Timeout | null = null;

export function scheduleDailyBatch(): void {
  const now = new Date();
  const nextRun = getNextJST3AM();

  const msUntilNextRun = nextRun.getTime() - now.getTime();
  log.info(`Daily profit batch scheduled at ${nextRun.toISOString()} (JST 03:00, in ${Math.round(msUntilNextRun / 60000)} min)`);

  dailyBatchTimeoutId = setTimeout(async () => {
    try {
      await runDailyProfitAggregation();
    } catch (error) {
      log.error(`Daily profit aggregation failed: ${error}`);
    }
    scheduleDailyBatch();
  }, msUntilNextRun);
}

export function stopDailyBatch(): void {
  if (dailyBatchTimeoutId) {
    clearTimeout(dailyBatchTimeoutId);
    dailyBatchTimeoutId = null;
  }
}

export async function runDailyProfitAggregation(targetDate?: Date): Promise<void> {
  const repos = getOsRepositories();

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

  log.info(`Running daily profit aggregation for ${dayStart.toISOString().split('T')[0]}...`);

  try {
    const allOrgs = await repos.organization.getOrganizations();

    for (const org of allOrgs) {
      try {
        await aggregateOrgProfitSummary(org.id, dayStart, dayEnd);
      } catch (error: any) {
        log.warn(`Profit aggregation failed`, org.id, { error: error?.message || String(error) });
      }
    }

    const now = new Date();
    if (now.getDate() === 1) {
      await runMonthlyFinalization();
      await runMonthlyReportGeneration();
    }

    log.info("Daily profit aggregation completed");
  } catch (error) {
    log.error(`Daily profit aggregation error: ${error}`);
  }
}

async function aggregateOrgProfitSummary(organizationId: string, dayStart: Date, dayEnd: Date): Promise<void> {
  const repos = getOsRepositories();

  const orgStores = await repos.analyticsQuery.getStorePlatforms(organizationId);
  if (orgStores.length === 0) return;
  const storeIds = orgStores.map(s => s.id);

  const platformGroups = await repos.analyticsQuery.getPlatformOrderAggregation(storeIds, dayStart, dayEnd);

  let totalRev = 0, totalProf = 0, totalCst = 0, totalFees = 0, totalShip = 0, totalOrders = 0;

  for (const row of platformGroups) {
    const rev = parseFloat(row.revenue);
    const prof = parseFloat(row.profit);
    const margin = rev > 0 ? ((prof / rev) * 100) : 0;

    await repos.profit.upsertOsProfitSummary({
      organizationId,
      periodType: "daily",
      periodDate: dayStart,
      platform: row.platform,
      totalRevenue: row.revenue,
      totalProfit: row.profit,
      totalCost: row.cost,
      platformFees: row.fees,
      shippingCost: row.shipping,
      orderCount: Number(row.orderCount),
      profitMargin: margin.toFixed(4),
      isFinalized: false,
    });

    totalRev += rev;
    totalProf += prof;
    totalCst += parseFloat(row.cost);
    totalFees += parseFloat(row.fees);
    totalShip += parseFloat(row.shipping);
    totalOrders += Number(row.orderCount);
  }

  const totalMargin = totalRev > 0 ? ((totalProf / totalRev) * 100) : 0;
  await repos.profit.upsertOsProfitSummary({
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
  const repos = getOsRepositories();

  const now = new Date();
  const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
  const prevMonthStart = new Date(prevMonthEnd.getFullYear(), prevMonthEnd.getMonth(), 1, 0, 0, 0, 0);

  log.info(`Running monthly finalization for ${prevMonthStart.toISOString().split('T')[0]} to ${prevMonthEnd.toISOString().split('T')[0]}`);

  try {
    const allOrgs = await repos.organization.getOrganizations();

    for (const org of allOrgs) {
      try {
        const dailyRecords = await repos.profit.getOsProfitSummaries(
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
          await repos.profit.upsertOsProfitSummary({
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

        await repos.profit.finalizeOsProfitSummaries(org.id, "daily", prevMonthStart, prevMonthEnd);
      } catch (error: any) {
        log.warn(`Monthly finalization failed`, org.id, { error: error?.message || String(error) });
      }
    }

    log.info("Monthly finalization completed");
  } catch (error) {
    log.error(`Monthly finalization error: ${error}`);
  }
}

async function runMonthlyReportGeneration(): Promise<void> {
  const repos = getOsRepositories();

  const now = new Date();
  const prevMonth = now.getMonth() === 0 ? 12 : now.getMonth();
  const prevYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();

  log.info(`Running monthly report generation for ${prevYear}-${prevMonth}`);

  try {
    const { generateMonthlyReport } = await import("./report-generation");
    const allOrgs = await repos.organization.getOrganizations();

    for (const org of allOrgs) {
      try {
        await generateMonthlyReport(org.id, prevYear, prevMonth, repos.report);
      } catch (error: any) {
        log.warn(`Monthly report generation failed`, org.id, { error: error?.message || String(error) });
      }
    }

    log.info("Monthly report generation completed");
  } catch (error) {
    log.error(`Monthly report generation error: ${error}`);
  }
}

export async function triggerProfitAggregation(targetDate?: Date): Promise<void> {
  await runDailyProfitAggregation(targetDate);
}
