import Stripe from "stripe";
import { storage } from "../storage";
import { decryptToken, encryptToken } from "../encryption";

let stripeInstance: Stripe | null = null;

export async function getStripeClient(): Promise<Stripe | null> {
  const setting = await storage.getSystemSetting("stripe_secret_key");
  if (!setting?.value) return null;
  
  const secretKey = setting.isEncrypted ? (decryptToken(setting.value) || setting.value) : setting.value;
  if (!secretKey) return null;

  if (!stripeInstance || (stripeInstance as any)._api?.key !== secretKey) {
    stripeInstance = new Stripe(secretKey, { apiVersion: "2025-01-27.acacia" as any });
  }
  return stripeInstance;
}

export async function getStripePublishableKey(): Promise<string | null> {
  const setting = await storage.getSystemSetting("stripe_publishable_key");
  if (!setting?.value) return null;
  return setting.isEncrypted ? (decryptToken(setting.value) || setting.value) : setting.value;
}

export async function getStripeWebhookSecret(): Promise<string | null> {
  const setting = await storage.getSystemSetting("stripe_webhook_secret");
  if (!setting?.value) return null;
  return setting.isEncrypted ? (decryptToken(setting.value) || setting.value) : setting.value;
}

export async function createCheckoutSession(
  organizationId: string,
  pluginId: string,
  pluginName: string,
  monthlyPrice: number,
  successUrl: string,
  cancelUrl: string,
): Promise<{ sessionId: string; url: string } | null> {
  const stripe = await getStripeClient();
  if (!stripe) return null;

  const org = await storage.getOrganization(organizationId);
  if (!org) return null;

  const existingSub = await storage.getSubscription(organizationId, pluginId);
  let stripeCustomerId = existingSub?.stripeCustomerId;

  if (!stripeCustomerId) {
    const orgSubs = await storage.getOrganizationSubscriptions(organizationId);
    const subWithCustomer = orgSubs.find(s => s.stripeCustomerId);
    stripeCustomerId = subWithCustomer?.stripeCustomerId || undefined;
  }

  if (!stripeCustomerId) {
    const customer = await stripe.customers.create({
      name: org.name,
      metadata: { organizationId },
    });
    stripeCustomerId = customer.id;
  }

  const session = await stripe.checkout.sessions.create({
    customer: stripeCustomerId,
    payment_method_types: ["card"],
    mode: "subscription",
    line_items: [{
      price_data: {
        currency: "jpy",
        product_data: {
          name: pluginName,
          description: `ESCMS プラグイン: ${pluginName}`,
        },
        unit_amount: monthlyPrice,
        recurring: { interval: "month" },
      },
      quantity: 1,
    }],
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: {
      organizationId,
      pluginId,
    },
  });

  await storage.createSubscription({
    organizationId,
    pluginId,
    status: "pending",
    stripeCustomerId: stripeCustomerId!,
    stripeCheckoutSessionId: session.id,
  });

  return { sessionId: session.id, url: session.url! };
}

export async function handleWebhookEvent(payload: string | Buffer, signature: string): Promise<void> {
  const stripe = await getStripeClient();
  if (!stripe) throw new Error("Stripe is not configured");

  const webhookSecret = await getStripeWebhookSecret();
  
  let event: Stripe.Event;
  if (webhookSecret) {
    event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  } else {
    event = JSON.parse(typeof payload === 'string' ? payload : payload.toString()) as Stripe.Event;
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const sub = await storage.getSubscriptionByCheckoutSession(session.id);
      if (sub) {
        await storage.updateSubscription(sub.id, {
          status: "active",
          stripeSubscriptionId: session.subscription as string,
        });
        await storage.enablePlugin(sub.organizationId, sub.pluginId);
      }
      break;
    }
    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      const sub = await storage.getSubscriptionByStripeId(subscription.id);
      if (sub) {
        await storage.updateSubscription(sub.id, { status: "cancelled" });
        await storage.disablePlugin(sub.organizationId, sub.pluginId);
      }
      break;
    }
    case "invoice.payment_failed": {
      const invoice = event.data.object as any;
      if (invoice.subscription) {
        const sub = await storage.getSubscriptionByStripeId(String(invoice.subscription));
        if (sub) {
          await storage.updateSubscription(sub.id, { status: "past_due" });
        }
      }
      break;
    }
    case "customer.subscription.updated": {
      const subscription = event.data.object as any;
      const sub = await storage.getSubscriptionByStripeId(subscription.id);
      if (sub) {
        const periodEnd = subscription.current_period_end
          ? new Date(subscription.current_period_end * 1000)
          : null;
        await storage.updateSubscription(sub.id, {
          status: subscription.status === "active" ? "active" : subscription.status,
          currentPeriodEnd: periodEnd,
        });
      }
      break;
    }
  }
}
