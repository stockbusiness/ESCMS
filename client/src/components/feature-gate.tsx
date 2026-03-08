import { useFeatureUnlocks, useFeatureProgress } from "@/hooks/use-feature-unlocks";
import { useUserRole } from "@/hooks/use-user-role";
import { featureKeyLabels, phase2UnlockDescriptions, type FeatureKey } from "@shared/schema";
import { Lock, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface FeatureGateProps {
  featureKey: string;
  children: React.ReactNode;
}

export function FeatureGate({ featureKey, children }: FeatureGateProps) {
  const { isUnlocked, isLoading } = useFeatureUnlocks();
  const { isSystemAdmin } = useUserRole();

  if (isSystemAdmin) return <>{children}</>;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (isUnlocked(featureKey)) {
    return <>{children}</>;
  }

  return <LockedFeatureScreen featureKey={featureKey} />;
}

function LockedFeatureScreen({ featureKey }: { featureKey: string }) {
  const { data: progressList, isLoading } = useFeatureProgress();
  const label = featureKeyLabels[featureKey as FeatureKey] ?? featureKey;
  const desc = phase2UnlockDescriptions[featureKey as keyof typeof phase2UnlockDescriptions];

  const featureProgress = progressList?.find((p) => p.featureKey === featureKey);

  return (
    <div className="flex items-center justify-center min-h-[400px] p-6">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
            <Lock className="h-8 w-8 text-muted-foreground" />
          </div>
          <CardTitle className="text-xl">{label}</CardTitle>
          <p className="text-sm text-muted-foreground mt-2">
            この機能はまだ利用できません
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {desc && (
            <>
              <div className="rounded-lg bg-muted/50 p-4">
                <p className="text-sm font-medium mb-1">アンロック条件</p>
                <p className="text-sm text-muted-foreground">{desc.condition}</p>
              </div>
              <div className="rounded-lg bg-primary/5 p-4">
                <div className="flex items-center gap-2 mb-1">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  <p className="text-sm font-medium">この機能で何ができるか</p>
                </div>
                <p className="text-sm text-muted-foreground">{desc.benefit}</p>
              </div>
            </>
          )}

          {!isLoading && featureProgress && featureProgress.progress.length > 0 && (
            <div className="space-y-3">
              <p className="text-sm font-medium">進捗状況</p>
              {featureProgress.progress.map((p, i) => {
                const pct = Math.min(100, Math.round((p.current / p.required) * 100));
                return (
                  <div key={i} className="space-y-1">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{p.label}</span>
                      <span className={p.met ? "text-green-600 font-medium" : ""}>
                        {p.current} / {p.required}
                        {p.met && " ✓"}
                      </span>
                    </div>
                    <Progress value={pct} className="h-2" />
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
