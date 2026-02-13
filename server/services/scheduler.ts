import { storage } from "../storage";
import { syncStoreOrders } from "./sync-service";

let syncIntervalId: NodeJS.Timeout | null = null;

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
}

export function stopScheduler(): void {
  if (syncIntervalId) {
    clearInterval(syncIntervalId);
    syncIntervalId = null;
    console.log("Auto-sync scheduler stopped");
  }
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
