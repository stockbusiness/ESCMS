import { storage } from "../storage";
import { type InsertWebhookDelivery } from "@shared/schema";
import crypto from "crypto";

function createHmacSignature(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

export async function dispatchWebhook(organizationId: string, event: string, data: any): Promise<number> {
  const subscriptions = await storage.getActiveWebhooksByEvent(event, organizationId);
  let dispatched = 0;

  for (const sub of subscriptions) {
    const payload = JSON.stringify({
      event,
      timestamp: new Date().toISOString(),
      data,
    });

    const signature = createHmacSignature(payload, sub.secret);

    const delivery: InsertWebhookDelivery = {
      subscriptionId: sub.id,
      event,
      payload: { event, timestamp: new Date().toISOString(), data },
      status: 'pending',
    };

    const created = await storage.createWebhookDelivery(delivery);

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(sub.targetUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Signature': signature,
          'X-Webhook-Event': event,
          'X-Webhook-Delivery-Id': created.id,
        },
        body: payload,
        signal: controller.signal,
      });

      clearTimeout(timeout);

      const responseBody = await response.text().catch(() => '');

      await storage.updateWebhookDelivery(created.id, {
        statusCode: response.status,
        responseBody: responseBody.substring(0, 1000),
        status: response.ok ? 'success' : 'failed',
      });

      if (response.ok) {
        dispatched++;
      } else {
        await handleDeliveryFailure(sub.id, created.id);
      }
    } catch (error: any) {
      await storage.updateWebhookDelivery(created.id, {
        statusCode: 0,
        responseBody: error.message?.substring(0, 500) || 'Connection failed',
        status: 'failed',
      });
      await handleDeliveryFailure(sub.id, created.id);
    }
  }

  return dispatched;
}

async function handleDeliveryFailure(subscriptionId: string, deliveryId: string): Promise<void> {
  const sub = await storage.getWebhookSubscription(subscriptionId);
  if (!sub) return;

  const newFailureCount = (sub.failureCount || 0) + 1;

  if (newFailureCount >= 10) {
    await storage.updateWebhookSubscription(subscriptionId, { isActive: false } as any);
  }
}

export function verifyWebhookSignature(payload: string, signature: string, secret: string): boolean {
  const expected = createHmacSignature(payload, secret);
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}
