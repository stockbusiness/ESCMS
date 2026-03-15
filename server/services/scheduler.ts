import { storage } from "../storage";
import { syncStoreOrders } from "./sync-service";
import { saasLogger } from "../os/logger";
import { scheduleDailyBatch, stopDailyBatch } from "../os/jobs/profit-aggregation";
import { scheduleUpsellBatch, stopUpsellBatch } from "../os/jobs/upsell-scoring";
import { seedGlobalTriggers, checkGlobalTriggers } from "./global-trigger-engine";
import { runDailyUnlockCheck } from "./feature-unlock-engine";
import { runLowStockAlertCheck } from "./alert-notification-service";

const syncLog = saasLogger("scheduler-sync");

let syncIntervalId: NodeJS.Timeout | null = null;
let globalTriggerIntervalId: NodeJS.Timeout | null = null;
let dailyUnlockIntervalId: NodeJS.Timeout | null = null;
let stockAlertIntervalId: NodeJS.Timeout | null = null;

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
