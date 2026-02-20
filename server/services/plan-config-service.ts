import { db } from "../db";
import { planConfigurations, defaultPlanLimits, defaultPlanDisplayInfo, type PlanType, type PlanLimitsType, type PlanDisplayInfoType } from "@shared/schema";
import { eq, sql } from "drizzle-orm";

let planConfigCache: Record<PlanType, { limits: PlanLimitsType; displayInfo: PlanDisplayInfoType }> | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 60 * 1000;

export async function loadPlanConfigs(): Promise<Record<PlanType, { limits: PlanLimitsType; displayInfo: PlanDisplayInfoType }>> {
  const now = Date.now();
  if (planConfigCache && (now - cacheTimestamp) < CACHE_TTL) {
    return planConfigCache;
  }

  try {
    const rows = await db.select().from(planConfigurations);
    const result: Record<string, { limits: PlanLimitsType; displayInfo: PlanDisplayInfoType }> = {};

    for (const pt of ["free", "standard", "pro"] as PlanType[]) {
      const row = rows.find(r => r.planType === pt);
      if (row) {
        result[pt] = {
          limits: { ...defaultPlanLimits[pt], ...(row.limits as PlanLimitsType) },
          displayInfo: { ...defaultPlanDisplayInfo[pt], ...(row.displayInfo as PlanDisplayInfoType) },
        };
      } else {
        result[pt] = {
          limits: defaultPlanLimits[pt],
          displayInfo: defaultPlanDisplayInfo[pt],
        };
      }
    }

    planConfigCache = result as Record<PlanType, { limits: PlanLimitsType; displayInfo: PlanDisplayInfoType }>;
    cacheTimestamp = now;
    return planConfigCache;
  } catch (error) {
    console.error("Failed to load plan configs from DB, using defaults:", error);
    return {
      free: { limits: defaultPlanLimits.free, displayInfo: defaultPlanDisplayInfo.free },
      standard: { limits: defaultPlanLimits.standard, displayInfo: defaultPlanDisplayInfo.standard },
      pro: { limits: defaultPlanLimits.pro, displayInfo: defaultPlanDisplayInfo.pro },
    };
  }
}

export async function getPlanConfig(planType: PlanType): Promise<{ limits: PlanLimitsType; displayInfo: PlanDisplayInfoType }> {
  const configs = await loadPlanConfigs();
  return configs[planType];
}

export async function getPlanLimits(planType: PlanType): Promise<PlanLimitsType> {
  const config = await getPlanConfig(planType);
  return config.limits;
}

export async function getPlanDisplayInfo(planType: PlanType): Promise<PlanDisplayInfoType> {
  const config = await getPlanConfig(planType);
  return config.displayInfo;
}

export async function updatePlanConfig(
  planType: PlanType,
  limits: PlanLimitsType,
  displayInfo: PlanDisplayInfoType
): Promise<void> {
  const existing = await db.select().from(planConfigurations).where(eq(planConfigurations.planType, planType));

  if (existing.length > 0) {
    await db.update(planConfigurations)
      .set({ limits, displayInfo, updatedAt: new Date() })
      .where(eq(planConfigurations.planType, planType));
  } else {
    await db.insert(planConfigurations).values({
      planType,
      limits,
      displayInfo,
    });
  }

  invalidateCache();
}

export async function resetPlanConfig(planType: PlanType): Promise<void> {
  await db.delete(planConfigurations).where(eq(planConfigurations.planType, planType));
  invalidateCache();
}

export function invalidateCache(): void {
  planConfigCache = null;
  cacheTimestamp = 0;
}

export async function seedPlanConfigs(): Promise<void> {
  const rows = await db.select().from(planConfigurations);
  if (rows.length > 0) return;

  for (const pt of ["free", "standard", "pro"] as PlanType[]) {
    await db.insert(planConfigurations).values({
      planType: pt,
      limits: defaultPlanLimits[pt],
      displayInfo: defaultPlanDisplayInfo[pt],
    });
  }
  console.log("Plan configurations seeded to database");
  invalidateCache();
}
