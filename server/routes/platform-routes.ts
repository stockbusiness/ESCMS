import { Router, type Request, type Response, type NextFunction } from "express";
import express from "express";
import { storage } from "../storage";
import { requireAuth, requireOrgAdmin, requireSystemAdmin, getUserOrgId, getUserOrgRole, getUserOrgPlan } from "../middleware";
import { isAuthenticated } from "../auth";
import { insertPluginSchema, insertInquirySchema, planLimits, planDisplayInfo, type PlanType } from "@shared/schema";
import { z } from "zod";
import { createApiV1Router, generateApiKey } from "../api-v1";

const router = Router();

const requirePlugin = (pluginId: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: "認証が必要です" });
    }
    const user = req.user as { id: string };
    const memberships = await storage.getMembershipsByUser(user.id);
    if (memberships.length === 0) {
      return res.status(403).json({ error: "この機能はプラグインが有効化されていません", pluginId });
    }
    const orgId = memberships[0].organizationId;
    const enabled = await storage.isPluginEnabled(orgId, pluginId);
    if (!enabled) {
      return res.status(403).json({ error: "この機能はプラグインが有効化されていません", pluginId });
    }
    next();
  };
};

const requireOrgMembership = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = req.user as { id: string };
    const orgId = req.params.orgId;
    const memberships = await storage.getMembershipsByUser(user.id);
    const isMember = memberships.some(m => m.organizationId === orgId);
    const isAdmin = await storage.isSystemAdmin(user.id);
    if (!isMember && !isAdmin) {
      return res.status(403).json({ error: "この組織へのアクセス権限がありません" });
    }
    next();
  } catch (error) {
    res.status(500).json({ error: "権限の確認に失敗しました" });
  }
};

router.post("/stripe/webhook", express.raw({ type: "application/json" }), async (req, res) => {
  try {
    const { handleWebhookEvent } = await import("../services/stripe-service");
    const signature = req.headers["stripe-signature"] as string;
    await handleWebhookEvent(req.body as Buffer, signature);
    res.json({ received: true });
  } catch (error) {
    console.error("Stripe webhook error:", error);
    res.status(400).json({ error: "Webhook処理に失敗しました" });
  }
});

router.post("/import/customers", requireOrgAdmin, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(403).json({ error: "組織に所属していません" });
    }
    const { rows } = req.body as {
      rows: Array<{
        name: string;
        email?: string;
        phone?: string;
        address?: string;
        postalCode?: string;
        city?: string;
        country?: string;
      }>;
    };

    let imported = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      try {
        if (!row.name || row.name.trim() === "") {
          skipped++;
          continue;
        }
        await storage.findOrCreateCustomer(
          row.name,
          row.email || null,
          row.phone || null,
          row.address || null,
          row.postalCode || null,
          row.city || null,
          row.country || null,
          orgId,
        );
        imported++;
      } catch (err) {
        errors.push(`行${i + 1}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    res.json({ imported, skipped, errors });
  } catch (error) {
    console.error("Failed to import customers:", error);
    res.status(500).json({ error: "顧客のインポートに失敗しました" });
  }
});

router.post("/import/orders", requireOrgAdmin, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(403).json({ error: "組織に所属していません" });
    }
    const { rows } = req.body as {
      rows: Array<{
        externalOrderId: string;
        platform: string;
        customerName: string;
        customerEmail?: string;
        totalAmount: number;
        currency?: string;
        status?: string;
        orderDate?: string;
        items?: Array<{ productName: string; quantity: number; unitPrice: number }>;
      }>;
    };

    let imported = 0;
    let skipped = 0;
    const errors: string[] = [];

    const allStores = await storage.getStores(orgId);

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      try {
        if (!row.externalOrderId || !row.platform || !row.customerName) {
          errors.push(`行${i + 1}: 注文ID、プラットフォーム、顧客名は必須です`);
          continue;
        }

        const existingOrders = await storage.getOrders({
          search: row.externalOrderId,
          limit: 1,
          organizationId: orgId,
        });
        const duplicate = existingOrders.data.find(
          (o) => o.externalOrderId === row.externalOrderId && o.platform === row.platform
        );
        if (duplicate) {
          skipped++;
          continue;
        }

        const customer = await storage.findOrCreateCustomer(
          row.customerName,
          row.customerEmail || null,
          null,
          undefined,
          undefined,
          undefined,
          undefined,
          orgId,
        );

        let storeId: string;
        const matchingStore = allStores.find((s) => s.platform === row.platform);
        if (matchingStore) {
          storeId = matchingStore.id;
        } else {
          const newStore = await storage.createStore({
            name: `${row.platform} (CSVインポート)`,
            platform: row.platform as any,
            isActive: true,
            organizationId: orgId,
          });
          allStores.push(newStore as any);
          storeId = newStore.id;
        }

        const order = await storage.createOrder({
          storeId,
          customerId: customer.id,
          externalOrderId: row.externalOrderId,
          platform: row.platform as any,
          status: (row.status as any) || "pending",
          customerName: row.customerName,
          customerEmail: row.customerEmail || null,
          totalAmount: String(row.totalAmount),
          currency: row.currency || "JPY",
          orderDate: row.orderDate ? new Date(row.orderDate) : new Date(),
        });

        if (row.items && row.items.length > 0) {
          await storage.createOrderItems(
            row.items.map((item) => ({
              orderId: order.id,
              productName: item.productName,
              quantity: item.quantity,
              unitPrice: String(item.unitPrice),
              totalPrice: String(item.quantity * item.unitPrice),
            }))
          );
        }

        imported++;
      } catch (err) {
        errors.push(`行${i + 1}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    res.json({ imported, skipped, errors });
  } catch (error) {
    console.error("Failed to import orders:", error);
    res.status(500).json({ error: "注文のインポートに失敗しました" });
  }
});

router.get("/export/orders", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);

    if (orgId) {
      const orgPlan = await getUserOrgPlan(req);
      if (orgPlan) {
        const csvLimit = orgPlan.limits.csvExportMonthly;
        if (csvLimit !== -1) {
          let usage = await storage.getUsageCounters(orgId);
          if (!usage) {
            usage = await storage.initializeUsageCounters(orgId);
          }
          if (usage.csvExportCount >= csvLimit) {
            return res.status(403).json({
              error: "CSVエクスポートの月間上限に達しました。プランをアップグレードしてください。",
              limitReached: true,
              current: usage.csvExportCount,
              limit: csvLimit,
              planType: orgPlan.planType,
            });
          }
          await storage.incrementCsvExportCount(orgId);
        }
      }
    }

    const { platform, search, dateFrom, dateTo, minAmount, maxAmount, status } = req.query;
    const ordersResult = await storage.getOrders({
      platform: platform as string,
      search: search as string,
      dateFrom: dateFrom as string,
      dateTo: dateTo as string,
      minAmount: minAmount ? Number(minAmount) : undefined,
      maxAmount: maxAmount ? Number(maxAmount) : undefined,
      status: status as string,
      limit: 10000,
      organizationId: orgId,
    });
    const ordersData = ordersResult.data;

    const shipmentsData = await storage.getShipments(orgId);
    const shipmentsByOrderId = new Map(shipmentsData.map((s) => [s.orderId, s]));

    const headers = [
      "注文ID",
      "外部注文ID",
      "プラットフォーム",
      "ステータス",
      "顧客名",
      "顧客メール",
      "顧客電話",
      "配送先住所",
      "郵便番号",
      "市区町村",
      "国",
      "合計金額",
      "通貨",
      "注文日",
      "出荷済み",
    ];

    const platformLabels: Record<string, string> = {
      amazon_jp: "Amazon JP",
      amazon_us: "Amazon US",
      shopify: "Shopify",
      wix: "WIX",
    };

    const statusLabels: Record<string, string> = {
      pending: "保留中",
      processing: "処理中",
      shipped: "発送済み",
      cancelled: "キャンセル",
    };

    let exportOrders = ordersData;
    if (orgId) {
      const orgPlan = await getUserOrgPlan(req);
      if (orgPlan && orgPlan.limits.csvRowLimit !== -1) {
        exportOrders = ordersData.slice(0, orgPlan.limits.csvRowLimit);
      }
    }

    const rows = exportOrders.map((order) => [
      order.id,
      order.externalOrderId,
      platformLabels[order.platform] || order.platform,
      statusLabels[order.status] || order.status,
      order.customerName,
      order.customerEmail || "",
      order.customerPhone || "",
      order.shippingAddress || "",
      order.shippingPostalCode || "",
      order.shippingCity || "",
      order.shippingCountry || "",
      order.totalAmount,
      order.currency,
      new Date(order.orderDate).toISOString().split("T")[0],
      shipmentsByOrderId.has(order.id) ? "はい" : "いいえ",
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");

    const bom = "\uFEFF";
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename=orders_${new Date().toISOString().split("T")[0]}.csv`);
    res.send(bom + csvContent);
  } catch (error) {
    console.error("Failed to export orders:", error);
    res.status(500).json({ error: "注文データのエクスポートに失敗しました" });
  }
});

router.get("/export/customers", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const customersResult = await storage.getCustomers({ limit: 10000, organizationId: orgId });
    const customersData = customersResult.data;

    const headers = [
      "顧客ID",
      "氏名",
      "メールアドレス",
      "電話番号",
      "住所",
      "郵便番号",
      "市区町村",
      "国",
      "注文回数",
      "累計購入金額",
      "累計利益",
      "平均注文額",
      "LTV",
      "初回注文日",
      "最終注文日",
      "備考",
    ];

    let exportCustomers = customersData;
    if (orgId) {
      const orgPlan = await getUserOrgPlan(req);
      if (orgPlan && orgPlan.limits.csvRowLimit !== -1) {
        exportCustomers = customersData.slice(0, orgPlan.limits.csvRowLimit);
      }
    }

    const rows = exportCustomers.map((c) => [
      c.id,
      c.canonicalName,
      c.email || "",
      c.phone || "",
      c.address || "",
      c.postalCode || "",
      c.city || "",
      c.country || "",
      c.totalOrders,
      c.totalSpent,
      c.totalProfit || "0",
      c.avgOrderValue || "0",
      c.ltv || "0",
      c.firstOrderDate ? new Date(c.firstOrderDate).toISOString().split("T")[0] : "",
      c.lastOrderDate ? new Date(c.lastOrderDate).toISOString().split("T")[0] : "",
      c.note || "",
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");

    const bom = "\uFEFF";
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename=customers_${new Date().toISOString().split("T")[0]}.csv`);
    res.send(bom + csvContent);
  } catch (error) {
    console.error("Failed to export customers:", error);
    res.status(500).json({ error: "顧客データのエクスポートに失敗しました" });
  }
});

router.get("/export/shipments", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const shipments = await storage.getShipments(orgId);

    const headers = [
      "出荷ID",
      "注文ID",
      "外部注文ID",
      "運送業者",
      "追跡番号",
      "出荷日",
      "外部連携済み",
      "顧客名",
      "プラットフォーム",
    ];

    const platformLabels: Record<string, string> = {
      amazon_jp: "Amazon JP",
      amazon_us: "Amazon US",
      shopify: "Shopify",
      wix: "WIX",
    };

    const rows = shipments.map((shipment) => [
      shipment.id,
      shipment.orderId,
      shipment.order?.externalOrderId || "",
      shipment.carrier,
      shipment.trackingNumber,
      new Date(shipment.shippedAt).toISOString().split("T")[0],
      shipment.syncedToExternal ? "はい" : "いいえ",
      shipment.order?.customerName || "",
      shipment.order ? (platformLabels[shipment.order.platform] || shipment.order.platform) : "",
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");

    const bom = "\uFEFF";
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename=shipments_${new Date().toISOString().split("T")[0]}.csv`);
    res.send(bom + csvContent);
  } catch (error) {
    console.error("Failed to export shipments:", error);
    res.status(500).json({ error: "出荷データのエクスポートに失敗しました" });
  }
});

router.get("/user/organizations", requireAuth, async (req, res) => {
  try {
    const user = req.user as { id: string };
    const memberships = await storage.getMembershipsByUser(user.id);
    res.json(memberships);
  } catch (error) {
    console.error("Failed to get user organizations:", error);
    res.status(500).json({ error: "所属組織の取得に失敗しました" });
  }
});

router.get("/user/is-admin", requireAuth, async (req, res) => {
  try {
    const user = req.user as { id: string };
    const isAdmin = await storage.isSystemAdmin(user.id);
    res.json({ isSystemAdmin: isAdmin });
  } catch (error) {
    console.error("Failed to check admin status:", error);
    res.status(500).json({ error: "管理者権限の確認に失敗しました" });
  }
});

router.get("/user/role", requireAuth, async (req, res) => {
  try {
    const user = req.user as { id: string };
    const info = await getUserOrgRole(req);
    const isSystemAdmin = await storage.isSystemAdmin(user.id);
    const role = isSystemAdmin ? "system_admin" : (info?.role || "member");
    res.json({
      role,
      organizationId: info?.orgId || null,
      allowedPages: role === "staff" ? (info?.allowedPages || []) : null,
    });
  } catch (error) {
    console.error("Failed to get user role:", error);
    res.status(500).json({ error: "ユーザー権限の取得に失敗しました" });
  }
});

router.get("/org/members", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(400).json({ error: "組織に所属していません" });
    }
    const members = await storage.getOrganizationMembers(orgId);
    res.json(members);
  } catch (error) {
    console.error("Failed to get org members:", error);
    res.status(500).json({ error: "メンバー一覧の取得に失敗しました" });
  }
});

router.post("/org/members", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(400).json({ error: "組織に所属していません" });
    }
    const { userId, role } = req.body;
    if (!userId || !role) {
      return res.status(400).json({ error: "ユーザーIDとロールは必須です" });
    }
    if (role === "system_admin") {
      return res.status(403).json({ error: "システム管理者の追加はできません" });
    }
    const existing = await storage.getUserRole(userId, orgId);
    if (existing) {
      return res.status(400).json({ error: "このユーザーは既にメンバーです" });
    }
    const member = await storage.addMember({
      organizationId: orgId,
      userId,
      role: role as "org_admin" | "member",
    });
    res.status(201).json(member);
  } catch (error) {
    console.error("Failed to add org member:", error);
    res.status(500).json({ error: "メンバーの追加に失敗しました" });
  }
});

router.patch("/org/members/:id/role", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(400).json({ error: "組織に所属していません" });
    }
    const { role, allowedPages } = req.body;
    if (!role) {
      return res.status(400).json({ error: "ロールは必須です" });
    }
    if (role === "system_admin") {
      return res.status(403).json({ error: "システム管理者への変更はできません" });
    }
    const currentUser = req.user as { id: string };
    const members = await storage.getOrganizationMembers(orgId);
    const targetMember = members.find(m => m.id === req.params.id);
    if (!targetMember) {
      return res.status(404).json({ error: "メンバーが見つかりません" });
    }
    if (targetMember.userId === currentUser.id) {
      return res.status(400).json({ error: "自分自身のロールは変更できません" });
    }
    if (targetMember.role === "system_admin") {
      return res.status(403).json({ error: "システム管理者のロールは変更できません" });
    }
    const updated = await storage.updateMemberRole(req.params.id, role, role === "staff" ? (allowedPages || []) : null);
    res.json(updated);
  } catch (error) {
    console.error("Failed to update member role:", error);
    res.status(500).json({ error: "ロールの更新に失敗しました" });
  }
});

router.patch("/org/members/:id/allowed-pages", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(400).json({ error: "組織に所属していません" });
    }
    const { allowedPages } = req.body;
    if (!Array.isArray(allowedPages)) {
      return res.status(400).json({ error: "allowedPagesは配列である必要があります" });
    }
    const members = await storage.getOrganizationMembers(orgId);
    const targetMember = members.find(m => m.id === req.params.id);
    if (!targetMember) {
      return res.status(404).json({ error: "メンバーが見つかりません" });
    }
    if (targetMember.role !== "staff") {
      return res.status(400).json({ error: "スタッフ権限のメンバーのみページ権限を設定できます" });
    }
    const updated = await storage.updateMemberAllowedPages(req.params.id, allowedPages);
    res.json(updated);
  } catch (error) {
    console.error("Failed to update allowed pages:", error);
    res.status(500).json({ error: "ページ権限の更新に失敗しました" });
  }
});

router.delete("/org/members/:id", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(400).json({ error: "組織に所属していません" });
    }
    const currentUser = req.user as { id: string };
    const members = await storage.getOrganizationMembers(orgId);
    const targetMember = members.find(m => m.id === req.params.id);
    if (!targetMember) {
      return res.status(404).json({ error: "メンバーが見つかりません" });
    }
    if (targetMember.userId === currentUser.id) {
      return res.status(400).json({ error: "自分自身を削除することはできません" });
    }
    if (targetMember.role === "system_admin") {
      return res.status(403).json({ error: "システム管理者は削除できません" });
    }
    const removed = await storage.removeMember(req.params.id);
    if (!removed) {
      return res.status(404).json({ error: "メンバーが見つかりません" });
    }
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to remove org member:", error);
    res.status(500).json({ error: "メンバーの削除に失敗しました" });
  }
});

router.get("/admin/plugins", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const allPlugins = await storage.getPlugins();
    res.json(allPlugins);
  } catch (error) {
    console.error("Failed to get plugins:", error);
    res.status(500).json({ error: "プラグイン一覧の取得に失敗しました" });
  }
});

router.post("/admin/plugins", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const parsed = insertPluginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "入力データが不正です", details: parsed.error.errors });
    }
    const plugin = await storage.createPlugin(parsed.data);
    res.status(201).json(plugin);
  } catch (error) {
    console.error("Failed to create plugin:", error);
    res.status(500).json({ error: "プラグインの作成に失敗しました" });
  }
});

router.patch("/admin/plugins/:id", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const updated = await storage.updatePlugin(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ error: "プラグインが見つかりません" });
    }
    res.json(updated);
  } catch (error) {
    console.error("Failed to update plugin:", error);
    res.status(500).json({ error: "プラグインの更新に失敗しました" });
  }
});

router.delete("/admin/plugins/:id", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const deleted = await storage.deletePlugin(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "プラグインが見つかりません" });
    }
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to delete plugin:", error);
    res.status(500).json({ error: "プラグインの削除に失敗しました" });
  }
});

router.get("/admin/settings", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const settings = await storage.getSystemSettings();
    const safeSettings = settings.map(s => ({
      key: s.key,
      hasValue: !!s.value,
      isEncrypted: s.isEncrypted,
      updatedAt: s.updatedAt,
    }));
    res.json(safeSettings);
  } catch (error) {
    console.error("Failed to get settings:", error);
    res.status(500).json({ error: "設定の取得に失敗しました" });
  }
});

router.put("/admin/settings/stripe", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { publishableKey, secretKey, webhookSecret } = req.body;

    if (publishableKey !== undefined) {
      await storage.setSystemSetting("stripe_publishable_key", publishableKey || null, false);
    }
    if (secretKey !== undefined) {
      const { encryptToken } = await import("../encryption");
      const encrypted = secretKey ? encryptToken(secretKey) : null;
      await storage.setSystemSetting("stripe_secret_key", encrypted, true);
    }
    if (webhookSecret !== undefined) {
      const { encryptToken } = await import("../encryption");
      const encrypted = webhookSecret ? encryptToken(webhookSecret) : null;
      await storage.setSystemSetting("stripe_webhook_secret", encrypted, true);
    }

    res.json({ success: true });
  } catch (error) {
    console.error("Failed to update stripe settings:", error);
    res.status(500).json({ error: "Stripe設定の更新に失敗しました" });
  }
});

router.get("/admin/settings/stripe", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const pk = await storage.getSystemSetting("stripe_publishable_key");
    const sk = await storage.getSystemSetting("stripe_secret_key");
    const wh = await storage.getSystemSetting("stripe_webhook_secret");
    res.json({
      hasPublishableKey: !!pk?.value,
      hasSecretKey: !!sk?.value,
      hasWebhookSecret: !!wh?.value,
      publishableKeyPreview: pk?.value ? pk.value.substring(0, 12) + "..." : null,
    });
  } catch (error) {
    console.error("Failed to get stripe settings:", error);
    res.status(500).json({ error: "Stripe設定の取得に失敗しました" });
  }
});

router.get("/organizations/:orgId/plugins", requireAuth, requireOrgMembership, async (req, res) => {
  try {
    const orgPlugins = await storage.getOrganizationPlugins(req.params.orgId);
    res.json(orgPlugins);
  } catch (error) {
    console.error("Failed to get organization plugins:", error);
    res.status(500).json({ error: "プラグイン情報の取得に失敗しました" });
  }
});

router.post("/organizations/:orgId/plugins/:pluginId/enable", requireAuth, requireOrgMembership, requireOrgAdmin, async (req, res) => {
  try {
    const plugin = await storage.getPlugin(req.params.pluginId);
    if (!plugin) {
      return res.status(404).json({ error: "プラグインが見つかりません" });
    }

    if (plugin.monthlyPrice > 0 && !plugin.isCore) {
      const existingSub = await storage.getSubscription(req.params.orgId, req.params.pluginId);
      if (!existingSub || existingSub.status !== "active") {
        return res.status(402).json({ 
          error: "このプラグインは有料です。決済が必要です。",
          requiresPayment: true,
          monthlyPrice: plugin.monthlyPrice,
        });
      }
    }

    const result = await storage.enablePlugin(req.params.orgId, req.params.pluginId);
    res.json(result);
  } catch (error) {
    console.error("Failed to enable plugin:", error);
    res.status(500).json({ error: "プラグインの有効化に失敗しました" });
  }
});

router.post("/organizations/:orgId/plugins/:pluginId/disable", requireAuth, requireOrgMembership, requireOrgAdmin, async (req, res) => {
  try {
    const result = await storage.disablePlugin(req.params.orgId, req.params.pluginId);
    res.json({ success: result });
  } catch (error) {
    console.error("Failed to disable plugin:", error);
    res.status(500).json({ error: "プラグインの無効化に失敗しました" });
  }
});

router.post("/organizations/:orgId/plugins/:pluginId/checkout", requireAuth, requireOrgMembership, requireOrgAdmin, async (req, res) => {
  try {
    const { orgId, pluginId } = req.params;
    const plugin = await storage.getPlugin(pluginId);
    if (!plugin) {
      return res.status(404).json({ error: "プラグインが見つかりません" });
    }
    if (plugin.isCore || plugin.monthlyPrice === 0) {
      await storage.enablePlugin(orgId, pluginId);
      return res.json({ success: true, free: true });
    }

    const { createCheckoutSession } = await import("../services/stripe-service");
    const baseUrl = `${req.protocol}://${req.get("host")}`;
    const result = await createCheckoutSession(
      orgId,
      pluginId,
      plugin.name,
      plugin.monthlyPrice,
      `${baseUrl}/plugin-settings?success=true&plugin=${pluginId}`,
      `${baseUrl}/plugin-settings?cancelled=true&plugin=${pluginId}`,
    );

    if (!result) {
      return res.status(400).json({ error: "Stripe決済が設定されていません。管理者にお問い合わせください。" });
    }

    res.json({ checkoutUrl: result.url, sessionId: result.sessionId });
  } catch (error) {
    console.error("Failed to create checkout session:", error);
    res.status(500).json({ error: "決済セッションの作成に失敗しました" });
  }
});

router.get("/stripe/config", async (req, res) => {
  try {
    const { getStripePublishableKey } = await import("../services/stripe-service");
    const publishableKey = await getStripePublishableKey();
    res.json({ publishableKey, configured: !!publishableKey });
  } catch (error) {
    res.json({ publishableKey: null, configured: false });
  }
});

router.get("/user/plugins", requireAuth, async (req, res) => {
  try {
    const user = req.user as { id: string };
    const memberships = await storage.getMembershipsByUser(user.id);
    if (memberships.length === 0) {
      return res.json({ plugins: [] });
    }
    const orgId = memberships[0].organizationId;
    const orgPlugins = await storage.getOrganizationPlugins(orgId);
    const activePluginIds = orgPlugins
      .filter(p => p.isEnabled)
      .map(p => p.id);
    res.json({ plugins: activePluginIds });
  } catch (error) {
    console.error("Failed to get user plugins:", error);
    res.status(500).json({ error: "プラグイン情報の取得に失敗しました" });
  }
});

router.post("/inquiries", async (req, res) => {
  try {
    const data = insertInquirySchema.parse(req.body);
    const inquiry = await storage.createInquiry(data);
    res.status(201).json(inquiry);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "入力内容に不備があります", details: error.errors });
    }
    console.error("Failed to create inquiry:", error);
    res.status(500).json({ error: "問い合わせの送信に失敗しました" });
  }
});

router.get("/admin/inquiries", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const status = req.query.status as string | undefined;
    const list = await storage.getInquiries(status ? { status } : undefined);
    res.json(list);
  } catch (error) {
    console.error("Failed to fetch inquiries:", error);
    res.status(500).json({ error: "問い合わせの取得に失敗しました" });
  }
});

router.patch("/admin/inquiries/:id/status", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!status || !["unread", "read", "replied", "closed"].includes(status)) {
      return res.status(400).json({ error: "無効なステータスです" });
    }
    const inquiry = await storage.updateInquiryStatus(req.params.id, status);
    if (!inquiry) {
      return res.status(404).json({ error: "問い合わせが見つかりません" });
    }
    res.json(inquiry);
  } catch (error) {
    console.error("Failed to update inquiry status:", error);
    res.status(500).json({ error: "ステータスの更新に失敗しました" });
  }
});

router.use("/v1", createApiV1Router());

router.get("/api-keys", requireAuth, async (req, res) => {
  try {
    const user = req.user as { id: string };
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const keys = await storage.getApiKeys(orgId);
    const safeKeys = keys.map((k) => ({
      ...k,
      keyHash: undefined,
    }));
    res.json(safeKeys);
  } catch (error) {
    res.status(500).json({ error: "APIキーの取得に失敗しました" });
  }
});

router.post("/api-keys", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const user = req.user as { id: string };
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const { name, permissions, rateLimitPerMinute, rateLimitPerDay, expiresAt } = req.body;
    if (!name) return res.status(400).json({ error: "名前は必須です" });

    const { key, prefix, hash } = generateApiKey();
    const apiKey = await storage.createApiKey({
      organizationId: orgId,
      name,
      keyPrefix: prefix,
      keyHash: hash,
      permissions: permissions || ["read:orders", "read:customers", "read:products", "read:analytics"],
      rateLimitPerMinute: rateLimitPerMinute || 60,
      rateLimitPerDay: rateLimitPerDay || 10000,
      isActive: true,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
    });

    res.json({
      ...apiKey,
      keyHash: undefined,
      secretKey: key,
    });
  } catch (error) {
    res.status(500).json({ error: "APIキーの作成に失敗しました" });
  }
});

router.patch("/api-keys/:id", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const user = req.user as { id: string };
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const existing = await storage.getApiKeyById(req.params.id);
    if (!existing || existing.organizationId !== orgId) {
      return res.status(404).json({ error: "APIキーが見つかりません" });
    }

    const updated = await storage.updateApiKey(req.params.id, req.body);
    res.json({ ...updated, keyHash: undefined });
  } catch (error) {
    res.status(500).json({ error: "APIキーの更新に失敗しました" });
  }
});

router.delete("/api-keys/:id", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const user = req.user as { id: string };
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const existing = await storage.getApiKeyById(req.params.id);
    if (!existing || existing.organizationId !== orgId) {
      return res.status(404).json({ error: "APIキーが見つかりません" });
    }

    await storage.deleteApiKey(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "APIキーの削除に失敗しました" });
  }
});

router.get("/api-keys/:id/usage", requireAuth, async (req, res) => {
  try {
    const user = req.user as { id: string };
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const existing = await storage.getApiKeyById(req.params.id);
    if (!existing || existing.organizationId !== orgId) {
      return res.status(404).json({ error: "APIキーが見つかりません" });
    }

    const days = Number(req.query.days) || 30;
    const stats = await storage.getApiKeyUsageStats(req.params.id, days);
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: "使用統計の取得に失敗しました" });
  }
});

router.get("/webhooks", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const webhooks = await storage.getWebhookSubscriptions(orgId);
    res.json(webhooks);
  } catch (error) {
    res.status(500).json({ error: "Webhookの取得に失敗しました" });
  }
});

router.post("/webhooks", isAuthenticated, requireOrgAdmin, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const { name, targetUrl, events } = req.body;
    if (!name || !targetUrl || !events || !Array.isArray(events)) {
      return res.status(400).json({ error: "必須フィールドが不足しています" });
    }

    const crypto = await import("crypto");
    const secret = crypto.randomBytes(32).toString('hex');

    const webhook = await storage.createWebhookSubscription({
      organizationId: orgId,
      name,
      targetUrl,
      secret,
      events,
    });
    res.json(webhook);
  } catch (error) {
    res.status(500).json({ error: "Webhookの作成に失敗しました" });
  }
});

router.patch("/webhooks/:id", isAuthenticated, requireOrgAdmin, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const existing = await storage.getWebhookSubscription(req.params.id);
    if (!existing || existing.organizationId !== orgId) {
      return res.status(404).json({ error: "Webhookが見つかりません" });
    }

    const updated = await storage.updateWebhookSubscription(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: "Webhookが見つかりません" });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: "Webhookの更新に失敗しました" });
  }
});

router.delete("/webhooks/:id", isAuthenticated, requireOrgAdmin, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const existing = await storage.getWebhookSubscription(req.params.id);
    if (!existing || existing.organizationId !== orgId) {
      return res.status(404).json({ error: "Webhookが見つかりません" });
    }

    const deleted = await storage.deleteWebhookSubscription(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Webhookが見つかりません" });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Webhookの削除に失敗しました" });
  }
});

router.get("/webhooks/:id/deliveries", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const existing = await storage.getWebhookSubscription(req.params.id);
    if (!existing || existing.organizationId !== orgId) {
      return res.status(404).json({ error: "Webhookが見つかりません" });
    }

    const limit = Number(req.query.limit) || 50;
    const deliveries = await storage.getWebhookDeliveries(req.params.id, limit);
    res.json(deliveries);
  } catch (error) {
    res.status(500).json({ error: "配信履歴の取得に失敗しました" });
  }
});

router.get("/inventory/snapshots", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const snapshots = await storage.getInventorySnapshots(
      orgId,
      req.query.productId as string | undefined,
      req.query.dateFrom as string | undefined,
      req.query.dateTo as string | undefined,
    );
    res.json(snapshots);
  } catch (error) {
    res.status(500).json({ error: "在庫スナップショットの取得に失敗しました" });
  }
});

router.post("/inventory/snapshots/generate", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const { generateInventorySnapshots } = await import("../services/inventory-history");
    const count = await generateInventorySnapshots(orgId);
    res.json({ generated: count });
  } catch (error) {
    res.status(500).json({ error: "スナップショット生成に失敗しました" });
  }
});

router.get("/inventory/trend/:productId", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const { getInventoryTrend } = await import("../services/inventory-history");
    const days = Number(req.query.days) || 30;
    const trend = await getInventoryTrend(orgId, req.params.productId, days);
    res.json(trend);
  } catch (error) {
    res.status(500).json({ error: "在庫推移の取得に失敗しました" });
  }
});

router.get("/inventory/stockouts", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const stockouts = await storage.getInventoryStockouts(orgId, req.query.productId as string | undefined);
    res.json(stockouts);
  } catch (error) {
    res.status(500).json({ error: "欠品情報の取得に失敗しました" });
  }
});

router.get("/plan", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(403).json({ error: "組織に所属していません" });
    }
    const orgPlan = await getUserOrgPlan(req);
    if (!orgPlan) {
      return res.status(403).json({ error: "組織情報が見つかりません" });
    }
    let usage = await storage.getUsageCounters(orgId);
    if (!usage) {
      usage = await storage.initializeUsageCounters(orgId);
    }
    res.json({
      planType: orgPlan.planType,
      limits: orgPlan.limits,
      usage,
      displayInfo: planDisplayInfo[orgPlan.planType],
    });
  } catch (error) {
    console.error("Failed to get plan info:", error);
    res.status(500).json({ error: "プラン情報の取得に失敗しました" });
  }
});

router.get("/plan/usage", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(403).json({ error: "組織に所属していません" });
    }
    let usage = await storage.getUsageCounters(orgId);
    if (!usage) {
      usage = await storage.initializeUsageCounters(orgId);
    }
    res.json(usage);
  } catch (error) {
    console.error("Failed to get usage counters:", error);
    res.status(500).json({ error: "利用状況の取得に失敗しました" });
  }
});

router.post("/plan/check-limit", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(403).json({ error: "組織に所属していません" });
    }
    const { limitType } = req.body as { limitType: string };
    if (!limitType || !["sku", "mall", "csv", "history", "feature"].includes(limitType)) {
      return res.status(400).json({ error: "limitTypeが不正です (sku | mall | csv | history | feature)" });
    }
    const orgPlan = await getUserOrgPlan(req);
    if (!orgPlan) {
      return res.status(403).json({ error: "組織情報が見つかりません" });
    }
    let usage = await storage.getUsageCounters(orgId);
    if (!usage) {
      usage = await storage.initializeUsageCounters(orgId);
    }
    const { limits, planType } = orgPlan;
    let allowed = true;
    let current = 0;
    let limit = -1;
    switch (limitType) {
      case "sku":
        current = usage.currentSkuCount;
        limit = limits.skuLimit;
        allowed = limit === -1 || current < limit;
        break;
      case "mall":
        current = usage.currentMallCount;
        limit = limits.mallLimit;
        allowed = limit === -1 || current < limit;
        break;
      case "csv":
        current = usage.csvExportCount;
        limit = limits.csvExportMonthly;
        allowed = limit === -1 || current < limit;
        break;
      case "history":
        current = limits.historyDays;
        limit = limits.historyDays;
        allowed = true;
        break;
      case "feature":
        current = 0;
        limit = 0;
        allowed = limits.detailedProfitAnalysis;
        break;
    }
    res.json({ allowed, current, limit, planType });
  } catch (error) {
    console.error("Failed to check limit:", error);
    res.status(500).json({ error: "制限チェックに失敗しました" });
  }
});

router.post("/plan/record-upsell", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(403).json({ error: "組織に所属していません" });
    }
    const { triggerType, triggerDetail } = req.body as { triggerType: string; triggerDetail?: string };
    if (!triggerType) {
      return res.status(400).json({ error: "triggerTypeが必要です" });
    }
    const event = await storage.createBillingEvent({
      organizationId: orgId,
      triggerType: triggerType as any,
      triggerDetail: triggerDetail || null,
      convertedFlag: false,
    });
    res.json(event);
  } catch (error) {
    console.error("Failed to record upsell:", error);
    res.status(500).json({ error: "アップセル記録に失敗しました" });
  }
});

router.patch("/plan/upgrade", requireOrgAdmin, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(403).json({ error: "組織に所属していません" });
    }
    const { planType } = req.body as { planType: string };
    if (!planType || !["free", "standard", "pro"].includes(planType)) {
      return res.status(400).json({ error: "planTypeが不正です (free | standard | pro)" });
    }
    const updated = await storage.updateOrganizationPlan(orgId, planType as PlanType);
    if (!updated) {
      return res.status(404).json({ error: "組織が見つかりません" });
    }
    await storage.createBillingEvent({
      organizationId: orgId,
      triggerType: "plan_upgrade" as any,
      triggerDetail: planType,
      convertedFlag: true,
    });
    res.json(updated);
  } catch (error) {
    console.error("Failed to upgrade plan:", error);
    res.status(500).json({ error: "プラン変更に失敗しました" });
  }
});

router.post("/plan/csv-export-check", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(403).json({ error: "組織に所属していません" });
    }
    const orgPlan = await getUserOrgPlan(req);
    if (!orgPlan) {
      return res.status(403).json({ error: "組織情報が見つかりません" });
    }
    let usage = await storage.getUsageCounters(orgId);
    if (!usage) {
      usage = await storage.initializeUsageCounters(orgId);
    }
    const limit = orgPlan.limits.csvExportMonthly;
    const current = usage.csvExportCount;
    const allowed = limit === -1 || current < limit;
    if (allowed) {
      await storage.incrementCsvExportCount(orgId);
    }
    res.json({ allowed, current: allowed ? current + 1 : current, limit });
  } catch (error) {
    console.error("Failed to check CSV export:", error);
    res.status(500).json({ error: "CSVエクスポートチェックに失敗しました" });
  }
});

export default router;
