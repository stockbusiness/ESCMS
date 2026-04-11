import { useState } from "react";
import { Link } from "wouter";
import { useMutation } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import {
  Rocket,
  ShoppingBag,
  BarChart3,
  Package,
  ArrowRight,
  CheckCircle,
  ChevronRight,
  RefreshCw,
  Bot,
  Activity,
} from "lucide-react";

const STEPS = [
  {
    id: "welcome",
    title: "ESCMSへようこそ！",
    description: "EC事業者向けの統合管理システムです。まずは基本的な使い方をご案内します。",
    icon: Rocket,
    color: "text-blue-600 dark:text-blue-400",
    bg: "bg-blue-100 dark:bg-blue-950/40",
    content: (
      <div className="space-y-3 mt-4">
        {[
          { icon: ShoppingBag, label: "受注管理", desc: "複数ECプラットフォームの注文を一元管理" },
          { icon: Package, label: "在庫管理", desc: "在庫数の追跡と低在庫アラート" },
          { icon: BarChart3, label: "分析・レポート", desc: "売上・利益・トレンドの可視化" },
        ].map((item) => (
          <div key={item.label} className="flex items-start gap-3 p-3 rounded-lg bg-muted/40">
            <item.icon className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
            <div>
              <div className="text-sm font-medium">{item.label}</div>
              <div className="text-xs text-muted-foreground">{item.desc}</div>
            </div>
          </div>
        ))}
      </div>
    ),
  },
  {
    id: "connect",
    title: "ECプラットフォームを接続する",
    description: "受注を自動同期するために、運営中のECプラットフォームを接続してください。",
    icon: ShoppingBag,
    color: "text-green-600 dark:text-green-400",
    bg: "bg-green-100 dark:bg-green-950/40",
    content: (
      <div className="space-y-4 mt-4">
        <p className="text-sm text-muted-foreground">
          Amazon・楽天・Shopifyなど16プラットフォームに対応。接続すると受注が自動で取り込まれます。
        </p>
        <div className="p-4 rounded-lg border border-dashed border-green-300 dark:border-green-700 bg-green-50/50 dark:bg-green-950/20 text-center">
          <p className="text-sm font-medium text-green-700 dark:text-green-400 mb-3">
            「EC接続」ページからプラットフォームを追加できます
          </p>
          <Link href="/stores">
            <Button size="sm" variant="outline" className="border-green-400 dark:border-green-600 text-green-700 dark:text-green-400" data-testid="button-onboarding-go-stores">
              <ShoppingBag className="h-4 w-4 mr-2" />
              EC接続ページへ
              <ChevronRight className="h-3 w-3 ml-1" />
            </Button>
          </Link>
        </div>
        <p className="text-xs text-muted-foreground">
          接続は後からでも設定できます。「スキップ」してダッシュボードへ進むこともできます。
        </p>
      </div>
    ),
  },
  {
    id: "sync",
    title: "最初の同期を実行する",
    description: "接続したプラットフォームから受注データを取り込みます。",
    icon: RefreshCw,
    color: "text-cyan-600 dark:text-cyan-400",
    bg: "bg-cyan-100 dark:bg-cyan-950/40",
    content: (
      <div className="space-y-4 mt-4">
        <div className="space-y-2">
          {[
            { step: "1", label: "EC接続ページでプラットフォームを追加", done: true },
            { step: "2", label: "「今すぐ同期」ボタンで初回データ取得", done: false },
            { step: "3", label: "ダッシュボードで受注数・売上を確認", done: false },
          ].map((item) => (
            <div key={item.step} className="flex items-center gap-3 p-3 rounded-lg bg-muted/40">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${item.done ? "bg-cyan-100 dark:bg-cyan-900 text-cyan-700 dark:text-cyan-300" : "bg-muted text-muted-foreground"}`}>
                {item.step}
              </div>
              <span className="text-sm">{item.label}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground bg-muted/40 p-3 rounded-lg">
          💡 ヒント: 同期は15分ごとに自動実行されます。初回はすべての受注が一括取得されます。
        </p>
      </div>
    ),
  },
  {
    id: "aio",
    title: "AIOで商品をAIに最適化",
    description: "ChatGPT・GeminiなどのAIチャットボットに商品を推薦してもらう新機能です。",
    icon: Bot,
    color: "text-violet-600 dark:text-violet-400",
    bg: "bg-violet-100 dark:bg-violet-950/40",
    content: (
      <div className="space-y-3 mt-4">
        <div className="p-4 rounded-lg border border-violet-200 dark:border-violet-800 bg-violet-50/50 dark:bg-violet-950/20">
          <p className="text-sm font-medium text-violet-700 dark:text-violet-300 mb-2">AIO（AI Indexing Optimization）とは？</p>
          <p className="text-xs text-muted-foreground leading-relaxed">
            「おすすめの商品を教えて」とAIに聞いたとき、あなたの商品が推薦されるよう商品情報を最適化する機能です。（Standard以上）
          </p>
        </div>
        {[
          { icon: Activity, label: "ヘルススコア", desc: "商品ごとのAIO品質を100点満点で可視化" },
          { icon: Bot, label: "FAQ自動生成", desc: "AIが商品ページに不足するQ&Aを補完" },
        ].map((item) => (
          <div key={item.label} className="flex items-start gap-3 p-3 rounded-lg bg-muted/40">
            <item.icon className="h-5 w-5 text-violet-600 dark:text-violet-400 mt-0.5 flex-shrink-0" />
            <div>
              <div className="text-sm font-medium">{item.label}</div>
              <div className="text-xs text-muted-foreground">{item.desc}</div>
            </div>
          </div>
        ))}
        <Link href="/aio">
          <Button size="sm" variant="outline" className="w-full border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 mt-1" data-testid="button-onboarding-go-aio">
            AIOダッシュボードを見る
            <ChevronRight className="h-3 w-3 ml-1" />
          </Button>
        </Link>
      </div>
    ),
  },
  {
    id: "done",
    title: "準備完了！",
    description: "初期設定が完了しました。ESCMSをご利用いただけます。",
    icon: CheckCircle,
    color: "text-primary",
    bg: "bg-primary/10",
    content: (
      <div className="space-y-3 mt-4">
        <div className="p-4 rounded-lg bg-muted/40 text-sm text-muted-foreground space-y-2">
          <p className="font-medium text-foreground">利用するほど機能がアンロック</p>
          <p>注文同期・顧客管理・分析など、使い続けるほど24の機能が段階的に解放されます。</p>
        </div>
        <p className="text-sm text-muted-foreground">
          ご不明点は管理画面内の「マニュアル」や「サポート」からお問い合わせいただけます。
        </p>
      </div>
    ),
  },
];

export function OnboardingWizard() {
  const { user } = useAuth();
  const [step, setStep] = useState(0);

  const completeMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/org/complete-onboarding", {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    },
  });

  const shouldShow =
    user &&
    user.emailVerifiedAt &&
    !user.onboardingCompletedAt;

  if (!shouldShow) return null;

  const currentStep = STEPS[step];
  const StepIcon = currentStep.icon;
  const isLast = step === STEPS.length - 1;

  const handleNext = () => {
    if (isLast) {
      completeMutation.mutate();
    } else {
      setStep((s) => s + 1);
    }
  };

  const handleSkip = () => {
    completeMutation.mutate();
  };

  return (
    <Dialog open={true}>
      <DialogContent
        className="max-w-md"
        onInteractOutside={(e) => e.preventDefault()}
        data-testid="dialog-onboarding"
      >
        <DialogHeader>
          <div className={`w-14 h-14 rounded-2xl ${currentStep.bg} flex items-center justify-center mb-4`}>
            <StepIcon className={`h-7 w-7 ${currentStep.color}`} />
          </div>
          <DialogTitle className="text-xl" data-testid="text-onboarding-step-title">
            {currentStep.title}
          </DialogTitle>
          <DialogDescription>{currentStep.description}</DialogDescription>
        </DialogHeader>

        {currentStep.content}

        <div className="flex items-center justify-between mt-6 pt-4 border-t">
          <div className="flex gap-1.5">
            {STEPS.map((_, i) => (
              <div
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === step ? "w-6 bg-primary" : i < step ? "w-4 bg-primary/40" : "w-4 bg-muted"
                }`}
                data-testid={`dot-onboarding-step-${i}`}
              />
            ))}
          </div>

          <div className="flex gap-2">
            {!isLast && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSkip}
                disabled={completeMutation.isPending}
                data-testid="button-onboarding-skip"
              >
                スキップ
              </Button>
            )}
            <Button
              size="sm"
              onClick={handleNext}
              disabled={completeMutation.isPending}
              className="gap-2"
              data-testid={isLast ? "button-onboarding-complete" : "button-onboarding-next"}
            >
              {completeMutation.isPending
                ? "完了中..."
                : isLast
                ? "ダッシュボードへ"
                : "次へ"}
              {!completeMutation.isPending && <ArrowRight className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
