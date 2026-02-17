import { Router } from "express";
import { storage } from "../storage";
import { getUserOrgId } from "../middleware";
import {
  exportCarrierCsv,
  parseCarrierResultCsv,
  getCarrierFormatOptions,
  type CarrierExportData,
} from "../services/carrier-csv-service";

const router = Router();

router.get("/carrier/formats", async (_req, res) => {
  res.json(getCarrierFormatOptions());
});

router.get("/carrier/export/:format", async (req, res) => {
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
    const errors: string[] = [];

    for (const result of results) {
      const order = orderMap.get(result.managementNumber);
      if (!order) {
        skipped++;
        errors.push(`注文番号 ${result.managementNumber} が見つかりません`);
        continue;
      }

      try {
        await storage.createShipment({
          orderId: order.id,
          carrier,
          trackingNumber: result.trackingNumber,
          shippedAt: new Date(),
          syncedToExternal: false,
        });
        matched++;
      } catch (err: any) {
        skipped++;
        errors.push(`注文 ${result.managementNumber}: ${err.message}`);
      }
    }

    res.json({
      total: results.length,
      matched,
      skipped,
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
