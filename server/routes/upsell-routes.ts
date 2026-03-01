import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireSystemAdmin, getUserOrgId } from "../middleware";
import { db } from "../db";
import {
  upsellEvents, upsellOffers, upsellScores, userMetrics, organizations, systemSettings,
  insertUpsellEventSchema,
  type UpsellTriggerType, type UpsellTriggerCategory,
} from "@shared/schema";
import { eq, and, gte, lte, desc, sql, isNull, count } from "drizzle-orm";
import {
  collectOrgMetrics, computeAndStoreScores, detectTriggers,
  createUpsellOffer, recordTriggerEvent, getTriggerConfig,
} from "../services/upsell-engine";
import { getPlanLimits } from "../services/plan-config-service";
import { storage } from "../storage";

const router = Router();

router.post("/upsell/events", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(403).json({ error: "組織に所属していません" });
    }

    const schema = z.object({
      triggerType: z.string(),
      triggerCategory: z.enum(["growth", "issue", "usage"]),
      metadata: z.record(z.any()).optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "入力データが不正です", details: parsed.error.flatten().fieldErrors });
    }

    const { triggerType, triggerCategory, metadata } = parsed.data;
    const userId = (req.user as { id: string }).id;

    const config = getTriggerConfig(triggerType as UpsellTriggerType);
    const score = metadata?.score ?? config?.score ?? 5;

    await recordTriggerEvent(
      orgId,
      triggerType as UpsellTriggerType,
      triggerCategory as UpsellTriggerCategory,
      score,
      metadata || {},
      userId,
    );

    const metrics = await collectOrgMetrics(orgId);
    await computeAndStoreScores(orgId, metrics);

    if (config) {
      await createUpsellOffer(orgId, {
        triggerType: triggerType as UpsellTriggerType,
        category: triggerCategory as UpsellTriggerCategory,
        offerType: config.offerType,
        message: config.message,
        ctaText: config.ctaText,
        ctaUrl: config.ctaUrl,
        score,
        metadata: metadata || {},
      }, userId);
    }

    res.json({ success: true });
  } catch (error) {
    console.error("Failed to record upsell event:", error);
    res.status(500).json({ error: "イベントの記録に失敗しました" });
  }
});

router.get("/upsell/offers", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(403).json({ error: "組織に所属していません" });
    }

    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const offers = await db.select().from(upsellOffers)
      .where(and(
        eq(upsellOffers.organizationId, orgId),
        gte(upsellOffers.createdAt, sevenDaysAgo),
        isNull(upsellOffers.clickedAt),
        isNull(upsellOffers.dismissedAt),
      ))
      .orderBy(desc(sql`CAST(${upsellOffers.score} AS DECIMAL)`));

    const filtered = offers.filter(o => {
      if (o.suppressUntil && new Date(o.suppressUntil) > now) return false;
      return true;
    });

    const result = filtered.slice(0, 1);

    if (result.length > 0 && !result[0].displayedAt) {
      await db.update(upsellOffers)
        .set({ displayedAt: now })
        .where(eq(upsellOffers.id, result[0].id));
      result[0].displayedAt = now;
    }

    res.json(result);
  } catch (error) {
    console.error("Failed to get upsell offers:", error);
    res.status(500).json({ error: "オファーの取得に失敗しました" });
  }
});

router.patch("/upsell/offers/:id/react", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) {
      return res.status(403).json({ error: "組織に所属していません" });
    }

    const { id } = req.params;
    const schema = z.object({
      action: z.enum(["click", "dismiss"]),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "アクションが不正です" });
    }

    const { action } = parsed.data;
    const now = new Date();

    if (action === "click") {
      const [updated] = await db.update(upsellOffers)
        .set({ clickedAt: now })
        .where(and(eq(upsellOffers.id, id), eq(upsellOffers.organizationId, orgId)))
        .returning();

      if (!updated) {
        return res.status(404).json({ error: "オファーが見つかりません" });
      }
      res.json(updated);
    } else {
      const suppressUntil = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
      const [updated] = await db.update(upsellOffers)
        .set({ dismissedAt: now, suppressUntil })
        .where(and(eq(upsellOffers.id, id), eq(upsellOffers.organizationId, orgId)))
        .returning();

      if (!updated) {
        return res.status(404).json({ error: "オファーが見つかりません" });
      }
      res.json(updated);
    }
  } catch (error) {
    console.error("Failed to react to upsell offer:", error);
    res.status(500).json({ error: "オファー反応の記録に失敗しました" });
  }
});

router.get("/upsell/dashboard", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const allOrgs = await storage.getOrganizations();

    const scores = await db.select().from(upsellScores)
      .orderBy(desc(sql`CAST(${upsellScores.totalScore} AS DECIMAL)`))
      .limit(20);

    const orgMap = new Map(allOrgs.map(o => [o.id, o]));

    const orgIds = scores.map(s => s.organizationId);

    const [eventsRaw, offersRaw] = await Promise.all([
      orgIds.length > 0
        ? db.select({
            organizationId: upsellEvents.organizationId,
            triggerType: upsellEvents.triggerType,
            cnt: count(),
          }).from(upsellEvents)
            .where(sql`${upsellEvents.organizationId} = ANY(${orgIds})`)
            .groupBy(upsellEvents.organizationId, upsellEvents.triggerType)
        : Promise.resolve([]),
      orgIds.length > 0
        ? db.select().from(upsellOffers)
            .where(sql`${upsellOffers.organizationId} = ANY(${orgIds})`)
        : Promise.resolve([]),
    ]);

    const triggersByOrg = new Map<string, { triggerType: string; count: number }[]>();
    for (const e of eventsRaw) {
      const list = triggersByOrg.get(e.organizationId) || [];
      list.push({ triggerType: e.triggerType, count: Number(e.cnt) });
      triggersByOrg.set(e.organizationId, list);
    }

    const offerStatsByOrg = new Map<string, { displayed: number; clicked: number; dismissed: number }>();
    for (const o of offersRaw) {
      const stats = offerStatsByOrg.get(o.organizationId) || { displayed: 0, clicked: 0, dismissed: 0 };
      if (o.displayedAt) stats.displayed++;
      if (o.clickedAt) stats.clicked++;
      if (o.dismissedAt) stats.dismissed++;
      offerStatsByOrg.set(o.organizationId, stats);
    }

    const ranking = scores.map(s => {
      const org = orgMap.get(s.organizationId);
      const triggers = triggersByOrg.get(s.organizationId) || [];
      const offerStats = offerStatsByOrg.get(s.organizationId) || { displayed: 0, clicked: 0, dismissed: 0 };
      const clickRate = offerStats.displayed > 0 ? Math.round((offerStats.clicked / offerStats.displayed) * 100) : 0;
      const dismissRate = offerStats.displayed > 0 ? Math.round((offerStats.dismissed / offerStats.displayed) * 100) : 0;

      return {
        organizationId: s.organizationId,
        organizationName: org?.name || "不明",
        planType: org?.planType || "free",
        growthScore: parseFloat(s.growthScore),
        issueScore: parseFloat(s.issueScore),
        usageScore: parseFloat(s.usageScore),
        totalScore: parseFloat(s.totalScore),
        alertFired: s.alertFired,
        calculatedAt: s.calculatedAt,
        triggers,
        offerStats: {
          ...offerStats,
          clickRate,
          dismissRate,
        },
      };
    });

    res.json({ ranking });
  } catch (error) {
    console.error("Failed to get upsell dashboard:", error);
    res.status(500).json({ error: "ダッシュボードデータの取得に失敗しました" });
  }
});

router.get("/upsell/ab-metrics", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const periodParam = (req.query.period as string) || "all";
    let dateFilter: Date | null = null;
    const now = new Date();
    if (periodParam === "7d") {
      dateFilter = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (periodParam === "30d") {
      dateFilter = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    const whereClause = dateFilter
      ? gte(upsellOffers.createdAt, dateFilter)
      : undefined;

    const allOffers = await db.select().from(upsellOffers)
      .where(whereClause ? whereClause : undefined);

    const variantStats: Record<string, { displayed: number; clicked: number; dismissed: number; total: number }> = {
      A: { displayed: 0, clicked: 0, dismissed: 0, total: 0 },
      B: { displayed: 0, clicked: 0, dismissed: 0, total: 0 },
    };

    const triggerStats: Record<string, { fired: number; displayed: number; clicked: number; dismissed: number }> = {};

    for (const o of allOffers) {
      const variant = o.abVariant || "A";
      if (!variantStats[variant]) {
        variantStats[variant] = { displayed: 0, clicked: 0, dismissed: 0, total: 0 };
      }
      variantStats[variant].total++;
      if (o.displayedAt) variantStats[variant].displayed++;
      if (o.clickedAt) variantStats[variant].clicked++;
      if (o.dismissedAt) variantStats[variant].dismissed++;

      const tt = o.triggerType;
      if (!triggerStats[tt]) {
        triggerStats[tt] = { fired: 0, displayed: 0, clicked: 0, dismissed: 0 };
      }
      triggerStats[tt].fired++;
      if (o.displayedAt) triggerStats[tt].displayed++;
      if (o.clickedAt) triggerStats[tt].clicked++;
      if (o.dismissedAt) triggerStats[tt].dismissed++;
    }

    const variantMetrics = Object.entries(variantStats).map(([variant, stats]) => ({
      variant,
      total: stats.total,
      displayed: stats.displayed,
      clicked: stats.clicked,
      dismissed: stats.dismissed,
      clickRate: stats.displayed > 0 ? Math.round((stats.clicked / stats.displayed) * 100) : 0,
      dismissRate: stats.displayed > 0 ? Math.round((stats.dismissed / stats.displayed) * 100) : 0,
      conversionRate: stats.total > 0 ? Math.round((stats.clicked / stats.total) * 100) : 0,
    }));

    const triggerMetrics = Object.entries(triggerStats).map(([triggerType, stats]) => ({
      triggerType,
      fired: stats.fired,
      displayed: stats.displayed,
      clicked: stats.clicked,
      dismissed: stats.dismissed,
      responseRate: stats.displayed > 0 ? Math.round(((stats.clicked + stats.dismissed) / stats.displayed) * 100) : 0,
      clickRate: stats.displayed > 0 ? Math.round((stats.clicked / stats.displayed) * 100) : 0,
    }));

    res.json({ variantMetrics, triggerMetrics, period: periodParam, totalOffers: allOffers.length });
  } catch (error) {
    console.error("Failed to get A/B metrics:", error);
    res.status(500).json({ error: "A/Bテスト効果測定データの取得に失敗しました" });
  }
});

router.post("/upsell/suppress", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const schema = z.object({
      organizationId: z.string(),
      suppressDays: z.number().min(1).max(365).default(30),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "入力データが不正です", details: parsed.error.flatten().fieldErrors });
    }

    const { organizationId, suppressDays } = parsed.data;
    const suppressUntil = new Date(Date.now() + suppressDays * 24 * 60 * 60 * 1000);

    await db.update(upsellOffers)
      .set({ suppressUntil })
      .where(and(
        eq(upsellOffers.organizationId, organizationId),
        isNull(upsellOffers.clickedAt),
        isNull(upsellOffers.dismissedAt),
      ));

    res.json({ success: true, suppressUntil });
  } catch (error) {
    console.error("Failed to suppress upsell offers:", error);
    res.status(500).json({ error: "オファー抑制の設定に失敗しました" });
  }
});

const UPSELL_TEMPLATES_KEY = "upsell_templates";

const defaultUpsellTemplates = {
  growth: {
    A: {
      message: "先月比で受注が{増加率}%増加しました！現在のプランでは{制限内容}があります。",
      ctaText: "無料相談を予約する",
      ctaUrl: "/support",
    },
    B: {
      message: "ビジネスが急成長中です！上位プランでさらなるスケールアップを実現しませんか？",
      ctaText: "プランを確認する",
      ctaUrl: "/plan",
    },
  },
  issue: {
    A: {
      message: "未処理の受注が{件数}件あります。運用設定のサポートをご利用ください。",
      ctaText: "サポートに相談する",
      ctaUrl: "/support",
    },
    B: {
      message: "運用でお困りではありませんか？専門スタッフがサポートいたします。",
      ctaText: "サポートへ連絡",
      ctaUrl: "/support",
    },
  },
  churn_prevention: {
    A: {
      message: "最近ご利用が減っているようです。困っていることがあればご相談ください。",
      ctaText: "担当に連絡する",
      ctaUrl: "/support",
    },
    B: {
      message: "しばらくご利用いただけていないようです。新機能のご案内をさせていただけませんか？",
      ctaText: "新機能を見る",
      ctaUrl: "/support",
    },
  },
};

router.get("/upsell/templates", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const setting = await storage.getSystemSetting(UPSELL_TEMPLATES_KEY);
    if (setting?.value) {
      try {
        const templates = JSON.parse(setting.value);
        res.json(templates);
      } catch {
        res.json(defaultUpsellTemplates);
      }
    } else {
      res.json(defaultUpsellTemplates);
    }
  } catch (error) {
    console.error("Failed to get upsell templates:", error);
    res.status(500).json({ error: "テンプレートの取得に失敗しました" });
  }
});

router.put("/upsell/templates", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const templateSchema = z.object({
      message: z.string().min(1),
      ctaText: z.string().min(1),
      ctaUrl: z.string().min(1),
    });

    const schema = z.object({
      growth: z.object({ A: templateSchema, B: templateSchema }),
      issue: z.object({ A: templateSchema, B: templateSchema }),
      churn_prevention: z.object({ A: templateSchema, B: templateSchema }),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "入力データが不正です", details: parsed.error.flatten().fieldErrors });
    }

    await storage.setSystemSetting(UPSELL_TEMPLATES_KEY, JSON.stringify(parsed.data), false);
    res.json(parsed.data);
  } catch (error) {
    console.error("Failed to save upsell templates:", error);
    res.status(500).json({ error: "テンプレートの保存に失敗しました" });
  }
});

export default router;
