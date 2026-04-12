import { Router } from "express";
import { z } from "zod";
import { storage } from "../storage";
import { requireAuth, requireSystemAdmin } from "../middleware";
import { db } from "../db";
import { orders, stores, usageCounters, billingEvents, syncLogs } from "@shared/schema";
import { eq, sql, gte, and, desc } from "drizzle-orm";
import { defaultPlanLimits } from "@shared/schema";
import type { PlanType } from "@shared/schema";
import { sendPlanConversionEvent } from "../services/commitrev-service";
import { isValidTimezone, clearTimezoneCache } from "../lib/timezone";
import { stopDailyBatch, scheduleDailyBatch } from "../os/jobs/profit-aggregation";
import { stopUpsellBatch, scheduleUpsellBatch } from "../os/jobs/upsell-scoring";
import { createDatabaseBackup, listBackups, deleteBackup, getBackupFilePath } from "../services/backup-service";
import { createReadStream, existsSync } from "fs";
import type { Request } from "express";

const router = Router();

function getClientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") return forwarded.split(",")[0].trim();
  return req.socket?.remoteAddress || "unknown";
}

async function auditLog(req: Request, action: string, entityType?: string, entityId?: string, details?: object) {
  const user = req.user as any;
  try {
    await storage.createAuditLog({
      userId: user?.id || null,
      action,
      entityType: entityType || null,
      entityId: entityId || null,
      details: details || null,
      ipAddress: getClientIp(req),
      userAgent: req.headers["user-agent"] || null,
    });
  } catch {}
}

router.get("/organizations", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const orgs = await storage.getOrganizations();
    res.json(orgs);
  } catch (error) {
    console.error("Failed to get organizations:", error);
    res.status(500).json({ error: "組織一覧の取得に失敗しました" });
  }
});

router.post("/organizations", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name || typeof name !== "string") {
      return res.status(400).json({ error: "組織名は必須です" });
    }
    const org = await storage.createOrganization({ name, description });
    await auditLog(req, "organization.create", "organization", org.id, { name });
    res.status(201).json(org);
  } catch (error) {
    console.error("Failed to create organization:", error);
    res.status(500).json({ error: "組織の作成に失敗しました" });
  }
});

router.patch("/organizations/:id", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { name, description, isActive } = req.body;
    const org = await storage.updateOrganization(req.params.id, { name, description, isActive });
    if (!org) {
      return res.status(404).json({ error: "組織が見つかりません" });
    }
    res.json(org);
  } catch (error) {
    console.error("Failed to update organization:", error);
    res.status(500).json({ error: "組織の更新に失敗しました" });
  }
});

router.delete("/organizations/:id", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const deleted = await storage.deleteOrganization(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "組織が見つかりません" });
    }
    await auditLog(req, "organization.delete", "organization", req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to delete organization:", error);
    res.status(500).json({ error: "組織の削除に失敗しました" });
  }
});

router.patch("/organizations/:id/plan", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { planType } = req.body;
    if (!planType || !["free", "standard", "pro"].includes(planType)) {
      return res.status(400).json({ error: "planType は free / standard / pro のいずれかを指定してください" });
    }
    const prevOrg = await storage.getOrganization(req.params.id);
    const previousPlanType = prevOrg?.planType || "free";
    const org = await storage.updateOrganizationPlan(req.params.id, planType as PlanType);
    if (!org) {
      return res.status(404).json({ error: "組織が見つかりません" });
    }
    await auditLog(req, "organization.plan_change", "organization", req.params.id, { planType, previousPlanType });
    if (planType !== previousPlanType) {
      sendPlanConversionEvent(req.params.id, {
        planType,
        previousPlanType,
        orderId: `admin_plan_change_${req.params.id}_${Date.now()}`,
      }).catch((err) => console.warn("CommitRev plan_conversion送信エラー(admin plan change):", err));
    }
    res.json(org);
  } catch (error) {
    console.error("Failed to update organization plan:", error);
    res.status(500).json({ error: "プランの変更に失敗しました" });
  }
});

router.get("/organizations/:id/members", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const members = await storage.getOrganizationMembers(req.params.id);
    res.json(members);
  } catch (error) {
    console.error("Failed to get organization members:", error);
    res.status(500).json({ error: "メンバー一覧の取得に失敗しました" });
  }
});

router.post("/organizations/:id/members", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { userId, role } = req.body;
    if (!userId || !role) {
      return res.status(400).json({ error: "ユーザーIDと権限は必須です" });
    }
    const member = await storage.addMember({
      organizationId: req.params.id,
      userId,
      role,
    });
    res.status(201).json(member);
  } catch (error) {
    console.error("Failed to add member:", error);
    res.status(500).json({ error: "メンバーの追加に失敗しました" });
  }
});

router.patch("/members/:id/role", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const roleSchema = z.object({
      role: z.enum(["system_admin", "org_admin", "staff", "member"], { errorMap: () => ({ message: "無効なロールです" }) }),
    });
    const parsed = roleSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.flatten().fieldErrors.role?.[0] || "権限は必須です" });
    }
    const { role } = parsed.data;
    const member = await storage.updateMemberRole(req.params.id, role);
    if (!member) {
      return res.status(404).json({ error: "メンバーが見つかりません" });
    }
    res.json(member);
  } catch (error) {
    console.error("Failed to update member role:", error);
    res.status(500).json({ error: "権限の更新に失敗しました" });
  }
});

router.delete("/members/:id", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const removed = await storage.removeMember(req.params.id);
    if (!removed) {
      return res.status(404).json({ error: "メンバーが見つかりません" });
    }
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to remove member:", error);
    res.status(500).json({ error: "メンバーの削除に失敗しました" });
  }
});

router.get("/users", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const users = await storage.getAllUsers();
    res.json(users);
  } catch (error) {
    console.error("Failed to get users:", error);
    res.status(500).json({ error: "ユーザー一覧の取得に失敗しました" });
  }
});

router.post("/users", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const createUserSchema = z.object({
      email: z.string().email("有効なメールアドレスを入力してください"),
      password: z.string().min(8, "パスワードは8文字以上で入力してください"),
      firstName: z.string().min(1, "名前を入力してください"),
      lastName: z.string().min(1, "姓を入力してください"),
    });

    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) {
      const errors = parsed.error.flatten().fieldErrors;
      const firstError = Object.values(errors).flat()[0] || "入力内容を確認してください";
      return res.status(400).json({ error: firstError });
    }

    const { email, password, firstName, lastName } = parsed.data;

    const existingUser = await storage.getUserByEmail(email.toLowerCase());
    if (existingUser) {
      return res.status(400).json({ error: "このメールアドレスは既に登録されています" });
    }

    const bcrypt = await import("bcrypt");
    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await storage.createUser({
      email: email.toLowerCase(),
      password: hashedPassword,
      firstName,
      lastName,
    });

    const { password: _, ...userWithoutPassword } = newUser;
    res.status(201).json(userWithoutPassword);
  } catch (error) {
    console.error("Failed to create user:", error);
    res.status(500).json({ error: "ユーザーの作成に失敗しました" });
  }
});

router.get("/users/:id", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const user = await storage.getUser(req.params.id);
    if (!user) {
      return res.status(404).json({ error: "ユーザーが見つかりません" });
    }
    const { password: _, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  } catch (error) {
    console.error("Failed to get user:", error);
    res.status(500).json({ error: "ユーザーの取得に失敗しました" });
  }
});

router.patch("/users/:id", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const updateUserSchema = z.object({
      email: z.string().email("有効なメールアドレスを入力してください").optional(),
      firstName: z.string().min(1, "名前を入力してください").optional(),
      lastName: z.string().min(1, "姓を入力してください").optional(),
      password: z.string().min(8, "パスワードは8文字以上で入力してください").optional(),
    });

    const parsed = updateUserSchema.safeParse(req.body);
    if (!parsed.success) {
      const errors = parsed.error.flatten().fieldErrors;
      const firstError = Object.values(errors).flat()[0] || "入力内容を確認してください";
      return res.status(400).json({ error: firstError });
    }

    const { email, firstName, lastName, password } = parsed.data;

    if (email) {
      const existingUser = await storage.getUserByEmail(email.toLowerCase());
      if (existingUser && existingUser.id !== req.params.id) {
        return res.status(400).json({ error: "このメールアドレスは既に登録されています" });
      }
    }

    let hashedPassword: string | undefined;
    if (password) {
      const bcrypt = await import("bcrypt");
      hashedPassword = await bcrypt.hash(password, 10);
    }

    const updatePayload: { email?: string; firstName?: string; lastName?: string; password?: string } = {};
    if (email) updatePayload.email = email;
    if (firstName) updatePayload.firstName = firstName;
    if (lastName) updatePayload.lastName = lastName;
    if (hashedPassword) updatePayload.password = hashedPassword;

    const updated = await storage.updateUser(req.params.id, updatePayload);

    if (!updated) {
      return res.status(404).json({ error: "ユーザーが見つかりません" });
    }

    const { password: _, ...userWithoutPassword } = updated;
    res.json(userWithoutPassword);
  } catch (error) {
    console.error("Failed to update user:", error);
    res.status(500).json({ error: "ユーザーの更新に失敗しました" });
  }
});

router.delete("/users/:id", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const deleted = await storage.deleteUser(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "ユーザーが見つかりません" });
    }
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to delete user:", error);
    res.status(500).json({ error: "ユーザーの削除に失敗しました" });
  }
});

interface UpsellSignal {
  type: string;
  label: string;
  severity: "high" | "medium" | "low";
  description: string;
  recommendation: string;
}

function calculateUpsellSignals(
  planType: PlanType,
  skuCount: number,
  skuLimit: number,
  storeCount: number,
  monthlyOrders: number,
  prevMonthOrders: number,
  monthlyRevenue: number,
  featureBlockCount: number
): UpsellSignal[] {
  const signals: UpsellSignal[] = [];

  if (planType === "pro") return signals;

  if (skuLimit > 0 && skuCount > 0) {
    const usage = skuCount / skuLimit;
    if (usage >= 0.8) {
      signals.push({
        type: "sku_limit_approaching",
        label: "SKU上限接近",
        severity: usage >= 0.95 ? "high" : "medium",
        description: `SKU使用率 ${Math.round(usage * 100)}%（${skuCount}/${skuLimit}）`,
        recommendation: planType === "free" ? "Standardプランへのアップグレードを提案" : "Proプランへのアップグレードを提案",
      });
    }
  }

  if (prevMonthOrders > 0 && monthlyOrders > 0) {
    const growthRate = monthlyOrders / prevMonthOrders;
    const threshold = planType === "free" ? 1.5 : 2.0;
    if (growthRate >= threshold) {
      signals.push({
        type: "order_growth",
        label: "注文数急増",
        severity: growthRate >= 2.0 ? "high" : "medium",
        description: `前月比 ${Math.round(growthRate * 100)}%（${prevMonthOrders}→${monthlyOrders}件）`,
        recommendation: "ビジネス成長に合わせた上位プラン提案のタイミング",
      });
    }
  }

  if (planType === "free" && storeCount >= 3) {
    signals.push({
      type: "multi_store",
      label: "マルチストア運用",
      severity: storeCount >= 5 ? "high" : "medium",
      description: `${storeCount}店舗を接続中`,
      recommendation: "多店舗運用の効率化にStandardプランの自動化機能を提案",
    });
  }

  const revenueThreshold = planType === "free" ? 1000000 : 5000000;
  if (monthlyRevenue >= revenueThreshold) {
    signals.push({
      type: "revenue_threshold",
      label: "売上規模拡大",
      severity: monthlyRevenue >= revenueThreshold * 2 ? "high" : "medium",
      description: `月間売上 ¥${Math.round(monthlyRevenue).toLocaleString()}`,
      recommendation: planType === "free"
        ? "売上規模に対してStandard以上の分析機能が有効"
        : "Proプランの高度な分析・AI機能で更なる利益最大化を提案",
    });
  }

  if (featureBlockCount > 0) {
    signals.push({
      type: "feature_blocked",
      label: "上位機能アクセス試行",
      severity: featureBlockCount >= 5 ? "high" : featureBlockCount >= 2 ? "medium" : "low",
      description: `直近30日で${featureBlockCount}回の機能制限到達`,
      recommendation: "ニーズのある機能を含むプランへのアップグレードを提案",
    });
  }

  return signals;
}

function calculateUpsellScore(signals: UpsellSignal[]): number {
  let score = 0;
  for (const s of signals) {
    if (s.severity === "high") score += 30;
    else if (s.severity === "medium") score += 20;
    else score += 10;
  }
  return Math.min(score, 100);
}

router.get("/tenant-health", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const allOrgs = await storage.getOrganizations();
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

    const [storeCountsRaw, skuCountsRaw, orderStatsRaw, prevOrderStatsRaw, revenueRaw, lastSyncRaw, featureBlocksRaw] = await Promise.all([
      db.select({
        organizationId: stores.organizationId,
        cnt: sql<number>`count(*)::int`,
      }).from(stores).groupBy(stores.organizationId),

      db.select({
        organizationId: usageCounters.organizationId,
        currentSkuCount: usageCounters.currentSkuCount,
      }).from(usageCounters),

      db.select({
        organizationId: stores.organizationId,
        cnt: sql<number>`count(*)::int`,
      }).from(orders)
        .innerJoin(stores, eq(orders.storeId, stores.id))
        .where(gte(orders.orderDate, thirtyDaysAgo))
        .groupBy(stores.organizationId),

      db.select({
        organizationId: stores.organizationId,
        cnt: sql<number>`count(*)::int`,
      }).from(orders)
        .innerJoin(stores, eq(orders.storeId, stores.id))
        .where(and(gte(orders.orderDate, sixtyDaysAgo), sql`${orders.orderDate} < ${thirtyDaysAgo}`))
        .groupBy(stores.organizationId),

      db.select({
        organizationId: stores.organizationId,
        total: sql<string>`COALESCE(SUM(CAST(${orders.totalAmount} AS DECIMAL)), 0)`,
      }).from(orders)
        .innerJoin(stores, eq(orders.storeId, stores.id))
        .where(gte(orders.orderDate, thirtyDaysAgo))
        .groupBy(stores.organizationId),

      db.select({
        organizationId: stores.organizationId,
        lastSync: sql<Date>`max(${syncLogs.createdAt})`,
      }).from(syncLogs)
        .innerJoin(stores, eq(syncLogs.storeId, stores.id))
        .groupBy(stores.organizationId),

      db.select({
        organizationId: billingEvents.organizationId,
        cnt: sql<number>`count(*)::int`,
      }).from(billingEvents)
        .where(and(
          gte(billingEvents.triggeredAt, thirtyDaysAgo),
          sql`${billingEvents.triggerType} IN ('feature_lock', 'sku_limit', 'mall_limit', 'csv_limit')`,
        ))
        .groupBy(billingEvents.organizationId),
    ]);

    const storeMap = new Map(storeCountsRaw.map(r => [r.organizationId, r.cnt]));
    const skuMap = new Map(skuCountsRaw.map(r => [r.organizationId, r.currentSkuCount]));
    const orderMap = new Map(orderStatsRaw.map(r => [r.organizationId, r.cnt]));
    const prevOrderMap = new Map(prevOrderStatsRaw.map(r => [r.organizationId, r.cnt]));
    const revenueMap = new Map(revenueRaw.map(r => [r.organizationId, parseFloat(r.total || "0")]));
    const lastSyncMap = new Map(lastSyncRaw.map(r => [r.organizationId, r.lastSync]));
    const featureBlockMap = new Map(featureBlocksRaw.map(r => [r.organizationId, r.cnt]));

    const tenants = allOrgs.map(org => {
      const planType = (org.planType || "free") as PlanType;
      const limits = defaultPlanLimits[planType];
      const skuCount = skuMap.get(org.id) ?? 0;
      const skuLimit = limits.skuLimit;
      const storeCount = storeMap.get(org.id) ?? 0;
      const monthlyOrders = orderMap.get(org.id) ?? 0;
      const prevMonthOrders = prevOrderMap.get(org.id) ?? 0;
      const monthlyRevenue = revenueMap.get(org.id) ?? 0;
      const lastSyncAt = lastSyncMap.get(org.id) ?? null;
      const featureBlockCount = featureBlockMap.get(org.id) ?? 0;

      const skuUsageRate = skuLimit > 0 ? Math.round((skuCount / skuLimit) * 100) : 0;
      const orderGrowthRate = prevMonthOrders > 0 ? Math.round((monthlyOrders / prevMonthOrders) * 100) : null;

      const upsellSignals = calculateUpsellSignals(
        planType, skuCount, skuLimit, storeCount,
        monthlyOrders, prevMonthOrders, monthlyRevenue, featureBlockCount
      );
      const upsellScore = calculateUpsellScore(upsellSignals);

      return {
        id: org.id,
        name: org.name,
        planType,
        planStartedAt: org.planStartedAt,
        isActive: org.isActive,
        createdAt: org.createdAt,
        skuCount,
        skuLimit,
        skuUsageRate,
        storeCount,
        monthlyOrders,
        prevMonthOrders,
        orderGrowthRate,
        monthlyRevenue: Math.round(monthlyRevenue),
        lastSyncAt,
        featureBlockCount,
        upsellSignals,
        upsellScore,
      };
    });

    tenants.sort((a, b) => b.upsellScore - a.upsellScore);

    const summary = {
      totalTenants: tenants.length,
      byPlan: {
        free: tenants.filter(t => t.planType === "free").length,
        standard: tenants.filter(t => t.planType === "standard").length,
        pro: tenants.filter(t => t.planType === "pro").length,
      },
      upsellCandidates: tenants.filter(t => t.upsellScore > 0).length,
      totalMonthlyOrders: tenants.reduce((s, t) => s + t.monthlyOrders, 0),
      totalMonthlyRevenue: tenants.reduce((s, t) => s + t.monthlyRevenue, 0),
    };

    res.json({ summary, tenants });
  } catch (error) {
    console.error("Failed to get tenant health:", error);
    res.status(500).json({ error: "テナント分析データの取得に失敗しました" });
  }
});

router.get("/settings/timezone", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const setting = await storage.getSystemSetting("system_timezone");
    res.json({ timezone: setting?.value || "Asia/Tokyo" });
  } catch (error) {
    console.error("Failed to get timezone:", error);
    res.status(500).json({ error: "タイムゾーンの取得に失敗しました" });
  }
});

router.put("/settings/timezone", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { timezone } = req.body;
    if (!timezone || typeof timezone !== "string") {
      return res.status(400).json({ error: "タイムゾーンは必須です" });
    }
    if (!isValidTimezone(timezone)) {
      return res.status(400).json({ error: "無効なタイムゾーンです" });
    }
    await storage.setSystemSetting("system_timezone", timezone, false);
    clearTimezoneCache();
    stopDailyBatch();
    stopUpsellBatch();
    scheduleDailyBatch().catch(e => console.error("Reschedule daily batch failed:", e));
    scheduleUpsellBatch().catch(e => console.error("Reschedule upsell batch failed:", e));
    await auditLog(req, "settings.timezone.change", "system_setting", "system_timezone", { newValue: timezone });
    res.json({ timezone });
  } catch (error) {
    console.error("Failed to set timezone:", error);
    res.status(500).json({ error: "タイムゾーンの保存に失敗しました" });
  }
});

router.get("/audit-logs", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 50, 200);
    const offset = Number(req.query.offset) || 0;
    const result = await storage.getAuditLogs(limit, offset);
    res.json(result);
  } catch (error) {
    console.error("Failed to get audit logs:", error);
    res.status(500).json({ error: "監査ログの取得に失敗しました" });
  }
});

router.get("/backups", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const backups = await storage.getSystemBackups();
    res.json(backups);
  } catch (error) {
    console.error("Failed to get backups:", error);
    res.status(500).json({ error: "バックアップ一覧の取得に失敗しました" });
  }
});

router.post("/backups", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const user = req.user as any;
    const { note } = req.body;
    const id = await createDatabaseBackup(user?.id, note);
    await auditLog(req, "backup.create", "system_backup", String(id), { note });
    res.json({ id, message: "バックアップを作成しました" });
  } catch (error) {
    console.error("Failed to create backup:", error);
    res.status(500).json({ error: `バックアップの作成に失敗しました: ${String(error)}` });
  }
});

router.get("/backups/:id/download", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const backups = await storage.getSystemBackups();
    const backup = backups.find(b => b.id === Number(req.params.id));
    if (!backup || !backup.filename) {
      return res.status(404).json({ error: "バックアップが見つかりません" });
    }
    const filePath = getBackupFilePath(backup.filename);
    if (!existsSync(filePath)) {
      return res.status(404).json({ error: "バックアップファイルが見つかりません" });
    }
    await auditLog(req, "backup.download", "system_backup", String(backup.id), { filename: backup.filename });
    res.setHeader("Content-Type", "application/gzip");
    res.setHeader("Content-Disposition", `attachment; filename="${backup.filename}"`);
    const stream = createReadStream(filePath);
    stream.pipe(res);
  } catch (error) {
    console.error("Failed to download backup:", error);
    res.status(500).json({ error: "バックアップのダウンロードに失敗しました" });
  }
});

router.delete("/backups/:id", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const deleted = await deleteBackup(Number(req.params.id));
    if (!deleted) {
      return res.status(404).json({ error: "バックアップが見つかりません" });
    }
    await auditLog(req, "backup.delete", "system_backup", req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to delete backup:", error);
    res.status(500).json({ error: "バックアップの削除に失敗しました" });
  }
});

router.get("/settings/hubsrev", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const [enabledSetting, endpointSetting, apiKeySetting, signingSecretSetting] = await Promise.all([
      storage.getSystemSetting("hubsrev_enabled"),
      storage.getSystemSetting("hubsrev_endpoint_url"),
      storage.getSystemSetting("hubsrev_api_key"),
      storage.getSystemSetting("hubsrev_signing_secret"),
    ]);
    res.json({
      enabled: enabledSetting?.value === "true",
      endpointUrl: endpointSetting?.value || "",
      hasApiKey: !!apiKeySetting?.value,
      apiKeyPreview: apiKeySetting?.value ? "********" : null,
      hasSigningSecret: !!signingSecretSetting?.value,
    });
  } catch (error) {
    console.error("Failed to get hubsrev settings:", error);
    res.status(500).json({ error: "Hubsrev設定の取得に失敗しました" });
  }
});

router.put("/settings/hubsrev", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const schema = z.object({
      enabled: z.boolean().optional(),
      endpointUrl: z.string().optional(),
      apiKey: z.string().optional(),
      signingSecret: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "入力データが不正です" });
    }
    const { enabled, endpointUrl, apiKey, signingSecret } = parsed.data;

    if (enabled !== undefined) {
      await storage.setSystemSetting("hubsrev_enabled", String(enabled), false);
    }
    if (endpointUrl !== undefined) {
      if (endpointUrl) {
        try {
          const parsedUrl = new URL(endpointUrl);
          if (parsedUrl.protocol !== "https:") {
            return res.status(400).json({ error: "エンドポイントURLはhttpsである必要があります" });
          }
          const hostname = parsedUrl.hostname.toLowerCase();
          if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "0.0.0.0" || hostname.startsWith("10.") || hostname.startsWith("192.168.") || hostname.startsWith("172.") || hostname === "[::1]") {
            return res.status(400).json({ error: "プライベートネットワークのURLは使用できません" });
          }
        } catch {
          return res.status(400).json({ error: "無効なURLです" });
        }
      }
      await storage.setSystemSetting("hubsrev_endpoint_url", endpointUrl || null, false);
    }
    if (apiKey !== undefined && apiKey !== "********") {
      const { encryptToken } = await import("../encryption");
      const encrypted = apiKey ? encryptToken(apiKey) : null;
      await storage.setSystemSetting("hubsrev_api_key", encrypted, true);
    }
    if (signingSecret !== undefined && signingSecret !== "********") {
      const { encryptToken } = await import("../encryption");
      const encrypted = signingSecret ? encryptToken(signingSecret) : null;
      await storage.setSystemSetting("hubsrev_signing_secret", encrypted, true);
    }

    await auditLog(req, "hubsrev.update", "system_settings", "hubsrev_settings");
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to save hubsrev settings:", error);
    res.status(500).json({ error: "Hubsrev設定の保存に失敗しました" });
  }
});

router.post("/settings/hubsrev/test", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const { testHubsrevConnection } = await import("../services/hubsrev-service");
    const result = await testHubsrevConnection();
    if (result.success) {
      res.json({ success: true, message: result.message });
    } else {
      res.status(400).json({ success: false, error: result.message });
    }
  } catch (error) {
    console.error("Failed to test hubsrev connection:", error);
    res.status(500).json({ error: "接続テストに失敗しました" });
  }
});

router.get("/settings/tokusho", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const setting = await storage.getSystemSetting("tokusho_data");
    if (!setting?.value) {
      return res.json({});
    }
    try {
      return res.json(JSON.parse(setting.value));
    } catch {
      return res.json({});
    }
  } catch (error) {
    console.error("Failed to get tokusho settings:", error);
    res.status(500).json({ error: "特定商取引法設定の取得に失敗しました" });
  }
});

router.put("/settings/tokusho", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const schema = z.object({
      sellerName: z.string().default(""),
      representative: z.string().default(""),
      address: z.string().default(""),
      phone: z.string().default(""),
      email: z.string().default(""),
      serviceUrl: z.string().default(""),
      priceDescription: z.string().default(""),
      paymentMethods: z.string().default(""),
      paymentTiming: z.string().default(""),
      deliveryTiming: z.string().default(""),
      returns: z.string().default(""),
      other: z.string().default(""),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "入力データが不正です" });
    }
    await storage.setSystemSetting("tokusho_data", JSON.stringify(parsed.data), false);
    await auditLog(req, "tokusho.update", "system_settings", "tokusho_data");
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to save tokusho settings:", error);
    res.status(500).json({ error: "特定商取引法設定の保存に失敗しました" });
  }
});

export default router;
