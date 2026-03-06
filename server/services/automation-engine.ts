import { storage } from "../storage";
import type { Order, AutomationRule } from "@shared/schema";
import { EmailService } from "./email-service";
import { dispatchWebhook } from "./webhook-service";
import { submitWarehouseShipment } from "./warehouse-service";

interface RuleCondition {
  field: string;
  operator: string;
  value: string | number;
}

interface RuleAction {
  type: string;
  value: string;
}

function evaluateCondition(condition: RuleCondition, order: Order): boolean {
  const fieldValue = getOrderFieldValue(order, condition.field);
  if (fieldValue === undefined || fieldValue === null) return false;

  switch (condition.operator) {
    case "equals":
      return String(fieldValue).toLowerCase() === String(condition.value).toLowerCase();
    case "not_equals":
      return String(fieldValue).toLowerCase() !== String(condition.value).toLowerCase();
    case "contains":
      return String(fieldValue).toLowerCase().includes(String(condition.value).toLowerCase());
    case "greater_than":
      return Number(fieldValue) > Number(condition.value);
    case "less_than":
      return Number(fieldValue) < Number(condition.value);
    case "greater_equal":
      return Number(fieldValue) >= Number(condition.value);
    case "less_equal":
      return Number(fieldValue) <= Number(condition.value);
    default:
      return false;
  }
}

function getOrderFieldValue(order: Order, field: string): string | number | null {
  switch (field) {
    case "platform":
      return order.platform;
    case "status":
      return order.status;
    case "totalAmount":
    case "amount":
      return Number(order.totalAmount);
    case "currency":
      return order.currency;
    case "country":
    case "shippingCountry":
      return order.shippingCountry;
    case "customerName":
      return order.customerName;
    case "customerEmail":
      return order.customerEmail;
    default:
      return null;
  }
}

function evaluateAllConditions(conditions: RuleCondition[], order: Order): boolean {
  if (!conditions || conditions.length === 0) return true;
  return conditions.every(condition => evaluateCondition(condition, order));
}

async function executeAction(action: RuleAction, order: Order): Promise<boolean> {
  try {
    switch (action.type) {
      case "change_status":
        await storage.updateOrderStatus(order.id, action.value);
        console.log(`[Automation] Order ${order.id}: status changed to ${action.value}`);
        return true;

      case "add_note":
        const currentOrder = await storage.getOrder(order.id);
        if (currentOrder) {
          const existingNotes = (currentOrder as any).notes || "";
          const timestamp = new Date().toLocaleString("ja-JP");
          const newNote = existingNotes
            ? `${existingNotes}\n[${timestamp}] ${action.value}`
            : `[${timestamp}] ${action.value}`;
          await storage.updateOrder(order.id, { notes: newNote } as any);
          console.log(`[Automation] Order ${order.id}: note added`);
        }
        return true;

      case "send_email": {
        if (!order.customerEmail) {
          console.warn(`[Automation] Order ${order.id}: no customer email, skipping send_email`);
          return false;
        }
        const store = await storage.getStore(order.storeId);
        const organizationId = store?.organizationId;
        if (!organizationId) {
          console.warn(`[Automation] Order ${order.id}: no organization found, skipping send_email`);
          return false;
        }
        const subject = action.value || `Order ${order.externalOrderId} notification`;
        const bodyHtml = `<p>${action.value}</p><p>Order ID: ${order.externalOrderId}</p><p>Customer: ${order.customerName}</p>`;
        await EmailService.sendEmail(organizationId, order.customerEmail, subject, bodyHtml);
        console.log(`[Automation] Order ${order.id}: email sent to ${order.customerEmail}`);
        return true;
      }

      case "add_tag": {
        const tagValue = action.value?.trim();
        if (!tagValue) {
          console.warn(`[Automation] Order ${order.id}: empty tag value, skipping add_tag`);
          return false;
        }
        const currentOrderForTag = await storage.getOrder(order.id);
        if (currentOrderForTag) {
          const existingNotes = (currentOrderForTag as any).notes || "";
          const timestamp = new Date().toLocaleString("ja-JP");
          const tagNote = existingNotes
            ? `${existingNotes}\n[${timestamp}] [TAG: ${tagValue}]`
            : `[${timestamp}] [TAG: ${tagValue}]`;
          await storage.updateOrder(order.id, { notes: tagNote } as any);
          console.log(`[Automation] Order ${order.id}: tag "${tagValue}" added`);
        }
        return true;
      }

      case "warehouse_ship": {
        const warehouseId = action.value?.trim();
        if (!warehouseId) {
          console.warn(`[Automation] Order ${order.id}: no warehouse ID, skipping warehouse_ship`);
          return false;
        }
        try {
          const shipment = await submitWarehouseShipment(warehouseId, order.id);
          console.log(`[Automation] Order ${order.id}: warehouse shipment submitted (${shipment.id})`);
          return true;
        } catch (err: any) {
          console.error(`[Automation] Order ${order.id}: warehouse shipment failed: ${err.message}`);
          return false;
        }
      }

      case "notify_webhook": {
        const webhookUrl = action.value?.trim();
        if (!webhookUrl) {
          console.warn(`[Automation] Order ${order.id}: no webhook URL, skipping notify_webhook`);
          return false;
        }
        try {
          const parsedUrl = new URL(webhookUrl);
          if (!["https:", "http:"].includes(parsedUrl.protocol)) {
            console.warn(`[Automation] Order ${order.id}: invalid webhook URL protocol: ${parsedUrl.protocol}`);
            return false;
          }
          const hostname = parsedUrl.hostname;
          if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "0.0.0.0" || hostname.startsWith("10.") || hostname.startsWith("192.168.") || hostname.startsWith("172.") || hostname === "::1") {
            console.warn(`[Automation] Order ${order.id}: webhook URL points to private network, blocked`);
            return false;
          }
        } catch {
          console.warn(`[Automation] Order ${order.id}: invalid webhook URL format`);
          return false;
        }
        const storeForWebhook = await storage.getStore(order.storeId);
        const orgId = storeForWebhook?.organizationId;
        if (orgId) {
          await dispatchWebhook(orgId, "automation.triggered", {
            orderId: order.id,
            externalOrderId: order.externalOrderId,
            platform: order.platform,
            status: order.status,
            totalAmount: order.totalAmount,
            customerName: order.customerName,
            webhookTarget: webhookUrl,
          });
          console.log(`[Automation] Order ${order.id}: webhook notification dispatched`);
        } else {
          try {
            await fetch(webhookUrl, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                event: "automation.triggered",
                timestamp: new Date().toISOString(),
                data: {
                  orderId: order.id,
                  externalOrderId: order.externalOrderId,
                  platform: order.platform,
                  status: order.status,
                  totalAmount: order.totalAmount,
                  customerName: order.customerName,
                },
              }),
            });
            console.log(`[Automation] Order ${order.id}: direct webhook sent to ${webhookUrl}`);
          } catch (err) {
            console.error(`[Automation] Order ${order.id}: webhook failed to ${webhookUrl}`, err);
            return false;
          }
        }
        return true;
      }

      default:
        console.warn(`[Automation] Unknown action type: ${action.type}`);
        return false;
    }
  } catch (error) {
    console.error(`[Automation] Failed to execute action ${action.type} on order ${order.id}:`, error);
    return false;
  }
}

export async function evaluateRulesForOrder(
  order: Order,
  triggerType: string,
): Promise<{ executedRules: number; totalRules: number }> {
  try {
    const store = await storage.getStore(order.storeId);
    const organizationId = store?.organizationId || undefined;

    const rules = await storage.getActiveRulesForTrigger(triggerType, organizationId);

    if (rules.length === 0) {
      return { executedRules: 0, totalRules: 0 };
    }

    let executedCount = 0;

    for (const rule of rules) {
      const conditions = (rule.conditions as RuleCondition[]) || [];
      const actions = (rule.actions as RuleAction[]) || [];

      if (evaluateAllConditions(conditions, order)) {
        let allActionsSucceeded = true;

        for (const action of actions) {
          const success = await executeAction(action, order);
          if (!success) allActionsSucceeded = false;
        }

        if (allActionsSucceeded) {
          await storage.incrementRuleExecution(rule.id);
          executedCount++;
          console.log(`[Automation] Rule "${rule.name}" executed for order ${order.id}`);
        }
      }
    }

    if (executedCount > 0) {
      console.log(`[Automation] ${executedCount}/${rules.length} rules executed for order ${order.id} (trigger: ${triggerType})`);
    }

    return { executedRules: executedCount, totalRules: rules.length };
  } catch (error) {
    console.error(`[Automation] Error evaluating rules for order ${order.id}:`, error);
    return { executedRules: 0, totalRules: 0 };
  }
}

export async function onOrderCreated(order: Order): Promise<void> {
  await evaluateRulesForOrder(order, "order_created");
}

export async function onOrderStatusChanged(order: Order): Promise<void> {
  await evaluateRulesForOrder(order, "status_changed");
}

export async function onOrderAmountThreshold(order: Order): Promise<void> {
  await evaluateRulesForOrder(order, "amount_threshold");
}

export async function onWarehouseShipmentCompleted(order: Order): Promise<void> {
  await evaluateRulesForOrder(order, "shipment_completed");
}
