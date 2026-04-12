import { Router, type Request, type Response, type NextFunction } from "express";
import express from "express";
import { storage } from "../storage";
import { requireAuth, requireOrgAdmin, requireSystemAdmin, getUserOrgId, getUserOrgRole, getUserOrgPlan, exportLimiter } from "../middleware";
import { isAuthenticated } from "../auth";
import { insertPluginSchema, insertInquirySchema, type PlanType, type PlanLimitsType, type PlanDisplayInfoType, staffPageKeys, staffPermissionLevels, type StaffPagePermission } from "@shared/schema";
import { getPlanConfig, loadPlanConfigs, updatePlanConfig, resetPlanConfig, seedPlanConfigs } from "../services/plan-config-service";
import { z } from "zod";
import { createApiV1Router, generateApiKey } from "../api-v1";
import { createPlanCheckoutSession, cancelPlanSubscription } from "../services/stripe-service";
import { sendCommitRevEvent } from "../lib/commitrev-helper";
import { sendPlanConversionEvent } from "../services/commitrev-service";
import { importCustomersUseCase, importOrdersUseCase, exportOrdersCsv, exportCustomersCsv, exportShipmentsCsv } from "../usecases/import-export-usecases";
import { handleUseCaseError } from "../usecases/helpers/error-handler";

const router = Router();

function validatePagePermissions(pagePermissions: any, allowedPages: string[] | null): StaffPagePermission[] | null {
  if (!pagePermissions || !Array.isArray(pagePermissions)) return null;
  const validPageSet = new Set(staffPageKeys as readonly string[]);
  const validLevelSet = new Set(staffPermissionLevels as readonly string[]);
  const allowedSet = new Set(allowedPages || []);
  return pagePermissions
    .filter((p: any) =>
      p && typeof p === "object" &&
      typeof p.page === "string" && validPageSet.has(p.page) &&
      typeof p.level === "string" && validLevelSet.has(p.level) &&
      allowedSet.has(p.page)
    )
    .map((p: any) => ({ page: p.page, level: p.level })) as StaffPagePermission[];
}

const requirePlugin = (_pluginId: string) => {
  return async (_req: Request, _res: Response, next: NextFunction) => {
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

router.post("/import/customers", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const { rows } = req.body;
    const result = await importCustomersUseCase(orgId, rows);
    res.json(result);
  } catch (error) {
    handleUseCaseError(res, error, "顧客のインポートに失敗しました");
  }
});

router.post("/import/orders", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const { rows } = req.body;
    const result = await importOrdersUseCase(orgId, rows);
    res.json(result);
  } catch (error) {
    handleUseCaseError(res, error, "注文のインポートに失敗しました");
  }
});

router.get("/export/orders", exportLimiter, requireOrgAdmin, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const user = req.user as { id: string };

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
    const filters = {
      platform: platform as string,
      search: search as string,
      dateFrom: dateFrom as string,
      dateTo: dateTo as string,
      minAmount: minAmount ? Number(minAmount) : undefined,
      maxAmount: maxAmount ? Number(maxAmount) : undefined,
      status: status as string,
    };

    let csvRowLimit = -1;
    if (orgId) {
      const orgPlan = await getUserOrgPlan(req);
      if (orgPlan && orgPlan.limits.csvRowLimit !== -1) {
        csvRowLimit = orgPlan.limits.csvRowLimit;
      }
    }

    const csvContent = await exportOrdersCsv(orgId, filters, csvRowLimit);

    await storage.createAuditLog({
      userId: user?.id ?? null,
      action: "export_orders_csv",
      entityType: "organization",
      entityId: orgId ?? null,
      details: { filters, csvRowLimit },
      ipAddress: req.ip ?? null,
      userAgent: req.headers["user-agent"] ?? null,
    });

    const bom = "\uFEFF";
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename=orders_${new Date().toISOString().split("T")[0]}.csv`);
    res.send(bom + csvContent);
  } catch (error) {
    console.error("Failed to export orders:", error);
    res.status(500).json({ error: "注文データのエクスポートに失敗しました" });
  }
});

router.get("/export/customers", exportLimiter, requireOrgAdmin, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const user = req.user as { id: string };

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

    let csvRowLimit = -1;
    if (orgId) {
      const orgPlan = await getUserOrgPlan(req);
      if (orgPlan && orgPlan.limits.csvRowLimit !== -1) {
        csvRowLimit = orgPlan.limits.csvRowLimit;
      }
    }

    const csvContent = await exportCustomersCsv(orgId, csvRowLimit);

    await storage.createAuditLog({
      userId: user?.id ?? null,
      action: "export_customers_csv",
      entityType: "organization",
      entityId: orgId ?? null,
      details: { csvRowLimit },
      ipAddress: req.ip ?? null,
      userAgent: req.headers["user-agent"] ?? null,
    });

    const bom = "\uFEFF";
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename=customers_${new Date().toISOString().split("T")[0]}.csv`);
    res.send(bom + csvContent);
  } catch (error) {
    console.error("Failed to export customers:", error);
    res.status(500).json({ error: "顧客データのエクスポートに失敗しました" });
  }
});

router.get("/export/shipments", exportLimiter, requireOrgAdmin, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const user = req.user as { id: string };
    const csvContent = await exportShipmentsCsv(orgId);

    await storage.createAuditLog({
      userId: user?.id ?? null,
      action: "export_shipments_csv",
      entityType: "organization",
      entityId: orgId ?? null,
      details: {},
      ipAddress: req.ip ?? null,
      userAgent: req.headers["user-agent"] ?? null,
    });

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
    const pagePermissions = role === "staff" ? (info?.pagePermissions || null) : null;
    const allowedPages = role === "staff" ? (info?.allowedPages || []) : null;
    res.json({
      role,
      organizationId: info?.orgId || null,
      allowedPages,
      pagePermissions,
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
    const addMemberSchema = z.object({
      userId: z.string().min(1, "ユーザーIDは必須です"),
      role: z.enum(["org_admin", "staff", "member"], { errorMap: () => ({ message: "無効なロールです" }) }),
    });
    const parsed = addMemberSchema.safeParse(req.body);
    if (!parsed.success) {
      const msg = Object.values(parsed.error.flatten().fieldErrors).flat()[0] || "入力内容を確認してください";
      return res.status(400).json({ error: msg });
    }
    const { userId, role } = parsed.data;
    const existing = await storage.getUserRole(userId, orgId);
    if (existing) {
      return res.status(400).json({ error: "このユーザーは既にメンバーです" });
    }
    const member = await storage.addMember({
      organizationId: orgId,
      userId,
      role,
    });
    storage.trackActivity(orgId, "member_invited").catch(() => {});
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
    const { role, allowedPages, pagePermissions } = req.body;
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
    const validatedPerms = validatePagePermissions(pagePermissions, allowedPages);
    const updated = await storage.updateMemberRole(
      req.params.id,
      role,
      role === "staff" ? (allowedPages || []) : null,
      role === "staff" ? validatedPerms : null
    );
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
    const { allowedPages, pagePermissions } = req.body;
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
    const validatedPerms = validatePagePermissions(pagePermissions, allowedPages);
    const updated = await storage.updateMemberAllowedPages(req.params.id, allowedPages, validatedPerms);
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

router.put("/admin/settings/openai", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { apiKey } = req.body;

    if (apiKey !== undefined) {
      const { encryptToken } = await import("../encryption");
      const encrypted = apiKey ? encryptToken(apiKey) : null;
      await storage.setSystemSetting("openai_api_key", encrypted, true);
    }

    res.json({ success: true });
  } catch (error) {
    console.error("Failed to update OpenAI settings:", error);
    res.status(500).json({ error: "OpenAI設定の更新に失敗しました" });
  }
});

router.get("/admin/settings/openai", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const apiKeySetting = await storage.getSystemSetting("openai_api_key");
    res.json({
      hasApiKey: !!apiKeySetting?.value,
      apiKeyPreview: apiKeySetting?.value ? "sk-...(" + "設定済み" + ")" : null,
    });
  } catch (error) {
    console.error("Failed to get OpenAI settings:", error);
    res.status(500).json({ error: "OpenAI設定の取得に失敗しました" });
  }
});

router.put("/admin/settings/amazon-sp-api", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { clientId, clientSecret, awsAccessKeyId, awsSecretAccessKey, applicationId } = req.body;
    const { encryptToken } = await import("../encryption");

    if (clientId !== undefined) {
      await storage.setSystemSetting("sp_api_client_id", clientId || null, false);
    }
    if (clientSecret !== undefined) {
      const encrypted = clientSecret ? encryptToken(clientSecret) : null;
      await storage.setSystemSetting("sp_api_client_secret", encrypted as string | null, true);
    }
    if (awsAccessKeyId !== undefined) {
      await storage.setSystemSetting("sp_api_aws_access_key", awsAccessKeyId || null, false);
    }
    if (awsSecretAccessKey !== undefined) {
      const encrypted = awsSecretAccessKey ? encryptToken(awsSecretAccessKey) : null;
      await storage.setSystemSetting("sp_api_aws_secret_key", encrypted as string | null, true);
    }
    if (applicationId !== undefined) {
      await storage.setSystemSetting("sp_api_application_id", applicationId || null, false);
    }

    res.json({ success: true });
  } catch (error) {
    console.error("Failed to update Amazon SP-API settings:", error);
    res.status(500).json({ error: "Amazon SP-API設定の更新に失敗しました" });
  }
});

router.get("/admin/settings/amazon-sp-api", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const clientId = await storage.getSystemSetting("sp_api_client_id");
    const clientSecret = await storage.getSystemSetting("sp_api_client_secret");
    const awsAccessKeyId = await storage.getSystemSetting("sp_api_aws_access_key");
    const awsSecretAccessKey = await storage.getSystemSetting("sp_api_aws_secret_key");
    const applicationId = await storage.getSystemSetting("sp_api_application_id");
    res.json({
      hasClientId: !!clientId?.value,
      hasClientSecret: !!clientSecret?.value,
      hasAwsAccessKeyId: !!awsAccessKeyId?.value,
      hasAwsSecretAccessKey: !!awsSecretAccessKey?.value,
      hasApplicationId: !!applicationId?.value,
      clientIdPreview: clientId?.value ? clientId.value.substring(0, 20) + "..." : null,
      awsAccessKeyIdPreview: awsAccessKeyId?.value ? awsAccessKeyId.value.substring(0, 8) + "..." : null,
      applicationIdPreview: applicationId?.value ? applicationId.value.substring(0, 30) + "..." : null,
    });
  } catch (error) {
    console.error("Failed to get Amazon SP-API settings:", error);
    res.status(500).json({ error: "Amazon SP-API設定の取得に失敗しました" });
  }
});

router.put("/admin/settings/smtp", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { host, port, secure, username, password, fromEmail, fromName } = req.body;
    const { encryptToken } = await import("../encryption");

    if (host) await storage.setSystemSetting("smtp_host", host, false);
    if (port !== undefined) await storage.setSystemSetting("smtp_port", String(port), false);
    if (secure !== undefined) await storage.setSystemSetting("smtp_secure", String(secure), false);
    if (username) await storage.setSystemSetting("smtp_username", username, false);
    if (password) {
      const encrypted = encryptToken(password);
      await storage.setSystemSetting("smtp_password", encrypted, true);
    }
    if (fromEmail) await storage.setSystemSetting("smtp_from_email", fromEmail, false);
    if (fromName) await storage.setSystemSetting("smtp_from_name", fromName, false);

    res.json({ success: true });
  } catch (error) {
    console.error("Failed to save default SMTP settings:", error);
    res.status(500).json({ error: "デフォルトSMTP設定の保存に失敗しました" });
  }
});

router.get("/admin/settings/smtp", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const host = await storage.getSystemSetting("smtp_host");
    const port = await storage.getSystemSetting("smtp_port");
    const secure = await storage.getSystemSetting("smtp_secure");
    const username = await storage.getSystemSetting("smtp_username");
    const password = await storage.getSystemSetting("smtp_password");
    const fromEmail = await storage.getSystemSetting("smtp_from_email");
    const fromName = await storage.getSystemSetting("smtp_from_name");

    res.json({
      host: host?.value || "",
      port: port?.value ? parseInt(port.value) : 587,
      secure: secure?.value === "true",
      username: username?.value || "",
      hasPassword: !!password?.value,
      fromEmail: fromEmail?.value || "",
      fromName: fromName?.value || "",
    });
  } catch (error) {
    console.error("Failed to get default SMTP settings:", error);
    res.status(500).json({ error: "デフォルトSMTP設定の取得に失敗しました" });
  }
});

router.post("/admin/settings/smtp/test", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { decryptToken } = await import("../encryption");
    const nodemailer = await import("nodemailer");

    const host = await storage.getSystemSetting("smtp_host");
    const port = await storage.getSystemSetting("smtp_port");
    const secure = await storage.getSystemSetting("smtp_secure");
    const username = await storage.getSystemSetting("smtp_username");
    const password = await storage.getSystemSetting("smtp_password");

    if (!host?.value || !username?.value || !password?.value) {
      return res.status(400).json({ error: "SMTP設定が不完全です" });
    }

    const decryptedPassword = decryptToken(password.value);
    const transporter = nodemailer.default.createTransport({
      host: host.value,
      port: port?.value ? parseInt(port.value) : 587,
      secure: secure?.value === "true",
      auth: { user: username.value, pass: decryptedPassword },
    });

    await transporter.verify();
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: `接続テスト失敗: ${error.message}` });
  }
});

const AUTOREPLY_KEYS = [
  "autoreply_application_subject",
  "autoreply_application_body",
  "autoreply_consultation_subject",
  "autoreply_consultation_body",
] as const;

router.get("/admin/settings/autoreply-templates", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const result: Record<string, string> = {};
    for (const key of AUTOREPLY_KEYS) {
      const setting = await storage.getSystemSetting(key);
      result[key] = setting?.value || "";
    }
    res.json(result);
  } catch (error) {
    console.error("Failed to get autoreply templates:", error);
    res.status(500).json({ error: "自動返信テンプレートの取得に失敗しました" });
  }
});

router.put("/admin/settings/autoreply-templates", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    for (const key of AUTOREPLY_KEYS) {
      if (req.body[key] !== undefined) {
        await storage.setSystemSetting(key, req.body[key] || null, false);
      }
    }
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to save autoreply templates:", error);
    res.status(500).json({ error: "自動返信テンプレートの保存に失敗しました" });
  }
});

router.get("/settings/amazon-sp-api/status", requireAuth, async (req, res) => {
  try {
    const { decryptToken } = await import("../encryption");
    const clientId = await storage.getSystemSetting("sp_api_client_id");
    const clientSecret = await storage.getSystemSetting("sp_api_client_secret");
    const awsAccessKeyId = await storage.getSystemSetting("sp_api_aws_access_key");
    const awsSecretAccessKey = await storage.getSystemSetting("sp_api_aws_secret_key");

    const hasClientId = !!(clientId?.value);
    const hasAwsAccessKeyId = !!(awsAccessKeyId?.value);
    const hasClientSecret = !!(clientSecret?.value && (clientSecret.isEncrypted ? decryptToken(clientSecret.value) : clientSecret.value));
    const hasAwsSecretAccessKey = !!(awsSecretAccessKey?.value && (awsSecretAccessKey.isEncrypted ? decryptToken(awsSecretAccessKey.value) : awsSecretAccessKey.value));

    const isConfigured = hasClientId && hasClientSecret && hasAwsAccessKeyId && hasAwsSecretAccessKey;

    const applicationId = await storage.getSystemSetting("sp_api_application_id");
    const hasApplicationId = !!(applicationId?.value);

    res.json({ systemCredentialsConfigured: isConfigured, hasApplicationId, oauthSupported: isConfigured && hasApplicationId });
  } catch (error) {
    res.json({ systemCredentialsConfigured: false, hasApplicationId: false, oauthSupported: false });
  }
});

router.get("/amazon/oauth/initiate", requireAuth, async (req, res) => {
  try {
    const { storeId } = req.query;
    if (!storeId || typeof storeId !== "string") {
      return res.status(400).json({ error: "storeIdが必要です" });
    }

    const orgId = await getUserOrgId(req);
    const store = await storage.getStore(storeId);
    if (!store || store.organizationId !== orgId) {
      return res.status(404).json({ error: "店舗が見つかりません" });
    }

    const platform = store.platform as string;
    if (platform !== "amazon_jp" && platform !== "amazon_us") {
      return res.status(400).json({ error: "Amazon店舗ではありません" });
    }

    const { encryptToken } = await import("../encryption");
    const applicationId = await storage.getSystemSetting("sp_api_application_id");
    if (!applicationId?.value) {
      return res.status(400).json({ error: "Application IDが設定されていません。システム管理者に連絡してください。" });
    }

    const crypto = await import("crypto");
    const nonce = crypto.default.randomBytes(16).toString("hex");
    await storage.setSystemSetting(`oauth_nonce_${nonce}`, "1", false);

    const user = req.user as { id: string };
    const stateData = JSON.stringify({ storeId, userId: user.id, orgId, platform, ts: Date.now(), nonce });
    const encryptedState = encryptToken(stateData);

    const sellerCentralDomain = platform === "amazon_jp"
      ? "sellercentral.amazon.co.jp"
      : "sellercentral.amazon.com";

    const protocol = req.headers["x-forwarded-proto"] || req.protocol;
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const redirectUri = `${protocol}://${host}/api/amazon/oauth/callback`;

    const authUrl = `https://${sellerCentralDomain}/apps/authorize/consent?application_id=${encodeURIComponent(applicationId.value)}&state=${encodeURIComponent(encryptedState!)}&redirect_uri=${encodeURIComponent(redirectUri)}&version=beta`;

    res.json({ authUrl });
  } catch (error: any) {
    console.error("Amazon OAuth initiate error:", error);
    res.status(500).json({ error: "OAuth認可URLの生成に失敗しました" });
  }
});

router.get("/amazon/oauth/callback", async (req, res) => {
  try {
    const { state, spapi_oauth_code, selling_partner_id } = req.query;

    if (!state || !spapi_oauth_code) {
      return res.status(400).send(renderOAuthResultPage(false, "認可パラメータが不足しています"));
    }

    const { decryptToken } = await import("../encryption");

    let stateData: { storeId: string; userId: string; orgId: string; platform: string; ts: number; nonce: string };
    try {
      const decrypted = decryptToken(state as string);
      stateData = JSON.parse(decrypted);
    } catch {
      return res.status(400).send(renderOAuthResultPage(false, "無効なstateパラメータです"));
    }

    if (!stateData.nonce) {
      return res.status(400).send(renderOAuthResultPage(false, "無効なstateパラメータです"));
    }

    const storedNonce = await storage.getSystemSetting(`oauth_nonce_${stateData.nonce}`);
    if (!storedNonce?.value) {
      return res.status(400).send(renderOAuthResultPage(false, "この認可URLは既に使用済みか無効です。再度お試しください。"));
    }
    await storage.setSystemSetting(`oauth_nonce_${stateData.nonce}`, null, false);

    const elapsed = Date.now() - stateData.ts;
    if (elapsed > 10 * 60 * 1000) {
      return res.status(400).send(renderOAuthResultPage(false, "認可URLの有効期限が切れました。再度お試しください。"));
    }

    const store = await storage.getStore(stateData.storeId);
    if (!store || store.organizationId !== stateData.orgId) {
      return res.status(400).send(renderOAuthResultPage(false, "店舗の検証に失敗しました"));
    }

    const clientIdSetting = await storage.getSystemSetting("sp_api_client_id");
    const clientSecretSetting = await storage.getSystemSetting("sp_api_client_secret");

    if (!clientIdSetting?.value || !clientSecretSetting?.value) {
      return res.status(500).send(renderOAuthResultPage(false, "システムSP-API設定が不完全です"));
    }

    const clientId = clientIdSetting.value;
    const clientSecret = clientSecretSetting.isEncrypted
      ? decryptToken(clientSecretSetting.value)
      : clientSecretSetting.value;

    const tokenResponse = await fetch("https://api.amazon.com/auth/o2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code: spapi_oauth_code as string,
        client_id: clientId,
        client_secret: clientSecret,
      }),
    });

    if (!tokenResponse.ok) {
      const errBody = await tokenResponse.text();
      console.error("Amazon OAuth token exchange failed:", errBody);
      return res.status(400).send(renderOAuthResultPage(false, "Refresh Tokenの取得に失敗しました。再度お試しください。"));
    }

    const tokenData = await tokenResponse.json() as { refresh_token: string; access_token: string };

    const sellerId = (selling_partner_id as string) || "";
    const credentials: Record<string, unknown> = {
      sellerId,
      refreshToken: tokenData.refresh_token,
    };

    const { encryptCredentials } = await import("../usecases/helpers/credential-helpers");
    const encrypted = encryptCredentials(credentials);

    if (store) {
      await storage.upsertConnection({
        storeId: store.id,
        accessToken: encrypted.accessToken || store.connection?.accessToken || null,
        refreshToken: encrypted.refreshToken || store.connection?.refreshToken || null,
        tokenExpiresAt: store.connection?.tokenExpiresAt || null,
        webhookSecret: store.connection?.webhookSecret || null,
        additionalData: encrypted,
        lastSyncAt: store.connection?.lastSyncAt || null,
      });

      if (sellerId) {
        await storage.updateStore(store.id, { name: store.name || `Amazon ${sellerId}` });
      }

      await storage.createSyncLog({
        storeId: store.id,
        action: "credentials_updated",
        status: "success",
        message: "OAuth認可によりRefresh Tokenを自動取得しました",
        details: { platform: store.platform, method: "oauth" },
        duration: null,
        recordsProcessed: null,
      });
    }

    return res.send(renderOAuthResultPage(true, "Amazon接続が完了しました"));
  } catch (error: any) {
    console.error("Amazon OAuth callback error:", error);
    return res.status(500).send(renderOAuthResultPage(false, "OAuth処理中にエラーが発生しました"));
  }
});

function renderOAuthResultPage(success: boolean, message: string, messageType: string = "amazon-oauth-result"): string {
  const icon = success
    ? '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#16a34a" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'
    : '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#dc2626" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';
  const platformTitles: Record<string, string> = {
    "base-oauth-result": "BASE認可",
    "amazon-oauth-result": "Amazon認可",
    "shopify-oauth-result": "Shopify認可",
    "ebay-oauth-result": "eBay認可",
    "etsy-oauth-result": "Etsy認可",
    "colorme-oauth-result": "カラーミーショップ認可",
  };
  const title = `${platformTitles[messageType] || "OAuth認可"} - ESCMS`;
  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #f8fafc; }
    .card { background: white; border-radius: 12px; padding: 40px; text-align: center; box-shadow: 0 4px 6px -1px rgba(0,0,0,.1); max-width: 400px; }
    .icon { margin-bottom: 16px; display: flex; justify-content: center; }
    .message { font-size: 18px; font-weight: 600; color: ${success ? '#16a34a' : '#dc2626'}; margin-bottom: 8px; }
    .sub { font-size: 14px; color: #64748b; margin-bottom: 24px; }
    button { background: #2563eb; color: white; border: none; padding: 10px 24px; border-radius: 8px; font-size: 14px; cursor: pointer; }
    button:hover { background: #1d4ed8; }
  </style>
</head>
<body>
  <div class="card">
    <div class="icon">${icon}</div>
    <div class="message">${message}</div>
    <div class="sub">${success ? 'このウィンドウを閉じてESCMSに戻ってください。' : '問題が続く場合は管理者にお問い合わせください。'}</div>
    <button onclick="window.close()">閉じる</button>
  </div>
  <script>
    if (window.opener) {
      try {
        window.opener.postMessage({ type: '${messageType}', success: ${success} }, window.location.origin);
      } catch(e) {}
    }
  </script>
</body>
</html>`;
}

router.put("/admin/settings/base-api", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { clientId, clientSecret } = req.body;
    const { encryptToken } = await import("../encryption");

    if (clientId !== undefined) {
      await storage.setSystemSetting("base_api_client_id", clientId || null, false);
    }
    if (clientSecret !== undefined) {
      const encrypted = clientSecret ? encryptToken(clientSecret) : null;
      await storage.setSystemSetting("base_api_client_secret", encrypted as string | null, true);
    }

    res.json({ success: true });
  } catch (error) {
    console.error("Failed to update BASE API settings:", error);
    res.status(500).json({ error: "BASE API設定の更新に失敗しました" });
  }
});

router.get("/admin/settings/base-api", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const clientId = await storage.getSystemSetting("base_api_client_id");
    const clientSecret = await storage.getSystemSetting("base_api_client_secret");
    res.json({
      hasClientId: !!clientId?.value,
      hasClientSecret: !!clientSecret?.value,
      clientIdPreview: clientId?.value ? clientId.value.substring(0, 20) + "..." : null,
    });
  } catch (error) {
    console.error("Failed to get BASE API settings:", error);
    res.status(500).json({ error: "BASE API設定の取得に失敗しました" });
  }
});

router.get("/settings/base-api/status", requireAuth, async (req, res) => {
  try {
    const { decryptToken } = await import("../encryption");
    const clientId = await storage.getSystemSetting("base_api_client_id");
    const clientSecret = await storage.getSystemSetting("base_api_client_secret");

    const hasClientId = !!(clientId?.value);
    const hasClientSecret = !!(clientSecret?.value && (clientSecret.isEncrypted ? decryptToken(clientSecret.value) : clientSecret.value));

    const isConfigured = hasClientId && hasClientSecret;
    res.json({ systemCredentialsConfigured: isConfigured, oauthSupported: isConfigured });
  } catch (error) {
    res.json({ systemCredentialsConfigured: false, oauthSupported: false });
  }
});

router.get("/base/oauth/initiate", requireAuth, async (req, res) => {
  try {
    const { storeId } = req.query;
    if (!storeId || typeof storeId !== "string") {
      return res.status(400).json({ error: "storeIdが必要です" });
    }

    const orgId = await getUserOrgId(req);
    const store = await storage.getStore(storeId);
    if (!store || store.organizationId !== orgId) {
      return res.status(404).json({ error: "店舗が見つかりません" });
    }

    if (store.platform !== "base") {
      return res.status(400).json({ error: "BASE店舗ではありません" });
    }

    const { encryptToken, decryptToken } = await import("../encryption");
    const clientIdSetting = await storage.getSystemSetting("base_api_client_id");
    if (!clientIdSetting?.value) {
      return res.status(400).json({ error: "BASE Client IDが設定されていません。システム管理者に連絡してください。" });
    }

    const crypto = await import("crypto");
    const nonce = crypto.default.randomBytes(16).toString("hex");
    await storage.setSystemSetting(`oauth_nonce_base_${nonce}`, "1", false);

    const user = req.user as { id: string };
    const stateData = JSON.stringify({ storeId, userId: user.id, orgId, platform: "base", ts: Date.now(), nonce });
    const encryptedState = encryptToken(stateData);

    const protocol = req.headers["x-forwarded-proto"] || req.protocol;
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const redirectUri = `${protocol}://${host}/api/base/oauth/callback`;

    const scope = "read_orders read_items write_items read_users";
    const authUrl = `https://api.thebase.in/1/oauth/authorize?response_type=code&client_id=${encodeURIComponent(clientIdSetting.value)}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${encodeURIComponent(scope)}&state=${encodeURIComponent(encryptedState!)}`;

    res.json({ authUrl });
  } catch (error: any) {
    console.error("BASE OAuth initiate error:", error);
    res.status(500).json({ error: "OAuth認可URLの生成に失敗しました" });
  }
});

router.get("/base/oauth/callback", async (req, res) => {
  try {
    const { state, code } = req.query;

    if (!state || !code) {
      return res.status(400).send(renderOAuthResultPage(false, "認可パラメータが不足しています", "base-oauth-result"));
    }

    const { decryptToken, encryptToken } = await import("../encryption");

    let stateData: { storeId: string; userId: string; orgId: string; platform: string; ts: number; nonce: string };
    try {
      const decrypted = decryptToken(state as string);
      stateData = JSON.parse(decrypted);
    } catch {
      return res.status(400).send(renderOAuthResultPage(false, "無効なstateパラメータです", "base-oauth-result"));
    }

    if (!stateData.nonce) {
      return res.status(400).send(renderOAuthResultPage(false, "無効なstateパラメータです", "base-oauth-result"));
    }

    const storedNonce = await storage.getSystemSetting(`oauth_nonce_base_${stateData.nonce}`);
    if (!storedNonce?.value) {
      return res.status(400).send(renderOAuthResultPage(false, "この認可URLは既に使用済みか無効です。再度お試しください。", "base-oauth-result"));
    }
    await storage.setSystemSetting(`oauth_nonce_base_${stateData.nonce}`, null, false);

    const elapsed = Date.now() - stateData.ts;
    if (elapsed > 10 * 60 * 1000) {
      return res.status(400).send(renderOAuthResultPage(false, "認可URLの有効期限が切れました。再度お試しください。", "base-oauth-result"));
    }

    const store = await storage.getStore(stateData.storeId);
    if (!store || store.organizationId !== stateData.orgId) {
      return res.status(400).send(renderOAuthResultPage(false, "店舗の検証に失敗しました", "base-oauth-result"));
    }

    const clientIdSetting = await storage.getSystemSetting("base_api_client_id");
    const clientSecretSetting = await storage.getSystemSetting("base_api_client_secret");

    if (!clientIdSetting?.value || !clientSecretSetting?.value) {
      return res.status(500).send(renderOAuthResultPage(false, "システムBASE API設定が不完全です", "base-oauth-result"));
    }

    const clientId = clientIdSetting.value;
    const clientSecret = clientSecretSetting.isEncrypted
      ? decryptToken(clientSecretSetting.value)
      : clientSecretSetting.value;

    const protocol = req.headers["x-forwarded-proto"] || req.protocol;
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const redirectUri = `${protocol}://${host}/api/base/oauth/callback`;

    const tokenResponse = await fetch("https://api.thebase.in/1/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: clientId,
        client_secret: clientSecret,
        code: code as string,
        redirect_uri: redirectUri,
      }),
    });

    if (!tokenResponse.ok) {
      const errBody = await tokenResponse.text();
      console.error("BASE OAuth token exchange failed:", errBody);
      return res.status(400).send(renderOAuthResultPage(false, "アクセストークンの取得に失敗しました。再度お試しください。", "base-oauth-result"));
    }

    const tokenData = await tokenResponse.json() as { access_token: string; refresh_token: string };

    const { encryptCredentials } = await import("../usecases/helpers/credential-helpers");
    const credentials: Record<string, unknown> = {
      clientId,
      clientSecret,
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token,
    };
    const encrypted = encryptCredentials(credentials);

    await storage.upsertConnection({
      storeId: store.id,
      accessToken: encrypted.accessToken || null,
      refreshToken: encrypted.refreshToken || null,
      tokenExpiresAt: null,
      webhookSecret: store.connection?.webhookSecret || null,
      additionalData: encrypted,
      lastSyncAt: store.connection?.lastSyncAt || null,
    });

    await storage.createSyncLog({
      storeId: store.id,
      action: "credentials_updated",
      status: "success",
      message: "BASE OAuth認可によりアクセストークンを自動取得しました",
      details: { platform: "base", method: "oauth" },
      duration: null,
      recordsProcessed: null,
    });

    return res.send(renderOAuthResultPage(true, "BASE接続が完了しました", "base-oauth-result"));
  } catch (error: any) {
    console.error("BASE OAuth callback error:", error);
    return res.status(500).send(renderOAuthResultPage(false, "OAuth処理中にエラーが発生しました", "base-oauth-result"));
  }
});

// ==================== Shopify API System Settings ====================
router.put("/admin/settings/shopify-api", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { clientId, clientSecret } = req.body;
    const { encryptToken } = await import("../encryption");
    if (clientId !== undefined) {
      await storage.setSystemSetting("shopify_api_client_id", clientId || null, false);
    }
    if (clientSecret !== undefined) {
      const encrypted = clientSecret ? encryptToken(clientSecret) : null;
      await storage.setSystemSetting("shopify_api_client_secret", encrypted as string | null, true);
    }
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to update Shopify API settings:", error);
    res.status(500).json({ error: "Shopify API設定の更新に失敗しました" });
  }
});

router.get("/admin/settings/shopify-api", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const clientId = await storage.getSystemSetting("shopify_api_client_id");
    const clientSecret = await storage.getSystemSetting("shopify_api_client_secret");
    res.json({
      hasClientId: !!clientId?.value,
      hasClientSecret: !!clientSecret?.value,
      clientIdPreview: clientId?.value ? clientId.value.substring(0, 20) + "..." : null,
    });
  } catch (error) {
    res.status(500).json({ error: "Shopify API設定の取得に失敗しました" });
  }
});

router.get("/settings/shopify-api/status", requireAuth, async (req, res) => {
  try {
    const { decryptToken } = await import("../encryption");
    const clientId = await storage.getSystemSetting("shopify_api_client_id");
    const clientSecret = await storage.getSystemSetting("shopify_api_client_secret");
    const hasClientId = !!(clientId?.value);
    const hasClientSecret = !!(clientSecret?.value && (clientSecret.isEncrypted ? decryptToken(clientSecret.value) : clientSecret.value));
    const isConfigured = hasClientId && hasClientSecret;
    res.json({ systemCredentialsConfigured: isConfigured, oauthSupported: isConfigured });
  } catch (error) {
    res.json({ systemCredentialsConfigured: false, oauthSupported: false });
  }
});

router.get("/shopify/oauth/initiate", requireAuth, async (req, res) => {
  try {
    const { storeId, shopDomain } = req.query;
    if (!storeId || typeof storeId !== "string") {
      return res.status(400).json({ error: "storeIdが必要です" });
    }
    if (!shopDomain || typeof shopDomain !== "string") {
      return res.status(400).json({ error: "shopDomainが必要です" });
    }

    const orgId = await getUserOrgId(req);
    const store = await storage.getStore(storeId);
    if (!store || store.organizationId !== orgId) {
      return res.status(404).json({ error: "店舗が見つかりません" });
    }
    if (store.platform !== "shopify") {
      return res.status(400).json({ error: "Shopify店舗ではありません" });
    }

    const { encryptToken, decryptToken } = await import("../encryption");
    const clientIdSetting = await storage.getSystemSetting("shopify_api_client_id");
    const clientSecretSetting = await storage.getSystemSetting("shopify_api_client_secret");
    if (!clientIdSetting?.value || !clientSecretSetting?.value) {
      return res.status(400).json({ error: "Shopify API設定がされていません。システム管理者に連絡してください。" });
    }

    const crypto = await import("crypto");
    const nonce = crypto.default.randomBytes(16).toString("hex");
    await storage.setSystemSetting(`oauth_nonce_shopify_${nonce}`, "1", false);

    const user = req.user as { id: string };
    const stateData = JSON.stringify({ storeId, userId: user.id, orgId, platform: "shopify", shopDomain, ts: Date.now(), nonce });
    const encryptedState = encryptToken(stateData);

    const protocol = req.headers["x-forwarded-proto"] || req.protocol;
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const redirectUri = `${protocol}://${host}/api/shopify/oauth/callback`;

    const scopes = "read_products,write_products,read_orders,write_orders,read_customers,read_inventory,write_inventory,read_shipping,write_shipping,read_fulfillments,write_fulfillments";
    const { generateShopifyAuthUrl } = await import("../services/shopify-oauth");
    const authUrl = generateShopifyAuthUrl(shopDomain, {
      clientId: clientIdSetting.value,
      clientSecret: "",
      scopes: scopes.split(","),
      redirectUri,
    }, encryptedState!);

    res.json({ authUrl });
  } catch (error: any) {
    console.error("Shopify OAuth initiate error:", error);
    res.status(500).json({ error: "OAuth認可URLの生成に失敗しました" });
  }
});

router.get("/shopify/oauth/callback", async (req, res) => {
  try {
    const { state, code, shop } = req.query;
    if (!state || !code) {
      return res.status(400).send(renderOAuthResultPage(false, "認可パラメータが不足しています", "shopify-oauth-result"));
    }

    const { decryptToken, encryptToken } = await import("../encryption");
    let stateData: { storeId: string; userId: string; orgId: string; platform: string; shopDomain: string; ts: number; nonce: string };
    try {
      const decrypted = decryptToken(state as string);
      stateData = JSON.parse(decrypted);
    } catch {
      return res.status(400).send(renderOAuthResultPage(false, "無効なstateパラメータです", "shopify-oauth-result"));
    }

    if (!stateData.nonce) {
      return res.status(400).send(renderOAuthResultPage(false, "無効なstateパラメータです", "shopify-oauth-result"));
    }
    const storedNonce = await storage.getSystemSetting(`oauth_nonce_shopify_${stateData.nonce}`);
    if (!storedNonce?.value) {
      return res.status(400).send(renderOAuthResultPage(false, "この認可URLは既に使用済みか無効です。", "shopify-oauth-result"));
    }
    await storage.setSystemSetting(`oauth_nonce_shopify_${stateData.nonce}`, null, false);

    const elapsed = Date.now() - stateData.ts;
    if (elapsed > 10 * 60 * 1000) {
      return res.status(400).send(renderOAuthResultPage(false, "認可URLの有効期限が切れました。", "shopify-oauth-result"));
    }

    const store = await storage.getStore(stateData.storeId);
    if (!store || store.organizationId !== stateData.orgId) {
      return res.status(400).send(renderOAuthResultPage(false, "店舗の検証に失敗しました", "shopify-oauth-result"));
    }

    const clientIdSetting = await storage.getSystemSetting("shopify_api_client_id");
    const clientSecretSetting = await storage.getSystemSetting("shopify_api_client_secret");
    if (!clientIdSetting?.value || !clientSecretSetting?.value) {
      return res.status(500).send(renderOAuthResultPage(false, "システムShopify API設定が不完全です", "shopify-oauth-result"));
    }

    const clientSecret = clientSecretSetting.isEncrypted
      ? decryptToken(clientSecretSetting.value)
      : clientSecretSetting.value;

    const shopDomain = (shop as string) || stateData.shopDomain;

    const { exchangeShopifyCode } = await import("../services/shopify-oauth");
    const tokens = await exchangeShopifyCode(shopDomain, code as string, {
      clientId: clientIdSetting.value,
      clientSecret,
      scopes: [],
      redirectUri: "",
    });

    const { encryptCredentials } = await import("../usecases/helpers/credential-helpers");
    const credentials: Record<string, unknown> = {
      shopDomain,
      accessToken: tokens.accessToken,
    };
    const encrypted = encryptCredentials(credentials);

    await storage.upsertConnection({
      storeId: store.id,
      accessToken: encrypted.accessToken || null,
      refreshToken: null,
      tokenExpiresAt: null,
      webhookSecret: store.connection?.webhookSecret || null,
      additionalData: encrypted,
      lastSyncAt: store.connection?.lastSyncAt || null,
    });

    await storage.createSyncLog({
      storeId: store.id,
      action: "credentials_updated",
      status: "success",
      message: "Shopify OAuth認可によりアクセストークンを自動取得しました",
      details: { platform: "shopify", method: "oauth" },
      duration: null,
      recordsProcessed: null,
    });

    return res.send(renderOAuthResultPage(true, "Shopify接続が完了しました", "shopify-oauth-result"));
  } catch (error: any) {
    console.error("Shopify OAuth callback error:", error);
    return res.status(500).send(renderOAuthResultPage(false, "OAuth処理中にエラーが発生しました", "shopify-oauth-result"));
  }
});

// ==================== eBay API System Settings ====================
router.put("/admin/settings/ebay-api", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { clientId, clientSecret, ruName } = req.body;
    const { encryptToken } = await import("../encryption");
    if (clientId !== undefined) {
      await storage.setSystemSetting("ebay_api_client_id", clientId || null, false);
    }
    if (clientSecret !== undefined) {
      const encrypted = clientSecret ? encryptToken(clientSecret) : null;
      await storage.setSystemSetting("ebay_api_client_secret", encrypted as string | null, true);
    }
    if (ruName !== undefined) {
      await storage.setSystemSetting("ebay_api_ru_name", ruName || null, false);
    }
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to update eBay API settings:", error);
    res.status(500).json({ error: "eBay API設定の更新に失敗しました" });
  }
});

router.get("/admin/settings/ebay-api", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const clientId = await storage.getSystemSetting("ebay_api_client_id");
    const clientSecret = await storage.getSystemSetting("ebay_api_client_secret");
    const ruName = await storage.getSystemSetting("ebay_api_ru_name");
    res.json({
      hasClientId: !!clientId?.value,
      hasClientSecret: !!clientSecret?.value,
      hasRuName: !!ruName?.value,
      clientIdPreview: clientId?.value ? clientId.value.substring(0, 20) + "..." : null,
      ruNamePreview: ruName?.value ? ruName.value.substring(0, 30) + "..." : null,
    });
  } catch (error) {
    res.status(500).json({ error: "eBay API設定の取得に失敗しました" });
  }
});

router.get("/settings/ebay-api/status", requireAuth, async (req, res) => {
  try {
    const { decryptToken } = await import("../encryption");
    const clientId = await storage.getSystemSetting("ebay_api_client_id");
    const clientSecret = await storage.getSystemSetting("ebay_api_client_secret");
    const ruName = await storage.getSystemSetting("ebay_api_ru_name");
    const hasClientId = !!(clientId?.value);
    const hasClientSecret = !!(clientSecret?.value && (clientSecret.isEncrypted ? decryptToken(clientSecret.value) : clientSecret.value));
    const hasRuName = !!(ruName?.value);
    const isConfigured = hasClientId && hasClientSecret && hasRuName;
    res.json({ systemCredentialsConfigured: isConfigured, oauthSupported: isConfigured });
  } catch (error) {
    res.json({ systemCredentialsConfigured: false, oauthSupported: false });
  }
});

router.get("/ebay/oauth/initiate", requireAuth, async (req, res) => {
  try {
    const { storeId } = req.query;
    if (!storeId || typeof storeId !== "string") {
      return res.status(400).json({ error: "storeIdが必要です" });
    }

    const orgId = await getUserOrgId(req);
    const store = await storage.getStore(storeId);
    if (!store || store.organizationId !== orgId) {
      return res.status(404).json({ error: "店舗が見つかりません" });
    }
    if (store.platform !== "ebay") {
      return res.status(400).json({ error: "eBay店舗ではありません" });
    }

    const { encryptToken } = await import("../encryption");
    const clientIdSetting = await storage.getSystemSetting("ebay_api_client_id");
    const ruNameSetting = await storage.getSystemSetting("ebay_api_ru_name");
    if (!clientIdSetting?.value || !ruNameSetting?.value) {
      return res.status(400).json({ error: "eBay API設定がされていません。システム管理者に連絡してください。" });
    }

    const crypto = await import("crypto");
    const nonce = crypto.default.randomBytes(16).toString("hex");
    await storage.setSystemSetting(`oauth_nonce_ebay_${nonce}`, "1", false);

    const user = req.user as { id: string };
    const stateData = JSON.stringify({ storeId, userId: user.id, orgId, platform: "ebay", ts: Date.now(), nonce });
    const encryptedState = encryptToken(stateData);

    const scope = "https://api.ebay.com/oauth/api_scope/sell.fulfillment https://api.ebay.com/oauth/api_scope/sell.inventory https://api.ebay.com/oauth/api_scope/sell.account https://api.ebay.com/oauth/api_scope/sell.marketing";
    const authUrl = `https://auth.ebay.com/oauth2/authorize?client_id=${encodeURIComponent(clientIdSetting.value)}&response_type=code&redirect_uri=${encodeURIComponent(ruNameSetting.value)}&scope=${encodeURIComponent(scope)}&state=${encodeURIComponent(encryptedState!)}`;

    res.json({ authUrl });
  } catch (error: any) {
    console.error("eBay OAuth initiate error:", error);
    res.status(500).json({ error: "OAuth認可URLの生成に失敗しました" });
  }
});

router.get("/ebay/oauth/callback", async (req, res) => {
  try {
    const { state, code } = req.query;
    if (!state || !code) {
      return res.status(400).send(renderOAuthResultPage(false, "認可パラメータが不足しています", "ebay-oauth-result"));
    }

    const { decryptToken, encryptToken } = await import("../encryption");
    let stateData: { storeId: string; userId: string; orgId: string; platform: string; ts: number; nonce: string };
    try {
      const decrypted = decryptToken(state as string);
      stateData = JSON.parse(decrypted);
    } catch {
      return res.status(400).send(renderOAuthResultPage(false, "無効なstateパラメータです", "ebay-oauth-result"));
    }

    if (!stateData.nonce) {
      return res.status(400).send(renderOAuthResultPage(false, "無効なstateパラメータです", "ebay-oauth-result"));
    }
    const storedNonce = await storage.getSystemSetting(`oauth_nonce_ebay_${stateData.nonce}`);
    if (!storedNonce?.value) {
      return res.status(400).send(renderOAuthResultPage(false, "この認可URLは既に使用済みか無効です。", "ebay-oauth-result"));
    }
    await storage.setSystemSetting(`oauth_nonce_ebay_${stateData.nonce}`, null, false);

    const elapsed = Date.now() - stateData.ts;
    if (elapsed > 10 * 60 * 1000) {
      return res.status(400).send(renderOAuthResultPage(false, "認可URLの有効期限が切れました。", "ebay-oauth-result"));
    }

    const store = await storage.getStore(stateData.storeId);
    if (!store || store.organizationId !== stateData.orgId) {
      return res.status(400).send(renderOAuthResultPage(false, "店舗の検証に失敗しました", "ebay-oauth-result"));
    }

    const clientIdSetting = await storage.getSystemSetting("ebay_api_client_id");
    const clientSecretSetting = await storage.getSystemSetting("ebay_api_client_secret");
    if (!clientIdSetting?.value || !clientSecretSetting?.value) {
      return res.status(500).send(renderOAuthResultPage(false, "システムeBay API設定が不完全です", "ebay-oauth-result"));
    }

    const clientId = clientIdSetting.value;
    const clientSecret = clientSecretSetting.isEncrypted
      ? decryptToken(clientSecretSetting.value)
      : clientSecretSetting.value;

    const ruNameSetting = await storage.getSystemSetting("ebay_api_ru_name");
    const ruName = ruNameSetting?.value || "";

    const tokenResponse = await fetch("https://api.ebay.com/identity/v1/oauth2/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Authorization": `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code: code as string,
        redirect_uri: ruName,
      }),
    });

    if (!tokenResponse.ok) {
      const errBody = await tokenResponse.text();
      console.error("eBay OAuth token exchange failed:", errBody);
      return res.status(400).send(renderOAuthResultPage(false, "アクセストークンの取得に失敗しました。", "ebay-oauth-result"));
    }

    const tokenData = await tokenResponse.json() as { access_token: string; refresh_token: string; expires_in: number; refresh_token_expires_in: number };

    const { encryptCredentials } = await import("../usecases/helpers/credential-helpers");
    const credentials: Record<string, unknown> = {
      clientId,
      clientSecret,
      refreshToken: tokenData.refresh_token,
    };
    const encrypted = encryptCredentials(credentials);

    await storage.upsertConnection({
      storeId: store.id,
      accessToken: null,
      refreshToken: encrypted.refreshToken || null,
      tokenExpiresAt: null,
      webhookSecret: store.connection?.webhookSecret || null,
      additionalData: encrypted,
      lastSyncAt: store.connection?.lastSyncAt || null,
    });

    await storage.createSyncLog({
      storeId: store.id,
      action: "credentials_updated",
      status: "success",
      message: "eBay OAuth認可によりリフレッシュトークンを自動取得しました",
      details: { platform: "ebay", method: "oauth" },
      duration: null,
      recordsProcessed: null,
    });

    return res.send(renderOAuthResultPage(true, "eBay接続が完了しました", "ebay-oauth-result"));
  } catch (error: any) {
    console.error("eBay OAuth callback error:", error);
    return res.status(500).send(renderOAuthResultPage(false, "OAuth処理中にエラーが発生しました", "ebay-oauth-result"));
  }
});

// ==================== Etsy API System Settings ====================
router.put("/admin/settings/etsy-api", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { apiKey } = req.body;
    const { encryptToken } = await import("../encryption");
    if (apiKey !== undefined) {
      const encrypted = apiKey ? encryptToken(apiKey) : null;
      await storage.setSystemSetting("etsy_api_key", encrypted as string | null, true);
    }
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to update Etsy API settings:", error);
    res.status(500).json({ error: "Etsy API設定の更新に失敗しました" });
  }
});

router.get("/admin/settings/etsy-api", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const apiKey = await storage.getSystemSetting("etsy_api_key");
    res.json({
      hasApiKey: !!apiKey?.value,
      apiKeyPreview: apiKey?.value ? "****" + (apiKey.value.length > 8 ? apiKey.value.substring(apiKey.value.length - 4) : "") : null,
    });
  } catch (error) {
    res.status(500).json({ error: "Etsy API設定の取得に失敗しました" });
  }
});

router.get("/settings/etsy-api/status", requireAuth, async (req, res) => {
  try {
    const { decryptToken } = await import("../encryption");
    const apiKey = await storage.getSystemSetting("etsy_api_key");
    const hasApiKey = !!(apiKey?.value && (apiKey.isEncrypted ? decryptToken(apiKey.value) : apiKey.value));
    res.json({ systemCredentialsConfigured: hasApiKey, oauthSupported: hasApiKey });
  } catch (error) {
    res.json({ systemCredentialsConfigured: false, oauthSupported: false });
  }
});

router.get("/etsy/oauth/initiate", requireAuth, async (req, res) => {
  try {
    const { storeId, shopId } = req.query;
    if (!storeId || typeof storeId !== "string") {
      return res.status(400).json({ error: "storeIdが必要です" });
    }

    const orgId = await getUserOrgId(req);
    const store = await storage.getStore(storeId);
    if (!store || store.organizationId !== orgId) {
      return res.status(404).json({ error: "店舗が見つかりません" });
    }
    if (store.platform !== "etsy") {
      return res.status(400).json({ error: "Etsy店舗ではありません" });
    }

    const { encryptToken, decryptToken } = await import("../encryption");
    const apiKeySetting = await storage.getSystemSetting("etsy_api_key");
    if (!apiKeySetting?.value) {
      return res.status(400).json({ error: "Etsy API設定がされていません。システム管理者に連絡してください。" });
    }
    const apiKey = apiKeySetting.isEncrypted ? decryptToken(apiKeySetting.value) : apiKeySetting.value;

    const crypto = await import("crypto");
    const nonce = crypto.default.randomBytes(16).toString("hex");
    await storage.setSystemSetting(`oauth_nonce_etsy_${nonce}`, "1", false);

    const codeVerifier = crypto.default.randomBytes(32).toString("base64url");
    await storage.setSystemSetting(`oauth_verifier_etsy_${nonce}`, codeVerifier, false);
    const codeChallenge = crypto.default.createHash("sha256").update(codeVerifier).digest("base64url");

    const user = req.user as { id: string };
    const stateData = JSON.stringify({ storeId, userId: user.id, orgId, platform: "etsy", shopId: shopId || "", ts: Date.now(), nonce });
    const encryptedState = encryptToken(stateData);

    const protocol = req.headers["x-forwarded-proto"] || req.protocol;
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const redirectUri = `${protocol}://${host}/api/etsy/oauth/callback`;

    const scope = "transactions_r listings_r listings_w shops_r";
    const authUrl = `https://www.etsy.com/oauth/connect?response_type=code&client_id=${encodeURIComponent(apiKey)}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${encodeURIComponent(scope)}&code_challenge=${encodeURIComponent(codeChallenge)}&code_challenge_method=S256&state=${encodeURIComponent(encryptedState!)}`;

    res.json({ authUrl });
  } catch (error: any) {
    console.error("Etsy OAuth initiate error:", error);
    res.status(500).json({ error: "OAuth認可URLの生成に失敗しました" });
  }
});

router.get("/etsy/oauth/callback", async (req, res) => {
  try {
    const { state, code } = req.query;
    if (!state || !code) {
      return res.status(400).send(renderOAuthResultPage(false, "認可パラメータが不足しています", "etsy-oauth-result"));
    }

    const { decryptToken, encryptToken } = await import("../encryption");
    let stateData: { storeId: string; userId: string; orgId: string; platform: string; shopId: string; ts: number; nonce: string };
    try {
      const decrypted = decryptToken(state as string);
      stateData = JSON.parse(decrypted);
    } catch {
      return res.status(400).send(renderOAuthResultPage(false, "無効なstateパラメータです", "etsy-oauth-result"));
    }

    if (!stateData.nonce) {
      return res.status(400).send(renderOAuthResultPage(false, "無効なstateパラメータです", "etsy-oauth-result"));
    }
    const storedNonce = await storage.getSystemSetting(`oauth_nonce_etsy_${stateData.nonce}`);
    if (!storedNonce?.value) {
      return res.status(400).send(renderOAuthResultPage(false, "この認可URLは既に使用済みか無効です。", "etsy-oauth-result"));
    }
    await storage.setSystemSetting(`oauth_nonce_etsy_${stateData.nonce}`, null, false);

    const codeVerifierSetting = await storage.getSystemSetting(`oauth_verifier_etsy_${stateData.nonce}`);
    if (!codeVerifierSetting?.value) {
      return res.status(400).send(renderOAuthResultPage(false, "PKCE検証に失敗しました。", "etsy-oauth-result"));
    }
    const codeVerifier = codeVerifierSetting.value;
    await storage.setSystemSetting(`oauth_verifier_etsy_${stateData.nonce}`, null, false);

    const elapsed = Date.now() - stateData.ts;
    if (elapsed > 10 * 60 * 1000) {
      return res.status(400).send(renderOAuthResultPage(false, "認可URLの有効期限が切れました。", "etsy-oauth-result"));
    }

    const store = await storage.getStore(stateData.storeId);
    if (!store || store.organizationId !== stateData.orgId) {
      return res.status(400).send(renderOAuthResultPage(false, "店舗の検証に失敗しました", "etsy-oauth-result"));
    }

    const apiKeySetting = await storage.getSystemSetting("etsy_api_key");
    if (!apiKeySetting?.value) {
      return res.status(500).send(renderOAuthResultPage(false, "システムEtsy API設定が不完全です", "etsy-oauth-result"));
    }
    const apiKey = apiKeySetting.isEncrypted ? decryptToken(apiKeySetting.value) : apiKeySetting.value;

    const protocol = req.headers["x-forwarded-proto"] || req.protocol;
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const redirectUri = `${protocol}://${host}/api/etsy/oauth/callback`;

    const tokenResponse = await fetch("https://api.etsy.com/v3/public/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: apiKey,
        redirect_uri: redirectUri,
        code: code as string,
        code_verifier: codeVerifier,
      }),
    });

    if (!tokenResponse.ok) {
      const errBody = await tokenResponse.text();
      console.error("Etsy OAuth token exchange failed:", errBody);
      return res.status(400).send(renderOAuthResultPage(false, "アクセストークンの取得に失敗しました。", "etsy-oauth-result"));
    }

    const tokenData = await tokenResponse.json() as { access_token: string; refresh_token: string; expires_in: number };

    const { encryptCredentials } = await import("../usecases/helpers/credential-helpers");
    const credentials: Record<string, unknown> = {
      apiKey,
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token,
      shopId: stateData.shopId || "",
    };
    const encrypted = encryptCredentials(credentials);

    await storage.upsertConnection({
      storeId: store.id,
      accessToken: encrypted.accessToken || null,
      refreshToken: encrypted.refreshToken || null,
      tokenExpiresAt: null,
      webhookSecret: store.connection?.webhookSecret || null,
      additionalData: encrypted,
      lastSyncAt: store.connection?.lastSyncAt || null,
    });

    await storage.createSyncLog({
      storeId: store.id,
      action: "credentials_updated",
      status: "success",
      message: "Etsy OAuth認可によりアクセストークンを自動取得しました",
      details: { platform: "etsy", method: "oauth" },
      duration: null,
      recordsProcessed: null,
    });

    return res.send(renderOAuthResultPage(true, "Etsy接続が完了しました", "etsy-oauth-result"));
  } catch (error: any) {
    console.error("Etsy OAuth callback error:", error);
    return res.status(500).send(renderOAuthResultPage(false, "OAuth処理中にエラーが発生しました", "etsy-oauth-result"));
  }
});

// ==================== ColorMe API System Settings ====================
router.put("/admin/settings/colorme-api", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { clientId, clientSecret } = req.body;
    const { encryptToken } = await import("../encryption");
    if (clientId !== undefined) {
      await storage.setSystemSetting("colorme_api_client_id", clientId || null, false);
    }
    if (clientSecret !== undefined) {
      const encrypted = clientSecret ? encryptToken(clientSecret) : null;
      await storage.setSystemSetting("colorme_api_client_secret", encrypted as string | null, true);
    }
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to update ColorMe API settings:", error);
    res.status(500).json({ error: "カラーミーショップ API設定の更新に失敗しました" });
  }
});

router.get("/admin/settings/colorme-api", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const clientId = await storage.getSystemSetting("colorme_api_client_id");
    const clientSecret = await storage.getSystemSetting("colorme_api_client_secret");
    res.json({
      hasClientId: !!clientId?.value,
      hasClientSecret: !!clientSecret?.value,
      clientIdPreview: clientId?.value ? clientId.value.substring(0, 20) + "..." : null,
    });
  } catch (error) {
    res.status(500).json({ error: "カラーミーショップ API設定の取得に失敗しました" });
  }
});

router.get("/settings/colorme-api/status", requireAuth, async (req, res) => {
  try {
    const { decryptToken } = await import("../encryption");
    const clientId = await storage.getSystemSetting("colorme_api_client_id");
    const clientSecret = await storage.getSystemSetting("colorme_api_client_secret");
    const hasClientId = !!(clientId?.value);
    const hasClientSecret = !!(clientSecret?.value && (clientSecret.isEncrypted ? decryptToken(clientSecret.value) : clientSecret.value));
    const isConfigured = hasClientId && hasClientSecret;
    res.json({ systemCredentialsConfigured: isConfigured, oauthSupported: isConfigured });
  } catch (error) {
    res.json({ systemCredentialsConfigured: false, oauthSupported: false });
  }
});

router.get("/colorme/oauth/initiate", requireAuth, async (req, res) => {
  try {
    const { storeId } = req.query;
    if (!storeId || typeof storeId !== "string") {
      return res.status(400).json({ error: "storeIdが必要です" });
    }

    const orgId = await getUserOrgId(req);
    const store = await storage.getStore(storeId);
    if (!store || store.organizationId !== orgId) {
      return res.status(404).json({ error: "店舗が見つかりません" });
    }
    if (store.platform !== "color_me") {
      return res.status(400).json({ error: "カラーミーショップ店舗ではありません" });
    }

    const { encryptToken } = await import("../encryption");
    const clientIdSetting = await storage.getSystemSetting("colorme_api_client_id");
    if (!clientIdSetting?.value) {
      return res.status(400).json({ error: "カラーミーショップ API設定がされていません。システム管理者に連絡してください。" });
    }

    const crypto = await import("crypto");
    const nonce = crypto.default.randomBytes(16).toString("hex");
    await storage.setSystemSetting(`oauth_nonce_colorme_${nonce}`, "1", false);

    const user = req.user as { id: string };
    const stateData = JSON.stringify({ storeId, userId: user.id, orgId, platform: "color_me", ts: Date.now(), nonce });
    const encryptedState = encryptToken(stateData);

    const protocol = req.headers["x-forwarded-proto"] || req.protocol;
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const redirectUri = `${protocol}://${host}/api/colorme/oauth/callback`;

    const scope = "read_products write_products read_sales write_sales";
    const authUrl = `https://api.shop-pro.jp/oauth/authorize?response_type=code&client_id=${encodeURIComponent(clientIdSetting.value)}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${encodeURIComponent(scope)}&state=${encodeURIComponent(encryptedState!)}`;

    res.json({ authUrl });
  } catch (error: any) {
    console.error("ColorMe OAuth initiate error:", error);
    res.status(500).json({ error: "OAuth認可URLの生成に失敗しました" });
  }
});

router.get("/colorme/oauth/callback", async (req, res) => {
  try {
    const { state, code } = req.query;
    if (!state || !code) {
      return res.status(400).send(renderOAuthResultPage(false, "認可パラメータが不足しています", "colorme-oauth-result"));
    }

    const { decryptToken, encryptToken } = await import("../encryption");
    let stateData: { storeId: string; userId: string; orgId: string; platform: string; ts: number; nonce: string };
    try {
      const decrypted = decryptToken(state as string);
      stateData = JSON.parse(decrypted);
    } catch {
      return res.status(400).send(renderOAuthResultPage(false, "無効なstateパラメータです", "colorme-oauth-result"));
    }

    if (!stateData.nonce) {
      return res.status(400).send(renderOAuthResultPage(false, "無効なstateパラメータです", "colorme-oauth-result"));
    }
    const storedNonce = await storage.getSystemSetting(`oauth_nonce_colorme_${stateData.nonce}`);
    if (!storedNonce?.value) {
      return res.status(400).send(renderOAuthResultPage(false, "この認可URLは既に使用済みか無効です。", "colorme-oauth-result"));
    }
    await storage.setSystemSetting(`oauth_nonce_colorme_${stateData.nonce}`, null, false);

    const elapsed = Date.now() - stateData.ts;
    if (elapsed > 10 * 60 * 1000) {
      return res.status(400).send(renderOAuthResultPage(false, "認可URLの有効期限が切れました。", "colorme-oauth-result"));
    }

    const store = await storage.getStore(stateData.storeId);
    if (!store || store.organizationId !== stateData.orgId) {
      return res.status(400).send(renderOAuthResultPage(false, "店舗の検証に失敗しました", "colorme-oauth-result"));
    }

    const clientIdSetting = await storage.getSystemSetting("colorme_api_client_id");
    const clientSecretSetting = await storage.getSystemSetting("colorme_api_client_secret");
    if (!clientIdSetting?.value || !clientSecretSetting?.value) {
      return res.status(500).send(renderOAuthResultPage(false, "システムカラーミーショップ API設定が不完全です", "colorme-oauth-result"));
    }

    const clientId = clientIdSetting.value;
    const clientSecret = clientSecretSetting.isEncrypted
      ? decryptToken(clientSecretSetting.value)
      : clientSecretSetting.value;

    const protocol = req.headers["x-forwarded-proto"] || req.protocol;
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const redirectUri = `${protocol}://${host}/api/colorme/oauth/callback`;

    const tokenResponse = await fetch("https://api.shop-pro.jp/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: clientId,
        client_secret: clientSecret,
        code: code as string,
        redirect_uri: redirectUri,
      }),
    });

    if (!tokenResponse.ok) {
      const errBody = await tokenResponse.text();
      console.error("ColorMe OAuth token exchange failed:", errBody);
      return res.status(400).send(renderOAuthResultPage(false, "アクセストークンの取得に失敗しました。", "colorme-oauth-result"));
    }

    const tokenData = await tokenResponse.json() as { access_token: string };

    const { encryptCredentials } = await import("../usecases/helpers/credential-helpers");
    const credentials: Record<string, unknown> = {
      clientId,
      clientSecret,
      accessToken: tokenData.access_token,
    };
    const encrypted = encryptCredentials(credentials);

    await storage.upsertConnection({
      storeId: store.id,
      accessToken: encrypted.accessToken || null,
      refreshToken: null,
      tokenExpiresAt: null,
      webhookSecret: store.connection?.webhookSecret || null,
      additionalData: encrypted,
      lastSyncAt: store.connection?.lastSyncAt || null,
    });

    await storage.createSyncLog({
      storeId: store.id,
      action: "credentials_updated",
      status: "success",
      message: "カラーミーショップ OAuth認可によりアクセストークンを自動取得しました",
      details: { platform: "color_me", method: "oauth" },
      duration: null,
      recordsProcessed: null,
    });

    return res.send(renderOAuthResultPage(true, "カラーミーショップ接続が完了しました", "colorme-oauth-result"));
  } catch (error: any) {
    console.error("ColorMe OAuth callback error:", error);
    return res.status(500).send(renderOAuthResultPage(false, "OAuth処理中にエラーが発生しました", "colorme-oauth-result"));
  }
});

router.get("/colorme/install", async (req, res) => {
  try {
    const clientIdSetting = await storage.getSystemSetting("colorme_api_client_id");
    if (!clientIdSetting?.value) {
      return res.status(500).send("カラーミーショップ API設定がされていません。");
    }

    const { encryptToken } = await import("../encryption");
    const crypto = await import("crypto");
    const nonce = crypto.default.randomBytes(16).toString("hex");
    await storage.setSystemSetting(`oauth_nonce_colorme_install_${nonce}`, "1", false);

    const stateData = JSON.stringify({ platform: "color_me", ts: Date.now(), nonce, flow: "install" });
    const encryptedState = encryptToken(stateData);

    const protocol = req.headers["x-forwarded-proto"] || req.protocol;
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const redirectUri = `${protocol}://${host}/api/colorme/install/callback`;

    const scope = "read_products write_products read_sales write_sales";
    const authUrl = `https://api.shop-pro.jp/oauth/authorize?response_type=code&client_id=${encodeURIComponent(clientIdSetting.value)}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${encodeURIComponent(scope)}&state=${encodeURIComponent(encryptedState!)}`;

    res.redirect(authUrl);
  } catch (error: any) {
    console.error("ColorMe install initiate error:", error);
    res.status(500).send("OAuth認可URLの生成に失敗しました");
  }
});

router.get("/colorme/install/callback", async (req, res) => {
  try {
    const { state, code } = req.query;
    if (!state || !code) {
      return res.redirect("/apps/colorme?error=missing_params");
    }

    const { decryptToken, encryptToken } = await import("../encryption");
    let stateData: { platform: string; ts: number; nonce: string; flow: string };
    try {
      const decrypted = decryptToken(state as string);
      stateData = JSON.parse(decrypted);
    } catch {
      return res.redirect("/apps/colorme?error=invalid_state");
    }

    if (stateData.flow !== "install" || !stateData.nonce) {
      return res.redirect("/apps/colorme?error=invalid_state");
    }

    const storedNonce = await storage.getSystemSetting(`oauth_nonce_colorme_install_${stateData.nonce}`);
    if (!storedNonce?.value) {
      return res.redirect("/apps/colorme?error=nonce_used");
    }
    await storage.setSystemSetting(`oauth_nonce_colorme_install_${stateData.nonce}`, null, false);

    const elapsed = Date.now() - stateData.ts;
    if (elapsed > 10 * 60 * 1000) {
      return res.redirect("/apps/colorme?error=expired");
    }

    const clientIdSetting = await storage.getSystemSetting("colorme_api_client_id");
    const clientSecretSetting = await storage.getSystemSetting("colorme_api_client_secret");
    if (!clientIdSetting?.value || !clientSecretSetting?.value) {
      return res.redirect("/apps/colorme?error=system_config");
    }

    const clientId = clientIdSetting.value;
    const clientSecret = clientSecretSetting.isEncrypted
      ? decryptToken(clientSecretSetting.value)
      : clientSecretSetting.value;

    const protocol = req.headers["x-forwarded-proto"] || req.protocol;
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const redirectUri = `${protocol}://${host}/api/colorme/install/callback`;

    const tokenResponse = await fetch("https://api.shop-pro.jp/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: clientId,
        client_secret: clientSecret,
        code: code as string,
        redirect_uri: redirectUri,
      }),
    });

    if (!tokenResponse.ok) {
      const errBody = await tokenResponse.text();
      console.error("ColorMe install token exchange failed:", errBody);
      return res.redirect("/apps/colorme?error=token_failed");
    }

    const tokenData = await tokenResponse.json() as { access_token: string };

    const crypto = await import("crypto");
    const linkToken = crypto.default.randomBytes(32).toString("hex");

    const linkData = JSON.stringify({
      accessToken: tokenData.access_token,
      clientId,
      clientSecret: clientSecretSetting.value,
      clientSecretEncrypted: !!clientSecretSetting.isEncrypted,
      ts: Date.now(),
    });
    const encryptedLinkData = encryptToken(linkData);

    await storage.setSystemSetting(`colorme_install_token_${linkToken}`, encryptedLinkData!, false);

    res.redirect(`/apps/colorme/complete?token=${linkToken}`);
  } catch (error: any) {
    console.error("ColorMe install callback error:", error);
    res.redirect("/apps/colorme?error=unknown");
  }
});

router.post("/colorme/install/link", requireAuth, async (req, res) => {
  try {
    const { token } = req.body;
    if (!token || typeof token !== "string") {
      return res.status(400).json({ error: "トークンが必要です" });
    }

    const tokenSetting = await storage.getSystemSetting(`colorme_install_token_${token}`);
    if (!tokenSetting?.value) {
      return res.status(400).json({ error: "無効または期限切れのトークンです。カラーミーショップのアプリストアから再度インストールしてください。" });
    }

    const { decryptToken, encryptToken } = await import("../encryption");
    let linkData: { accessToken: string; clientId: string; clientSecret: string; clientSecretEncrypted: boolean; ts: number };
    try {
      const decrypted = decryptToken(tokenSetting.value);
      linkData = JSON.parse(decrypted);
    } catch {
      await storage.setSystemSetting(`colorme_install_token_${token}`, null, false);
      return res.status(400).json({ error: "トークンデータが無効です" });
    }

    const elapsed = Date.now() - linkData.ts;
    if (elapsed > 30 * 60 * 1000) {
      await storage.setSystemSetting(`colorme_install_token_${token}`, null, false);
      return res.status(400).json({ error: "トークンの有効期限（30分）が切れました。カラーミーショップのアプリストアから再度インストールしてください。" });
    }

    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(400).json({ error: "組織に所属していません。先に組織を作成してください。トークンは有効のままです。組織作成後に再度お試しください。" });
    }

    await storage.setSystemSetting(`colorme_install_token_${token}`, null, false);

    let shopName = "カラーミーショップ";
    try {
      const shopResponse = await fetch("https://api.shop-pro.jp/v1/shop.json", {
        headers: { "Authorization": `Bearer ${linkData.accessToken}` },
      });
      if (shopResponse.ok) {
        const shopData = await shopResponse.json() as { shop?: { name?: string; display_name?: string } };
        shopName = shopData.shop?.display_name || shopData.shop?.name || shopName;
      }
    } catch {}

    const store = await storage.createStore({
      organizationId: orgId,
      name: shopName,
      platform: "color_me" as any,
      isActive: true,
    });
    await storage.incrementMallCount(orgId);

    const { encryptCredentials } = await import("../usecases/helpers/credential-helpers");
    const clientSecret = linkData.clientSecretEncrypted
      ? decryptToken(linkData.clientSecret)
      : linkData.clientSecret;
    const credentials: Record<string, unknown> = {
      clientId: linkData.clientId,
      clientSecret,
      accessToken: linkData.accessToken,
    };
    const encrypted = encryptCredentials(credentials);

    await storage.upsertConnection({
      storeId: store.id,
      accessToken: encrypted.accessToken || null,
      refreshToken: null,
      tokenExpiresAt: null,
      webhookSecret: null,
      additionalData: encrypted,
      lastSyncAt: null,
    });

    await storage.createSyncLog({
      storeId: store.id,
      action: "credentials_updated",
      status: "success",
      message: "カラーミーショップ アプリストアからのインストールによりアクセストークンを自動取得しました",
      details: { platform: "color_me", method: "app_store_install" },
      duration: null,
      recordsProcessed: null,
    });

    res.json({ success: true, storeId: store.id, storeName: shopName });
  } catch (error: any) {
    console.error("ColorMe install link error:", error);
    res.status(500).json({ error: "店舗の自動作成に失敗しました" });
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
    await storage.enablePlugin(orgId, pluginId);
    res.json({ success: true, free: true });
  } catch (error) {
    console.error("Failed to enable plugin:", error);
    res.status(500).json({ error: "プラグインの有効化に失敗しました" });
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
    const allPlugins = await storage.getPlugins();
    const allPluginIds = allPlugins.map((p) => p.id);
    res.json({ plugins: allPluginIds });
  } catch (error) {
    console.error("Failed to get user plugins:", error);
    res.status(500).json({ error: "プラグイン情報の取得に失敗しました" });
  }
});

const DEFAULT_AUTOREPLY_SUBJECT_APPLICATION = "【ESCMS】資料請求を受け付けました";
const DEFAULT_AUTOREPLY_BODY_APPLICATION = `<p>{{担当者名}} 様</p>
<p>この度はESCMSへの資料請求をいただき、誠にありがとうございます。<br>
以下の内容でお受けしました。担当者より改めてご連絡いたします。</p>
<table style="border-collapse:collapse;font-size:14px;margin:16px 0;">
  <tr><td style="padding:6px 16px 6px 0;color:#666;">種別</td><td style="padding:6px 0;">{{種別}}</td></tr>
  <tr><td style="padding:6px 16px 6px 0;color:#666;">会社名</td><td style="padding:6px 0;">{{会社名}}</td></tr>
  <tr><td style="padding:6px 16px 6px 0;color:#666;">担当者名</td><td style="padding:6px 0;">{{担当者名}}</td></tr>
  <tr><td style="padding:6px 16px 6px 0;color:#666;">メールアドレス</td><td style="padding:6px 0;">{{メールアドレス}}</td></tr>
  <tr><td style="padding:6px 16px 6px 0;color:#666;">受付番号</td><td style="padding:6px 0;">{{受付番号}}</td></tr>
</table>
<p>ご不明な点がございましたら、お気軽にお問い合わせください。</p>
<p style="color:#888;font-size:13px;">─────<br>ESCMS サポートチーム<br>https://escms.work/contact</p>`;

const DEFAULT_AUTOREPLY_SUBJECT_CONSULTATION = "【ESCMS】お問い合わせを受け付けました";
const DEFAULT_AUTOREPLY_BODY_CONSULTATION = `<p>{{担当者名}} 様</p>
<p>この度はESCMSへお問い合わせいただき、誠にありがとうございます。<br>
以下の内容でお受けしました。担当者より改めてご連絡いたします。</p>
<table style="border-collapse:collapse;font-size:14px;margin:16px 0;">
  <tr><td style="padding:6px 16px 6px 0;color:#666;">種別</td><td style="padding:6px 0;">{{種別}}</td></tr>
  <tr><td style="padding:6px 16px 6px 0;color:#666;">会社名</td><td style="padding:6px 0;">{{会社名}}</td></tr>
  <tr><td style="padding:6px 16px 6px 0;color:#666;">担当者名</td><td style="padding:6px 0;">{{担当者名}}</td></tr>
  <tr><td style="padding:6px 16px 6px 0;color:#666;">メールアドレス</td><td style="padding:6px 0;">{{メールアドレス}}</td></tr>
  <tr><td style="padding:6px 16px 6px 0;color:#666;">受付番号</td><td style="padding:6px 0;">{{受付番号}}</td></tr>
</table>
<p>ご不明な点がございましたら、お気軽にお問い合わせください。</p>
<p style="color:#888;font-size:13px;">─────<br>ESCMS サポートチーム<br>https://escms.work/contact</p>`;

router.post("/inquiries", async (req, res) => {
  try {
    const data = insertInquirySchema.parse(req.body);
    const inquiry = await storage.createInquiry(data);

    const isDocumentRequest = data.type === "document_request";
    const typeLabel = isDocumentRequest ? "資料請求" : "お問い合わせ";

    import("../services/hubsrev-service").then(({ forwardToHubsrev }) => {
      forwardToHubsrev({
        senderName: data.contactName,
        senderEmail: data.email,
        senderCompany: data.companyName || undefined,
        subject: `[${typeLabel}] ${data.companyName || data.contactName}`,
        bodyText: [
          `種別: ${typeLabel}`,
          `会社名: ${data.companyName || "-"}`,
          `担当者名: ${data.contactName}`,
          `メール: ${data.email}`,
          data.phone ? `電話番号: ${data.phone}` : null,
          "",
          data.message || "(メッセージなし)",
        ].filter(Boolean).join("\n"),
        sourceSystem: "ESCMS公式サイト",
        sourceType: "form",
      }).catch(() => {});
    }).catch(() => {});

    import("../services/email-service").then(async ({ EmailService }) => {
      try {
        const subjectKey = isDocumentRequest ? "autoreply_application_subject" : "autoreply_consultation_subject";
        const bodyKey = isDocumentRequest ? "autoreply_application_body" : "autoreply_consultation_body";
        const [subjectSetting, bodySetting] = await Promise.all([
          storage.getSystemSetting(subjectKey),
          storage.getSystemSetting(bodyKey),
        ]);

        const defaultSubject = isDocumentRequest ? DEFAULT_AUTOREPLY_SUBJECT_APPLICATION : DEFAULT_AUTOREPLY_SUBJECT_CONSULTATION;
        const defaultBody = isDocumentRequest ? DEFAULT_AUTOREPLY_BODY_APPLICATION : DEFAULT_AUTOREPLY_BODY_CONSULTATION;

        let subject = subjectSetting?.value || defaultSubject;
        let bodyHtml = bodySetting?.value || defaultBody;

        const vars: Record<string, string> = {
          "担当者名": data.contactName,
          "会社名": data.companyName || "-",
          "メールアドレス": data.email,
          "電話番号": data.phone || "-",
          "受付番号": String(inquiry.id),
          "種別": typeLabel,
        };
        for (const [k, v] of Object.entries(vars)) {
          const re = new RegExp(`\\{\\{${k}\\}\\}`, "g");
          subject = subject.replace(re, v);
          bodyHtml = bodyHtml.replace(re, v);
        }

        const result = await EmailService.sendSystemEmail(data.email, subject, bodyHtml);
        if (!result.success && result.reason !== "no_smtp") {
          console.error("[inquiry] Auto-reply email failed:", result.reason);
        }
      } catch (err: any) {
        console.error("[inquiry] Auto-reply email error:", err.message);
      }
    }).catch(() => {});

    if (isDocumentRequest) {
      sendCommitRevEvent("lead_created", `inquiry_${inquiry.id}`, {
        inquiry_id: inquiry.id,
        company_name: data.companyName || null,
        email: data.email,
        contact_name: data.contactName,
        type: "document_request",
      }, { checkEnabledEvents: true }).catch(() => {});
    }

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

// Public API v1 is currently suspended
// router.use("/v1", createApiV1Router());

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

router.post("/webhooks/deliveries/:deliveryId/retry", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const delivery = await storage.getWebhookDeliveryById(req.params.deliveryId);
    if (!delivery) return res.status(404).json({ error: "配信レコードが見つかりません" });

    const sub = await storage.getWebhookSubscription(delivery.subscriptionId);
    if (!sub || sub.organizationId !== orgId) return res.status(404).json({ error: "Webhookが見つかりません" });

    const payload = typeof delivery.payload === "string" ? delivery.payload : JSON.stringify(delivery.payload);
    const crypto = await import("crypto");
    const signature = crypto.createHmac("sha256", sub.secret).update(payload).digest("hex");

    const newDelivery = await storage.createWebhookDelivery({
      subscriptionId: sub.id,
      event: delivery.event,
      payload: delivery.payload as any,
      status: "pending",
    });

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      const response = await fetch(sub.targetUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Webhook-Signature": signature,
          "X-Webhook-Event": delivery.event,
          "X-Webhook-Delivery-Id": newDelivery.id,
          "X-Webhook-Retry": "true",
        },
        body: payload,
        signal: controller.signal,
      });
      clearTimeout(timeout);
      const responseBody = await response.text().catch(() => "");
      await storage.updateWebhookDelivery(newDelivery.id, {
        statusCode: response.status,
        responseBody: responseBody.substring(0, 1000),
        status: response.ok ? "success" : "failed",
      });
      res.json({ success: response.ok, statusCode: response.status, deliveryId: newDelivery.id });
    } catch (fetchError: any) {
      await storage.updateWebhookDelivery(newDelivery.id, {
        statusCode: 0,
        responseBody: fetchError.message?.substring(0, 500) || "Connection failed",
        status: "failed",
      });
      res.json({ success: false, statusCode: 0, deliveryId: newDelivery.id, error: fetchError.message });
    }
  } catch (error) {
    res.status(500).json({ error: "再試行に失敗しました" });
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

    const { generateInventorySnapshots } = await import("../os/engines/inventory-history");
    const { getOsRepositories } = await import("../os/repositories");
    const repos = getOsRepositories();
    const count = await generateInventorySnapshots(orgId, {
      inventory: repos.inventory,
      product: repos.product,
      analyticsQuery: repos.analyticsQuery,
    });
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

    const { getInventoryTrend } = await import("../os/engines/inventory-history");
    const { getOsRepositories } = await import("../os/repositories");
    const repos = getOsRepositories();
    const days = Number(req.query.days) || 30;
    const trend = await getInventoryTrend(orgId, req.params.productId, days, {
      inventory: repos.inventory,
      product: repos.product,
      analyticsQuery: repos.analyticsQuery,
    });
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
    const planConfig = await getPlanConfig(orgPlan.planType);
    res.json({
      planType: orgPlan.planType,
      limits: orgPlan.limits,
      usage,
      displayInfo: planConfig.displayInfo,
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
    const prevOrg = await storage.getOrganization(orgId);
    const previousPlanType = prevOrg?.planType || "free";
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
    if (planType !== previousPlanType) {
      sendPlanConversionEvent(orgId, {
        planType,
        previousPlanType,
        orderId: `manual_upgrade_${orgId}_${Date.now()}`,
      }).catch((err) => console.warn("CommitRev plan_conversion送信エラー(manual upgrade):", err));
    }
    res.json(updated);
  } catch (error) {
    console.error("Failed to upgrade plan:", error);
    res.status(500).json({ error: "プラン変更に失敗しました" });
  }
});

router.get("/plan/billing", requireOrgAdmin, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });
    const org = await storage.getOrganization(orgId);
    if (!org) return res.status(404).json({ error: "組織が見つかりません" });
    res.json({
      planType: org.planType,
      stripeSubscriptionId: org.stripeSubscriptionId || null,
      stripeSubscriptionStatus: org.stripeSubscriptionStatus || null,
      stripePlanType: org.stripePlanType || null,
      stripeCurrentPeriodEnd: org.stripeCurrentPeriodEnd || null,
      hasStripeCustomer: !!org.stripeCustomerId,
    });
  } catch (error) {
    console.error("Failed to get billing info:", error);
    res.status(500).json({ error: "請求情報の取得に失敗しました" });
  }
});

router.post("/plan/checkout", requireOrgAdmin, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });
    const { planType } = req.body as { planType: string };
    if (!planType || !["standard", "pro"].includes(planType)) {
      return res.status(400).json({ error: "planTypeは standard または pro を指定してください" });
    }
    const org = await storage.getOrganization(orgId);
    if (!org) return res.status(404).json({ error: "組織が見つかりません" });
    const host = req.headers.origin || `${req.protocol}://${req.headers.host}`;
    const result = await createPlanCheckoutSession(
      orgId,
      org.name,
      planType as "standard" | "pro",
      org.stripeCustomerId,
      `${host}/plan?upgraded=1`,
      `${host}/plan?cancelled=1`,
    );
    if (!result) {
      return res.status(503).json({ error: "Stripeが設定されていません。管理者にお問い合わせください" });
    }
    res.json({ url: result.url, sessionId: result.sessionId });
  } catch (error) {
    console.error("Failed to create plan checkout:", error);
    res.status(500).json({ error: "チェックアウトセッションの作成に失敗しました" });
  }
});

router.post("/plan/billing-portal", requireOrgAdmin, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });
    const org = await storage.getOrganization(orgId);
    if (!org?.stripeCustomerId) {
      return res.status(400).json({ error: "Stripeの請求情報がありません" });
    }
    const { createBillingPortalSession } = await import("../services/stripe-service");
    const host = req.headers.origin || `${req.protocol}://${req.headers.host}`;
    const result = await createBillingPortalSession(org.stripeCustomerId, `${host}/plan`);
    if (!result) {
      return res.status(503).json({ error: "Stripeが設定されていません" });
    }
    res.json({ url: result.url });
  } catch (error: any) {
    console.error("Failed to create billing portal:", error);
    res.status(500).json({ error: "ビリングポータルの作成に失敗しました" });
  }
});

router.post("/plan/cancel-subscription", requireOrgAdmin, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });
    const org = await storage.getOrganization(orgId);
    if (!org?.stripeSubscriptionId) {
      return res.status(400).json({ error: "有効なサブスクリプションが見つかりません" });
    }
    await cancelPlanSubscription(org.stripeSubscriptionId);
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to cancel subscription:", error);
    res.status(500).json({ error: "サブスクリプションのキャンセルに失敗しました" });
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

router.get("/plan-config", requireSystemAdmin, async (req, res) => {
  try {
    const configs = await loadPlanConfigs();
    res.json(configs);
  } catch (error) {
    console.error("Failed to get plan configs:", error);
    res.status(500).json({ error: "プラン設定の取得に失敗しました" });
  }
});

const planLimitsSchema = z.object({
  skuLimit: z.number(),
  mallLimit: z.number(),
  csvExportMonthly: z.number(),
  csvRowLimit: z.number(),
  historyDays: z.number(),
  historyGranularity: z.enum(["monthly", "daily"]),
  savedReportsLimit: z.number(),
  simplifiedProfitAnalysis: z.boolean(),
  simplifiedLtv: z.boolean(),
  simplifiedRoas: z.boolean(),
  simplifiedDependency: z.boolean(),
  detailedProfitAnalysis: z.boolean(),
  skuProfitRanking: z.boolean(),
  dailyProfitTrend: z.boolean(),
  adCostAllocation: z.boolean(),
  inventoryLossAllocation: z.boolean(),
  autoFeeCalculation: z.boolean(),
  segmentLtv: z.boolean(),
  channelProfitAnalysis: z.boolean(),
  advancedRoas: z.boolean(),
  anomalyCauseAnalysis: z.boolean(),
  cashFlowAnalysis: z.boolean(),
  apiAccess: z.boolean(),
  automationRules: z.boolean(),
  aiFeatures: z.boolean(),
  autoReports: z.boolean(),
  externalBiIntegration: z.boolean(),
  adAutoLinking: z.boolean(),
  inventoryOptimization: z.boolean(),
});

const planDisplayInfoSchema = z.object({
  name: z.string().min(1),
  price: z.string().min(1),
  description: z.string().min(1),
  tagline: z.string().min(1),
});

router.put("/plan-config/:planType", requireSystemAdmin, async (req, res) => {
  try {
    const { planType } = req.params;
    if (!["free", "standard", "pro"].includes(planType)) {
      return res.status(400).json({ error: "無効なプランタイプです" });
    }
    const limitsResult = planLimitsSchema.safeParse(req.body.limits);
    if (!limitsResult.success) {
      return res.status(400).json({ error: "limits のバリデーションエラー", details: limitsResult.error.errors });
    }
    const displayInfoResult = planDisplayInfoSchema.safeParse(req.body.displayInfo);
    if (!displayInfoResult.success) {
      return res.status(400).json({ error: "displayInfo のバリデーションエラー", details: displayInfoResult.error.errors });
    }
    await updatePlanConfig(planType as PlanType, limitsResult.data, displayInfoResult.data);
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to update plan config:", error);
    res.status(500).json({ error: "プラン設定の更新に失敗しました" });
  }
});

router.post("/plan-config/:planType/reset", requireSystemAdmin, async (req, res) => {
  try {
    const { planType } = req.params;
    if (!["free", "standard", "pro"].includes(planType)) {
      return res.status(400).json({ error: "無効なプランタイプです" });
    }
    await resetPlanConfig(planType as PlanType);
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to reset plan config:", error);
    res.status(500).json({ error: "プラン設定のリセットに失敗しました" });
  }
});

router.post("/plan-config/seed", requireSystemAdmin, async (req, res) => {
  try {
    await seedPlanConfigs();
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to seed plan configs:", error);
    res.status(500).json({ error: "プラン設定の初期化に失敗しました" });
  }
});

router.get("/admin/diagnostics/platforms", requireSystemAdmin, async (req, res) => {
  try {
    const { decryptToken } = await import("../encryption");
    const protocol = req.headers["x-forwarded-proto"] || req.protocol || "https";
    const host = req.headers["x-forwarded-host"] || req.headers.host || "localhost";
    const baseUrl = `${protocol}://${host}`;

    const hasValue = (setting: { value?: string | null; isEncrypted?: boolean } | null | undefined): boolean => {
      if (!setting?.value) return false;
      if (setting.isEncrypted) {
        try { return !!decryptToken(setting.value); } catch { return false; }
      }
      return true;
    };

    const amazonClientId = await storage.getSystemSetting("sp_api_client_id");
    const amazonClientSecret = await storage.getSystemSetting("sp_api_client_secret");
    const amazonAwsKey = await storage.getSystemSetting("sp_api_aws_access_key");
    const amazonAwsSecret = await storage.getSystemSetting("sp_api_aws_secret_key");
    const amazonAppId = await storage.getSystemSetting("sp_api_application_id");

    const shopifyClientId = await storage.getSystemSetting("shopify_api_client_id");
    const shopifyClientSecret = await storage.getSystemSetting("shopify_api_client_secret");

    const baseClientId = await storage.getSystemSetting("base_api_client_id");
    const baseClientSecret = await storage.getSystemSetting("base_api_client_secret");

    const ebayClientId = await storage.getSystemSetting("ebay_api_client_id");
    const ebayClientSecret = await storage.getSystemSetting("ebay_api_client_secret");
    const ebayRuName = await storage.getSystemSetting("ebay_api_ru_name");

    const etsyApiKey = await storage.getSystemSetting("etsy_api_key");

    const colormeClientId = await storage.getSystemSetting("colorme_api_client_id");
    const colormeClientSecret = await storage.getSystemSetting("colorme_api_client_secret");

    const platforms = [
      {
        key: "amazon_sp_api",
        label: "Amazon SP-API",
        checks: [
          { item: "Client ID", status: hasValue(amazonClientId) ? "ok" as const : "missing" as const },
          { item: "Client Secret", status: hasValue(amazonClientSecret) ? "ok" as const : "missing" as const },
          { item: "AWS Access Key ID", status: hasValue(amazonAwsKey) ? "ok" as const : "missing" as const },
          { item: "AWS Secret Access Key", status: hasValue(amazonAwsSecret) ? "ok" as const : "missing" as const },
          { item: "Application ID", status: hasValue(amazonAppId) ? "ok" as const : "missing" as const },
        ],
        callbackUrl: `${baseUrl}/api/amazon/oauth/callback`,
      },
      {
        key: "shopify",
        label: "Shopify",
        checks: [
          { item: "API Key (Client ID)", status: hasValue(shopifyClientId) ? "ok" as const : "missing" as const },
          { item: "API Secret (Client Secret)", status: hasValue(shopifyClientSecret) ? "ok" as const : "missing" as const },
        ],
        callbackUrl: `${baseUrl}/api/shopify/oauth/callback`,
      },
      {
        key: "base",
        label: "BASE",
        checks: [
          { item: "Client ID", status: hasValue(baseClientId) ? "ok" as const : "missing" as const },
          { item: "Client Secret", status: hasValue(baseClientSecret) ? "ok" as const : "missing" as const },
        ],
        callbackUrl: `${baseUrl}/api/base/oauth/callback`,
      },
      {
        key: "ebay",
        label: "eBay",
        checks: [
          { item: "App ID (Client ID)", status: hasValue(ebayClientId) ? "ok" as const : "missing" as const },
          { item: "Cert ID (Client Secret)", status: hasValue(ebayClientSecret) ? "ok" as const : "missing" as const },
          { item: "RuName", status: hasValue(ebayRuName) ? "ok" as const : "missing" as const },
        ],
        callbackUrl: `${baseUrl}/api/ebay/oauth/callback`,
      },
      {
        key: "etsy",
        label: "Etsy",
        checks: [
          { item: "API Keystring", status: hasValue(etsyApiKey) ? "ok" as const : "missing" as const },
        ],
        callbackUrl: `${baseUrl}/api/etsy/oauth/callback`,
      },
      {
        key: "colorme",
        label: "カラーミーショップ",
        checks: [
          { item: "Client ID", status: hasValue(colormeClientId) ? "ok" as const : "missing" as const },
          { item: "Client Secret", status: hasValue(colormeClientSecret) ? "ok" as const : "missing" as const },
        ],
        callbackUrl: `${baseUrl}/api/colorme/oauth/callback`,
      },
    ];

    const result = platforms.map((p) => {
      const total = p.checks.length;
      const ok = p.checks.filter((c) => c.status === "ok").length;
      const completionRate = Math.round((ok / total) * 100);
      let status: "configured" | "partial" | "not_configured";
      if (ok === total) status = "configured";
      else if (ok > 0) status = "partial";
      else status = "not_configured";

      return { ...p, status, completionRate };
    });

    res.json({ platforms: result });
  } catch (error) {
    console.error("Platform diagnostics failed:", error);
    res.status(500).json({ error: "プラットフォーム診断に失敗しました" });
  }
});

router.put("/admin/settings/warehouse-api", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { fbaAccessKeyId, fbaSecretAccessKey, fbaRegion, openlogiApiKey, openlogiApiSecret, openlogiEndpoint, stockcrewApiKey, stockcrewApiSecret, stockcrewEndpoint } = req.body;
    const { encryptToken } = await import("../encryption");

    if (fbaAccessKeyId !== undefined) {
      const encrypted = fbaAccessKeyId ? encryptToken(fbaAccessKeyId) : null;
      await storage.setSystemSetting("warehouse_fba_access_key_id", encrypted as string | null, true);
    }
    if (fbaSecretAccessKey !== undefined) {
      const encrypted = fbaSecretAccessKey ? encryptToken(fbaSecretAccessKey) : null;
      await storage.setSystemSetting("warehouse_fba_secret_access_key", encrypted as string | null, true);
    }
    if (fbaRegion !== undefined) await storage.setSystemSetting("warehouse_fba_region", fbaRegion || null, false);
    if (openlogiApiKey !== undefined) {
      const encrypted = openlogiApiKey ? encryptToken(openlogiApiKey) : null;
      await storage.setSystemSetting("warehouse_openlogi_api_key", encrypted as string | null, true);
    }
    if (openlogiApiSecret !== undefined) {
      const encrypted = openlogiApiSecret ? encryptToken(openlogiApiSecret) : null;
      await storage.setSystemSetting("warehouse_openlogi_api_secret", encrypted as string | null, true);
    }
    if (openlogiEndpoint !== undefined) await storage.setSystemSetting("warehouse_openlogi_endpoint", openlogiEndpoint || null, false);
    if (stockcrewApiKey !== undefined) {
      const encrypted = stockcrewApiKey ? encryptToken(stockcrewApiKey) : null;
      await storage.setSystemSetting("warehouse_stockcrew_api_key", encrypted as string | null, true);
    }
    if (stockcrewApiSecret !== undefined) {
      const encrypted = stockcrewApiSecret ? encryptToken(stockcrewApiSecret) : null;
      await storage.setSystemSetting("warehouse_stockcrew_api_secret", encrypted as string | null, true);
    }
    if (stockcrewEndpoint !== undefined) await storage.setSystemSetting("warehouse_stockcrew_endpoint", stockcrewEndpoint || null, false);

    res.json({ success: true });
  } catch (error) {
    console.error("Failed to update warehouse API settings:", error);
    res.status(500).json({ error: "倉庫API設定の更新に失敗しました" });
  }
});

router.get("/admin/settings/warehouse-api", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const fbaAccessKeyId = await storage.getSystemSetting("warehouse_fba_access_key_id");
    const fbaSecretAccessKey = await storage.getSystemSetting("warehouse_fba_secret_access_key");
    const fbaRegion = await storage.getSystemSetting("warehouse_fba_region");
    const openlogiApiKey = await storage.getSystemSetting("warehouse_openlogi_api_key");
    const openlogiApiSecret = await storage.getSystemSetting("warehouse_openlogi_api_secret");
    const openlogiEndpoint = await storage.getSystemSetting("warehouse_openlogi_endpoint");
    const stockcrewApiKey = await storage.getSystemSetting("warehouse_stockcrew_api_key");
    const stockcrewApiSecret = await storage.getSystemSetting("warehouse_stockcrew_api_secret");
    const stockcrewEndpoint = await storage.getSystemSetting("warehouse_stockcrew_endpoint");

    res.json({
      fba: {
        hasAccessKeyId: !!fbaAccessKeyId?.value,
        hasSecretAccessKey: !!fbaSecretAccessKey?.value,
        hasRegion: !!fbaRegion?.value,
        region: fbaRegion?.value || null,
      },
      openlogi: {
        hasApiKey: !!openlogiApiKey?.value,
        hasApiSecret: !!openlogiApiSecret?.value,
        hasEndpoint: !!openlogiEndpoint?.value,
        endpoint: openlogiEndpoint?.value || null,
      },
      stockcrew: {
        hasApiKey: !!stockcrewApiKey?.value,
        hasApiSecret: !!stockcrewApiSecret?.value,
        hasEndpoint: !!stockcrewEndpoint?.value,
        endpoint: stockcrewEndpoint?.value || null,
      },
    });
  } catch (error) {
    console.error("Failed to get warehouse API settings:", error);
    res.status(500).json({ error: "倉庫API設定の取得に失敗しました" });
  }
});

router.get("/org/settings", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(403).json({ error: "組織に所属していません" });
    }
    const org = await storage.getOrganization(orgId);
    if (!org) {
      return res.status(404).json({ error: "組織が見つかりません" });
    }
    res.json({ id: org.id, name: org.name, description: org.description });
  } catch (error) {
    console.error("Failed to get org settings:", error);
    res.status(500).json({ error: "組織設定の取得に失敗しました" });
  }
});

router.patch("/org/settings", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(403).json({ error: "組織に所属していません" });
    }
    const orgSettingsSchema = z.object({
      name: z.string().min(1, "組織名は必須です").max(100),
      description: z.string().max(500).optional().nullable(),
    });
    const parsed = orgSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      const fieldError = Object.values(parsed.error.flatten().fieldErrors).flat()[0];
      return res.status(400).json({ error: fieldError || "入力内容を確認してください" });
    }
    const updated = await storage.updateOrganization(orgId, parsed.data);
    if (!updated) {
      return res.status(404).json({ error: "組織が見つかりません" });
    }
    res.json({ id: updated.id, name: updated.name, description: updated.description });
  } catch (error) {
    console.error("Failed to update org settings:", error);
    res.status(500).json({ error: "組織設定の更新に失敗しました" });
  }
});

const NOTIFICATION_KEYS = ["low_stock_email", "order_spike_email"] as const;
type NotificationKey = typeof NOTIFICATION_KEYS[number];

router.get("/org/notification-settings", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });
    const prefs: Record<string, boolean> = {};
    for (const key of NOTIFICATION_KEYS) {
      const setting = await storage.getSystemSetting(`org_notify_${orgId}_${key}`);
      prefs[key] = setting === null || setting === undefined || setting.value !== "false";
    }
    res.json(prefs);
  } catch (error) {
    console.error("Failed to get notification settings:", error);
    res.status(500).json({ error: "通知設定の取得に失敗しました" });
  }
});

router.patch("/org/notification-settings", requireAuth, requireOrgAdmin, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織に所属していません" });
    const updates = req.body as Record<string, boolean>;
    for (const key of NOTIFICATION_KEYS) {
      if (key in updates) {
        await storage.setSystemSetting(`org_notify_${orgId}_${key}`, String(updates[key]), false);
      }
    }
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to update notification settings:", error);
    res.status(500).json({ error: "通知設定の更新に失敗しました" });
  }
});

export default router;
