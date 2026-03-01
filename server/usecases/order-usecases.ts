import { storage } from "../storage";
import { z } from "zod";
import { getOrderWithOwnershipCheck, NotFoundError, ValidationError } from "./helpers/ownership-guards";
import { onOrderStatusChanged } from "../services/automation-engine";
import { confirmShipmentToExternalPlatform } from "../services/shipment-service";
import { sendOrderCompletedWebhook } from "../services/commitrev-service";

async function fireOrderCompletedWebhook(orgId: string, orderId: string): Promise<void> {
  const order = await storage.getOrder(orderId);
  if (!order) return;

  const items = await storage.getOrderItems(orderId);
  if (!items || items.length === 0) return;

  for (const item of items) {
    if (!item.sku) continue;
    const product = await storage.getProductBySkuAndOrg(item.sku, orgId);
    if (!product || !product.commitrevProductCode) continue;

    sendOrderCompletedWebhook(orgId, {
      orderId: order.externalOrderId || order.id,
      productCode: product.commitrevProductCode,
      customerEmail: order.customerEmail || "",
      customerName: order.customerName,
      totalAmount: Number(order.totalAmount),
      currency: order.currency,
    }).catch(err => console.error(`[CommitRev] order.completed webhook error for order ${orderId}:`, err));
  }
}

export async function bulkUpdateOrderStatusUseCase(
  orgId: string | null | undefined,
  body: unknown,
  userId: string | null,
) {
  const bulkUpdateSchema = z.object({
    orderIds: z.array(z.string()).min(1, "注文を選択してください"),
    status: z.enum(["pending", "processing", "shipped", "cancelled"]),
  });

  const parsed = bulkUpdateSchema.safeParse(body);
  if (!parsed.success) {
    throw new ValidationError("入力データが不正です");
  }

  const { orderIds, status } = parsed.data;

  for (const oid of orderIds) {
    await getOrderWithOwnershipCheck(oid, orgId);
  }

  const ordersBefore = await Promise.all(orderIds.map(id => storage.getOrder(id)));
  const updatedCount = await storage.updateOrderStatusBulk(orderIds, status);

  for (let i = 0; i < orderIds.length; i++) {
    const orderId = orderIds[i];
    const oldOrder = ordersBefore[i];
    const oldStatus = oldOrder?.status || "unknown";

    storage.createChangeHistory({
      entityType: "order",
      entityId: orderId,
      field: "status",
      oldValue: oldStatus,
      newValue: status,
      changedBy: userId,
      metadata: { bulk: true },
    }).catch(err => console.error(`[ChangeHistory] Error for order ${orderId}:`, err));

    const order = await storage.getOrder(orderId);
    if (order) {
      onOrderStatusChanged(order).catch(err => console.error(`[Automation] Error for order ${orderId}:`, err));
    }

    if ((status === "shipped" || status === "completed") && orgId && oldStatus !== status) {
      fireOrderCompletedWebhook(orgId, orderId).catch(err => console.error(`[CommitRev] Error for order ${orderId}:`, err));
    }
  }

  return { success: true, updatedCount };
}

export async function createShipmentUseCase(
  orderId: string,
  orgId: string | null | undefined,
  body: unknown,
  userId: string | null,
) {
  const order = await getOrderWithOwnershipCheck(orderId, orgId);

  const store = await storage.getStore(order.storeId);
  if (!store) {
    throw new NotFoundError("店舗が見つかりません");
  }

  const shipmentSchema = z.object({
    carrier: z.string().min(1),
    trackingNumber: z.string().min(1),
  });

  const parsed = shipmentSchema.safeParse(body);
  if (!parsed.success) {
    throw new ValidationError("入力データが不正です");
  }

  const shipment = await storage.createShipment({
    orderId,
    carrier: parsed.data.carrier,
    trackingNumber: parsed.data.trackingNumber,
    shippedAt: new Date(),
    syncedToExternal: false,
  });

  const oldStatus = order.status;
  await storage.updateOrderStatus(order.id, "shipped");

  storage.createChangeHistory({
    entityType: "order",
    entityId: order.id,
    field: "status",
    oldValue: oldStatus,
    newValue: "shipped",
    changedBy: userId,
    metadata: { trigger: "shipment_created" },
  }).catch(err => console.error(`[ChangeHistory] Error for order ${order.id}:`, err));

  const externalResult = await confirmShipmentToExternalPlatform(order, store, shipment);

  if (externalResult.success) {
    await storage.updateShipmentSyncStatus(shipment.id, true, externalResult.externalFulfillmentId);
  }

  await storage.createSyncLog({
    storeId: order.storeId,
    action: "shipment_created",
    status: externalResult.success ? "success" : "partial",
    message: externalResult.success
      ? `出荷を登録しました: ${parsed.data.trackingNumber}`
      : `出荷を登録しましたが、外部連携に失敗しました: ${externalResult.error}`,
    details: {
      orderId: order.id,
      carrier: parsed.data.carrier,
      trackingNumber: parsed.data.trackingNumber,
      externalSync: externalResult.success,
      externalFulfillmentId: externalResult.externalFulfillmentId,
      externalError: externalResult.error,
    },
    duration: null,
  });

  if (orgId) {
    fireOrderCompletedWebhook(orgId, orderId).catch(err => console.error(`[CommitRev] Error for order ${orderId}:`, err));
  } else {
    const storeForOrg = await storage.getStore(order.storeId);
    if (storeForOrg?.organizationId) {
      fireOrderCompletedWebhook(storeForOrg.organizationId, orderId).catch(err => console.error(`[CommitRev] Error for order ${orderId}:`, err));
    }
  }

  return {
    ...shipment,
    externalSyncSuccess: externalResult.success,
    externalFulfillmentId: externalResult.externalFulfillmentId,
  };
}

export async function bulkCreateShipmentsUseCase(
  orgId: string | null | undefined,
  body: unknown,
  userId: string | null,
) {
  const bulkShipmentSchema = z.object({
    orderIds: z.array(z.string()).min(1, "注文を選択してください"),
    carrier: z.string().min(1, "配送業者を選択してください"),
    trackingNumber: z.string().min(1, "追跡番号を入力してください"),
  });

  const parsed = bulkShipmentSchema.safeParse(body);
  if (!parsed.success) {
    throw new ValidationError("入力データが不正です");
  }

  const { orderIds, carrier, trackingNumber } = parsed.data;
  const results: { orderId: string; success: boolean; error?: string }[] = [];

  for (const orderId of orderIds) {
    try {
      const order = await storage.getOrder(orderId);
      if (!order) {
        results.push({ orderId, success: false, error: "注文が見つかりません" });
        continue;
      }

      if (orgId) {
        const orderStore = await storage.getStore(order.storeId);
        if (!orderStore || orderStore.organizationId !== orgId) {
          results.push({ orderId, success: false, error: "注文が見つかりません" });
          continue;
        }
      }

      if (order.status === "shipped" || order.status === "cancelled") {
        results.push({ orderId, success: false, error: "出荷済みまたはキャンセル済みです" });
        continue;
      }

      if (order.fulfillmentChannel === "AFN") {
        results.push({ orderId, success: false, error: "FBA注文はAmazonが出荷を管理するため、手動出荷登録はできません" });
        continue;
      }

      const store = await storage.getStore(order.storeId);

      const shipment = await storage.createShipment({
        orderId,
        carrier,
        trackingNumber,
        shippedAt: new Date(),
        syncedToExternal: false,
      });

      const prevStatus = order.status;
      await storage.updateOrderStatus(orderId, "shipped");

      storage.createChangeHistory({
        entityType: "order",
        entityId: orderId,
        field: "status",
        oldValue: prevStatus,
        newValue: "shipped",
        changedBy: userId,
        metadata: { trigger: "bulk_shipment_created" },
      }).catch(err => console.error(`[ChangeHistory] Error for order ${orderId}:`, err));

      if (store) {
        const externalResult = await confirmShipmentToExternalPlatform(order, store, shipment);
        if (externalResult.success) {
          await storage.updateShipmentSyncStatus(shipment.id, true, externalResult.externalFulfillmentId);
        }

        await storage.createSyncLog({
          storeId: order.storeId,
          action: "shipment_created",
          status: externalResult.success ? "success" : "partial",
          message: externalResult.success
            ? `出荷を登録しました: ${trackingNumber}`
            : `出荷を登録しましたが、外部連携に失敗しました: ${externalResult.error}`,
          details: {
            orderId,
            carrier,
            trackingNumber,
            externalSync: externalResult.success,
            bulk: true,
          },
          duration: null,
        });
      }

      if (orgId) {
        fireOrderCompletedWebhook(orgId, orderId).catch(err => console.error(`[CommitRev] Error for order ${orderId}:`, err));
      } else if (store?.organizationId) {
        fireOrderCompletedWebhook(store.organizationId, orderId).catch(err => console.error(`[CommitRev] Error for order ${orderId}:`, err));
      }

      results.push({ orderId, success: true });
    } catch (err) {
      results.push({ orderId, success: false, error: "処理中にエラーが発生しました" });
    }
  }

  const successCount = results.filter((r) => r.success).length;
  const failCount = results.filter((r) => !r.success).length;

  return { success: true, successCount, failCount, results };
}
