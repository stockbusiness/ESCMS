import { Router } from "express";
import { storage } from "../storage";
import { getUserOrgId } from "../middleware";
import { z } from "zod";
import { onOrderStatusChanged } from "../services/automation-engine";
import { confirmShipmentToExternalPlatform } from "../services/shipment-service";

const router = Router();

router.get("/orders", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const { platform, search, dateFrom, dateTo, minAmount, maxAmount, status, page, limit } = req.query;
      const result = await storage.getOrders({
        platform: platform as string,
        search: search as string,
        dateFrom: dateFrom as string,
        dateTo: dateTo as string,
        minAmount: minAmount ? Number(minAmount) : undefined,
        maxAmount: maxAmount ? Number(maxAmount) : undefined,
        status: status as string,
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
        organizationId: orgId,
      });
      res.json(result);
    } catch (error) {
      console.error("Failed to get orders:", error);
      res.status(500).json({ error: "受注一覧の取得に失敗しました" });
    }
  });

router.get("/orders/:id", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ error: "注文が見つかりません" });
      }
      if (orgId) {
        const store = await storage.getStore(order.storeId);
        if (!store || store.organizationId !== orgId) {
          return res.status(404).json({ error: "注文が見つかりません" });
        }
      }
      res.json(order);
    } catch (error) {
      console.error("Failed to get order:", error);
      res.status(500).json({ error: "注文情報の取得に失敗しました" });
    }
  });

router.post("/orders/bulk-status", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const bulkUpdateSchema = z.object({
        orderIds: z.array(z.string()).min(1, "注文を選択してください"),
        status: z.enum(["pending", "processing", "shipped", "cancelled"]),
      });

      const parsed = bulkUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "入力データが不正です", details: parsed.error.errors });
      }

      const { orderIds, status } = parsed.data;

      if (orgId) {
        for (const oid of orderIds) {
          const o = await storage.getOrder(oid);
          if (o) {
            const s = await storage.getStore(o.storeId);
            if (!s || s.organizationId !== orgId) {
              return res.status(404).json({ error: "注文が見つかりません" });
            }
          }
        }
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
          changedBy: (req.user as any)?.id || null,
          metadata: { bulk: true },
        }).catch(err => console.error(`[ChangeHistory] Error for order ${orderId}:`, err));

        const order = await storage.getOrder(orderId);
        if (order) {
          onOrderStatusChanged(order).catch(err => console.error(`[Automation] Error for order ${orderId}:`, err));
        }
      }

      res.json({ success: true, updatedCount });
    } catch (error) {
      console.error("Failed to bulk update order status:", error);
      res.status(500).json({ error: "ステータスの一括更新に失敗しました" });
    }
  });

router.get("/shipments", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const shipments = await storage.getShipments(orgId);
      res.json(shipments);
    } catch (error) {
      console.error("Failed to get shipments:", error);
      res.status(500).json({ error: "出荷一覧の取得に失敗しました" });
    }
  });

router.post("/orders/:id/shipment", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ error: "注文が見つかりません" });
      }

      const store = await storage.getStore(order.storeId);
      if (!store) {
        return res.status(404).json({ error: "店舗が見つかりません" });
      }
      if (orgId && store.organizationId !== orgId) {
        return res.status(404).json({ error: "注文が見つかりません" });
      }

      const shipmentSchema = z.object({
        carrier: z.string().min(1),
        trackingNumber: z.string().min(1),
      });

      const parsed = shipmentSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "入力データが不正です", details: parsed.error.errors });
      }

      const shipment = await storage.createShipment({
        orderId: req.params.id,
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
        changedBy: (req.user as any)?.id || null,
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

      res.status(201).json({
        ...shipment,
        externalSyncSuccess: externalResult.success,
        externalFulfillmentId: externalResult.externalFulfillmentId,
      });
    } catch (error) {
      console.error("Failed to create shipment:", error);
      res.status(500).json({ error: "出荷登録に失敗しました" });
    }
  });

router.post("/orders/bulk-shipment", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const bulkShipmentSchema = z.object({
        orderIds: z.array(z.string()).min(1, "注文を選択してください"),
        carrier: z.string().min(1, "配送業者を選択してください"),
        trackingNumber: z.string().min(1, "追跡番号を入力してください"),
      });

      const parsed = bulkShipmentSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "入力データが不正です", details: parsed.error.errors });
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
            changedBy: (req.user as any)?.id || null,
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

          results.push({ orderId, success: true });
        } catch (err) {
          results.push({ orderId, success: false, error: "処理中にエラーが発生しました" });
        }
      }

      const successCount = results.filter((r) => r.success).length;
      const failCount = results.filter((r) => !r.success).length;

      res.json({ success: true, successCount, failCount, results });
    } catch (error) {
      console.error("Failed to bulk create shipments:", error);
      res.status(500).json({ error: "一括出荷登録に失敗しました" });
    }
  });

router.get("/sync-logs", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const { status } = req.query;
      const logs = await storage.getSyncLogs({
        status: status as string,
        organizationId: orgId,
      });
      res.json(logs);
    } catch (error) {
      console.error("Failed to get sync logs:", error);
      res.status(500).json({ error: "同期ログの取得に失敗しました" });
    }
  });

export default router;
