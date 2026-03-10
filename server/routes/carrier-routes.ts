import { Router } from "express";
import rateLimit from "express-rate-limit";
import { storage } from "../storage";
import { getUserOrgId, requireOrgAdmin } from "../middleware";
import {
  exportCarrierCsv,
  parseCarrierResultCsv,
  getCarrierFormatOptions,
  type CarrierExportData,
} from "../services/carrier-csv-service";
import { confirmShipmentToExternalPlatform } from "../services/shipment-service";
import type { StoreWithConnection } from "@shared/schema";

const router = Router();

const exportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "エクスポート回数が上限（1時間に10回）に達しました。しばらくお待ちください。" },
});

router.get("/carrier/formats", async (_req, res) => {
  res.json(getCarrierFormatOptions());
});

router.get("/carrier/export/:format", exportLimiter, requireOrgAdmin, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const { format } = req.params;
    const { status } = req.query;

    const orderStatus = (status as string) || "processing";
    const ordersResult = await storage.getOrders({
      status: orderStatus,
      organizationId: orgId,
      limit: 1000,
    });
    const orderList = ordersResult.data || [];

    const senderSetting = await storage.getDefaultSenderSetting(orgId || undefined);

    const exportData: CarrierExportData[] = [];
    const skippedOrders: string[] = [];
    for (const order of orderList) {
      if (!order.externalOrderId) {
        skippedOrders.push(order.id);
        continue;
      }
      if (order.fulfillmentChannel === "AFN") {
        skippedOrders.push(order.id);
        continue;
      }
      const items = await storage.getOrderItems(order.id);
      const productName = items.length > 0
        ? items.map((item) => item.productName).join("、")
        : "商品";
      const totalQty = items.reduce((sum, item) => sum + item.quantity, 0) || 1;

      exportData.push({
        managementNumber: order.externalOrderId,
        recipientName: order.customerName,
        recipientPhone: order.customerPhone || "",
        recipientPostalCode: order.shippingPostalCode || "",
        recipientAddress1: order.shippingAddress || "",
        recipientAddress2: order.shippingCity || "",
        senderName: senderSetting?.name || "",
        senderPhone: senderSetting?.phone || "",
        senderPostalCode: senderSetting?.postalCode || "",
        senderAddress1: senderSetting?.address1 || "",
        senderAddress2: senderSetting?.address2 || "",
        productName: productName.substring(0, 30),
        quantity: totalQty,
        shipDate: new Date().toISOString().split("T")[0].replace(/-/g, "/"),
      });
    }

    if (exportData.length === 0) {
      return res.status(400).json({ error: "エクスポート対象の注文がありません（外部注文IDが設定されていない注文はスキップされます）" });
    }

    const csvContent = exportCarrierCsv(format, exportData);
    const filename = `${format}_${new Date().toISOString().split("T")[0]}.csv`;

    const bom = "\uFEFF";
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename=${filename}`);
    if (skippedOrders.length > 0) {
      res.setHeader("X-Skipped-Orders", String(skippedOrders.length));
    }
    res.send(bom + csvContent);
  } catch (error: any) {
    console.error("Carrier CSV export failed:", error);
    res.status(400).json({ error: error.message || "送り状CSVの出力に失敗しました" });
  }
});

router.post("/carrier/import/:format", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const user = req.user as { id: string } | undefined;
    const userId = user?.id || null;
    const { format } = req.params;
    const { csvContent } = req.body;

    if (!csvContent || typeof csvContent !== "string") {
      return res.status(400).json({ error: "CSVデータが指定されていません" });
    }

    const results = parseCarrierResultCsv(format, csvContent);

    if (results.length === 0) {
      return res.status(400).json({ error: "追跡番号が見つかりませんでした。CSVフォーマットを確認してください。" });
    }

    const carrierMap: Record<string, string> = {
      yamato_b2: "yamato",
      sagawa_ehiden: "sagawa",
      yupack_yupri: "japan_post",
    };
    const carrier = carrierMap[format] || "other";

    const ordersResult = await storage.getOrders({ organizationId: orgId, limit: 5000 });
    const allOrders = ordersResult.data || [];

    const orderMap = new Map(allOrders.map((o) => [o.externalOrderId, o]));

    let matched = 0;
    let skipped = 0;
    let statusUpdated = 0;
    let platformSynced = 0;
    let platformSyncFailed = 0;
    const errors: string[] = [];
    const syncDetails: { orderId: string; platform: string; success: boolean; error?: string }[] = [];

    for (const result of results) {
      const order = orderMap.get(result.managementNumber);
      if (!order) {
        skipped++;
        errors.push(`注文番号 ${result.managementNumber} が見つかりません`);
        continue;
      }

      if (order.status === "shipped" || order.status === "cancelled") {
        skipped++;
        errors.push(`注文 ${result.managementNumber}: 出荷済みまたはキャンセル済みです`);
        continue;
      }

      try {
        const shipment = await storage.createShipment({
          orderId: order.id,
          carrier,
          trackingNumber: result.trackingNumber,
          shippedAt: new Date(),
          syncedToExternal: false,
        });
        matched++;

        const oldStatus = order.status;
        await storage.updateOrderStatus(order.id, "shipped");
        statusUpdated++;

        storage.createChangeHistory({
          entityType: "order",
          entityId: order.id,
          field: "status",
          oldValue: oldStatus,
          newValue: "shipped",
          changedBy: userId,
          metadata: { trigger: "carrier_csv_import" },
        }).catch(err => console.error(`[ChangeHistory] Error for order ${order.id}:`, err));

        try {
          const store = await storage.getStore(order.storeId);
          if (store) {
            const storeWithConn = store as StoreWithConnection;
            const externalResult = await confirmShipmentToExternalPlatform(order, storeWithConn, shipment);

            if (externalResult.success) {
              await storage.updateShipmentSyncStatus(shipment.id, true, externalResult.externalFulfillmentId);
              platformSynced++;
              syncDetails.push({ orderId: result.managementNumber, platform: store.platform, success: true });
            } else {
              platformSyncFailed++;
              syncDetails.push({ orderId: result.managementNumber, platform: store.platform, success: false, error: externalResult.error });
            }

            await storage.createSyncLog({
              storeId: order.storeId,
              action: "shipment_created",
              status: externalResult.success ? "success" : "partial",
              message: externalResult.success
                ? `送り状CSV取込: 出荷登録 ${result.trackingNumber}`
                : `送り状CSV取込: 出荷登録済み、外部連携失敗 - ${externalResult.error}`,
              details: {
                orderId: order.id,
                carrier,
                trackingNumber: result.trackingNumber,
                externalSync: externalResult.success,
                source: "carrier_csv_import",
              },
              duration: null,
            });
          } else {
            platformSyncFailed++;
            syncDetails.push({ orderId: result.managementNumber, platform: "unknown", success: false, error: "店舗情報が見つかりません" });
          }
        } catch (syncErr: any) {
          platformSyncFailed++;
          syncDetails.push({ orderId: result.managementNumber, platform: "unknown", success: false, error: syncErr.message });
        }
      } catch (err: any) {
        skipped++;
        errors.push(`注文 ${result.managementNumber}: ${err.message}`);
      }
    }

    res.json({
      total: results.length,
      matched,
      skipped,
      statusUpdated,
      platformSynced,
      platformSyncFailed,
      syncDetails: syncDetails.slice(0, 20),
      errors: errors.slice(0, 10),
    });
  } catch (error: any) {
    console.error("Carrier CSV import failed:", error);
    res.status(400).json({ error: error.message || "送り状CSVの取込に失敗しました" });
  }
});

router.get("/sender-settings", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const settings = await storage.getSenderSettings(orgId || undefined);
    res.json(settings);
  } catch (error) {
    console.error("Failed to get sender settings:", error);
    res.status(500).json({ error: "差出人設定の取得に失敗しました" });
  }
});

router.post("/sender-settings", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(400).json({ error: "組織が設定されていません" });
    }
    const setting = await storage.upsertSenderSetting({
      ...req.body,
      organizationId: orgId,
    });
    res.json(setting);
  } catch (error) {
    console.error("Failed to save sender settings:", error);
    res.status(500).json({ error: "差出人設定の保存に失敗しました" });
  }
});

export default router;
