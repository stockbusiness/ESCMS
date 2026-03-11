import { Router, type Express } from "express";
import { z } from "zod";
import { storage } from "../storage";
import { isAuthenticated } from "../auth";
import { requireAuth, requireSystemAdmin } from "../middleware";

const supportRouter = Router();
const adminSupportRouter = Router();

supportRouter.get("/credits", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });
    let credits = await storage.getTicketCredits(orgId);
    if (!credits) credits = await storage.initializeTicketCredits(orgId);
    res.json(credits);
  } catch (error) {
    res.status(500).json({ error: "クレジット情報の取得に失敗しました" });
  }
});

supportRouter.get("/tickets", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });
    const { status, category } = req.query;
    const tickets = await storage.getSupportTickets(orgId, {
      status: status as string | undefined,
      category: category as string | undefined,
    });
    res.json(tickets);
  } catch (error) {
    res.status(500).json({ error: "チケット一覧の取得に失敗しました" });
  }
});

supportRouter.get("/tickets/:id", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const ticket = await storage.getSupportTicket(req.params.id);
    if (!ticket) return res.status(404).json({ error: "チケットが見つかりません" });

    const isAdmin = await storage.isSystemAdmin(user.id);
    if (!isAdmin) {
      const memberships = await storage.getMembershipsByUser(user.id);
      const userOrgId = memberships[0]?.organizationId;
      if (userOrgId !== ticket.organizationId) {
        return res.status(403).json({ error: "このチケットへのアクセス権限がありません" });
      }
    }

    res.json(ticket);
  } catch (error) {
    res.status(500).json({ error: "チケット詳細の取得に失敗しました" });
  }
});

supportRouter.post("/tickets", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    const orgId = memberships[0]?.organizationId;
    if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

    const credit = await storage.useTicketCredit(orgId);
    if (!credit) {
      return res.status(402).json({ error: "チケットクレジットが不足しています。追加のクレジットを購入してください。" });
    }

    const ticket = await storage.createSupportTicket({
      ...req.body,
      organizationId: orgId,
      userId: user.id,
    });
    res.status(201).json(ticket);

    void (async () => {
      try {
        const { forwardTicketCreatedToHubsrev } = await import("../services/hubsrev-service");
        const [ticketUser, org] = await Promise.all([
          storage.getUser(user.id),
          storage.getOrganization(orgId),
        ]);
        if (ticketUser) {
          forwardTicketCreatedToHubsrev(ticket, ticketUser, org?.name);
        }
      } catch (e: any) {
        console.error("[hubsrev] Ticket forwarding prep failed:", e.message);
      }
    })();
  } catch (error) {
    console.error("Failed to create ticket:", error);
    res.status(500).json({ error: "チケットの作成に失敗しました" });
  }
});

supportRouter.post("/tickets/:id/replies", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const ticket = await storage.getSupportTicket(req.params.id);
    if (!ticket) return res.status(404).json({ error: "チケットが見つかりません" });

    const memberships = await storage.getMembershipsByUser(user.id);
    const userOrgId = memberships[0]?.organizationId;
    const isAdmin = await storage.isSystemAdmin(user.id);
    if (!isAdmin && userOrgId !== ticket.organizationId) {
      return res.status(403).json({ error: "このチケットへのアクセス権限がありません" });
    }

    const reply = await storage.createTicketReply({
      ticketId: req.params.id,
      userId: user.id,
      message: req.body.message,
      isStaffReply: isAdmin,
    });
    res.status(201).json(reply);

    void (async () => {
      try {
        const { forwardTicketReplyToHubsrev } = await import("../services/hubsrev-service");
        const replyUser = await storage.getUser(user.id);
        if (replyUser) {
          forwardTicketReplyToHubsrev(
            { message: req.body.message, isStaffReply: isAdmin },
            { id: ticket.id, title: ticket.title },
            replyUser,
          );
        }
      } catch (e: any) {
        console.error("[hubsrev] Reply forwarding prep failed:", e.message);
      }
    })();
  } catch (error) {
    res.status(500).json({ error: "返信の送信に失敗しました" });
  }
});

supportRouter.patch("/tickets/:id/status", isAuthenticated, async (req, res) => {
  try {
    const { status } = req.body;
    const updated = await storage.updateSupportTicketStatus(req.params.id, status);
    if (!updated) return res.status(404).json({ error: "チケットが見つかりません" });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: "ステータスの更新に失敗しました" });
  }
});

supportRouter.get("/menus", isAuthenticated, async (req, res) => {
  try {
    const menus = await storage.getSupportMenus(true);
    res.json(menus);
  } catch (error) {
    res.status(500).json({ error: "サポートメニューの取得に失敗しました" });
  }
});

supportRouter.post("/purchase", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    if (!memberships || memberships.length === 0) return res.status(400).json({ error: "組織に所属していません" });
    const membership = memberships[0];

    const { menuId } = req.body;
    if (!menuId) return res.status(400).json({ error: "メニューIDが必要です" });

    const menu = await storage.getSupportMenu(menuId);
    if (!menu || !menu.isActive) return res.status(404).json({ error: "メニューが見つからないか、無効です" });

    const { createSupportCheckoutSession } = await import("../services/stripe-service");
    const result = await createSupportCheckoutSession(
      membership.organizationId,
      user.id,
      menu,
      `${req.protocol}://${req.get("host")}/support?purchase=success`,
      `${req.protocol}://${req.get("host")}/support?purchase=cancelled`,
    );

    if (!result) {
      return res.status(400).json({ error: "Stripe決済が設定されていません。管理者にお問い合わせください。" });
    }

    res.json(result);
  } catch (error) {
    console.error("Support purchase error:", error);
    res.status(500).json({ error: "購入処理に失敗しました" });
  }
});

supportRouter.get("/purchases", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const memberships = await storage.getMembershipsByUser(user.id);
    if (!memberships || memberships.length === 0) return res.json([]);
    const membership = memberships[0];
    const purchases = await storage.getSupportPurchases(membership.organizationId);
    res.json(purchases);
  } catch (error) {
    res.status(500).json({ error: "購入履歴の取得に失敗しました" });
  }
});

adminSupportRouter.get("/tickets", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const isAdmin = await storage.isSystemAdmin(user.id);
    if (!isAdmin) return res.status(403).json({ error: "管理者権限が必要です" });
    const { status, category, priority } = req.query;
    const tickets = await storage.getAllSupportTickets({
      status: status as string | undefined,
      category: category as string | undefined,
      priority: priority as string | undefined,
    });
    res.json(tickets);
  } catch (error) {
    res.status(500).json({ error: "チケット一覧の取得に失敗しました" });
  }
});

adminSupportRouter.patch("/tickets/:id/assign", isAuthenticated, async (req, res) => {
  try {
    const user = req.user as any;
    const isAdmin = await storage.isSystemAdmin(user.id);
    if (!isAdmin) return res.status(403).json({ error: "管理者権限が必要です" });
    const updated = await storage.assignSupportTicket(req.params.id, req.body.assignedTo);
    if (!updated) return res.status(404).json({ error: "チケットが見つかりません" });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: "担当者の割り当てに失敗しました" });
  }
});

adminSupportRouter.get("/support-menus", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const menus = await storage.getSupportMenus(false);
    res.json(menus);
  } catch (error) {
    res.status(500).json({ error: "サポートメニューの取得に失敗しました" });
  }
});

adminSupportRouter.post("/support-menus", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const schema = z.object({
      name: z.string().min(1, "名前は必須です"),
      description: z.string().min(1, "説明は必須です"),
      creditAmount: z.coerce.number().int().min(1, "クレジット数は1以上"),
      price: z.coerce.number().int().min(1, "価格は1以上"),
      currency: z.string().default("jpy"),
      isActive: z.boolean().default(true),
      sortOrder: z.coerce.number().int().default(0),
    });
    const parsed = schema.parse(req.body);
    const menu = await storage.createSupportMenu(parsed);
    res.json(menu);
  } catch (error: any) {
    if (error.name === "ZodError") {
      return res.status(400).json({ error: error.errors?.[0]?.message || "入力値が不正です" });
    }
    res.status(500).json({ error: "サポートメニューの作成に失敗しました" });
  }
});

adminSupportRouter.put("/support-menus/:id", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const schema = z.object({
      name: z.string().min(1).optional(),
      description: z.string().min(1).optional(),
      creditAmount: z.coerce.number().int().min(1).optional(),
      price: z.coerce.number().int().min(1).optional(),
      currency: z.string().optional(),
      isActive: z.boolean().optional(),
      sortOrder: z.coerce.number().int().optional(),
    });
    const parsed = schema.parse(req.body);
    const updated = await storage.updateSupportMenu(req.params.id, parsed);
    if (!updated) return res.status(404).json({ error: "メニューが見つかりません" });
    res.json(updated);
  } catch (error: any) {
    if (error.name === "ZodError") {
      return res.status(400).json({ error: error.errors?.[0]?.message || "入力値が不正です" });
    }
    res.status(500).json({ error: "サポートメニューの更新に失敗しました" });
  }
});

adminSupportRouter.delete("/support-menus/:id", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const deleted = await storage.deleteSupportMenu(req.params.id);
    if (!deleted) return res.status(404).json({ error: "メニューが見つかりません" });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "サポートメニューの削除に失敗しました" });
  }
});

export { supportRouter, adminSupportRouter };
