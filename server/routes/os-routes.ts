import { Router } from "express";
import { storage } from "../storage";
import { isAuthenticated } from "../auth";
import { requireOrgAdmin, getUserOrgId, getUserOrgPlan } from "../middleware";
import { osDecisionLogEvents, osDecisionLogEventTypes } from "@shared/schema";
import { db } from "../db";
import { enqueueAndExecute, getJobStatus, getLatestJobRun, getJobHistory } from "../os/jobs/job-runner";
import { getInventoryOptimizationUseCase } from "../os/usecases/inventory-optimization";
import {
  runFullDecisionOsUseCase,
  getLatestDecisionOsResultsUseCase,
  executeDecisionActionUseCase,
  measureDecisionActionUseCase,
  getDecisionActionsHistoryUseCase,
  cancelDecisionActionUseCase,
  getDecisionExplanationsUseCase,
  simulateDecisionActionUseCase,
  getGrowthAlertPreviewUseCase,
} from "../os/usecases/run-decision-os";

const router = Router();

router.get("/alerts", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const filters: any = {};
    if (req.query.severity) filters.severity = req.query.severity as string;
    if (req.query.status) filters.status = req.query.status as string;
    if (req.query.type) filters.type = req.query.type as string;

    const alertList = await storage.getAlerts(orgId, filters);
    res.json(alertList);
  } catch (error) {
    res.status(500).json({ error: "アラートの取得に失敗しました" });
  }
});

router.get("/alerts/stats", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const stats = await storage.getAlertStats(orgId);
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: "アラート統計の取得に失敗しました" });
  }
});

router.patch("/alerts/:id/status", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const existing = await storage.getAlert(req.params.id);
    if (!existing || existing.organizationId !== orgId) {
      return res.status(404).json({ error: "アラートが見つかりません" });
    }

    const { status } = req.body;
    if (!['active', 'acknowledged', 'resolved'].includes(status)) {
      return res.status(400).json({ error: "無効なステータスです" });
    }
    const updated = await storage.updateAlertStatus(req.params.id, status, user.id);
    if (!updated) return res.status(404).json({ error: "アラートが見つかりません" });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: "アラートステータスの更新に失敗しました" });
  }
});

router.post("/alerts/run-detection", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const jobResult = await enqueueAndExecute(orgId, "decision_engine");
    res.json({ jobId: jobResult.jobId, jobStatus: jobResult.status, ...(jobResult.result || {}) });
  } catch (error) {
    res.status(500).json({ error: "判断エンジン実行に失敗しました" });
  }
});

router.get("/dependency-analysis", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const latest = await storage.getLatestDependencyMetrics(orgId);
    res.json(latest || null);
  } catch (error) {
    res.status(500).json({ error: "依存度分析の取得に失敗しました" });
  }
});

router.get("/dependency-analysis/history", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const limit = Number(req.query.limit) || 30;
    const history = await storage.getDependencyMetrics(orgId, limit);
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: "依存度分析履歴の取得に失敗しました" });
  }
});

router.post("/dependency-analysis/calculate", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const jobResult = await enqueueAndExecute(orgId, "dependency_analysis");
    res.json({ jobId: jobResult.jobId, jobStatus: jobResult.status, ...(jobResult.result || {}) });
  } catch (error) {
    res.status(500).json({ error: "依存度分析の計算に失敗しました" });
  }
});

router.get("/insights", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const filters = {
      severity: req.query.severity as string | undefined,
      status: req.query.status as string | undefined,
      ruleType: req.query.ruleType as string | undefined,
      productId: req.query.productId as string | undefined,
    };
    const insights = await storage.getInsights(orgId, filters);
    res.json(insights);
  } catch (error) {
    res.status(500).json({ error: "INSIGHTの取得に失敗しました" });
  }
});

router.get("/insights/stats", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const stats = await storage.getInsightStats(orgId);
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: "統計の取得に失敗しました" });
  }
});

router.patch("/insights/:id/status", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const existing = await storage.getInsight(req.params.id);
    if (!existing || existing.organizationId !== orgId) {
      return res.status(404).json({ error: "INSIGHTが見つかりません" });
    }

    const { status } = req.body;
    const updated = await storage.updateInsightStatus(req.params.id, status, user.id);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: "ステータスの更新に失敗しました" });
  }
});

router.post("/insights/:id/suppress", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const existing = await storage.getInsight(req.params.id);
    if (!existing || existing.organizationId !== orgId) {
      return res.status(404).json({ error: "INSIGHTが見つかりません" });
    }

    const hours = Number(req.body.hours) || 24;
    const until = new Date();
    until.setHours(until.getHours() + hours);
    const updated = await storage.suppressInsight(req.params.id, until);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: "抑制に失敗しました" });
  }
});

router.post("/insights/run-detection", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const jobResult = await enqueueAndExecute(orgId, "insight_engine");
    res.json({ jobId: jobResult.jobId, jobStatus: jobResult.status, ...(jobResult.result || {}) });
  } catch (error) {
    res.status(500).json({ error: "検出の実行に失敗しました" });
  }
});

router.post("/insights/collect-data", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const jobResult = await enqueueAndExecute(orgId, "inventory_collection");
    res.json({ jobId: jobResult.jobId, jobStatus: jobResult.status, ...(jobResult.result || {}) });
  } catch (error) {
    res.status(500).json({ error: "データ収集に失敗しました" });
  }
});

router.get("/engine-config", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const { getEngineParams, getParamMeta } = await import("../os/engines/engine-config");
    const { getOsRepositories } = await import("../os/repositories");
    const params = await getEngineParams(orgId, getOsRepositories().engineConfig);
    const meta = getParamMeta();
    const configs = await storage.getEngineConfig(orgId);
    res.json({ params, meta, configs });
  } catch (error) {
    res.status(500).json({ error: "設定の取得に失敗しました" });
  }
});

router.put("/engine-config/:key", isAuthenticated, requireOrgAdmin, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const { paramKey } = req.params as any;
    const { value, description } = req.body;
    const result = await storage.setEngineConfig(orgId, req.params.key, String(value), description);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: "設定の更新に失敗しました" });
  }
});

router.get("/jobs", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const jobType = req.query.jobType as string | undefined;
    const limit = Number(req.query.limit) || 20;
    const history = await getJobHistory(orgId, jobType as any, limit);
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: "ジョブ履歴の取得に失敗しました" });
  }
});

router.get("/jobs/latest/:jobType", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const latest = await getLatestJobRun(orgId, req.params.jobType as any);
    res.json(latest);
  } catch (error) {
    res.status(500).json({ error: "最新ジョブの取得に失敗しました" });
  }
});

router.get("/jobs/:jobId", isAuthenticated, async (req, res) => {
  try {
    const job = await getJobStatus(req.params.jobId);
    if (!job) return res.status(404).json({ error: "ジョブが見つかりません" });

    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (job.organizationId !== orgId) {
      return res.status(403).json({ error: "アクセス権がありません" });
    }

    res.json(job);
  } catch (error) {
    res.status(500).json({ error: "ジョブステータスの取得に失敗しました" });
  }
});

router.get("/inventory-optimization", isAuthenticated, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "組織が見つかりません" });
    const orgPlan = await getUserOrgPlan(req);
    if (!orgPlan?.limits.inventoryOptimization) {
      return res.status(403).json({ error: "在庫最適化はProプランで利用できます", requirePlan: "pro" });
    }
    const leadTimeDays = req.query.leadTimeDays ? Number(req.query.leadTimeDays) : undefined;
    const result = await getInventoryOptimizationUseCase(orgId, leadTimeDays);
    res.json(result);
  } catch (error) {
    console.error("Failed to get inventory optimization:", error);
    res.status(500).json({ error: "在庫最適化データの取得に失敗しました" });
  }
});

// ===== EC判断OS エンドポイント =====

router.post("/decision-os/run", isAuthenticated, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "組織が見つかりません" });
    const orgPlan = await getUserOrgPlan(req);
    if (!orgPlan?.limits.inventoryOptimization) {
      return res.status(403).json({ error: "判断OSはProプランで利用できます", requirePlan: "pro" });
    }
    const result = await runFullDecisionOsUseCase(orgId);
    res.json(result);
  } catch (error) {
    console.error("Failed to run decision OS:", error);
    res.status(500).json({ error: "判断OS実行に失敗しました" });
  }
});

router.get("/decision-os/latest", isAuthenticated, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "組織が見つかりません" });
    const orgPlan = await getUserOrgPlan(req);
    if (!orgPlan?.limits.inventoryOptimization) {
      return res.status(403).json({ error: "判断OSはProプランで利用できます", requirePlan: "pro" });
    }
    const result = await getLatestDecisionOsResultsUseCase(orgId);
    res.json(result);
  } catch (error) {
    console.error("Failed to get decision OS results:", error);
    res.status(500).json({ error: "判断OS結果の取得に失敗しました" });
  }
});

router.post("/decision-os/actions/:id/execute", isAuthenticated, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "組織が見つかりません" });
    const orgPlan = await getUserOrgPlan(req);
    if (!orgPlan?.limits.inventoryOptimization) {
      return res.status(403).json({ error: "判断OSはProプランで利用できます", requirePlan: "pro" });
    }
    const user = req.user as any;
    const result = await executeDecisionActionUseCase(req.params.id, user.id, orgId);
    res.json(result);
  } catch (error: any) {
    if (error.message === "ACTION_NOT_FOUND") {
      return res.status(404).json({ error: "アクションが見つかりません" });
    }
    console.error("Failed to execute action:", error);
    res.status(500).json({ error: "アクション実行に失敗しました" });
  }
});

router.post("/decision-os/actions/:id/measure", isAuthenticated, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "組織が見つかりません" });
    const orgPlan = await getUserOrgPlan(req);
    if (!orgPlan?.limits.inventoryOptimization) {
      return res.status(403).json({ error: "判断OSはProプランで利用できます", requirePlan: "pro" });
    }
    const result = await measureDecisionActionUseCase(req.params.id, orgId);
    res.json(result);
  } catch (error: any) {
    if (error.message === "ACTION_NOT_FOUND") {
      return res.status(404).json({ error: "アクションが見つかりません" });
    }
    if (error.message === "ACTION_NOT_EXECUTED") {
      return res.status(400).json({ error: "未実行のアクションは測定できません" });
    }
    console.error("Failed to measure action:", error);
    res.status(500).json({ error: "アクション測定に失敗しました" });
  }
});

router.post("/decision-os/actions/:id/cancel", isAuthenticated, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "組織が見つかりません" });
    const orgPlan = await getUserOrgPlan(req);
    if (!orgPlan?.limits.inventoryOptimization) {
      return res.status(403).json({ error: "判断OSはProプランで利用できます", requirePlan: "pro" });
    }
    const result = await cancelDecisionActionUseCase(req.params.id, orgId);
    res.json(result);
  } catch (error: any) {
    if (error.message === "ACTION_NOT_FOUND") {
      return res.status(404).json({ error: "アクションが見つかりません" });
    }
    if (error.message === "ONLY_PENDING_CAN_CANCEL") {
      return res.status(400).json({ error: "保留中のアクションのみキャンセルできます" });
    }
    console.error("Failed to cancel action:", error);
    res.status(500).json({ error: "アクションキャンセルに失敗しました" });
  }
});

router.get("/decision-os/actions/history", isAuthenticated, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "組織が見つかりません" });
    const orgPlan = await getUserOrgPlan(req);
    if (!orgPlan?.limits.inventoryOptimization) {
      return res.status(403).json({ error: "判断OSはProプランで利用できます", requirePlan: "pro" });
    }
    const limit = Number(req.query.limit) || 20;
    const result = await getDecisionActionsHistoryUseCase(orgId, limit);
    res.json(result);
  } catch (error) {
    console.error("Failed to get action history:", error);
    res.status(500).json({ error: "アクション履歴の取得に失敗しました" });
  }
});

router.get("/decision-os/explanations", isAuthenticated, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "組織が見つかりません" });
    const orgPlan = await getUserOrgPlan(req);
    if (!orgPlan?.limits.inventoryOptimization) {
      return res.status(403).json({ error: "判断OSはProプランで利用できます", requirePlan: "pro" });
    }
    const result = await getDecisionExplanationsUseCase(orgId);
    res.json(result);
  } catch (error) {
    console.error("Failed to get decision explanations:", error);
    res.status(500).json({ error: "判断理由の取得に失敗しました" });
  }
});

router.post("/decision-os/simulate", isAuthenticated, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "組織が見つかりません" });
    const orgPlan = await getUserOrgPlan(req);
    if (!orgPlan?.limits.inventoryOptimization) {
      return res.status(403).json({ error: "判断OSはProプランで利用できます", requirePlan: "pro" });
    }
    const { skuReductionRate, adReductionRate, priceIncreaseRate } = req.body;
    const skuRate = typeof skuReductionRate === "number" ? skuReductionRate : 0;
    const adRate = typeof adReductionRate === "number" ? adReductionRate : 0;
    const priceRate = typeof priceIncreaseRate === "number" ? priceIncreaseRate : 0;
    if (skuRate === 0 && adRate === 0 && priceRate === 0) {
      return res.status(400).json({ error: "少なくとも1つの入力値を0より大きく設定してください" });
    }
    const result = await simulateDecisionActionUseCase(orgId, { skuReductionRate: skuRate, adReductionRate: adRate, priceIncreaseRate: priceRate });
    res.json(result);
  } catch (error) {
    console.error("Failed to simulate action:", error);
    res.status(500).json({ error: "シミュレーションに失敗しました" });
  }
});

router.get("/decision-os/growth-alert", isAuthenticated, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "組織が見つかりません" });
    const result = await getGrowthAlertPreviewUseCase(orgId);
    res.json(result);
  } catch (error) {
    console.error("Failed to get growth alert:", error);
    res.status(500).json({ error: "成長アラートの取得に失敗しました" });
  }
});

router.post("/decision-os/log-event", isAuthenticated, async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "組織が見つかりません" });
    const user = req.user as any;
    const { eventType, targetType, targetId, metadata } = req.body;
    if (!eventType || !osDecisionLogEventTypes.includes(eventType)) {
      return res.status(400).json({ error: "無効なイベントタイプです" });
    }
    await db.insert(osDecisionLogEvents).values({
      organizationId: orgId,
      userId: user.id,
      eventType,
      targetType: targetType || null,
      targetId: targetId || null,
      metadata: metadata || null,
    });
    res.status(201).json({ success: true });
  } catch (error) {
    console.error("Failed to log decision event:", error);
    res.status(500).json({ error: "イベントログの記録に失敗しました" });
  }
});

export default router;
