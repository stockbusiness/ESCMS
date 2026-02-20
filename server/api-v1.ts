import { Router, type Request, type Response, type NextFunction } from "express";
import crypto from "crypto";
import { storage } from "./storage";
import type { ApiKey } from "@shared/schema";
import { getPlanLimits } from "./services/plan-config-service";

declare global {
  namespace Express {
    interface Request {
      apiKey?: ApiKey;
      apiOrganizationId?: string;
    }
  }
}

export function hashApiKey(key: string): string {
  return crypto.createHash("sha256").update(key).digest("hex");
}

export function generateApiKey(): { key: string; prefix: string; hash: string } {
  const prefix = "esc_" + crypto.randomBytes(2).toString("hex");
  const secret = crypto.randomBytes(24).toString("hex");
  const key = `${prefix}_${secret}`;
  const hash = hashApiKey(key);
  return { key, prefix: prefix, hash };
}

async function apiKeyAuth(req: Request, res: Response, next: NextFunction) {
  const apiKeyValue = (req.headers["x-api-key"] as string) || (req.query.api_key as string);

  if (!apiKeyValue) {
    return res.status(401).json({
      error: "unauthorized",
      message: "API key is required. Provide via X-API-Key header or api_key query parameter.",
    });
  }

  const keyHash = hashApiKey(apiKeyValue);
  const apiKey = await storage.getApiKeyByHash(keyHash);

  if (!apiKey) {
    return res.status(401).json({
      error: "unauthorized",
      message: "Invalid or expired API key.",
    });
  }

  const rateCheck = await storage.checkRateLimit(
    apiKey.id,
    apiKey.rateLimitPerMinute,
    apiKey.rateLimitPerDay
  );

  if (!rateCheck.allowed) {
    res.set("X-RateLimit-Limit-Minute", String(apiKey.rateLimitPerMinute));
    res.set("X-RateLimit-Remaining-Minute", String(Math.max(0, apiKey.rateLimitPerMinute - rateCheck.minuteCount)));
    res.set("X-RateLimit-Limit-Day", String(apiKey.rateLimitPerDay));
    res.set("X-RateLimit-Remaining-Day", String(Math.max(0, apiKey.rateLimitPerDay - rateCheck.dayCount)));
    return res.status(429).json({
      error: "rate_limit_exceeded",
      message: "Rate limit exceeded. Please try again later.",
      limits: {
        perMinute: { limit: apiKey.rateLimitPerMinute, used: rateCheck.minuteCount },
        perDay: { limit: apiKey.rateLimitPerDay, used: rateCheck.dayCount },
      },
    });
  }

  const org = await storage.getOrganization(apiKey.organizationId);
  if (org) {
    const orgPlanType = (org.planType as "free" | "standard" | "pro") || "free";
    const limits = await getPlanLimits(orgPlanType);
    if (!limits.apiAccess) {
      return res.status(403).json({
        error: "plan_restricted",
        message: "API access requires a Pro plan. Please upgrade your plan to use the public API.",
        requiredPlan: "pro",
      });
    }
  }

  req.apiKey = apiKey;
  req.apiOrganizationId = apiKey.organizationId;

  res.set("X-RateLimit-Limit-Minute", String(apiKey.rateLimitPerMinute));
  res.set("X-RateLimit-Remaining-Minute", String(Math.max(0, apiKey.rateLimitPerMinute - rateCheck.minuteCount - 1)));
  res.set("X-RateLimit-Limit-Day", String(apiKey.rateLimitPerDay));
  res.set("X-RateLimit-Remaining-Day", String(Math.max(0, apiKey.rateLimitPerDay - rateCheck.dayCount - 1)));

  next();
}

function requirePermission(permission: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const permissions = (req.apiKey?.permissions as string[]) || [];
    if (!permissions.includes(permission)) {
      return res.status(403).json({
        error: "forbidden",
        message: `Missing required permission: ${permission}`,
      });
    }
    next();
  };
}

function trackUsage(req: Request, res: Response, startTime: number) {
  const responseTimeMs = Date.now() - startTime;
  if (req.apiKey) {
    storage.recordApiKeyUsage(
      req.apiKey.id,
      req.path,
      req.method,
      res.statusCode,
      responseTimeMs
    ).catch(() => {});
  }
}

export function createApiV1Router(): Router {
  const router = Router();

  router.use(apiKeyAuth);

  router.get("/orders", requirePermission("read:orders"), async (req, res) => {
    const startTime = Date.now();
    try {
      const orgId = req.apiOrganizationId!;
      const { status, platform, dateFrom, dateTo, page, limit: limitParam } = req.query;
      const limit = Math.min(Number(limitParam) || 50, 100);
      const offset = ((Number(page) || 1) - 1) * limit;

      const allOrdersResult = await storage.getOrders();
      const stores = await storage.getStores();
      const orgStoreIds = stores
        .filter((s) => s.organizationId === orgId)
        .map((s) => s.id);

      let filtered = allOrdersResult.data.filter((o) => orgStoreIds.includes(o.storeId || ""));

      if (status) filtered = filtered.filter((o) => o.status === status);
      if (platform) {
        const platformStoreIds = stores
          .filter((s) => s.organizationId === orgId && s.platform === platform)
          .map((s) => s.id);
        filtered = filtered.filter((o) => platformStoreIds.includes(o.storeId || ""));
      }
      if (dateFrom) filtered = filtered.filter((o) => o.orderDate && new Date(o.orderDate) >= new Date(dateFrom as string));
      if (dateTo) filtered = filtered.filter((o) => o.orderDate && new Date(o.orderDate) <= new Date(dateTo as string));

      const total = filtered.length;
      const data = filtered.slice(offset, offset + limit).map((o) => ({
        id: o.id,
        externalOrderId: o.externalOrderId,
        platform: stores.find((s) => s.id === o.storeId)?.platform,
        storeName: stores.find((s) => s.id === o.storeId)?.name,
        status: o.status,
        customerName: o.customerName,
        customerEmail: o.customerEmail,
        totalAmount: o.totalAmount,
        currency: o.currency,
        orderDate: o.orderDate,
        shippingCountry: o.shippingCountry,
        profit: o.profit,
        platformFee: o.platformFee,
        shippingCost: o.shippingCost,
      }));

      res.json({
        data,
        pagination: { page: (offset / limit) + 1, limit, total, totalPages: Math.ceil(total / limit) },
      });
    } catch (error) {
      res.status(500).json({ error: "internal_error", message: "Failed to fetch orders" });
    } finally {
      trackUsage(req, res, startTime);
    }
  });

  router.get("/orders/:id", requirePermission("read:orders"), async (req, res) => {
    const startTime = Date.now();
    try {
      const orgId = req.apiOrganizationId!;
      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ error: "not_found", message: "Order not found" });
      }

      const stores = await storage.getStores();
      const orgStoreIds = stores.filter((s) => s.organizationId === orgId).map((s) => s.id);
      if (!orgStoreIds.includes(order.storeId || "")) {
        return res.status(404).json({ error: "not_found", message: "Order not found" });
      }

      const store = stores.find((s) => s.id === order.storeId);
      res.json({
        ...order,
        platform: store?.platform,
        storeName: store?.name,
      });
    } catch (error) {
      res.status(500).json({ error: "internal_error", message: "Failed to fetch order" });
    } finally {
      trackUsage(req, res, startTime);
    }
  });

  router.get("/customers", requirePermission("read:customers"), async (req, res) => {
    const startTime = Date.now();
    try {
      const orgId = req.apiOrganizationId!;
      const { page, limit: limitParam, search } = req.query;
      const limit = Math.min(Number(limitParam) || 50, 100);
      const offset = ((Number(page) || 1) - 1) * limit;

      const allCustomers = await storage.getCustomerLtvRanking(orgId, 1000) as any[];
      let filtered = allCustomers;
      if (search) {
        const term = (search as string).toLowerCase();
        filtered = filtered.filter(
          (c: any) =>
            c.canonicalName?.toLowerCase().includes(term) ||
            c.email?.toLowerCase().includes(term)
        );
      }

      const total = filtered.length;
      const data = filtered.slice(offset, offset + limit).map((c: any) => ({
        id: c.id,
        canonicalName: c.canonicalName,
        email: c.email,
        phone: c.phone,
        totalOrders: c.totalOrders,
        totalSpent: c.totalSpent,
        ltv: c.ltv,
        totalProfit: c.totalProfit,
        avgOrderValue: c.avgOrderValue,
        lifetimeDays: c.lifetimeDays,
        firstOrderDate: c.firstOrderDate,
        lastOrderDate: c.lastOrderDate,
        createdAt: c.createdAt,
      }));

      res.json({
        data,
        pagination: { page: (offset / limit) + 1, limit, total, totalPages: Math.ceil(total / limit) },
      });
    } catch (error) {
      res.status(500).json({ error: "internal_error", message: "Failed to fetch customers" });
    } finally {
      trackUsage(req, res, startTime);
    }
  });

  router.get("/products", requirePermission("read:products"), async (req, res) => {
    const startTime = Date.now();
    try {
      const orgId = req.apiOrganizationId!;
      const { page, limit: limitParam } = req.query;
      const limit = Math.min(Number(limitParam) || 50, 100);
      const offset = ((Number(page) || 1) - 1) * limit;

      const allProducts = await storage.getProducts({ organizationId: orgId });
      const total = allProducts.length;
      const data = allProducts.slice(offset, offset + limit);

      res.json({
        data,
        pagination: { page: (offset / limit) + 1, limit, total, totalPages: Math.ceil(total / limit) },
      });
    } catch (error) {
      res.status(500).json({ error: "internal_error", message: "Failed to fetch products" });
    } finally {
      trackUsage(req, res, startTime);
    }
  });

  router.get("/analytics/profit", requirePermission("read:analytics"), async (req, res) => {
    const startTime = Date.now();
    try {
      const orgId = req.apiOrganizationId!;
      const { dateFrom, dateTo } = req.query;
      const analysis = await storage.getProfitAnalysis(
        orgId,
        dateFrom as string | undefined,
        dateTo as string | undefined
      );
      res.json(analysis);
    } catch (error) {
      res.status(500).json({ error: "internal_error", message: "Failed to fetch profit analysis" });
    } finally {
      trackUsage(req, res, startTime);
    }
  });

  router.get("/analytics/daily-summaries", requirePermission("read:analytics"), async (req, res) => {
    const startTime = Date.now();
    try {
      const orgId = req.apiOrganizationId!;
      const { dateFrom, dateTo } = req.query;
      const summaries = await storage.getDailySummaries(
        orgId,
        dateFrom as string | undefined,
        dateTo as string | undefined
      );
      res.json({ data: summaries });
    } catch (error) {
      res.status(500).json({ error: "internal_error", message: "Failed to fetch daily summaries" });
    } finally {
      trackUsage(req, res, startTime);
    }
  });

  router.get("/analytics/customer-ltv", requirePermission("read:analytics"), async (req, res) => {
    const startTime = Date.now();
    try {
      const orgId = req.apiOrganizationId!;
      const limit = Math.min(Number(req.query.limit) || 20, 100);
      const ranking = await storage.getCustomerLtvRanking(orgId, limit);
      res.json({ data: ranking });
    } catch (error) {
      res.status(500).json({ error: "internal_error", message: "Failed to fetch customer LTV" });
    } finally {
      trackUsage(req, res, startTime);
    }
  });

  router.get("/analytics/product-ranking", requirePermission("read:analytics"), async (req, res) => {
    const startTime = Date.now();
    try {
      const orgId = req.apiOrganizationId!;
      const { dateFrom, dateTo } = req.query;
      const limit = Math.min(Number(req.query.limit) || 10, 50);
      const ranking = await storage.getProductProfitRanking(
        orgId,
        dateFrom as string | undefined,
        dateTo as string | undefined,
        limit
      );
      res.json({ data: ranking });
    } catch (error) {
      res.status(500).json({ error: "internal_error", message: "Failed to fetch product ranking" });
    } finally {
      trackUsage(req, res, startTime);
    }
  });

  // ===== New OS Endpoints =====

  router.get("/alerts", requirePermission("read:analytics"), async (req, res) => {
    const startTime = Date.now();
    try {
      const orgId = req.apiOrganizationId!;
      const filters: any = {};
      if (req.query.severity) filters.severity = req.query.severity as string;
      if (req.query.status) filters.status = req.query.status as string;
      if (req.query.type) filters.type = req.query.type as string;
      const alertList = await storage.getAlerts(orgId, filters);
      res.json({ data: alertList });
    } catch (error) {
      res.status(500).json({ error: "internal_error", message: "Failed to fetch alerts" });
    } finally {
      trackUsage(req, res, startTime);
    }
  });

  router.get("/alerts/stats", requirePermission("read:analytics"), async (req, res) => {
    const startTime = Date.now();
    try {
      const orgId = req.apiOrganizationId!;
      const stats = await storage.getAlertStats(orgId);
      res.json({ data: stats });
    } catch (error) {
      res.status(500).json({ error: "internal_error", message: "Failed to fetch alert stats" });
    } finally {
      trackUsage(req, res, startTime);
    }
  });

  router.get("/inventory/snapshots", requirePermission("read:products"), async (req, res) => {
    const startTime = Date.now();
    try {
      const orgId = req.apiOrganizationId!;
      const snapshots = await storage.getInventorySnapshots(
        orgId,
        req.query.productId as string | undefined,
        req.query.dateFrom as string | undefined,
        req.query.dateTo as string | undefined,
      );
      res.json({ data: snapshots });
    } catch (error) {
      res.status(500).json({ error: "internal_error", message: "Failed to fetch inventory snapshots" });
    } finally {
      trackUsage(req, res, startTime);
    }
  });

  router.get("/inventory/stockouts", requirePermission("read:products"), async (req, res) => {
    const startTime = Date.now();
    try {
      const orgId = req.apiOrganizationId!;
      const stockouts = await storage.getInventoryStockouts(orgId, req.query.productId as string | undefined);
      res.json({ data: stockouts });
    } catch (error) {
      res.status(500).json({ error: "internal_error", message: "Failed to fetch stockouts" });
    } finally {
      trackUsage(req, res, startTime);
    }
  });

  router.get("/dependency-analysis", requirePermission("read:analytics"), async (req, res) => {
    const startTime = Date.now();
    try {
      const orgId = req.apiOrganizationId!;
      const latest = await storage.getLatestDependencyMetrics(orgId);
      res.json({ data: latest || null });
    } catch (error) {
      res.status(500).json({ error: "internal_error", message: "Failed to fetch dependency analysis" });
    } finally {
      trackUsage(req, res, startTime);
    }
  });

  return router;
}
