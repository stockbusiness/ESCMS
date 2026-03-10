import { type Request, type Response, type NextFunction } from "express";
import rateLimit from "express-rate-limit";
import { storage } from "./storage";
import { type PlanType, type PlanLimitsType, type StaffPagePermission, type StaffPageKey, type StaffPermissionLevel } from "@shared/schema";
import { getPlanLimits } from "./services/plan-config-service";

export const exportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "エクスポート回数が上限（1時間に10回）に達しました。しばらくお待ちください。" },
});

export async function getUserOrgId(req: Request): Promise<string | undefined> {
  const user = req.user as { id: string } | undefined;
  if (!user) return undefined;
  const memberships = await storage.getMembershipsByUser(user.id);
  return memberships[0]?.organizationId || undefined;
}

export async function getUserOrgRole(req: Request): Promise<{ orgId: string; role: string; allowedPages: string[] | null; pagePermissions: StaffPagePermission[] | null } | undefined> {
  const user = req.user as { id: string } | undefined;
  if (!user) return undefined;
  const memberships = await storage.getMembershipsByUser(user.id);
  if (memberships.length === 0) return undefined;
  const m = memberships[0] as any;
  return {
    orgId: m.organizationId,
    role: m.role,
    allowedPages: m.allowedPages || null,
    pagePermissions: m.pagePermissions || null,
  };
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

export function getStaffPermissionLevel(pagePermissions: StaffPagePermission[] | null, allowedPages: string[] | null, pageKey: StaffPageKey): StaffPermissionLevel | null {
  if (!allowedPages?.includes(pageKey)) return null;
  if (pagePermissions) {
    const perm = pagePermissions.find(p => p.page === pageKey);
    if (perm) return perm.level;
  }
  return "view";
}

export function requireStaffPermission(pageKey: StaffPageKey, minLevel: StaffPermissionLevel) {
  const levelOrder: Record<StaffPermissionLevel, number> = { view: 0, edit: 1, full: 2 };
  const minLevelNum = levelOrder[minLevel];

  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: "認証が必要です" });
    }
    const user = req.user as { id: string };
    const isAdmin = await storage.isSystemAdmin(user.id);
    if (isAdmin) return next();
    const info = await getUserOrgRole(req);
    if (!info) {
      return res.status(403).json({ error: "アクセス権限がありません" });
    }
    if (info.role === "org_admin") return next();
    if (info.role === "member") {
      if (minLevel === "view") return next();
      return res.status(403).json({ error: "この操作にはスタッフ以上の権限が必要です" });
    }
    if (info.role === "staff") {
      const level = getStaffPermissionLevel(info.pagePermissions, info.allowedPages, pageKey);
      if (!level) {
        return res.status(403).json({ error: "このページへのアクセス権限がありません" });
      }
      if (levelOrder[level] < minLevelNum) {
        const labels: Record<StaffPermissionLevel, string> = { view: "閲覧", edit: "編集", full: "フルアクセス" };
        return res.status(403).json({ error: `この操作には「${labels[minLevel]}」以上の権限が必要です` });
      }
      return next();
    }
    return res.status(403).json({ error: "アクセス権限がありません" });
  };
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
