import { Router, Request, Response } from "express";
import { requireAuth, getUserOrgId } from "../middleware";
import { storage } from "../storage";
import {
  sendMessageToStores,
  getMessageLogs,
} from "../services/message-service";

const router = Router();

router.post("/send", requireAuth, async (req: Request, res: Response) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織が見つかりません" });

    const { orderId, subject, body, buyerEmail, storeIds } = req.body;
    if (!subject || !body || !Array.isArray(storeIds) || storeIds.length === 0) {
      return res.status(400).json({ error: "subject、body、storeIds（配列）が必要です" });
    }

    if (!orderId) {
      return res.status(400).json({ error: "注文IDが必要です" });
    }

    const result = await sendMessageToStores(
      orgId,
      orderId,
      subject,
      body,
      buyerEmail,
      storeIds,
    );

    res.json(result);
  } catch (error) {
    console.error("Failed to send message:", error);
    res.status(500).json({ error: "メッセージ送信に失敗しました" });
  }
});

router.get("/logs", requireAuth, async (req: Request, res: Response) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(403).json({ error: "組織が見つかりません" });

    const storeId = req.query.storeId as string | undefined;
    const orderId = req.query.orderId as string | undefined;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 50;

    const logs = await getMessageLogs(orgId, { storeId, orderId, limit: Math.min(limit, 200) });
    res.json(logs);
  } catch (error) {
    console.error("Failed to get message logs:", error);
    res.status(500).json({ error: "メッセージログの取得に失敗しました" });
  }
});

export default router;
