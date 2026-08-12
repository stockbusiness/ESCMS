import { Router } from "express";
import { requireAuth, getUserOrgId, getUserOrgPlan } from "../middleware";
import { storage } from "../storage";
import { insertAdCostSchema } from "@shared/schema";
import {
  getPlatformComparisonUseCase,
  getRevenueTrendUseCase,
  getAnalyticsSummaryUseCase,
  getTopProductsUseCase,
  getDailySummariesUseCase,
  aggregateDailySummaryUseCase,
  getProductPerformanceUseCase,
  aggregateProductPerformanceUseCase,
  getCustomerLtvRankingUseCase,
  recalculateCustomerLtvUseCase,
  getProductProfitRankingUseCase,
  exportAnalyticsCsvUseCase,
} from "../usecases/analytics-usecases";

const router = Router();

router.get("/platform-comparison", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const { dateFrom, dateTo } = req.query;
    const result = await getPlatformComparisonUseCase(orgId, dateFrom as string, dateTo as string);
    res.json(result);
  } catch (error) {
    console.error("Failed to get platform comparison:", error);
    res.status(500).json({ error: "プラットフォーム比較データの取得に失敗しました" });
  }
});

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
    const result = await getRevenueTrendUseCase(orgId, dateFrom as string, dateTo as string, effectivePeriod);
    res.json(result);
  } catch (error) {
    console.error("Failed to get revenue trend:", error);
    res.status(500).json({ error: "売上推移データの取得に失敗しました" });
  }
});

router.get("/summary", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const { dateFrom, dateTo } = req.query;
    const result = await getAnalyticsSummaryUseCase(orgId, dateFrom as string, dateTo as string);
    res.json(result);
  } catch (error) {
    console.error("Failed to get analytics summary:", error);
    res.status(500).json({ error: "集計データの取得に失敗しました" });
  }
});

router.get("/top-products", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const { dateFrom, dateTo, limit: queryLimit } = req.query;
    const result = await getTopProductsUseCase(orgId, dateFrom as string, dateTo as string, parseInt(queryLimit as string) || 10);
    res.json(result);
  } catch (error) {
    console.error("Failed to get top products:", error);
    res.status(500).json({ error: "商品ランキングの取得に失敗しました" });
  }
});

router.get("/export-csv", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const { dateFrom, dateTo, type } = req.query;
    const { filename, csvContent } = await exportAnalyticsCsvUseCase(orgId, dateFrom as string, dateTo as string, type as string);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename=${filename}`);
    res.send(csvContent);
  } catch (error) {
    console.error("Failed to export analytics CSV:", error);
    res.status(500).json({ error: "CSVエクスポートに失敗しました" });
  }
});

router.get("/daily-summaries", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const { dateFrom, dateTo } = req.query;
    const summaries = await getDailySummariesUseCase(orgId, dateFrom as string | undefined, dateTo as string | undefined);
    res.json(summaries);
  } catch (error) {
    console.error("Failed to get daily summaries:", error);
    res.status(500).json({ error: "日次集計の取得に失敗しました" });
  }
});

router.post("/aggregate-daily", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const { date } = req.body;
    const targetDate = date ? new Date(date) : new Date(new Date().setDate(new Date().getDate() - 1));
    const aggregated = await aggregateDailySummaryUseCase(orgId, targetDate);
    res.json({ success: true, data: aggregated });
  } catch (error) {
    console.error("Failed to aggregate daily summary:", error);
    res.status(500).json({ error: "日次集計の作成に失敗しました" });
  }
});

router.get("/product-performance", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const { dateFrom, dateTo, limit } = req.query;
    const performance = await getProductPerformanceUseCase(orgId, dateFrom as string | undefined, dateTo as string | undefined, limit ? Number(limit) : undefined);
    res.json(performance);
  } catch (error) {
    console.error("Failed to get product performance:", error);
    res.status(500).json({ error: "商品パフォーマンスの取得に失敗しました" });
  }
});

router.post("/aggregate-products", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const { date } = req.body;
    const targetDate = date ? new Date(date) : new Date(new Date().setDate(new Date().getDate() - 1));
    const aggregated = await aggregateProductPerformanceUseCase(orgId, targetDate);
    res.json({ success: true, data: aggregated });
  } catch (error) {
    console.error("Failed to aggregate product performance:", error);
    res.status(500).json({ error: "商品パフォーマンス集計の作成に失敗しました" });
  }
});

router.get("/customer-ltv", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });
    const orgPlan = await getUserOrgPlan(req);
    const isDetailed = orgPlan?.limits.detailedProfitAnalysis;

    const { limit } = req.query;
    const defaultLimit = isDetailed ? 20 : 5;
    const ranking = await getCustomerLtvRankingUseCase(orgId, limit ? Number(limit) : defaultLimit);

    if (!isDetailed) {
      const simplified = Array.isArray(ranking) ? ranking.slice(0, 5).map((c: any) => ({
        id: c.id,
        canonicalName: c.canonicalName,
        totalOrders: c.totalOrders,
        totalSpent: c.totalSpent,
        ltv: c.ltv,
      })) : [];
      return res.json({ simplified: true, data: simplified });
    }
    res.json(ranking);
  } catch (error) {
    console.error("Failed to get customer LTV ranking:", error);
    res.status(500).json({ error: "顧客LTV順位の取得に失敗しました" });
  }
});

router.post("/recalculate-ltv/:customerId", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });
    const { customerId } = req.params;
    const customer = await storage.getCustomer(customerId);
    if (!customer || customer.organizationId !== orgId) {
      return res.status(404).json({ error: "顧客が見つかりません" });
    }
    const updated = await recalculateCustomerLtvUseCase(customerId);
    if (!updated) return res.status(404).json({ error: "顧客が見つかりません" });
    res.json(updated);
  } catch (error) {
    console.error("Failed to recalculate customer LTV:", error);
    res.status(500).json({ error: "顧客LTVの再計算に失敗しました" });
  }
});

router.get("/profit-analysis", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });
    const orgPlan = await getUserOrgPlan(req);
    const isDetailed = orgPlan?.limits.detailedProfitAnalysis;

    const { dateFrom, dateTo } = req.query;
    const { getProfitAnalysisUseCase } = await import("../os/usecases/get-profit-analysis");
    const analysis = await getProfitAnalysisUseCase(orgId, dateFrom as string | undefined, dateTo as string | undefined);

    if (!isDetailed) {
      return res.json({
        simplified: true,
        summary: analysis?.summary ? {
          totalRevenue: analysis.summary.totalRevenue,
          totalProfit: analysis.summary.totalProfit,
          profitMargin: analysis.summary.profitMargin,
          orderCount: analysis.summary.orderCount,
        } : null,
      });
    }
    res.json(analysis);
  } catch (error) {
    console.error("Failed to get profit analysis:", error);
    res.status(500).json({ error: "利益分析の取得に失敗しました" });
  }
});

router.get("/product-profit-ranking", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });
    const orgPlan = await getUserOrgPlan(req);
    if (!orgPlan?.limits.skuProfitRanking) {
      return res.status(403).json({ error: "商品別利益ランキングはStandard以上のプランで利用できます", requirePlan: "standard" });
    }

    const { dateFrom, dateTo, limit } = req.query;
    const ranking = await getProductProfitRankingUseCase(orgId, dateFrom as string | undefined, dateTo as string | undefined, limit ? Number(limit) : 10);
    res.json(ranking);
  } catch (error) {
    console.error("Failed to get product profit ranking:", error);
    res.status(500).json({ error: "商品利益順位の取得に失敗しました" });
  }
});

// 広告費管理API
router.get("/ad-costs", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "組織が見つかりません" });
    const orgPlan = await getUserOrgPlan(req);
    if (!orgPlan?.limits.adCostAllocation) {
      return res.status(403).json({ error: "広告費管理はStandard以上のプランで利用できます", requirePlan: "standard" });
    }
    const { platform, dateFrom, dateTo } = req.query;
    const costs = await storage.getAdCosts(orgId, { platform: platform as string, dateFrom: dateFrom as string, dateTo: dateTo as string });
    res.json(costs);
  } catch (error) {
    console.error("Failed to get ad costs:", error);
    res.status(500).json({ error: "広告費一覧の取得に失敗しました" });
  }
});

router.post("/ad-costs", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "組織が見つかりません" });
    const orgPlan = await getUserOrgPlan(req);
    if (!orgPlan?.limits.adCostAllocation) {
      return res.status(403).json({ error: "広告費管理はStandard以上のプランで利用できます", requirePlan: "standard" });
    }
    const parsed = insertAdCostSchema.parse({ ...req.body, organizationId: orgId });
    const created = await storage.createAdCost(parsed);
    res.status(201).json(created);
  } catch (error) {
    console.error("Failed to create ad cost:", error);
    res.status(500).json({ error: "広告費の作成に失敗しました" });
  }
});

router.patch("/ad-costs/:id", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "組織が見つかりません" });
    const orgPlan = await getUserOrgPlan(req);
    if (!orgPlan?.limits.adCostAllocation) {
      return res.status(403).json({ error: "広告費管理はStandard以上のプランで利用できます", requirePlan: "standard" });
    }
    const existing = await storage.getAdCost(req.params.id);
    if (!existing || existing.organizationId !== orgId) {
      return res.status(404).json({ error: "広告費が見つかりません" });
    }
    const updated = await storage.updateAdCost(req.params.id, req.body);
    res.json(updated);
  } catch (error) {
    console.error("Failed to update ad cost:", error);
    res.status(500).json({ error: "広告費の更新に失敗しました" });
  }
});

router.delete("/ad-costs/:id", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "組織が見つかりません" });
    const orgPlan = await getUserOrgPlan(req);
    if (!orgPlan?.limits.adCostAllocation) {
      return res.status(403).json({ error: "広告費管理はStandard以上のプランで利用できます", requirePlan: "standard" });
    }
    const existing = await storage.getAdCost(req.params.id);
    if (!existing || existing.organizationId !== orgId) {
      return res.status(404).json({ error: "広告費が見つかりません" });
    }
    await storage.deleteAdCost(req.params.id);
    res.json({ success: true });
  } catch (error) {
    console.error("Failed to delete ad cost:", error);
    res.status(500).json({ error: "広告費の削除に失敗しました" });
  }
});

router.get("/ad-cost-summary", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "組織が見つかりません" });
    const orgPlan = await getUserOrgPlan(req);
    if (!orgPlan?.limits.adCostAllocation) {
      return res.status(403).json({ error: "広告費管理はStandard以上のプランで利用できます", requirePlan: "standard" });
    }
    const { dateFrom, dateTo } = req.query;
    const summary = await storage.getAdCostSummary(orgId, dateFrom as string, dateTo as string);
    res.json(summary);
  } catch (error) {
    console.error("Failed to get ad cost summary:", error);
    res.status(500).json({ error: "広告費サマリーの取得に失敗しました" });
  }
});

router.post("/ad-costs/bulk-import", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "組織が見つかりません" });
    const orgPlan = await getUserOrgPlan(req);
    if (!orgPlan?.limits.adCostAllocation) {
      return res.status(403).json({ error: "広告費管理はStandard以上のプランで利用できます", requirePlan: "standard" });
    }

    const { rows } = req.body;
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ error: "インポートデータが空です" });
    }

    const results = { success: 0, skipped: 0, errors: [] as string[] };

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      try {
        const campaignName = (row.campaignName || "").trim();
        const platform = (row.platform || "").trim() || null;
        const costAmount = (row.costAmount || "").toString().trim();
        const periodStart = (row.periodStart || "").trim();
        const periodEnd = (row.periodEnd || "").trim();
        const note = (row.note || "").trim() || null;

        if (!campaignName || !costAmount || !periodStart || !periodEnd) {
          results.errors.push(`行${i + 1}: 必須項目が不足しています`);
          continue;
        }

        if (isNaN(parseFloat(costAmount))) {
          results.errors.push(`行${i + 1}: 金額が不正です`);
          continue;
        }

        const startDate = new Date(periodStart);
        const endDate = new Date(periodEnd);
        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
          results.errors.push(`行${i + 1}: 日付が不正です`);
          continue;
        }

        const existingCosts = await storage.getAdCosts(orgId, {});
        const isDuplicate = existingCosts.some(
          (c: any) =>
            c.campaignName === campaignName &&
            new Date(c.periodStart).toISOString().split("T")[0] === startDate.toISOString().split("T")[0] &&
            new Date(c.periodEnd).toISOString().split("T")[0] === endDate.toISOString().split("T")[0]
        );

        if (isDuplicate) {
          results.skipped++;
          continue;
        }

        const parsed = insertAdCostSchema.parse({
          organizationId: orgId,
          campaignName,
          platform,
          costAmount,
          currency: "JPY",
          periodStart: startDate.toISOString(),
          periodEnd: endDate.toISOString(),
          note,
        });
        await storage.createAdCost(parsed);
        results.success++;
      } catch (e: any) {
        results.errors.push(`行${i + 1}: ${e.message || "登録エラー"}`);
      }
    }

    res.json(results);
  } catch (error) {
    console.error("Failed to bulk import ad costs:", error);
    res.status(500).json({ error: "広告費の一括インポートに失敗しました" });
  }
});

// 月次レポートAPI（Pro）
router.get("/reports", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "組織が見つかりません" });
    const orgPlan = await getUserOrgPlan(req);
    if (!orgPlan?.limits.autoReports) {
      return res.status(403).json({ error: "月次レポートはProプランで利用できます", requirePlan: "pro" });
    }
    const reports = await storage.getMonthlyReports(orgId);
    res.json(reports);
  } catch (error) {
    console.error("Failed to get monthly reports:", error);
    res.status(500).json({ error: "月次レポートの取得に失敗しました" });
  }
});

router.get("/reports/:id", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "組織が見つかりません" });
    const orgPlan = await getUserOrgPlan(req);
    if (!orgPlan?.limits.autoReports) {
      return res.status(403).json({ error: "月次レポートはProプランで利用できます", requirePlan: "pro" });
    }
    const report = await storage.getMonthlyReport(req.params.id);
    if (!report || report.organizationId !== orgId) {
      return res.status(404).json({ error: "レポートが見つかりません" });
    }
    res.json(report);
  } catch (error) {
    console.error("Failed to get monthly report:", error);
    res.status(500).json({ error: "月次レポートの取得に失敗しました" });
  }
});

router.post("/reports/generate", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "組織が見つかりません" });
    const orgPlan = await getUserOrgPlan(req);
    if (!orgPlan?.limits.autoReports) {
      return res.status(403).json({ error: "月次レポートはProプランで利用できます", requirePlan: "pro" });
    }
    const { year, month } = req.body;
    if (!year || !month || month < 1 || month > 12) {
      return res.status(400).json({ error: "年月を正しく指定してください" });
    }
    const { generateMonthlyReport } = await import("../os/jobs/report-generation");
    const { getOsRepositories } = await import("../os/repositories");
    const repos = getOsRepositories();
    const report = await generateMonthlyReport(orgId, year, month, repos.report);
    res.json(report);
  } catch (error) {
    console.error("Failed to generate monthly report:", error);
    res.status(500).json({ error: "月次レポートの生成に失敗しました" });
  }
});

router.post("/ai-analysis", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "組織が見つかりません" });
    const planData = await getUserOrgPlan(req);
    if (!planData || planData.planType !== "pro") {
      return res.status(403).json({ error: "AI分析機能はProプラン限定です" });
    }

    const { analysisType, dateFrom, dateTo, customPrompt } = req.body;
    const validTypes = ["sales_trend", "profit_optimization", "platform_strategy", "product_recommendation", "general"];
    if (!analysisType || !validTypes.includes(analysisType)) {
      return res.status(400).json({ error: "有効な分析タイプを指定してください" });
    }

    const { runAiAnalysis } = await import("../os/engines/ai-analysis");
    const { getOsRepositories } = await import("../os/repositories");
    const repos = getOsRepositories();

    const result = await runAiAnalysis(
      { organizationId: orgId, analysisType, dateFrom, dateTo, customPrompt },
      repos.analyticsQuery,
      repos.systemSetting,
    );
    res.json(result);
  } catch (error: any) {
    console.error("Failed to run AI analysis:", error);
    res.status(500).json({ error: error.message || "AI分析の実行に失敗しました" });
  }
});

router.get("/ai-analysis/status", requireAuth, async (req, res) => {
  try {
    const planData = await getUserOrgPlan(req);
    const setting = await storage.getSystemSetting("openai_api_key");
    const isPro = planData?.planType === "pro";
    res.json({
      available: isPro && !!setting?.value,
      isPro,
      hasApiKey: !!setting?.value,
    });
  } catch (error) {
    console.error("Failed to check AI analysis status:", error);
    res.status(500).json({ error: "AI分析ステータスの取得に失敗しました" });
  }
});

router.get("/sku-profit-trend", requireAuth, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const productId = req.query.productId as string;
    const months = Math.min(Number(req.query.months) || 6, 24);

    if (!productId) return res.status(400).json({ error: "productIdが必要です" });

    const product = await storage.getProduct(productId);
    if (!product || product.organizationId !== orgId) {
      return res.status(404).json({ error: "商品が見つかりません" });
    }

    const now = new Date();
    const result = [];

    for (let i = months - 1; i >= 0; i--) {
      const periodStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const periodEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59);

      const ordersResult = await storage.getOrders({
        organizationId: orgId,
        dateFrom: periodStart.toISOString(),
        dateTo: periodEnd.toISOString(),
        limit: 1000,
      });
      const orderItemsByOrderId = new Map(
        await Promise.all(
          ordersResult.data.map(async (order) => [order.id, await storage.getOrderItems(order.id)] as const),
        ),
      );

      let revenue = 0;
      for (const order of ordersResult.data) {
        const items = orderItemsByOrderId.get(order.id) ?? [];
        for (const item of items) {
          if (product.sku && item.sku === product.sku) {
            revenue += Number(item.totalPrice || 0);
          }
        }
      }

      result.push({
        month: `${periodStart.getFullYear()}/${String(periodStart.getMonth() + 1).padStart(2, "0")}`,
        revenue,
        orders: ordersResult.data.filter((o) => {
          const items = orderItemsByOrderId.get(o.id) ?? [];
          return items.some((item) => product.sku && item.sku === product.sku);
        }).length,
      });
    }

    res.json(result);
  } catch (error) {
    console.error("SKU profit trend error:", error);
    res.status(500).json({ error: "SKU利益トレンドの取得に失敗しました" });
  }
});

export default router;
