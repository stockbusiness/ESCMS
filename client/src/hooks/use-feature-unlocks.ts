import { useQuery } from "@tanstack/react-query";
import { phase1FeatureKeys, phase3FeatureKeys } from "@shared/schema";

const phase1Set = new Set<string>(phase1FeatureKeys as unknown as string[]);
const phase3Set = new Set<string>(phase3FeatureKeys as unknown as string[]);

interface FeatureUnlocksResponse {
  unlocks: Record<string, boolean>;
  details: Array<{
    id: number;
    featureKey: string;
    unlockedBy: string;
    unlockedAt: string;
  }>;
  phase3Details?: Array<{
    id: number;
    featureKey: string;
    triggerKey: string;
    unlockedAt: string;
  }>;
}

export function useFeatureUnlocks() {
  const { data, isLoading } = useQuery<FeatureUnlocksResponse>({
    queryKey: ["/api/feature-unlocks"],
    staleTime: 30000,
    refetchInterval: 60000,
  });

  const isUnlocked = (featureKey: string): boolean => {
    if (phase1Set.has(featureKey)) return true;
    return data?.unlocks?.[featureKey] ?? false;
  };

  const isPhase3Feature = (featureKey: string): boolean => {
    return phase3Set.has(featureKey);
  };

  return {
    isUnlocked,
    isPhase3Feature,
    unlocks: data?.unlocks ?? {},
    details: data?.details ?? [],
    phase3Details: data?.phase3Details ?? [],
    isLoading,
  };
}

export interface FeatureProgress {
  featureKey: string;
  label: string;
  isUnlocked: boolean;
  unlockedBy?: string;
  unlockedAt?: string;
  condition: string;
  benefit: string;
  progress: Array<{
    label: string;
    current: number;
    required: number;
    met: boolean;
  }>;
}

export function useFeatureProgress() {
  return useQuery<FeatureProgress[]>({
    queryKey: ["/api/feature-unlocks/progress"],
    staleTime: 30000,
  });
}
