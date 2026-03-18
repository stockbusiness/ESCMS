import { db } from "../db";
import { eq } from "drizzle-orm";
import { commitrevConfigs } from "@shared/schema";
import * as commitrevService from "../services/commitrev-service";

export async function sendCommitRevEvent(
  eventType: string,
  idempotencyKey: string,
  payload: Record<string, any>,
  options: { checkEnabledEvents?: boolean } = {},
): Promise<void> {
  try {
    const activeConfig = await db.query.commitrevConfigs.findFirst({
      where: eq(commitrevConfigs.isActive, true),
    });
    if (!activeConfig) return;

    if (options.checkEnabledEvents) {
      const enabledEvents = (activeConfig.enabledEvents as string[] | null) || [];
      if (!enabledEvents.includes(eventType)) return;
    }

    await commitrevService.sendEvent(activeConfig.organizationId, {
      event_type: eventType,
      idempotency_key: idempotencyKey,
      event_time: new Date().toISOString(),
      product_code: "escms",
      payload,
    });
  } catch (err) {
    console.error(`CommitRev ${eventType} event failed:`, err);
  }
}
