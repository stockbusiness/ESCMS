import { Router } from "express";
import crypto from "crypto";
import { storage } from "../storage";
import { getUserOrgId, requireAuth, requireSystemAdmin } from "../middleware";
import { encryptToken, decryptToken } from "../encryption";
import {
  generateGoogleAuthUrl,
  exchangeGoogleCode,
  isGoogleDriveConfigured,
  clearGoogleCredentialsCache,
} from "../integrations/google-drive";
import {
  initializeDriveFolders,
  uploadCsvToInbox,
  pullResults,
  testDriveConnection,
  getFolderStatus,
} from "../services/google-drive-service";
import {
  exportCarrierCsv,
  type CarrierExportData,
} from "../services/carrier-csv-service";
import { confirmShipmentToExternalPlatform } from "../services/shipment-service";
import type { StoreWithConnection } from "@shared/schema";

const router = Router();

function signState(payload: object): string {
  const secret = process.env.SESSION_SECRET || process.env.ENCRYPTION_KEY || "dev-state-secret";
  const data = JSON.stringify(payload);
  const encoded = Buffer.from(data).toString("base64");
  const hmac = crypto.createHmac("sha256", secret).update(encoded).digest("hex");
  return `${encoded}.${hmac}`;
}

function verifyState(state: string): object | null {
  const secret = process.env.SESSION_SECRET || process.env.ENCRYPTION_KEY || "dev-state-secret";
  const [encoded, hmac] = state.split(".");
  if (!encoded || !hmac) return null;
  const expectedHmac = crypto.createHmac("sha256", secret).update(encoded).digest("hex");
  if (!crypto.timingSafeEqual(Buffer.from(hmac, "hex"), Buffer.from(expectedHmac, "hex"))) return null;
  try {
    return JSON.parse(Buffer.from(encoded, "base64").toString());
  } catch {
    return null;
  }
}

router.get("/yupuri/config", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    const config = await storage.getYupuriDriveConfig(orgId);
    const googleConfigured = await isGoogleDriveConfigured();

    res.json({
      configured: googleConfigured,
      connected: !!(config?.googleRefreshToken),
      foldersReady: !!(config?.inboxFolderId),
      isActive: config?.isActive || false,
      config: config ? {
        id: config.id,
        rootFolderId: config.rootFolderId,
        inboxFolderId: config.inboxFolderId,
        processingFolderId: config.processingFolderId,
        doneFolderId: config.doneFolderId,
        errorFolderId: config.errorFolderId,
        resultFolderId: config.resultFolderId,
        logsFolderId: config.logsFolderId,
        isActive: config.isActive,
        createdAt: config.createdAt,
        updatedAt: config.updatedAt,
      } : null,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/yupuri/google-credentials", requireSystemAdmin, async (req, res) => {
  try {
    const [clientId, clientSecret, redirectUri] = await Promise.all([
      storage.getSystemSetting("GOOGLE_CLIENT_ID"),
      storage.getSystemSetting("GOOGLE_CLIENT_SECRET"),
      storage.getSystemSetting("GOOGLE_REDIRECT_URI"),
    ]);

    const envClientId = process.env.GOOGLE_CLIENT_ID;
    const envClientSecret = process.env.GOOGLE_CLIENT_SECRET;

    res.json({
      clientId: clientId?.value || "",
      clientSecretSet: !!(clientId?.value && clientSecret?.value) || !!(envClientId && envClientSecret),
      redirectUri: redirectUri?.value || "",
      source: (envClientId && envClientSecret) ? "env" : (clientId?.value ? "db" : "none"),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/yupuri/google-credentials", requireSystemAdmin, async (req, res) => {
  try {
    const { clientId, clientSecret, redirectUri } = req.body;

    if (!clientId || !clientSecret) {
      return res.status(400).json({ error: "Client IDとClient Secretは必須です" });
    }

    await storage.setSystemSetting("GOOGLE_CLIENT_ID", clientId, false);
    await storage.setSystemSetting("GOOGLE_CLIENT_SECRET", encryptToken(clientSecret), true);
    await storage.setSystemSetting("GOOGLE_REDIRECT_URI", redirectUri || "", false);

    clearGoogleCredentialsCache();

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/yupuri/auth-url", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    if (!(await isGoogleDriveConfigured())) {
      return res.status(400).json({ error: "Google OAuth設定が未完了です。GOOGLE_CLIENT_IDとGOOGLE_CLIENT_SECRETを設定してください。" });
    }

    const nonce = crypto.randomBytes(16).toString("hex");
    const state = signState({ orgId, nonce, ts: Date.now() });
    const url = await generateGoogleAuthUrl(state);
    res.json({ url });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/yupuri/oauth/callback", async (req, res) => {
  try {
    const { code, state } = req.query;
    if (!code || !state) {
      return res.status(400).json({ error: "認証コードが取得できませんでした" });
    }

    const stateData = verifyState(state as string) as { orgId?: string; ts?: number } | null;
    if (!stateData) {
      return res.status(403).send(`
        <html><body style="font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0;">
          <div style="text-align: center;"><h2>認証エラー</h2><p>不正なリクエストです。再度お試しください。</p></div>
        </body></html>
      `);
    }

    if (stateData.ts && Date.now() - stateData.ts > 10 * 60 * 1000) {
      return res.status(403).send(`
        <html><body style="font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0;">
          <div style="text-align: center;"><h2>認証期限切れ</h2><p>認証リンクの有効期限が切れました。再度お試しください。</p></div>
        </body></html>
      `);
    }

    const orgId = stateData.orgId;

    if (!orgId) {
      return res.status(400).json({ error: "組織情報が取得できませんでした" });
    }

    const tokens = await exchangeGoogleCode(code as string);

    const encryptedRefresh = encryptToken(tokens.refreshToken) || tokens.refreshToken;
    const encryptedAccess = encryptToken(tokens.accessToken) || tokens.accessToken;

    await storage.upsertYupuriDriveConfig({
      organizationId: orgId,
      googleRefreshToken: encryptedRefresh,
      googleAccessToken: encryptedAccess,
      googleTokenExpiresAt: tokens.expiresAt,
    });

    res.send(`
      <html>
        <body style="font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0;">
          <div style="text-align: center;">
            <h2>Google Drive 接続完了</h2>
            <p>このウィンドウを閉じて、ESCMSに戻ってください。</p>
            <script>setTimeout(() => window.close(), 3000);</script>
          </div>
        </body>
      </html>
    `);
  } catch (error: any) {
    console.error("Google OAuth callback error:", error);
    res.status(500).send(`
      <html>
        <body style="font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0;">
          <div style="text-align: center;">
            <h2>接続エラー</h2>
            <p>${error.message}</p>
          </div>
        </body>
      </html>
    `);
  }
});

router.post("/yupuri/setup", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    const config = await initializeDriveFolders(orgId);
    res.json({ success: true, config });
  } catch (error: any) {
    console.error("Drive folder setup failed:", error);
    res.status(500).json({ error: error.message });
  }
});

router.post("/yupuri/test", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    const result = await testDriveConnection(orgId);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get("/yupuri/folder-status", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    const status = await getFolderStatus(orgId);
    res.json(status || { folders: [] });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/yupuri/batches", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    const user = req.user as { id: string } | undefined;
    const { status: orderStatus } = req.body;
    const targetStatus = orderStatus || "processing";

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
      return res.status(400).json({ error: "対象の注文がありません" });
    }

    const csvContent = exportCarrierCsv("yupack_yupri", exportData);

    const batch = await storage.createYupuriBatch({
      organizationId: orgId,
      recordCount: exportData.length,
      fileName: "pending",
      status: "created",
      createdBy: user?.id,
    });

    const fileName = `yupuri_${batch.id}.csv`;
    await storage.updateYupuriBatchFileName(batch.id, fileName);

    try {
      const driveFileId = await uploadCsvToInbox(orgId, fileName, csvContent, batch.id);
      res.json({
        success: true,
        batch: { ...batch, status: "uploaded", driveFileId },
        recordCount: exportData.length,
      });
    } catch (uploadErr: any) {
      await storage.updateYupuriBatchStatus(batch.id, "error", uploadErr.message);
      res.status(500).json({ error: `Driveアップロードに失敗しました: ${uploadErr.message}` });
    }
  } catch (error: any) {
    console.error("Yupuri batch creation failed:", error);
    res.status(500).json({ error: error.message });
  }
});

router.get("/yupuri/batches", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    const batches = await storage.getYupuriBatches(orgId);
    res.json(batches);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/yupuri/results/pull", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });
    const user = req.user as { id: string } | undefined;
    const userId = user?.id || null;

    const pullResult = await pullResults(orgId);

    let shipmentsCreated = 0;
    let platformSynced = 0;
    let platformSyncFailed = 0;

    for (const result of pullResult.results) {
      if (result.status !== "done") continue;

      const batch = await storage.getYupuriBatch(result.batchId);
      if (!batch) continue;

      const ordersResult = await storage.getOrders({
        status: "processing",
        organizationId: orgId,
        limit: 1000,
      });

      for (const order of ordersResult.data || []) {
        if (order.status === "shipped" || order.status === "cancelled") continue;

        try {
          const shipment = await storage.createShipment({
            orderId: order.id,
            carrier: "japan_post",
            trackingNumber: `YUPURI-${batch.id.slice(0, 8)}`,
            shippedAt: new Date(),
            syncedToExternal: false,
          });

          await storage.updateOrderStatus(order.id, "shipped");
          shipmentsCreated++;

          storage.createChangeHistory({
            entityType: "order",
            entityId: order.id,
            field: "status",
            oldValue: order.status,
            newValue: "shipped",
            changedBy: userId,
            metadata: { trigger: "yupuri_batch_result" },
          }).catch(err => console.error(`[ChangeHistory] Error:`, err));

          try {
            const store = await storage.getStore(order.storeId);
            if (store) {
              const externalResult = await confirmShipmentToExternalPlatform(order, store as StoreWithConnection, shipment);
              if (externalResult.success) {
                await storage.updateShipmentSyncStatus(shipment.id, true, externalResult.externalFulfillmentId);
                platformSynced++;
              } else {
                platformSyncFailed++;
              }
            }
          } catch {
            platformSyncFailed++;
          }
        } catch {
          // skip
        }
      }
    }

    res.json({
      ...pullResult,
      shipmentsCreated,
      platformSynced,
      platformSyncFailed,
    });
  } catch (error: any) {
    console.error("Yupuri results pull failed:", error);
    res.status(500).json({ error: error.message });
  }
});

router.post("/yupuri/toggle", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    const { isActive } = req.body;
    const config = await storage.upsertYupuriDriveConfig({
      organizationId: orgId,
      isActive: !!isActive,
    });
    res.json({ success: true, isActive: config.isActive });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.delete("/yupuri/disconnect-google", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });

    const config = await storage.getYupuriDriveConfig(orgId);
    if (!config) {
      return res.status(404).json({ error: "Google接続が見つかりません" });
    }

    await storage.upsertYupuriDriveConfig({
      organizationId: orgId,
      googleRefreshToken: null,
      googleAccessToken: null,
      googleTokenExpiresAt: null,
      isActive: false,
    });

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
