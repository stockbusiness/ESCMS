import { storage } from "../storage";
import {
  globalTriggerDefinitions,
  globalTriggerNotifications,
} from "@shared/schema";

let activeOrgCountCache: { count: number; cachedAt: number } | null = null;
const CACHE_TTL_MS = 60 * 60 * 1000;
const ANNOUNCEMENT_INTERVAL_MS = 72 * 60 * 60 * 1000;

export async function seedGlobalTriggers(): Promise<void> {
  for (const def of globalTriggerDefinitions) {
    await storage.upsertGlobalTrigger({
      triggerKey: def.triggerKey,
      threshold: def.threshold,
      featureKeys: [...def.featureKeys],
    });
  }
}

export async function getActiveOrgCount(): Promise<number> {
  const now = Date.now();
  if (activeOrgCountCache && now - activeOrgCountCache.cachedAt < CACHE_TTL_MS) {
    return activeOrgCountCache.count;
  }
  const count = await storage.getActiveOrganizationCount();
  activeOrgCountCache = { count, cachedAt: now };
  return count;
}

export function invalidateOrgCountCache(): void {
  activeOrgCountCache = null;
}

export async function checkGlobalTriggers(triggeredBy: string = "system"): Promise<{
  triggered: string[];
  activeOrgCount: number;
}> {
  if (triggeredBy === "admin") {
    invalidateOrgCountCache();
  }
  const activeOrgCount = await getActiveOrgCount();
  const unreached = await storage.getUnreachedGlobalTriggers();
  const triggered: string[] = [];

  for (const trigger of unreached) {
    if (activeOrgCount >= trigger.threshold) {
      await storage.markGlobalTriggerReached(trigger.triggerKey, triggeredBy);

      const allOrgIds = await storage.getAllOrganizationIds();
      for (const orgId of allOrgIds) {
        for (const fk of trigger.featureKeys) {
          await storage.createPhase3Unlock(orgId, fk, trigger.triggerKey, "batch");
        }
      }

      const notification = globalTriggerNotifications[trigger.triggerKey];
      if (notification) {
        const canAnnounce = await canSendAnnouncement();
        if (canAnnounce) {
          for (const orgId of allOrgIds) {
            await storage.createAppNotification({
              organizationId: orgId,
              type: "global_feature_unlock",
              title: notification.title,
              message: notification.message,
              metadata: { triggerKey: trigger.triggerKey, threshold: trigger.threshold },
            });
          }
          await storage.updateAnnouncementSent(trigger.triggerKey);
        }
      }

      triggered.push(trigger.triggerKey);
    }
  }

  return { triggered, activeOrgCount };
}

async function canSendAnnouncement(): Promise<boolean> {
  const allTriggers = await storage.getGlobalTriggers();
  const lastAnnouncement = allTriggers
    .filter(t => t.announcementSentAt)
    .sort((a, b) => (b.announcementSentAt!.getTime() - a.announcementSentAt!.getTime()))[0];

  if (!lastAnnouncement?.announcementSentAt) return true;
  return Date.now() - lastAnnouncement.announcementSentAt.getTime() >= ANNOUNCEMENT_INTERVAL_MS;
}

export async function getCurrentTriggerInfo(): Promise<{
  activeOrgCount: number;
  nextTrigger: {
    triggerKey: string;
    threshold: number;
    featureKeys: string[];
    remaining: number;
  } | null;
  recentlyTriggered: {
    triggerKey: string;
    featureKeys: string[];
    triggeredAt: Date;
  } | null;
  allTriggers: Array<{
    triggerKey: string;
    threshold: number;
    featureKeys: string[];
    triggeredAt: Date | null;
  }>;
}> {
  const activeOrgCount = await getActiveOrgCount();
  const allTriggers = await storage.getGlobalTriggers();

  const unreached = allTriggers.filter(t => !t.triggeredAt);
  const nextTrigger = unreached.length > 0 ? {
    triggerKey: unreached[0].triggerKey,
    threshold: unreached[0].threshold,
    featureKeys: unreached[0].featureKeys,
    remaining: Math.max(0, unreached[0].threshold - activeOrgCount),
  } : null;

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const reached = allTriggers
    .filter(t => t.triggeredAt && t.triggeredAt >= sevenDaysAgo)
    .sort((a, b) => b.triggeredAt!.getTime() - a.triggeredAt!.getTime());
  const recentlyTriggered = reached.length > 0 ? {
    triggerKey: reached[0].triggerKey,
    featureKeys: reached[0].featureKeys,
    triggeredAt: reached[0].triggeredAt!,
  } : null;

  return {
    activeOrgCount,
    nextTrigger,
    recentlyTriggered,
    allTriggers: allTriggers.map(t => ({
      triggerKey: t.triggerKey,
      threshold: t.threshold,
      featureKeys: t.featureKeys,
      triggeredAt: t.triggeredAt,
    })),
  };
}
