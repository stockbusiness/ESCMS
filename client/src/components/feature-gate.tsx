import { useFeatureUnlocks, useFeatureProgress } from "@/hooks/use-feature-unlocks";
import { useUserRole } from "@/hooks/use-user-role";
import { featureKeyLabels, phase2UnlockDescriptions, phase2ActionGuides, phase3UnlockDescriptions, type FeatureKey } from "@shared/schema";
import { Lock, TrendingUp, ArrowRight, Globe } from "lucide-react";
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
  const { isPhase3Feature } = useFeatureUnlocks();
  const label = featureKeyLabels[featureKey as FeatureKey] ?? featureKey;
  const isPhase3 = isPhase3Feature(featureKey);
  const desc = isPhase3
    ? phase3UnlockDescriptions[featureKey as keyof typeof phase3UnlockDescriptions]
    : phase2UnlockDescriptions[featureKey as keyof typeof phase2UnlockDescriptions];
  const actionGuide = isPhase3
    ? undefined
    : phase2ActionGuides[featureKey as keyof typeof phase2ActionGuides];

  const featureProgress = progressList?.find((p) => p.featureKey === featureKey);

  return (
    <div className="flex items-center justify-center min-h-[400px] p-6" data-testid="feature-gate-locked">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
            {isPhase3 ? (
              <Globe className="h-8 w-8 text-muted-foreground" />
            ) : (
              <Lock className="h-8 w-8 text-muted-foreground" />
            )}
          </div>
          <CardTitle className="text-xl" data-testid="text-locked-feature-name">{label}</CardTitle>
          <p className="text-sm text-muted-foreground mt-2">
            {isPhase3 ? "この機能はアクティブ組織数の達成により解放されます" : "この機能はまだ利用できません"}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {desc && (
            <>
              <div className="rounded-lg bg-muted/50 p-4">
                <p className="text-sm font-medium mb-1">{isPhase3 ? "解放条件" : "アンロック条件"}</p>
                <p className="text-sm text-muted-foreground" data-testid="text-unlock-condition">{desc.condition}</p>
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

          {!isPhase3 && !isLoading && featureProgress && featureProgress.progress.length > 0 && (
            <div className="space-y-3">
              <p className="text-sm font-medium">進捗状況</p>
              {featureProgress.progress.map((p, i) => {
                const pct = Math.min(100, Math.round((p.current / p.required) * 100));
                const remaining = Math.max(0, p.required - p.current);
                return (
                  <div key={i} className="space-y-1" data-testid={`progress-item-${i}`}>
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{p.label}</span>
                      <span className={p.met ? "text-green-600 font-medium" : ""}>
                        {p.current} / {p.required}
                        {p.met && " ✓"}
                      </span>
                    </div>
                    <Progress value={pct} className="h-2" />
                    {!p.met && (
                      <p className="text-xs text-muted-foreground" data-testid={`text-remaining-${i}`}>
                        あと {remaining}{p.label.includes("日数") || p.label.includes("日") ? "日" : p.label.includes("商品同期") ? "" : "件"}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {isPhase3 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30 p-4" data-testid="text-phase3-info">
              <div className="flex items-start gap-2">
                <Globe className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <p className="text-sm text-amber-700 dark:text-amber-300">
                  ESCMSの利用者数が増えると自動的に解放されます。友人のEC事業者をご紹介いただくことで解放を早めることができます。
                </p>
              </div>
            </div>
          )}

          {actionGuide && (
            <div className="rounded-lg border border-primary/20 bg-primary/5 p-4" data-testid="text-action-guide">
              <div className="flex items-start gap-2">
                <ArrowRight className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <p className="text-sm text-primary">{actionGuide}</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
