import { Router } from "express";
import { storage } from "../storage";
import { requireAuth, getUserOrgId, getUserOrgPlan } from "../middleware";

const router = Router();

// GET /analytics/platform-comparison
router.get("/platform-comparison", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const { dateFrom, dateTo } = req.query;
    const result = await storage.getPlatformComparison(dateFrom as string, dateTo as string, orgId);
    res.json(result);
  } catch (error) {
    console.error("Failed to get platform comparison:", error);
    res.status(500).json({ error: "プラットフォーム比較データの取得に失敗しました" });
  }
});

// GET /analytics/revenue-trend
router.get("/revenue-trend", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const { dateFrom, dateTo, period } = req.query;
    let effectivePeriod = period as string;
    if (orgId) {
      const orgPlan = await getUserOrgPlan(req);
      if (orgPlan && orgPlan.limits.historyGranularity === "monthly" && effectivePeriod === "daily") {
        effectivePeriod = "monthly";
      }
    }
    const result = await storage.getRevenueTrend(dateFrom as string, dateTo as string, effectivePeriod, orgId);
    res.json(result);
  } catch (error) {
    console.error("Failed to get revenue trend:", error);
    res.status(500).json({ error: "売上推移データの取得に失敗しました" });
  }
});

// GET /analytics/summary
router.get("/summary", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const { dateFrom, dateTo } = req.query;
    const result = await storage.getAnalyticsSummary(dateFrom as string, dateTo as string, orgId);
    res.json(result);
  } catch (error) {
    console.error("Failed to get analytics summary:", error);
    res.status(500).json({ error: "集計データの取得に失敗しました" });
  }
});

// GET /analytics/top-products
router.get("/top-products", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const { dateFrom, dateTo, limit: queryLimit } = req.query;
    const result = await storage.getTopProducts(dateFrom as string, dateTo as string, parseInt(queryLimit as string) || 10, orgId);
    res.json(result);
  } catch (error) {
    console.error("Failed to get top products:", error);
    res.status(500).json({ error: "商品ランキングの取得に失敗しました" });
  }
});

// GET /analytics/export-csv
router.get("/export-csv", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const { dateFrom, dateTo, type } = req.query;

    if (type === "platform") {
      const result = await storage.getPlatformComparison(dateFrom as string, dateTo as string, orgId);

      const csv = ["プラットフォーム,注文件数,売上合計,平均注文額"];
      result.forEach((r: any) => csv.push(`${r.platform},${r.totalOrders},${r.totalRevenue},${parseFloat(r.avgOrderValue).toFixed(0)}`));

      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", "attachment; filename=platform_report.csv");
      res.send("\uFEFF" + csv.join("\n"));
    } else {
      const result = await storage.getRevenueTrend(dateFrom as string, dateTo as string, "daily", orgId);

      const csv = ["日付,注文件数,売上合計"];
      result.forEach((r: any) => csv.push(`${r.date},${r.totalOrders},${r.totalRevenue}`));

      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", "attachment; filename=revenue_report.csv");
      res.send("\uFEFF" + csv.join("\n"));
    }
  } catch (error) {
    console.error("Failed to export analytics CSV:", error);
    res.status(500).json({ error: "CSVエクスポートに失敗しました" });
  }
});

// GET /analytics/daily-summaries
router.get("/daily-summaries", requireAuth, async (req, res) => {
  try {
    const user = req.user as { id: string };
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    
    if (!orgId) {
      return res.status(400).json({ error: "組織が見つかりません" });
    }

    const { dateFrom, dateTo } = req.query;
    const summaries = await storage.getDailySummaries(
      orgId,
      dateFrom as string | undefined,
      dateTo as string | undefined
    );
    res.json(summaries);
  } catch (error) {
    console.error("Failed to get daily summaries:", error);
    res.status(500).json({ error: "日次集計の取得に失敗しました" });
  }
});

// POST /analytics/aggregate-daily
router.post("/aggregate-daily", requireAuth, async (req, res) => {
  try {
    const user = req.user as { id: string };
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    
    if (!orgId) {
      return res.status(400).json({ error: "組織が見つかりません" });
    }

    const { date } = req.body;
    const targetDate = date ? new Date(date) : new Date(new Date().setDate(new Date().getDate() - 1));
    
    const aggregated = await storage.aggregateDailySummary(orgId, targetDate);
    res.json({ success: true, data: aggregated });
  } catch (error) {
    console.error("Failed to aggregate daily summary:", error);
    res.status(500).json({ error: "日次集計の作成に失敗しました" });
  }
});

// GET /analytics/product-performance
router.get("/product-performance", requireAuth, async (req, res) => {
  try {
    const user = req.user as { id: string };
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    
    if (!orgId) {
      return res.status(400).json({ error: "組織が見つかりません" });
    }

    const { dateFrom, dateTo, limit } = req.query;
    const performance = await storage.getProductPerformance(
      orgId,
      dateFrom as string | undefined,
      dateTo as string | undefined,
      limit ? Number(limit) : undefined
    );
    res.json(performance);
  } catch (error) {
    console.error("Failed to get product performance:", error);
    res.status(500).json({ error: "商品パフォーマンスの取得に失敗しました" });
  }
});

// POST /analytics/aggregate-products
router.post("/aggregate-products", requireAuth, async (req, res) => {
  try {
    const user = req.user as { id: string };
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    
    if (!orgId) {
      return res.status(400).json({ error: "組織が見つかりません" });
    }

    const { date } = req.body;
    const targetDate = date ? new Date(date) : new Date(new Date().setDate(new Date().getDate() - 1));
    
    const aggregated = await storage.aggregateProductPerformance(orgId, targetDate);
    res.json({ success: true, data: aggregated });
  } catch (error) {
    console.error("Failed to aggregate product performance:", error);
    res.status(500).json({ error: "商品パフォーマンス集計の作成に失敗しました" });
  }
});

// GET /analytics/customer-ltv
router.get("/customer-ltv", requireAuth, async (req, res) => {
  try {
    const user = req.user as { id: string };
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    
    if (!orgId) {
      return res.status(400).json({ error: "組織が見つかりません" });
    }

    const { limit } = req.query;
    const ranking = await storage.getCustomerLtvRanking(orgId, limit ? Number(limit) : 20);
    res.json(ranking);
  } catch (error) {
    console.error("Failed to get customer LTV ranking:", error);
    res.status(500).json({ error: "顧客LTV順位の取得に失敗しました" });
  }
});

// POST /analytics/recalculate-ltv/:customerId
router.post("/recalculate-ltv/:customerId", requireAuth, async (req, res) => {
  try {
    const { customerId } = req.params;
    
    await storage.recalculateCustomerLtv(customerId);
    
    const updated = await storage.getCustomer(customerId);
    if (!updated) {
      return res.status(404).json({ error: "顧客が見つかりません" });
    }
    
    res.json(updated);
  } catch (error) {
    console.error("Failed to recalculate customer LTV:", error);
    res.status(500).json({ error: "顧客LTVの再計算に失敗しました" });
  }
});

// GET /analytics/profit-analysis
router.get("/profit-analysis", requireAuth, async (req, res) => {
  try {
    const user = req.user as { id: string };
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    
    if (!orgId) {
      return res.status(400).json({ error: "組織が見つかりません" });
    }

    const { dateFrom, dateTo } = req.query;
    const { getProfitAnalysisUseCase } = await import("../os/usecases/get-profit-analysis");
    const analysis = await getProfitAnalysisUseCase(
      orgId,
      dateFrom as string | undefined,
      dateTo as string | undefined
    );
    res.json(analysis);
  } catch (error) {
    console.error("Failed to get profit analysis:", error);
    res.status(500).json({ error: "利益分析の取得に失敗しました" });
  }
});

// GET /analytics/product-profit-ranking
router.get("/product-profit-ranking", requireAuth, async (req, res) => {
  try {
    const user = req.user as { id: string };
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    
    if (!orgId) {
      return res.status(400).json({ error: "組織が見つかりません" });
    }

    const { dateFrom, dateTo, limit } = req.query;
    const ranking = await storage.getProductProfitRanking(
      orgId,
      dateFrom as string | undefined,
      dateTo as string | undefined,
      limit ? Number(limit) : 10
    );
    res.json(ranking);
  } catch (error) {
    console.error("Failed to get product profit ranking:", error);
    res.status(500).json({ error: "商品利益順位の取得に失敗しました" });
  }
});

export default router;
