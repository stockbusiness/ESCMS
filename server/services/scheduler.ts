import { storage } from "../storage";
import { syncStoreOrders } from "./sync-service";
import { saasLogger } from "../os/logger";
import { scheduleDailyBatch, stopDailyBatch } from "../os/jobs/profit-aggregation";
import { scheduleUpsellBatch, stopUpsellBatch } from "../os/jobs/upsell-scoring";
import { seedGlobalTriggers, checkGlobalTriggers } from "./global-trigger-engine";
import { runDailyUnlockCheck } from "./feature-unlock-engine";
import { runLowStockAlertCheck } from "./alert-notification-service";
import { runNightlyAioBatch } from "./aio-batch-service";
import { EmailService } from "./email-service";
import { db } from "../db";
import { orders, stores } from "@shared/schema";
import { eq, and, gte, sql } from "drizzle-orm";

const syncLog = saasLogger("scheduler-sync");

let syncIntervalId: NodeJS.Timeout | null = null;
let globalTriggerIntervalId: NodeJS.Timeout | null = null;
let dailyUnlockIntervalId: NodeJS.Timeout | null = null;
let stockAlertIntervalId: NodeJS.Timeout | null = null;
let weeklyEmailTimeoutId: NodeJS.Timeout | null = null;
let weeklyEmailIntervalId: NodeJS.Timeout | null = null;
let aioBatchTimeoutId: NodeJS.Timeout | null = null;
let aioBatchIntervalId: NodeJS.Timeout | null = null;

const SYNC_INTERVAL_MS = 15 * 60 * 1000;
const GLOBAL_TRIGGER_CHECK_MS = 60 * 60 * 1000;
const DAILY_UNLOCK_CHECK_MS = 24 * 60 * 60 * 1000;
const STOCK_ALERT_INTERVAL_MS = 24 * 60 * 60 * 1000;

export function startScheduler(): void {
  if (syncIntervalId) {
    syncLog.info("Scheduler already running");
    return;
  }

  syncLog.info(`Starting auto-sync scheduler (interval: ${SYNC_INTERVAL_MS / 1000 / 60} minutes)`);

  setTimeout(() => {
    runScheduledSync().catch(console.error);
  }, 30000);

  syncIntervalId = setInterval(() => {
    runScheduledSync().catch(console.error);
  }, SYNC_INTERVAL_MS);

  scheduleDailyBatch().catch(e => syncLog.error(`Schedule daily batch failed: ${e}`));
  scheduleUpsellBatch().catch(e => syncLog.error(`Schedule upsell batch failed: ${e}`));

  seedGlobalTriggers().then(() => {
    syncLog.info("Global triggers seeded");
  }).catch(e => {
    syncLog.error(`Global triggers seed failed: ${e}`);
  });

  setTimeout(() => {
    checkGlobalTriggers("system").catch(e => {
      syncLog.error(`Global trigger check failed: ${e}`);
    });
  }, 60000);

  globalTriggerIntervalId = setInterval(() => {
    checkGlobalTriggers("system").catch(e => {
      syncLog.error(`Global trigger check failed: ${e}`);
    });
  }, GLOBAL_TRIGGER_CHECK_MS);

  setTimeout(() => {
    runDailyUnlockCheck().then(r => {
      syncLog.info(`Daily unlock check: ${r.checkedOrgs} orgs checked, ${r.totalUnlocked.length} unlocked`);
    }).catch(e => {
      syncLog.error(`Daily unlock check failed: ${e}`);
    });
  }, 90000);

  dailyUnlockIntervalId = setInterval(() => {
    runDailyUnlockCheck().then(r => {
      syncLog.info(`Daily unlock check: ${r.checkedOrgs} orgs checked, ${r.totalUnlocked.length} unlocked`);
    }).catch(e => {
      syncLog.error(`Daily unlock check failed: ${e}`);
    });
  }, DAILY_UNLOCK_CHECK_MS);

  const msUntil8AmJST = getMsUntilHourJST(8);
  setTimeout(() => {
    runLowStockAlertCheck().then(r => {
      syncLog.info(`Low stock alert: ${r.checked} orgs checked, ${r.alerted} alerts sent`);
    }).catch(e => syncLog.error(`Low stock alert failed: ${e}`));
    stockAlertIntervalId = setInterval(() => {
      runLowStockAlertCheck().then(r => {
        syncLog.info(`Low stock alert: ${r.checked} orgs checked, ${r.alerted} alerts sent`);
      }).catch(e => syncLog.error(`Low stock alert failed: ${e}`));
    }, STOCK_ALERT_INTERVAL_MS);
  }, msUntil8AmJST);
  syncLog.info(`Low stock alert scheduled at 08:00 JST (in ${Math.round(msUntil8AmJST / 60000)} min)`);

  const msUntilMonday9AmJST = getMsUntilWeekdayHourJST(1, 9);
  weeklyEmailTimeoutId = setTimeout(() => {
    runWeeklyAiSummary().catch(e => syncLog.error(`Weekly AI summary failed: ${e}`));
    weeklyEmailIntervalId = setInterval(() => {
      runWeeklyAiSummary().catch(e => syncLog.error(`Weekly AI summary failed: ${e}`));
    }, 7 * 24 * 60 * 60 * 1000);
  }, msUntilMonday9AmJST);
  syncLog.info(`Weekly AI summary scheduled for Monday 09:00 JST (in ${Math.round(msUntilMonday9AmJST / 60000)} min)`);

  const msUntil2AmJST = getMsUntilHourJST(2);
  aioBatchTimeoutId = setTimeout(() => {
    runNightlyAioBatch().catch(e => syncLog.error(`Nightly AIO batch failed: ${e}`));
    aioBatchIntervalId = setInterval(() => {
      runNightlyAioBatch().catch(e => syncLog.error(`Nightly AIO batch failed: ${e}`));
    }, 24 * 60 * 60 * 1000);
  }, msUntil2AmJST);
  syncLog.info(`Nightly AIO batch scheduled at 02:00 JST (in ${Math.round(msUntil2AmJST / 60000)} min)`);
}

export function stopScheduler(): void {
  if (syncIntervalId) {
    clearInterval(syncIntervalId);
    syncIntervalId = null;
  }
  if (globalTriggerIntervalId) {
    clearInterval(globalTriggerIntervalId);
    globalTriggerIntervalId = null;
  }
  if (dailyUnlockIntervalId) {
    clearInterval(dailyUnlockIntervalId);
    dailyUnlockIntervalId = null;
  }
  if (stockAlertIntervalId) {
    clearInterval(stockAlertIntervalId);
    stockAlertIntervalId = null;
  }
  if (weeklyEmailTimeoutId) {
    clearTimeout(weeklyEmailTimeoutId);
    weeklyEmailTimeoutId = null;
  }
  if (weeklyEmailIntervalId) {
    clearInterval(weeklyEmailIntervalId);
    weeklyEmailIntervalId = null;
  }
  if (aioBatchTimeoutId) {
    clearTimeout(aioBatchTimeoutId);
    aioBatchTimeoutId = null;
  }
  if (aioBatchIntervalId) {
    clearInterval(aioBatchIntervalId);
    aioBatchIntervalId = null;
  }
  stopDailyBatch();
  stopUpsellBatch();
  syncLog.info("Schedulers stopped");
}

function getMsUntilHourJST(targetHour: number): number {
  const now = new Date();
  const jstOffset = 9 * 60 * 60 * 1000;
  const jstNow = new Date(now.getTime() + jstOffset);
  const nextTarget = new Date(jstNow);
  nextTarget.setUTCHours(targetHour, 0, 0, 0);
  if (nextTarget <= jstNow) {
    nextTarget.setUTCDate(nextTarget.getUTCDate() + 1);
  }
  return nextTarget.getTime() - jstNow.getTime();
}

async function runScheduledSync(): Promise<void> {
  syncLog.info("Running scheduled sync for all stores...");

  try {
    const stores = await storage.getStores();
    const activeStores = stores.filter(store => store.isActive && store.connection);

    if (activeStores.length === 0) {
      syncLog.info("No active stores with connections found, skipping sync");
      return;
    }

    for (const store of activeStores) {
      try {
        syncLog.info(`Syncing store: ${store.name} (${store.platform})`);
        const startTime = Date.now();
        
        const result = await syncStoreOrders(store);
        
        const duration = Date.now() - startTime;

        await storage.updateConnectionLastSyncAt(store.id);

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

        syncLog.info(`Store ${store.name} synced: ${result.newOrdersCount} new orders`);

        if (result.newOrdersCount > 0 && store.organizationId) {
          try {
            const { storage: st } = await import("../storage");
            await st.trackActivity(store.organizationId, "order_sync", result.newOrdersCount);
            const { checkAndUnlockByActivity } = await import("./feature-unlock-engine");
            await checkAndUnlockByActivity(store.organizationId, "order_sync");
          } catch (_e) { /* non-critical */ }
        }
      } catch (error: any) {
        const errMsg = error?.message || String(error);
        syncLog.warn(`Sync failed for store "${store.name}" (${store.platform}): ${errMsg}`);
        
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

    syncLog.info("Scheduled sync completed");
  } catch (error) {
    syncLog.error(`Scheduled sync failed: ${error}`);
  }
}

export async function triggerManualSync(): Promise<void> {
  await runScheduledSync();
}

function getMsUntilWeekdayHourJST(targetWeekday: number, targetHour: number): number {
  const now = new Date();
  const jstOffset = 9 * 60 * 60 * 1000;
  const jstNow = new Date(now.getTime() + jstOffset);
  const currentDay = jstNow.getUTCDay();
  const daysUntilTarget = (targetWeekday - currentDay + 7) % 7 || 7;
  const nextTarget = new Date(jstNow);
  nextTarget.setUTCDate(nextTarget.getUTCDate() + daysUntilTarget);
  nextTarget.setUTCHours(targetHour, 0, 0, 0);
  return nextTarget.getTime() - jstNow.getTime();
}

async function runWeeklyAiSummary(): Promise<void> {
  syncLog.info("Running weekly AI summary email for Pro orgs...");
  try {
    const orgs = await storage.getOrganizations();
    const proOrgs = orgs.filter(o => o.planType === "pro");

    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    for (const org of proOrgs) {
      try {
        const members = await storage.getOrganizationMembers(org.id);
        const adminMembers = members.filter(m => m.role === "org_admin" && m.user?.email);
        if (adminMembers.length === 0) continue;

        const weekOrders = await db.select({
          count: sql<number>`count(*)`,
          total: sql<number>`coalesce(sum(cast(${orders.totalAmount} as numeric)), 0)`,
        }).from(orders)
          .innerJoin(stores, eq(orders.storeId, stores.id))
          .where(and(eq(stores.organizationId, org.id), gte(orders.orderDate, oneWeekAgo)));

        const orderCount = Number(weekOrders[0]?.count ?? 0);
        const totalRevenue = Number(weekOrders[0]?.total ?? 0);

        const weekLabel = `${oneWeekAgo.toLocaleDateString("ja-JP")} 〜 ${new Date().toLocaleDateString("ja-JP")}`;

        let aiComment = "";
        const openaiKey = process.env.OPENAI_API_KEY;
        if (openaiKey) {
          try {
            const { default: OpenAI } = await import("openai");
            const openai = new OpenAI({ apiKey: openaiKey });
            const completion = await openai.chat.completions.create({
              model: "gpt-4o",
              messages: [{
                role: "user",
                content: `EC事業の週次レポートを2〜3文で簡潔にまとめてください。受注数: ${orderCount}件、売上合計: ¥${totalRevenue.toLocaleString()}。日本語で。`,
              }],
              max_tokens: 200,
            });
            aiComment = completion.choices[0]?.message?.content ?? "";
          } catch (_e) { /* OpenAI失敗時はスキップ */ }
        }

        const bodyHtml = `
          <h2 style="color:#1e40af;">📊 週次レポート - ${org.name}</h2>
          <p style="color:#6b7280;">${weekLabel}</p>
          <table style="border-collapse:collapse;width:100%;max-width:400px;">
            <tr>
              <td style="padding:8px;border:1px solid #e5e7eb;background:#f9fafb;">受注件数</td>
              <td style="padding:8px;border:1px solid #e5e7eb;font-weight:bold;">${orderCount}件</td>
            </tr>
            <tr>
              <td style="padding:8px;border:1px solid #e5e7eb;background:#f9fafb;">売上合計</td>
              <td style="padding:8px;border:1px solid #e5e7eb;font-weight:bold;">¥${totalRevenue.toLocaleString()}</td>
            </tr>
          </table>
          ${aiComment ? `<p style="margin-top:16px;padding:12px;background:#eff6ff;border-left:4px solid #3b82f6;border-radius:4px;">🤖 AIコメント: ${aiComment}</p>` : ""}
          <p style="margin-top:24px;color:#9ca3af;font-size:12px;">このメールはESCMSから自動送信されています。</p>
        `;

        for (const member of adminMembers) {
          if (!member.user?.email) continue;
          try {
            await EmailService.sendEmail(org.id, member.user.email, `【ESCMS】週次レポート (${weekLabel})`, bodyHtml);
          } catch (_e) { /* メール送信失敗は継続 */ }
        }

        syncLog.info(`Weekly summary sent for org: ${org.name}`);
      } catch (e) {
        syncLog.warn(`Weekly summary failed for org ${org.id}: ${e}`);
      }
    }

    syncLog.info(`Weekly AI summary completed: ${proOrgs.length} Pro orgs processed`);
  } catch (error) {
    syncLog.error(`Weekly AI summary error: ${error}`);
  }
}

export async function triggerWeeklyAiSummary(): Promise<void> {
  await runWeeklyAiSummary();
}
