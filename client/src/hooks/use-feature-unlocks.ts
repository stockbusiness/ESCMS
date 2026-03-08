import { useQuery } from "@tanstack/react-query";
import { phase1FeatureKeys } from "@shared/schema";

const phase1Set = new Set<string>(phase1FeatureKeys as unknown as string[]);

interface FeatureUnlocksResponse {
  unlocks: Record<string, boolean>;
  details: Array<{
    id: number;
    featureKey: string;
    unlockedBy: string;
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

  return {
    isUnlocked,
    unlocks: data?.unlocks ?? {},
    details: data?.details ?? [],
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
