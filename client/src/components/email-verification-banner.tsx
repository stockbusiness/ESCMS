import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { Mail, X, RefreshCw } from "lucide-react";

export function EmailVerificationBanner() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [dismissed, setDismissed] = useState(false);
  const [resent, setResent] = useState(false);

  const resendMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/auth/resend-verification", {});
      return res.json();
    },
    onSuccess: () => {
      setResent(true);
      toast({ title: "確認メールを再送信しました", description: "受信トレイを確認してください" });
    },
    onError: () => {
      toast({ title: "送信に失敗しました", variant: "destructive" });
    },
  });

  if (!user || user.emailVerifiedAt || dismissed) return null;

  return (
    <div
      className="bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-800 px-4 py-2.5 flex items-center gap-3"
      data-testid="banner-email-verification"
    >
      <Mail className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
      <p className="text-sm text-amber-800 dark:text-amber-300 flex-1">
        <span className="font-medium">メールアドレスの確認が必要です。</span>
        {" "}登録時に送信した確認メールのリンクをクリックしてください。
      </p>
      <div className="flex items-center gap-2 flex-shrink-0">
        {resent ? (
          <span className="text-xs text-amber-700 dark:text-amber-400">再送信済み</span>
        ) : (
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40"
            onClick={() => resendMutation.mutate()}
            disabled={resendMutation.isPending}
            data-testid="button-banner-resend"
          >
            <RefreshCw className="h-3 w-3 mr-1" />
            {resendMutation.isPending ? "送信中" : "再送信"}
          </Button>
        )}
        <button
          onClick={() => setDismissed(true)}
          className="text-amber-500 dark:text-amber-500 hover:text-amber-700 dark:hover:text-amber-300 transition-colors"
          aria-label="閉じる"
          data-testid="button-banner-dismiss"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
