import Stripe from "stripe";
import { storage } from "../storage";
import { decryptToken, encryptToken } from "../encryption";
import { sendPlanConversionEvent } from "./commitrev-service";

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

export async function createSupportCheckoutSession(
  organizationId: string,
  userId: string,
  menu: { id: string; name: string; description: string; creditAmount: number; price: number; currency: string },
  successUrl: string,
  cancelUrl: string,
): Promise<{ sessionId: string; url: string } | null> {
  const stripe = await getStripeClient();
  if (!stripe) return null;

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ["card"],
    mode: "payment",
    line_items: [{
      price_data: {
        currency: menu.currency || "jpy",
        product_data: {
          name: menu.name,
          description: `${menu.description} (${menu.creditAmount}クレジット)`,
        },
        unit_amount: menu.price,
      },
      quantity: 1,
    }],
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: {
      type: "support_purchase",
      organizationId,
      userId,
      menuId: menu.id,
      creditAmount: String(menu.creditAmount),
    },
  });

  await storage.createSupportPurchase({
    organizationId,
    userId,
    menuId: menu.id,
    creditAmount: menu.creditAmount,
    price: menu.price,
    currency: menu.currency || "jpy",
    stripeCheckoutSessionId: session.id,
  });

  return { sessionId: session.id, url: session.url! };
}

const PLAN_PRICES_JPY: Record<string, number> = {
  standard: 9800,
  pro: 29800,
};

export async function createPlanCheckoutSession(
  organizationId: string,
  orgName: string,
  planType: "standard" | "pro",
  existingStripeCustomerId: string | null | undefined,
  successUrl: string,
  cancelUrl: string,
): Promise<{ sessionId: string; url: string } | null> {
  const stripe = await getStripeClient();
  if (!stripe) return null;

  let stripeCustomerId = existingStripeCustomerId || undefined;
  if (!stripeCustomerId) {
    const customer = await stripe.customers.create({
      name: orgName,
      metadata: { organizationId },
    });
    stripeCustomerId = customer.id;
  }

  const price = PLAN_PRICES_JPY[planType];
  const planNames: Record<string, string> = { standard: "スタンダードプラン", pro: "プロプラン" };

  const session = await stripe.checkout.sessions.create({
    customer: stripeCustomerId,
    payment_method_types: ["card"],
    mode: "subscription",
    line_items: [{
      price_data: {
        currency: "jpy",
        product_data: {
          name: `ESCMS ${planNames[planType]}`,
          description: `ESCMS ${planNames[planType]} - 月額サブスクリプション`,
        },
        unit_amount: price,
        recurring: { interval: "month" },
      },
      quantity: 1,
    }],
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: {
      type: "plan_upgrade",
      organizationId,
      planType,
    },
    subscription_data: {
      metadata: {
        organizationId,
        planType,
      },
    },
  });

  return { sessionId: session.id, url: session.url! };
}

export async function createBillingPortalSession(
  stripeCustomerId: string,
  returnUrl: string,
): Promise<{ url: string } | null> {
  const stripe = await getStripeClient();
  if (!stripe) return null;

  const session = await stripe.billingPortal.sessions.create({
    customer: stripeCustomerId,
    return_url: returnUrl,
  });

  return { url: session.url };
}

export async function cancelPlanSubscription(subscriptionId: string): Promise<void> {
  const stripe = await getStripeClient();
  if (!stripe) throw new Error("Stripe is not configured");
  await stripe.subscriptions.cancel(subscriptionId);
}

export async function handleWebhookEvent(payload: string | Buffer, signature: string): Promise<void> {
  const stripe = await getStripeClient();
  if (!stripe) throw new Error("Stripe is not configured");

  const webhookSecret = await getStripeWebhookSecret();
  if (!webhookSecret) {
    throw new Error("Webhook secret is not configured. Set it in admin settings.");
  }
  
  const event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;

      if (session.metadata?.type === "plan_upgrade") {
        const orgId = session.metadata.organizationId;
        const planType = session.metadata.planType as "standard" | "pro";
        if (orgId && planType) {
          const stripeSubscriptionId = session.subscription as string;
          let periodEnd: Date | null = null;
          if (stripeSubscriptionId) {
            try {
              const sub = await stripe!.subscriptions.retrieve(stripeSubscriptionId);
              const subAny = sub as any;
              periodEnd = subAny.current_period_end ? new Date(subAny.current_period_end * 1000) : null;
            } catch {}
          }
          const previousOrg = await storage.getOrganization(orgId);
          const previousPlanType = previousOrg?.planType || "free";
          await storage.updateOrganizationStripe(orgId, {
            stripeCustomerId: session.customer as string,
            stripeSubscriptionId,
            stripeSubscriptionStatus: "active",
            stripePlanType: planType,
            stripeCurrentPeriodEnd: periodEnd,
            planType,
          });
          sendPlanConversionEvent(orgId, {
            planType,
            previousPlanType,
            orderId: session.id,
          }).catch((err) => console.warn("CommitRev plan_conversion送信エラー:", err));
        }
      } else if (session.metadata?.type === "support_purchase") {
        const purchase = await storage.getSupportPurchaseByCheckoutSession(session.id);
        if (purchase) {
          await storage.updateSupportPurchaseStatus(
            purchase.id,
            "completed",
            session.payment_intent as string,
          );
          await storage.addTicketCredits(
            purchase.organizationId,
            purchase.creditAmount,
          );
        }
      } else {
        const sub = await storage.getSubscriptionByCheckoutSession(session.id);
        if (sub) {
          await storage.updateSubscription(sub.id, {
            status: "active",
            stripeSubscriptionId: session.subscription as string,
          });
          await storage.enablePlugin(sub.organizationId, sub.pluginId);
        }
      }
      break;
    }
    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      const planOrgId = subscription.metadata?.organizationId;
      if (planOrgId) {
        await storage.updateOrganizationStripe(planOrgId, {
          stripeSubscriptionId: null,
          stripeSubscriptionStatus: "cancelled",
          stripePlanType: null,
          stripeCurrentPeriodEnd: null,
          planType: "free",
        });
      } else {
        const sub = await storage.getSubscriptionByStripeId(subscription.id);
        if (sub) {
          await storage.updateSubscription(sub.id, { status: "cancelled" });
          await storage.disablePlugin(sub.organizationId, sub.pluginId);
        }
      }
      break;
    }
    case "checkout.session.expired": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.metadata?.type === "support_purchase") {
        const purchase = await storage.getSupportPurchaseByCheckoutSession(session.id);
        if (purchase && purchase.status === "pending") {
          await storage.updateSupportPurchaseStatus(purchase.id, "failed");
        }
      }
      break;
    }
    case "invoice.payment_failed": {
      const invoice = event.data.object as any;
      const planOrgId = invoice.subscription_details?.metadata?.organizationId;
      if (planOrgId) {
        await storage.updateOrganizationStripe(planOrgId, {
          stripeSubscriptionStatus: "past_due",
        });
      } else if (invoice.subscription) {
        const sub = await storage.getSubscriptionByStripeId(String(invoice.subscription));
        if (sub) {
          await storage.updateSubscription(sub.id, { status: "past_due" });
        }
      }
      break;
    }
    case "customer.subscription.updated": {
      const subscription = event.data.object as any;
      const planOrgId = subscription.metadata?.organizationId;
      if (planOrgId) {
        const periodEnd = subscription.current_period_end
          ? new Date(subscription.current_period_end * 1000)
          : null;
        await storage.updateOrganizationStripe(planOrgId, {
          stripeSubscriptionStatus: subscription.status,
          stripeCurrentPeriodEnd: periodEnd,
        });
      } else {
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
      }
      break;
    }
  }
}
