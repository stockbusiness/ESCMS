import { Router } from "express";
import { storage } from "../storage";
import { getUserOrgId, getUserOrgPlan, requireAuth } from "../middleware";
import {
  createStoreUseCase,
  updateCredentialsUseCase,
  testConnectionUseCase,
  diagnoseStoreUseCase,
  debugRawOrdersUseCase,
  syncStoreUseCase,
  syncProductsUseCase,
  syncCustomersUseCase,
  syncInventoryUseCase,
  syncShipmentsUseCase,
  syncAdCostsUseCase,
  deleteStoreUseCase,
} from "../usecases/store-usecases";
import { handleUseCaseError } from "../usecases/helpers/error-handler";
import { sendCommitRevEvent } from "../lib/commitrev-helper";

const router = Router();
router.use(requireAuth);

router.get("/dashboard/stats", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const stats = await storage.getDashboardStats(orgId);
    res.json(stats);
  } catch (error) {
    console.error("Failed to get dashboard stats:", error);
    res.status(500).json({ error: "ダッシュボード情報の取得に失敗しました" });
  }
});

router.get("/dashboard/chart", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const days = req.query.days ? parseInt(req.query.days as string, 10) : undefined;
    const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
    const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;
    const chartData = await storage.getDashboardChartData(orgId, days, startDate, endDate);
    res.json(chartData);
  } catch (error) {
    console.error("Failed to get dashboard chart data:", error);
    res.status(500).json({ error: "チャートデータの取得に失敗しました" });
  }
});

router.get("/stores", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const stores = await storage.getStores(orgId);
    res.json(stores);
  } catch (error) {
    console.error("Failed to get stores:", error);
    res.status(500).json({ error: "店舗一覧の取得に失敗しました" });
  }
});

router.get("/stores/:id", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const store = await storage.getStore(req.params.id);
    if (!store) {
      return res.status(404).json({ error: "店舗が見つかりません" });
    }
    if (orgId && store.organizationId !== orgId) {
      return res.status(404).json({ error: "店舗が見つかりません" });
    }
    res.json(store);
  } catch (error) {
    console.error("Failed to get store:", error);
    res.status(500).json({ error: "店舗情報の取得に失敗しました" });
  }
});

router.post("/stores", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const planInfo = await getUserOrgPlan(req);

    const existingStores = orgId ? await storage.getStores(orgId) : [];
    const isFirstStore = existingStores.length === 0;

    const store = await createStoreUseCase(orgId, planInfo, req.body);

    if (orgId) {
      storage.trackActivity(orgId, "store_connected").catch(() => {});
      import("../services/feature-unlock-engine").then(m => m.checkAndUnlockByActivity(orgId, "store_connected")).catch(() => {});

      if (isFirstStore) {
        sendCommitRevEvent("activation", `activation_${orgId}`, {
          organization_id: orgId,
          store_id: store.id,
          platform: store.platform,
          activated_at: new Date().toISOString(),
        }, { checkEnabledEvents: true }).catch(() => {});
      }
    }

    res.status(201).json(store);
  } catch (error) {
    handleUseCaseError(res, error, "店舗の作成に失敗しました");
  }
});

router.delete("/stores/:id", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    await deleteStoreUseCase(req.params.id, orgId);
    res.status(204).send();
  } catch (error) {
    handleUseCaseError(res, error, "店舗の削除に失敗しました");
  }
});

router.put("/stores/:id/credentials", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const result = await updateCredentialsUseCase(req.params.id, orgId, req.body.credentials);
    res.json(result);
  } catch (error) {
    handleUseCaseError(res, error, "認証情報の更新に失敗しました");
  }
});

router.post("/stores/:id/debug-raw-orders", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const result = await debugRawOrdersUseCase(req.params.id, orgId);
    res.json(result);
  } catch (error) {
    handleUseCaseError(res, error, "デバッグ情報の取得に失敗しました");
  }
});

router.post("/stores/:id/test-connection", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const result = await testConnectionUseCase(req.params.id, orgId);
    res.json(result);
  } catch (error) {
    handleUseCaseError(res, error, "接続テストに失敗しました");
  }
});

router.post("/stores/:id/diagnose", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const result = await diagnoseStoreUseCase(req.params.id, orgId);
    res.json(result);
  } catch (error) {
    handleUseCaseError(res, error, "診断に失敗しました");
  }
});

router.post("/stores/:id/sync", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const result = await syncStoreUseCase(req.params.id, orgId);
    if (orgId && result?.newOrdersCount > 0) {
      storage.trackActivity(orgId, "order_sync", result.newOrdersCount).catch(() => {});
      import("../services/feature-unlock-engine").then(m => m.checkAndUnlockByActivity(orgId, "order_sync")).catch(() => {});
    }
    res.json(result);
  } catch (error) {
    handleUseCaseError(res, error, "同期に失敗しました");
  }
});

router.post("/stores/:id/sync-products", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const result = await syncProductsUseCase(req.params.id, orgId);
    if (orgId) {
      storage.trackActivity(orgId, "product_synced").catch(() => {});
      import("../services/feature-unlock-engine").then(m => m.checkAndUnlockByActivity(orgId, "product_synced")).catch(() => {});
    }
    res.json(result);
  } catch (error) {
    handleUseCaseError(res, error, "商品同期に失敗しました");
  }
});

router.post("/stores/:id/sync-customers", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const result = await syncCustomersUseCase(req.params.id, orgId);
    res.json(result);
  } catch (error) {
    handleUseCaseError(res, error, "顧客同期に失敗しました");
  }
});

router.post("/stores/:id/sync-inventory", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const result = await syncInventoryUseCase(req.params.id, orgId);
    res.json(result);
  } catch (error) {
    handleUseCaseError(res, error, "在庫同期に失敗しました");
  }
});

router.post("/stores/:id/sync-shipments", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const result = await syncShipmentsUseCase(req.params.id, orgId);
    res.json(result);
  } catch (error) {
    handleUseCaseError(res, error, "出荷同期に失敗しました");
  }
});

router.post("/stores/:id/sync-adcosts", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    const result = await syncAdCostsUseCase(req.params.id, orgId);
    res.json(result);
  } catch (error) {
    handleUseCaseError(res, error, "広告費同期に失敗しました");
  }
});

export default router;
