import { Router } from "express";
import { storage } from "../storage";
import { getUserOrgId, requireOrgAdmin, requireAuth } from "../middleware";
import { z } from "zod";

const router = Router();
router.use(requireAuth);

router.get("/customers", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const { search, sortBy, sortOrder, status, page, limit } = req.query;
      const result = await storage.getCustomers({
        search: search as string,
        sortBy: sortBy as string,
        sortOrder: sortOrder as string,
        status: status as string,
        page: page ? Number(page) : undefined,
        limit: limit ? Math.min(Number(limit), 200) : undefined,
        organizationId: orgId,
      });
      res.json(result);
    } catch (error) {
      console.error("Failed to get customers:", error);
      res.status(500).json({ error: "顧客一覧の取得に失敗しました" });
    }
  });

router.get("/customers/stats", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const stats = await storage.getCustomerStats(orgId);
      res.json(stats);
    } catch (error) {
      console.error("Failed to get customer stats:", error);
      res.status(500).json({ error: "顧客統計の取得に失敗しました" });
    }
  });

router.get("/customers/trend", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const period = (req.query.period as string) === 'yearly' ? 'yearly' : 'monthly';
      const trend = await storage.getCustomerTrend(period, orgId);
      res.json(trend);
    } catch (error) {
      console.error("Failed to get customer trend:", error);
      res.status(500).json({ error: "顧客推移データの取得に失敗しました" });
    }
  });

router.get("/customers/duplicates/candidates", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const candidates = await storage.getDuplicateCandidates(orgId);
      res.json(candidates);
    } catch (error) {
      console.error("Failed to get duplicate candidates:", error);
      res.status(500).json({ error: "重複候補の取得に失敗しました" });
    }
  });

router.get("/customers/merged-history", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const history = await storage.getMergedCustomerHistory(orgId);
      res.json(history);
    } catch (error) {
      console.error("Failed to get merged customer history:", error);
      res.status(500).json({ error: "名寄せ履歴の取得に失敗しました" });
    }
  });

router.get("/customers/:id", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const customer = await storage.getCustomer(req.params.id);
      if (!customer) {
        return res.status(404).json({ error: "顧客が見つかりません" });
      }
      if (orgId && customer.organizationId !== orgId) {
        return res.status(404).json({ error: "顧客が見つかりません" });
      }
      res.json(customer);
    } catch (error) {
      console.error("Failed to get customer:", error);
      res.status(500).json({ error: "顧客情報の取得に失敗しました" });
    }
  });

router.patch("/customers/:id", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const existing = await storage.getCustomer(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: "顧客が見つかりません" });
      }
      if (orgId && existing.organizationId !== orgId) {
        return res.status(404).json({ error: "顧客が見つかりません" });
      }
      const { canonicalName, email, phone, address, postalCode, city, country, note } = req.body;
      const updated = await storage.updateCustomer(req.params.id, {
        ...(canonicalName !== undefined && { canonicalName }),
        ...(email !== undefined && { email }),
        ...(phone !== undefined && { phone }),
        ...(address !== undefined && { address }),
        ...(postalCode !== undefined && { postalCode }),
        ...(city !== undefined && { city }),
        ...(country !== undefined && { country }),
        ...(note !== undefined && { note }),
      });
      if (!updated) {
        return res.status(404).json({ error: "顧客が見つかりません" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Failed to update customer:", error);
      res.status(500).json({ error: "顧客情報の更新に失敗しました" });
    }
  });

router.post("/customers/merge", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      const mergeSchema = z.object({
        targetId: z.string().min(1),
        sourceId: z.string().min(1),
      });

      const parsed = mergeSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "入力データが不正です" });
      }

      const { targetId, sourceId } = parsed.data;
      if (targetId === sourceId) {
        return res.status(400).json({ error: "同じ顧客を統合することはできません" });
      }

      if (orgId) {
        const targetCustomer = await storage.getCustomer(targetId);
        const sourceCustomer = await storage.getCustomer(sourceId);
        if (!targetCustomer || targetCustomer.organizationId !== orgId ||
            !sourceCustomer || sourceCustomer.organizationId !== orgId) {
          return res.status(404).json({ error: "顧客が見つかりません" });
        }
      }

      const result = await storage.mergeCustomers(targetId, sourceId);
      if (!result) {
        return res.status(404).json({ error: "顧客が見つかりません" });
      }

      res.json({ success: true, customer: result });
    } catch (error) {
      console.error("Failed to merge customers:", error);
      res.status(500).json({ error: "顧客の統合に失敗しました" });
    }
  });

router.get("/customers/auto-merge/preview", requireOrgAdmin, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      if (!orgId) return res.status(403).json({ error: "組織情報が取得できません" });
      const candidates = await storage.getDuplicateCandidates(orgId);
      const totalGroups = candidates.length;
      const totalDuplicates = candidates.reduce((sum, g) => sum + g.duplicates.length, 0);
      const groups = candidates.map(g => ({
        targetName: g.customer.canonicalName,
        targetEmail: g.customer.email,
        targetPhone: g.customer.phone,
        targetId: g.customer.id,
        duplicateCount: g.duplicates.length,
        duplicates: g.duplicates.map(d => ({
          id: d.id,
          name: d.canonicalName,
          email: d.email,
          phone: d.phone,
          totalOrders: d.totalOrders,
        })),
      }));
      res.json({ totalGroups, totalDuplicates, groups });
    } catch (error) {
      console.error("Failed to preview auto-merge:", error);
      res.status(500).json({ error: "自動マージのプレビューに失敗しました" });
    }
  });

router.post("/customers/auto-merge", requireOrgAdmin, async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      if (!orgId) return res.status(403).json({ error: "組織情報が取得できません" });
      const candidates = await storage.getDuplicateCandidates(orgId);
      if (candidates.length === 0) {
        return res.json({ success: true, mergedGroups: 0, mergedCustomers: 0, errors: 0 });
      }

      let mergedGroups = 0;
      let mergedCustomers = 0;
      let errors = 0;

      for (const group of candidates) {
        for (const dup of group.duplicates) {
          try {
            if (orgId) {
              const targetCustomer = await storage.getCustomer(group.customer.id);
              const sourceCustomer = await storage.getCustomer(dup.id);
              if (!targetCustomer || targetCustomer.organizationId !== orgId ||
                  !sourceCustomer || sourceCustomer.organizationId !== orgId) {
                errors++;
                continue;
              }
            }
            await storage.mergeCustomers(group.customer.id, dup.id);
            mergedCustomers++;
          } catch (err) {
            console.error(`Failed to merge customer ${dup.id} into ${group.customer.id}:`, err);
            errors++;
          }
        }
        mergedGroups++;
      }

      res.json({ success: true, mergedGroups, mergedCustomers, errors });
    } catch (error) {
      console.error("Failed to auto-merge customers:", error);
      res.status(500).json({ error: "顧客の自動マージに失敗しました" });
    }
  });

router.post("/customers/backfill", async (req, res) => {
    try {
      const orgId = await getUserOrgId(req);
      if (!orgId) {
        return res.status(400).json({ error: "組織情報が取得できません" });
      }

      await storage.fixCustomerOrganization(orgId);

      const allOrdersResult = await storage.getOrders({ limit: 10000, organizationId: orgId });
      const allOrders = allOrdersResult.data;
      let linked = 0;
      let skipped = 0;

      for (const order of allOrders) {
        if (order.customerId) {
          skipped++;
          continue;
        }
        try {
          const customer = await storage.findOrCreateCustomer(
            order.customerName,
            order.customerEmail,
            order.customerPhone,
            order.shippingAddress,
            order.shippingPostalCode,
            order.shippingCity,
            order.shippingCountry,
            orgId,
          );
          await storage.updateOrder(order.id, { customerId: customer.id });
          await storage.recalcCustomerStats(customer.id);
          linked++;
        } catch (err) {
          console.error(`Failed to backfill customer for order ${order.id}:`, err);
        }
      }

      res.json({ success: true, linked, skipped, total: allOrdersResult.total });
    } catch (error) {
      console.error("Failed to backfill customers:", error);
      res.status(500).json({ error: "顧客データの一括紐付けに失敗しました" });
    }
  });

export default router;
