import { Router, Request, Response } from "express";
import { requireAuth, getUserOrgId } from "../middleware";
import {
  fetchReviewsFromStores,
  replyToReviewOnStore,
  getReviewReplyLogs,
} from "../services/review-service";

const router = Router();

router.post("/fetch", requireAuth, async (req: Request, res: Response) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織が見つかりません" });

    const { storeIds, productId, limit } = req.body;
    if (!Array.isArray(storeIds) || storeIds.length === 0) {
      return res.status(400).json({ error: "storeIds（配列）が必要です" });
    }

    const results = await fetchReviewsFromStores(orgId, storeIds, {
      productId,
      limit: limit ? Math.min(parseInt(limit, 10), 100) : 20,
    });

    res.json(results);
  } catch (error) {
    console.error("Failed to fetch reviews:", error);
    res.status(500).json({ error: "レビューの取得に失敗しました" });
  }
});

router.post("/reply", requireAuth, async (req: Request, res: Response) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織が見つかりません" });

    const { storeId, reviewId, body, reviewerName, rating, reviewBody } = req.body;
    if (!storeId || !reviewId || !body) {
      return res.status(400).json({ error: "storeId、reviewId、bodyが必要です" });
    }

    const result = await replyToReviewOnStore(
      orgId,
      storeId,
      reviewId,
      body,
      reviewerName,
      rating ? parseInt(rating, 10) : undefined,
      reviewBody,
    );

    res.json(result);
  } catch (error) {
    console.error("Failed to reply to review:", error);
    res.status(500).json({ error: "レビュー返信に失敗しました" });
  }
});

router.get("/logs", requireAuth, async (req: Request, res: Response) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織が見つかりません" });

    const storeId = req.query.storeId as string | undefined;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;

    const logs = await getReviewReplyLogs(orgId, { storeId, limit: Math.min(limit, 200) });
    res.json(logs);
  } catch (error) {
    console.error("Failed to get review logs:", error);
    res.status(500).json({ error: "レビューログの取得に失敗しました" });
  }
});

export default router;
