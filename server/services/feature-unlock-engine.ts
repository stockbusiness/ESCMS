import { storage } from "../storage";
import {
  phase1FeatureKeys,
  phase2FeatureKeys,
  featureKeyLabels,
  phase2UnlockDescriptions,
  phase2NotificationMessages,
  type FeatureKey,
} from "@shared/schema";

interface UnlockCondition {
  type: "activity_count" | "compound";
  activityType?: string;
  threshold?: number;
  conditions?: Array<{
    type: "activity_count" | "store_count" | "days_since_first_sync" | "has_synced_products" | "product_count";
    activityType?: string;
    threshold: number;
  }>;
}

const UNLOCK_CONDITIONS: Record<string, UnlockCondition> = {
  customers: { type: "activity_count", activityType: "order_sync", threshold: 50 },
  analytics: {
    type: "compound",
    conditions: [
      { type: "store_count", threshold: 2 },
      { type: "days_since_first_sync", threshold: 7 },
    ],
  },
  reports: { type: "activity_count", activityType: "dashboard_visit", threshold: 10 },
  sku_mappings: {
    type: "compound",
    conditions: [
      { type: "store_count", threshold: 2 },
      { type: "has_synced_products", threshold: 1 },
    ],
  },
  csv_export: { type: "activity_count", activityType: "analytics_visit", threshold: 3 },
  carrier: { type: "activity_count", activityType: "shipment_created", threshold: 10 },
  email_automation: { type: "activity_count", activityType: "order_sync", threshold: 100 },
  alerts: {
    type: "compound",
    conditions: [
      { type: "days_since_first_sync", threshold: 14 },
      { type: "product_count", threshold: 10 },
    ],
  },
};

const ACTIVITY_FEATURE_MAP: Record<string, string[]> = {
  order_sync: ["customers", "analytics", "email_automation"],
  dashboard_visit: ["reports"],
  analytics_visit: ["csv_export"],
  shipment_created: ["carrier"],
  store_connected: ["analytics", "sku_mappings"],
  product_synced: ["sku_mappings", "alerts"],
  daily_check: ["analytics", "alerts"],
};

export interface FeatureProgress {
  featureKey: string;
  label: string;
  isUnlocked: boolean;
  unlockedBy?: string;
  unlockedAt?: Date;
  condition: string;
  benefit: string;
  progress: Array<{
    label: string;
    current: number;
    required: number;
    met: boolean;
  }>;
}

async function getActivityCount(orgId: string, activityType: string): Promise<number> {
  const activities = await storage.getActivityTracking(orgId);
  const found = activities.find((a) => a.activityType === activityType);
  return found?.count ?? 0;
}

async function getStoreCount(orgId: string): Promise<number> {
  const stores = await storage.getStores(orgId);
  return stores.length;
}

async function getDaysSinceFirstSync(orgId: string): Promise<number> {
  const activities = await storage.getActivityTracking(orgId);
  const syncActivity = activities.find((a) => a.activityType === "order_sync");
  if (!syncActivity?.firstOccurredAt) return 0;
  const diffMs = Date.now() - new Date(syncActivity.firstOccurredAt).getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

async function getProductCount(orgId: string): Promise<number> {
  const result = await storage.getProducts({ organizationId: orgId });
  return result.length;
}

async function hasSyncedProducts(orgId: string): Promise<boolean> {
  const products = await storage.getProducts({ organizationId: orgId });
  return products.length > 0;
}

async function evaluateSubCondition(
  orgId: string,
  sub: { type: string; activityType?: string; threshold: number }
): Promise<{ current: number; required: number; met: boolean; label: string }> {
  let current = 0;
  let label = "";

  switch (sub.type) {
    case "activity_count":
      current = await getActivityCount(orgId, sub.activityType!);
      label = `${sub.activityType} 回数`;
      break;
    case "store_count":
      current = await getStoreCount(orgId);
      label = "接続モール数";
      break;
    case "days_since_first_sync":
      current = await getDaysSinceFirstSync(orgId);
      label = "同期継続日数";
      break;
    case "has_synced_products":
      current = (await hasSyncedProducts(orgId)) ? 1 : 0;
      label = "商品同期";
      break;
    case "product_count":
      current = await getProductCount(orgId);
      label = "商品数 (SKU)";
      break;
  }

  return { current, required: sub.threshold, met: current >= sub.threshold, label };
}

export async function evaluateCondition(
  orgId: string,
  featureKey: string
): Promise<{ met: boolean; progress: Array<{ label: string; current: number; required: number; met: boolean }> }> {
  const condition = UNLOCK_CONDITIONS[featureKey];
  if (!condition) return { met: false, progress: [] };

  if (condition.type === "activity_count") {
    const result = await evaluateSubCondition(orgId, {
      type: "activity_count",
      activityType: condition.activityType,
      threshold: condition.threshold!,
    });
    return { met: result.met, progress: [result] };
  }

  if (condition.type === "compound" && condition.conditions) {
    const results = await Promise.all(
      condition.conditions.map((sub) => evaluateSubCondition(orgId, sub))
    );
    const allMet = results.every((r) => r.met);
    return { met: allMet, progress: results };
  }

  return { met: false, progress: [] };
}

async function unlockFeatureWithNotification(orgId: string, featureKey: string): Promise<void> {
  await storage.unlockFeature(orgId, featureKey, "system");
  const notif = phase2NotificationMessages[featureKey as keyof typeof phase2NotificationMessages];
  await storage.createAppNotification({
    organizationId: orgId,
    type: "feature_unlock",
    title: notif.title,
    message: notif.message,
    metadata: { featureKey },
  });
}

export async function checkAndUnlockByActivity(orgId: string, activityType: string): Promise<string[]> {
  const targetFeatureKeys = ACTIVITY_FEATURE_MAP[activityType];
  if (!targetFeatureKeys || targetFeatureKeys.length === 0) return [];

  const existingUnlocks = await storage.getFeatureUnlocks(orgId);
  const unlockedKeys = new Set(existingUnlocks.map((u) => u.featureKey));
  const newlyUnlocked: string[] = [];

  for (const featureKey of targetFeatureKeys) {
    if (unlockedKeys.has(featureKey)) continue;

    const { met } = await evaluateCondition(orgId, featureKey);
    if (met) {
      await unlockFeatureWithNotification(orgId, featureKey);
      newlyUnlocked.push(featureKey);
    }
  }

  return newlyUnlocked;
}

export async function checkAndUnlockFeatures(orgId: string): Promise<string[]> {
  const existingUnlocks = await storage.getFeatureUnlocks(orgId);
  const unlockedKeys = new Set(existingUnlocks.map((u) => u.featureKey));
  const newlyUnlocked: string[] = [];

  for (const featureKey of phase2FeatureKeys) {
    if (unlockedKeys.has(featureKey)) continue;

    const { met } = await evaluateCondition(orgId, featureKey);
    if (met) {
      await unlockFeatureWithNotification(orgId, featureKey);
      newlyUnlocked.push(featureKey);
    }
  }

  return newlyUnlocked;
}

export async function getFeatureProgress(orgId: string): Promise<FeatureProgress[]> {
  const existingUnlocks = await storage.getFeatureUnlocks(orgId);
  const unlockMap = new Map(existingUnlocks.map((u) => [u.featureKey, u]));

  const result: FeatureProgress[] = [];

  for (const featureKey of phase2FeatureKeys) {
    const unlock = unlockMap.get(featureKey);
    const desc = phase2UnlockDescriptions[featureKey];
    const { progress } = await evaluateCondition(orgId, featureKey);

    result.push({
      featureKey,
      label: featureKeyLabels[featureKey as FeatureKey],
      isUnlocked: !!unlock,
      unlockedBy: unlock?.unlockedBy,
      unlockedAt: unlock?.unlockedAt ?? undefined,
      condition: desc.condition,
      benefit: desc.benefit,
      progress,
    });
  }

  return result;
}

export async function unlockAllPhase1Features(orgId: string): Promise<void> {
  for (const featureKey of phase1FeatureKeys) {
    await storage.unlockFeature(orgId, featureKey, "system");
  }
}

export async function initializeNewOrganizationFeatures(orgId: string): Promise<void> {
  await unlockAllPhase1Features(orgId);
}

export async function runDailyUnlockCheck(): Promise<{ checkedOrgs: number; totalUnlocked: string[] }> {
  const orgs = await storage.getOrganizations();
  const totalUnlocked: string[] = [];

  for (const org of orgs) {
    try {
      const unlocked = await checkAndUnlockByActivity(org.id, "daily_check");
      if (unlocked.length > 0) {
        totalUnlocked.push(...unlocked.map(k => `${org.id}:${k}`));
      }
    } catch (_e) {
    }
  }

  return { checkedOrgs: orgs.length, totalUnlocked };
}

export async function unlockAllFeatures(orgId: string, adminUserId?: number): Promise<void> {
  const allKeys = [...phase1FeatureKeys, ...phase2FeatureKeys];
  for (const featureKey of allKeys) {
    await storage.unlockFeature(orgId, featureKey, adminUserId ? "admin" : "system", adminUserId);
  }
}
