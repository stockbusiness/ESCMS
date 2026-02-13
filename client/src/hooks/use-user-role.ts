import { useQuery } from "@tanstack/react-query";
import { useAuth } from "./use-auth";

interface UserRoleData {
  role: "system_admin" | "org_admin" | "member";
  organizationId: string | null;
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
        if (res.status === 401) return { role: "member" as const, organizationId: null };
        throw new Error("Failed to get user role");
      }
      return res.json();
    },
  });

  return {
    role: data?.role || "member",
    organizationId: data?.organizationId || null,
    isSystemAdmin: data?.role === "system_admin",
    isOrgAdmin: data?.role === "org_admin" || data?.role === "system_admin",
    isMember: data?.role === "member",
    isLoading,
  };
}
