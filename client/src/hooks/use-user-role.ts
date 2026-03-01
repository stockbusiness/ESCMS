import { useQuery } from "@tanstack/react-query";
import { useAuth } from "./use-auth";
import type { StaffPageKey, StaffPagePermission, StaffPermissionLevel } from "@shared/schema";

interface UserRoleData {
  role: "system_admin" | "org_admin" | "staff" | "member";
  organizationId: string | null;
  allowedPages: StaffPageKey[] | null;
  pagePermissions: StaffPagePermission[] | null;
}

export function useUserRole() {
  const { user } = useAuth();

  const { data, isLoading } = useQuery<UserRoleData>({
    queryKey: ["/api/user/role"],
    enabled: !!user,
    staleTime: 30 * 1000,
    retry: 1,
    queryFn: async () => {
      const res = await fetch("/api/user/role", { credentials: "include" });
      if (!res.ok) {
        if (res.status === 401) return { role: "member" as const, organizationId: null, allowedPages: null, pagePermissions: null };
        throw new Error("Failed to get user role");
      }
      return res.json();
    },
  });

  const role = data?.role || "member";
  const allowedPages = data?.allowedPages || null;
  const pagePermissions = data?.pagePermissions || null;

  const getPermissionLevel = (pageKey: StaffPageKey): StaffPermissionLevel | null => {
    if (role !== "staff") return "full";
    if (!allowedPages?.includes(pageKey)) return null;
    if (pagePermissions) {
      const perm = pagePermissions.find(p => p.page === pageKey);
      if (perm) return perm.level;
    }
    return "view";
  };

  return {
    role,
    organizationId: data?.organizationId || null,
    isSystemAdmin: role === "system_admin",
    isOrgAdmin: role === "org_admin" || role === "system_admin",
    isStaff: role === "staff",
    isMember: role === "member",
    allowedPages,
    pagePermissions,
    hasPageAccess: (pageKey: StaffPageKey) => {
      if (role !== "staff") return true;
      return allowedPages?.includes(pageKey) || false;
    },
    getPermissionLevel,
    canEdit: (pageKey: StaffPageKey) => {
      const level = getPermissionLevel(pageKey);
      return level === "edit" || level === "full";
    },
    canDelete: (pageKey: StaffPageKey) => {
      const level = getPermissionLevel(pageKey);
      return level === "full";
    },
    isLoading,
  };
}
