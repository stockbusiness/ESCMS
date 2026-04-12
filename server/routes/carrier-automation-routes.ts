import { Router } from "express";
import { storage } from "../storage";
import { getUserOrgId, requireAuth } from "../middleware";
import {
  initializeCarrierDriveFolders,
  uploadCarrierCsvToInbox,
  pullCarrierResults,
  testDriveConnection,
  getCarrierFolderStatus,
} from "../services/google-drive-service";
import {
  exportCarrierCsv,
  type CarrierExportData,
} from "../services/carrier-csv-service";
import type { CarrierType } from "@shared/schema";

const router = Router();
router.use(requireAuth);

const validCarrierTypes: CarrierType[] = ["yamato", "sagawa"];
const carrierFormatMap: Record<CarrierType, string> = {
  yamato: "yamato_b2",
  sagawa: "sagawa_ehiden",
};
const carrierLabels: Record<CarrierType, string> = {
  yamato: "ヤマト運輸 B2",
  sagawa: "佐川急便 e飛伝",
};

function validateCarrierType(type: string): type is CarrierType {
  return validCarrierTypes.includes(type as CarrierType);
}

router.get("/carrier-auto/:carrierType/config", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    const { carrierType } = req.params;
    if (!validateCarrierType(carrierType)) {
      return res.status(400).json({ error: "無効な配送業者タイプです" });
    }

    const driveConfig = await storage.getYupuriDriveConfig(orgId);
    const folderConfig = await storage.getCarrierDriveFolders(orgId, carrierType);

    res.json({
      googleConnected: !!(driveConfig?.googleRefreshToken),
      foldersReady: !!(folderConfig?.inboxFolderId),
      isActive: folderConfig?.isActive || false,
      config: folderConfig ? {
        id: folderConfig.id,
        rootFolderId: folderConfig.rootFolderId,
        inboxFolderId: folderConfig.inboxFolderId,
        processingFolderId: folderConfig.processingFolderId,
        doneFolderId: folderConfig.doneFolderId,
        errorFolderId: folderConfig.errorFolderId,
        resultFolderId: folderConfig.resultFolderId,
        logsFolderId: folderConfig.logsFolderId,
        isActive: folderConfig.isActive,
      } : null,
    });
  } catch (error: any) {
    console.error("[carrier-auto] config error:", error);
    res.status(500).json({ error: "設定の取得に失敗しました" });
  }
});

router.post("/carrier-auto/:carrierType/setup", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    const { carrierType } = req.params;
    if (!validateCarrierType(carrierType)) {
      return res.status(400).json({ error: "無効な配送業者タイプです" });
    }

    const result = await initializeCarrierDriveFolders(orgId, carrierType);
    res.json({ success: true, config: result });
  } catch (error: any) {
    console.error("[carrier-auto] setup error:", error);
    res.status(500).json({ error: "フォルダのセットアップに失敗しました" });
  }
});

router.post("/carrier-auto/:carrierType/test", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    const { carrierType } = req.params;
    if (!validateCarrierType(carrierType)) {
      return res.status(400).json({ error: "無効な配送業者タイプです" });
    }

    const result = await testDriveConnection(orgId);
    res.json(result);
  } catch (error: any) {
    console.error("[carrier-auto] test error:", error);
    res.status(500).json({ error: "Drive接続テストに失敗しました" });
  }
});

router.get("/carrier-auto/:carrierType/folder-status", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    const { carrierType } = req.params;
    if (!validateCarrierType(carrierType)) {
      return res.status(400).json({ error: "無効な配送業者タイプです" });
    }

    const status = await getCarrierFolderStatus(orgId, carrierType);
    res.json(status || { folders: [] });
  } catch (error: any) {
    console.error("[carrier-auto] folder-status error:", error);
    res.status(500).json({ error: "フォルダ状態の取得に失敗しました" });
  }
});

router.post("/carrier-auto/:carrierType/batches", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    const { carrierType } = req.params;
    if (!validateCarrierType(carrierType)) {
      return res.status(400).json({ error: "無効な配送業者タイプです" });
    }

    const user = req.user as { id: string } | undefined;
    const { status: orderStatus } = req.body;
    const targetStatus = orderStatus || "processing";
    const format = carrierFormatMap[carrierType];

    const ordersResult = await storage.getOrders({
      status: targetStatus,
      organizationId: orgId,
      limit: 1000,
    });
    const orderList = ordersResult.data || [];

    const senderSetting = await storage.getDefaultSenderSetting(orgId);

    const exportData: CarrierExportData[] = [];
    for (const order of orderList) {
      if (!order.externalOrderId) continue;
      if (order.fulfillmentChannel === "AFN") continue;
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
      return res.status(400).json({ error: `${carrierLabels[carrierType]}用のエクスポート対象注文がありません` });
    }

    const csvContent = exportCarrierCsv(format, exportData);

    const batch = await storage.createYupuriBatch({
      organizationId: orgId,
      carrierType,
      recordCount: exportData.length,
      fileName: `temp_${Date.now()}.csv`,
      status: "created",
      createdBy: user?.id || null,
    });

    const fileName = `${carrierType}_${batch.id}.csv`;
    await storage.updateYupuriBatchFileName(batch.id, fileName);

    try {
      await uploadCarrierCsvToInbox(orgId, carrierType, csvContent, fileName, batch.id);
    } catch (uploadErr: any) {
      await storage.updateYupuriBatchStatus(batch.id, "error", uploadErr.message);
      console.error("[carrier-auto] Drive upload error:", uploadErr);
      return res.status(500).json({ error: "Driveへのアップロードに失敗しました" });
    }

    res.json({
      success: true,
      batch: { ...batch, fileName, status: "uploaded" },
      recordCount: exportData.length,
    });
  } catch (error: any) {
    console.error("[carrier-auto] batches error:", error);
    res.status(500).json({ error: "バッチの作成に失敗しました" });
  }
});

router.get("/carrier-auto/:carrierType/batches", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    const { carrierType } = req.params;
    if (!validateCarrierType(carrierType)) {
      return res.status(400).json({ error: "無効な配送業者タイプです" });
    }

    const batches = await storage.getYupuriBatches(orgId, carrierType);
    res.json(batches);
  } catch (error: any) {
    console.error("[carrier-auto] batches list error:", error);
    res.status(500).json({ error: "バッチ一覧の取得に失敗しました" });
  }
});

router.post("/carrier-auto/:carrierType/results/pull", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    const { carrierType } = req.params;
    if (!validateCarrierType(carrierType)) {
      return res.status(400).json({ error: "無効な配送業者タイプです" });
    }

    const result = await pullCarrierResults(orgId, carrierType);

    for (const r of result.results) {
      if (r.status === "done") {
        const batch = await storage.getYupuriBatch(r.batchId);
        if (batch) {
          console.log(`[${carrierType}] Batch ${r.batchId} completed, ${r.printedCount} labels printed`);
        }
      }
    }

    res.json(result);
  } catch (error: any) {
    console.error("[carrier-auto] results pull error:", error);
    res.status(500).json({ error: "結果の取得に失敗しました" });
  }
});

router.post("/carrier-auto/:carrierType/toggle", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    const { carrierType } = req.params;
    if (!validateCarrierType(carrierType)) {
      return res.status(400).json({ error: "無効な配送業者タイプです" });
    }

    const { isActive } = req.body;
    await storage.upsertCarrierDriveFolders({
      organizationId: orgId,
      carrierType,
      isActive: !!isActive,
    });

    res.json({ success: true, isActive: !!isActive });
  } catch (error: any) {
    console.error("[carrier-auto] toggle error:", error);
    res.status(500).json({ error: "自動化設定の変更に失敗しました" });
  }
});

export default router;
