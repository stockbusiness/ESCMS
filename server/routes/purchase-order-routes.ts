import { Router } from "express";
import { z } from "zod";
import { storage } from "../storage";
import { getUserOrgId, requireAuth } from "../middleware";
import { insertSupplierSchema, insertSmtpSettingSchema } from "@shared/schema";
import { encryptToken, isEncrypted } from "../encryption";

const router = Router();
router.use(requireAuth);

router.get("/suppliers", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const suppliers = await storage.getSuppliers(orgId!);
    res.json(suppliers);
  } catch (error: any) {
    console.error("Failed to get suppliers:", error);
    res.status(500).json({ error: error.message || "仕入先一覧の取得に失敗しました" });
  }
});

router.get("/suppliers/:id", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const supplier = await storage.getSupplier(req.params.id);
    if (!supplier || (orgId && supplier.organizationId !== orgId)) {
      return res.status(404).json({ error: "仕入先が見つかりません" });
    }
    res.json(supplier);
  } catch (error: any) {
    console.error("Failed to get supplier:", error);
    res.status(500).json({ error: error.message || "仕入先の取得に失敗しました" });
  }
});

router.post("/suppliers", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const parsed = insertSupplierSchema.parse({ ...req.body, organizationId: orgId });
    const supplier = await storage.createSupplier(parsed);
    res.status(201).json(supplier);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "入力データが不正です", details: error.errors });
    }
    console.error("Failed to create supplier:", error);
    res.status(500).json({ error: error.message || "仕入先の作成に失敗しました" });
  }
});

router.patch("/suppliers/:id", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const existing = await storage.getSupplier(req.params.id);
    if (!existing || (orgId && existing.organizationId !== orgId)) {
      return res.status(404).json({ error: "仕入先が見つかりません" });
    }
    const supplier = await storage.updateSupplier(req.params.id, req.body);
    if (!supplier) {
      return res.status(404).json({ error: "仕入先が見つかりません" });
    }
    res.json(supplier);
  } catch (error: any) {
    console.error("Failed to update supplier:", error);
    res.status(500).json({ error: error.message || "仕入先の更新に失敗しました" });
  }
});

router.delete("/suppliers/:id", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const existing = await storage.getSupplier(req.params.id);
    if (!existing || (orgId && existing.organizationId !== orgId)) {
      return res.status(404).json({ error: "仕入先が見つかりません" });
    }
    await storage.deleteSupplier(req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    console.error("Failed to delete supplier:", error);
    res.status(500).json({ error: error.message || "仕入先の削除に失敗しました" });
  }
});

router.get("/purchase-orders", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const purchaseOrders = await storage.getPurchaseOrders(orgId!);
    res.json(purchaseOrders);
  } catch (error: any) {
    console.error("Failed to get purchase orders:", error);
    res.status(500).json({ error: error.message || "発注一覧の取得に失敗しました" });
  }
});

router.get("/purchase-orders/:id", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const purchaseOrder = await storage.getPurchaseOrder(req.params.id);
    if (!purchaseOrder || (orgId && purchaseOrder.organizationId !== orgId)) {
      return res.status(404).json({ error: "発注が見つかりません" });
    }
    res.json(purchaseOrder);
  } catch (error: any) {
    console.error("Failed to get purchase order:", error);
    res.status(500).json({ error: error.message || "発注の取得に失敗しました" });
  }
});

const createPurchaseOrderSchema = z.object({
  supplierId: z.string().min(1),
  orderNumber: z.string().min(1),
  note: z.string().nullable().optional(),
  expectedDeliveryAt: z.string().nullable().optional(),
  items: z.array(z.object({
    productId: z.string().nullable().optional(),
    productName: z.string().min(1),
    sku: z.string().nullable().optional(),
    quantity: z.coerce.number().int().min(1),
    unitCost: z.string().min(1),
  })).min(1, "明細は1件以上必要です"),
});

router.post("/purchase-orders", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が設定されていません" });
    const parsed = createPurchaseOrderSchema.parse(req.body);
    const { items, ...data } = parsed;
    const purchaseOrder = await storage.createPurchaseOrder(
      {
        ...data,
        expectedDeliveryAt: data.expectedDeliveryAt ? new Date(data.expectedDeliveryAt) : null,
        organizationId: orgId,
      },
      items
    );
    res.status(201).json(purchaseOrder);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "入力データが不正です", details: error.errors });
    }
    console.error("Failed to create purchase order:", error);
    res.status(500).json({ error: error.message || "発注の作成に失敗しました" });
  }
});

const validPOStatuses = ["draft", "ordered", "partial_received", "received", "cancelled"] as const;

router.patch("/purchase-orders/:id/status", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const existing = await storage.getPurchaseOrder(req.params.id);
    if (!existing || (orgId && existing.organizationId !== orgId)) {
      return res.status(404).json({ error: "発注が見つかりません" });
    }
    const { status } = req.body;
    if (!status || !validPOStatuses.includes(status)) {
      return res.status(400).json({ error: "無効なステータスです" });
    }
    const purchaseOrder = await storage.updatePurchaseOrderStatus(req.params.id, status);
    if (!purchaseOrder) {
      return res.status(404).json({ error: "発注が見つかりません" });
    }
    res.json(purchaseOrder);
  } catch (error: any) {
    console.error("Failed to update purchase order status:", error);
    res.status(500).json({ error: error.message || "発注ステータスの更新に失敗しました" });
  }
});

router.patch("/purchase-order-items/:id/receive", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const poItem = await storage.getPurchaseOrderItemById(req.params.id);
    if (!poItem) return res.status(404).json({ error: "発注明細が見つかりません" });
    if (orgId) {
      const parentPo = await storage.getPurchaseOrder(poItem.purchaseOrderId);
      if (!parentPo || parentPo.organizationId !== orgId) {
        return res.status(404).json({ error: "発注明細が見つかりません" });
      }
    }
    const receivedQuantity = Number(req.body.receivedQuantity);
    if (isNaN(receivedQuantity) || receivedQuantity < 0) {
      return res.status(400).json({ error: "入荷数量が不正です" });
    }
    const item = await storage.receivePurchaseOrderItem(req.params.id, receivedQuantity);
    if (!item) {
      return res.status(404).json({ error: "発注明細が見つかりません" });
    }
    res.json(item);
  } catch (error: any) {
    console.error("Failed to receive purchase order item:", error);
    res.status(500).json({ error: error.message || "入荷処理に失敗しました" });
  }
});

router.get("/inventory-allocation-rules", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const rules = await storage.getInventoryAllocationRules(orgId!);
    res.json(rules);
  } catch (error: any) {
    console.error("Failed to get inventory allocation rules:", error);
    res.status(500).json({ error: error.message || "在庫配分ルールの取得に失敗しました" });
  }
});

router.post("/inventory-allocation-rules", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const rule = await storage.upsertInventoryAllocationRule({ ...req.body, organizationId: orgId });
    res.json(rule);
  } catch (error: any) {
    console.error("Failed to upsert inventory allocation rule:", error);
    res.status(500).json({ error: error.message || "在庫配分ルールの保存に失敗しました" });
  }
});

router.delete("/inventory-allocation-rules/:id", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const rule = await storage.getInventoryAllocationRuleById(req.params.id);
    if (!rule || (orgId && rule.organizationId !== orgId)) {
      return res.status(404).json({ error: "在庫配分ルールが見つかりません" });
    }
    await storage.deleteInventoryAllocationRule(req.params.id);
    res.json({ success: true });
  } catch (error: any) {
    console.error("Failed to delete inventory allocation rule:", error);
    res.status(500).json({ error: error.message || "在庫配分ルールの削除に失敗しました" });
  }
});

router.get("/smtp-settings", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const setting = await storage.getSmtpSetting(orgId!);
    if (setting) {
      const { password, ...safe } = setting;
      res.json({ ...safe, password: password ? "********" : "" });
    } else {
      res.json(null);
    }
  } catch (error: any) {
    console.error("Failed to get SMTP settings:", error);
    res.status(500).json({ error: error.message || "SMTP設定の取得に失敗しました" });
  }
});

router.post("/smtp-settings", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const data = { ...req.body, organizationId: orgId };
    if (data.password === "********") {
      const existing = await storage.getSmtpSetting(orgId!);
      if (existing) {
        data.password = existing.password;
      }
    } else if (data.password && !isEncrypted(data.password)) {
      data.password = encryptToken(data.password);
    }
    const parsed = insertSmtpSettingSchema.parse(data);
    const setting = await storage.upsertSmtpSetting(parsed);
    const { password, ...safe } = setting;
    res.json({ ...safe, password: "********" });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "入力データが不正です", details: error.errors });
    }
    console.error("Failed to save SMTP settings:", error);
    res.status(500).json({ error: error.message || "SMTP設定の保存に失敗しました" });
  }
});

router.get("/email-logs", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const logs = await storage.getEmailLogs(orgId!);
    res.json(logs);
  } catch (error: any) {
    console.error("Failed to get email logs:", error);
    res.status(500).json({ error: error.message || "メールログの取得に失敗しました" });
  }
});

router.post("/email/test-connection", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const { EmailService } = await import("../services/email-service");
    const result = await EmailService.testConnection(orgId!);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message || "接続テスト失敗" });
  }
});

router.post("/email/send", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const { to, subject, bodyHtml, templateId } = req.body;
    if (!to || !subject || !bodyHtml) {
      return res.status(400).json({ error: "宛先、件名、本文は必須です" });
    }
    const { EmailService } = await import("../services/email-service");
    const result = await EmailService.sendEmail(orgId!, to, subject, bodyHtml, templateId);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message || "メール送信失敗" });
  }
});

export default router;
