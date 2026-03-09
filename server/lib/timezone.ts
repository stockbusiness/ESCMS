import { db } from "../db";
import { systemSettings } from "@shared/schema";
import { eq } from "drizzle-orm";

const DEFAULT_TIMEZONE = "Asia/Tokyo";
let cachedTimezone: string | null = null;
let cacheExpiry = 0;
const CACHE_TTL_MS = 5 * 60 * 1000;

export async function getSystemTimezone(): Promise<string> {
  const now = Date.now();
  if (cachedTimezone && now < cacheExpiry) {
    return cachedTimezone;
  }

  try {
    const setting = await db.query.systemSettings.findFirst({
      where: eq(systemSettings.key, "system_timezone"),
    });
    cachedTimezone = setting?.value || DEFAULT_TIMEZONE;
  } catch {
    cachedTimezone = DEFAULT_TIMEZONE;
  }
  cacheExpiry = now + CACHE_TTL_MS;
  return cachedTimezone;
}

export function clearTimezoneCache(): void {
  cachedTimezone = null;
  cacheExpiry = 0;
}

export async function toSystemDate(d: Date): Promise<Date> {
  const tz = await getSystemTimezone();
  return new Date(d.toLocaleString("en-US", { timeZone: tz }));
}

export async function getSystemTodayStart(): Promise<Date> {
  const converted = await toSystemDate(new Date());
  converted.setHours(0, 0, 0, 0);
  return converted;
}

function getTimezoneOffsetMs(tz: string): number {
  const now = new Date();
  const utcStr = now.toLocaleString("en-US", { timeZone: "UTC" });
  const tzStr = now.toLocaleString("en-US", { timeZone: tz });
  return new Date(tzStr).getTime() - new Date(utcStr).getTime();
}

export async function getNextScheduledTime(hour: number, minute: number = 0): Promise<Date> {
  const tz = await getSystemTimezone();
  const offsetMs = getTimezoneOffsetMs(tz);
  const nowUTC = Date.now();
  const tzNow = new Date(nowUTC + offsetMs);

  const tzTarget = new Date(Date.UTC(
    tzNow.getUTCFullYear(), tzNow.getUTCMonth(), tzNow.getUTCDate(),
    hour, minute, 0, 0
  ));
  if (tzTarget.getTime() <= tzNow.getTime()) {
    tzTarget.setUTCDate(tzTarget.getUTCDate() + 1);
  }

  return new Date(tzTarget.getTime() - offsetMs);
}

export function isValidTimezone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}
