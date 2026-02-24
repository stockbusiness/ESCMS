import { Router, Request, Response } from "express";
import { requireAuth, getUserOrgId } from "../middleware";
import {
  processReturnOnStores,
  processRefundOnStores,
  getReturnRefundLogs,
} from "../services/return-refund-service";

const router = Router();

router.post("/return", requireAuth, async (req: Request, res: Response) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織が見つかりません" });

    const { storeIds, orderId, items, reason } = req.body;
    if (!Array.isArray(storeIds) || storeIds.length === 0) {
      return res.status(400).json({ error: "storeIds（配列）が必要です" });
    }
    if (!orderId || orderId.trim() === "") {
      return res.status(400).json({ error: "注文IDが必要です" });
    }

    const results = await processReturnOnStores(orgId, storeIds, orderId, { items, reason });
    res.json(results);
  } catch (error) {
    console.error("Failed to process return:", error);
    res.status(500).json({ error: "返品処理に失敗しました" });
  }
});

router.post("/refund", requireAuth, async (req: Request, res: Response) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織が見つかりません" });

    const { storeIds, orderId, amount, currency, reason } = req.body;
    if (!Array.isArray(storeIds) || storeIds.length === 0) {
      return res.status(400).json({ error: "storeIds（配列）が必要です" });
    }
    if (!orderId || orderId.trim() === "") {
      return res.status(400).json({ error: "注文IDが必要です" });
    }

    const parsedAmount = amount ? parseFloat(amount) : undefined;
    if (parsedAmount !== undefined && (isNaN(parsedAmount) || parsedAmount <= 0)) {
      return res.status(400).json({ error: "金額は0より大きい数値を指定してください" });
    }

    const results = await processRefundOnStores(orgId, storeIds, orderId, {
      amount: parsedAmount,
      currency: currency || "JPY",
      reason,
    });
    res.json(results);
  } catch (error) {
    console.error("Failed to process refund:", error);
    res.status(500).json({ error: "返金処理に失敗しました" });
  }
});

router.get("/logs", requireAuth, async (req: Request, res: Response) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織が見つかりません" });

    const storeId = req.query.storeId as string | undefined;
    const action = req.query.action as "return" | "refund" | undefined;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;

    const logs = await getReturnRefundLogs(orgId, {
      storeId,
      action: action && ["return", "refund"].includes(action) ? action : undefined,
      limit: Math.min(limit, 200),
    });
    res.json(logs);
  } catch (error) {
    console.error("Failed to get return/refund logs:", error);
    res.status(500).json({ error: "ログの取得に失敗しました" });
  }
});

export default router;
