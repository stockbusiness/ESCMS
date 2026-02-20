import { type Request, type Response, type NextFunction } from "express";
import { storage } from "./storage";
import { type PlanType, type PlanLimitsType } from "@shared/schema";
import { getPlanLimits } from "./services/plan-config-service";

export async function getUserOrgId(req: Request): Promise<string | undefined> {
  const user = req.user as { id: string } | undefined;
  if (!user) return undefined;
  const memberships = await storage.getMembershipsByUser(user.id);
  return memberships[0]?.organizationId || undefined;
}

export async function getUserOrgRole(req: Request): Promise<{ orgId: string; role: string; allowedPages: string[] | null } | undefined> {
  const user = req.user as { id: string } | undefined;
  if (!user) return undefined;
  const memberships = await storage.getMembershipsByUser(user.id);
  if (memberships.length === 0) return undefined;
  return { orgId: memberships[0].organizationId, role: memberships[0].role, allowedPages: (memberships[0] as any).allowedPages || null };
}

export async function getUserOrgPlan(req: Request): Promise<{ planType: PlanType; limits: PlanLimitsType } | null> {
  const orgId = await getUserOrgId(req);
  if (!orgId) return null;
  const org = await storage.getOrganization(orgId);
  if (!org) return null;
  const pt = (org.planType || "free") as PlanType;
  const limits = await getPlanLimits(pt);
  return { planType: pt, limits };
}

export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ error: "認証が必要です" });
  }
  next();
};

export const requireOrgAdmin = async (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ error: "認証が必要です" });
  }
  const user = req.user as { id: string };
  const isSystemAdmin = await storage.isSystemAdmin(user.id);
  if (isSystemAdmin) return next();
  const info = await getUserOrgRole(req);
  if (!info || info.role === "member" || info.role === "staff") {
    return res.status(403).json({ error: "組織管理者権限が必要です" });
  }
  next();
};

export const requireSystemAdmin = async (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ error: "認証が必要です" });
  }
  const user = req.user as { id: string };
  const isAdmin = await storage.isSystemAdmin(user.id);
  if (!isAdmin) {
    return res.status(403).json({ error: "システム管理者権限が必要です" });
  }
  next();
};
