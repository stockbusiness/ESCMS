import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "./use-auth";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { PlanType } from "@shared/schema";
import { planLimits, planDisplayInfo } from "@shared/schema";

interface PlanData {
  planType: PlanType;
  limits: typeof planLimits["free"];
  usage: {
    currentSkuCount: number;
    currentMallCount: number;
    csvExportCount: number;
    csvExportResetAt: string;
  };
  displayInfo: typeof planDisplayInfo["free"];
}

interface LimitCheckResult {
  allowed: boolean;
  current: number;
  limit: number;
  planType: PlanType;
}

export function usePlan() {
  const { user } = useAuth();

  const { data, isLoading } = useQuery<PlanData>({
    queryKey: ["/api/plan"],
    enabled: !!user,
    staleTime: 60 * 1000,
  });

  const checkLimitMutation = useMutation({
    mutationFn: async (limitType: "sku" | "mall" | "csv" | "history" | "feature") => {
      const res = await apiRequest("POST", "/api/plan/check-limit", { limitType });
      return res.json() as Promise<LimitCheckResult>;
    },
  });

  const recordUpsellMutation = useMutation({
    mutationFn: async (data: { triggerType: string; triggerDetail?: string }) => {
      const res = await apiRequest("POST", "/api/plan/record-upsell", data);
      return res.json();
    },
  });

  const upgradePlanMutation = useMutation({
    mutationFn: async (planType: PlanType) => {
      const res = await apiRequest("PATCH", "/api/plan/upgrade", { planType });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/plan"] });
    },
  });

  const csvExportCheckMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/plan/csv-export-check");
      return res.json() as Promise<LimitCheckResult>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/plan"] });
    },
  });

  const planType = data?.planType || "free";
  const limits = data?.limits || planLimits.free;
  const usage = data?.usage;
  const displayInfo = data?.displayInfo || planDisplayInfo.free;

  return {
    planType,
    limits,
    usage,
    displayInfo,
    isLoading,
    isFree: planType === "free",
    isStandard: planType === "standard",
    isPro: planType === "pro",
    isPaid: planType !== "free",
    checkLimit: checkLimitMutation.mutateAsync,
    recordUpsell: recordUpsellMutation.mutateAsync,
    upgradePlan: upgradePlanMutation.mutateAsync,
    csvExportCheck: csvExportCheckMutation.mutateAsync,
    isUpgrading: upgradePlanMutation.isPending,
    isFeatureAvailable: (feature: "simplifiedProfitAnalysis" | "simplifiedLtv" | "simplifiedRoas" | "simplifiedDependency" | "detailedProfitAnalysis" | "skuProfitRanking" | "dailyProfitTrend" | "adCostAllocation" | "inventoryLossAllocation" | "autoFeeCalculation" | "segmentLtv" | "channelProfitAnalysis" | "advancedRoas" | "anomalyCauseAnalysis" | "cashFlowAnalysis" | "apiAccess" | "automationRules" | "aiFeatures" | "autoReports" | "externalBiIntegration" | "adAutoLinking" | "inventoryOptimization") => {
      return limits[feature];
    },
    getUsagePercent: (type: "sku" | "mall" | "csv") => {
      if (!usage) return 0;
      const limit = type === "sku" ? limits.skuLimit : type === "mall" ? limits.mallLimit : limits.csvExportMonthly;
      if (limit === -1) return 0;
      const current = type === "sku" ? usage.currentSkuCount : type === "mall" ? usage.currentMallCount : usage.csvExportCount;
      return Math.min(Math.round((current / limit) * 100), 100);
    },
  };
}
