import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ThemeToggle } from "@/components/theme-toggle";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import { Mail, ArrowRight, RefreshCw, CheckCircle, AlertTriangle } from "lucide-react";

export default function VerifyEmailSentPage() {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const [location, setLocation] = useLocation();
  const [resent, setResent] = useState(false);

  const smtpError = new URLSearchParams(window.location.search).get("smtp") === "error";

  if (!isAuthenticated) {
    setLocation("/auth");
    return null;
  }

  const resendMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/auth/resend-verification", {});
      return res.json();
    },
    onSuccess: (data) => {
      if (data.emailSendFailed) {
        toast({
          title: "送信に失敗しました",
          description: "メール送信設定（SMTP）が未設定のため確認メールを送れません。管理者にお問い合わせください。",
          variant: "destructive",
        });
      } else {
        setResent(true);
        toast({ title: "メールを再送信しました", description: "受信トレイを確認してください" });
      }
    },
    onError: () => {
      toast({
        title: "送信に失敗しました",
        description: "しばらく経ってからお試しください",
        variant: "destructive",
      });
    },
  });

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-blue-50 to-background dark:from-blue-950/20">
      <header className="border-b bg-background/95 backdrop-blur sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="/escms-logo.png" alt="ESCMS" className="h-7 w-auto" />
            <span className="font-bold">ESCMS</span>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center py-16 px-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-blue-100 dark:bg-blue-950/40 rounded-full flex items-center justify-center mx-auto mb-6">
              <Mail className="h-10 w-10 text-blue-600 dark:text-blue-400" />
            </div>
            <h1 className="text-2xl font-bold mb-2" data-testid="text-verify-sent-title">
              確認メールを送信しました
            </h1>
            <p className="text-muted-foreground">
              ご登録のメールアドレスに確認メールを送りました。
              <br />
              メール内のリンクをクリックして認証を完了してください。
            </p>
          </div>

          {smtpError && (
            <Alert className="mb-4 border-amber-300 bg-amber-50 dark:bg-amber-950/20" data-testid="alert-smtp-error">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <AlertDescription className="text-amber-800 dark:text-amber-300">
                メール送信設定（SMTP）が未設定のため確認メールを送信できませんでした。
                管理画面のメール設定を確認するか、サポートにお問い合わせください。
              </AlertDescription>
            </Alert>
          )}

          <Card data-testid="card-verify-email-sent">
            <CardHeader>
              <CardTitle className="text-base">次のステップ</CardTitle>
              <CardDescription>認証完了後にダッシュボードが利用可能になります</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3 text-sm">
                {[
                  "受信トレイで「ESCMS」からのメールを確認する",
                  "「メールアドレスを確認する」ボタンをクリックする",
                  "認証完了後、ダッシュボードへ移動する",
                ].map((step, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 flex items-center justify-center text-xs font-bold mt-0.5">
                      {i + 1}
                    </div>
                    <span className="text-muted-foreground">{step}</span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t space-y-3">
                <p className="text-xs text-muted-foreground">
                  メールが届かない場合は迷惑メールフォルダを確認するか、再送信してください。
                </p>
                {resent ? (
                  <div className="flex items-center gap-2 text-green-600 text-sm" data-testid="text-resent-success">
                    <CheckCircle className="h-4 w-4" />
                    再送信しました
                  </div>
                ) : (
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => resendMutation.mutate()}
                    disabled={resendMutation.isPending}
                    data-testid="button-resend-verification"
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    {resendMutation.isPending ? "送信中..." : "確認メールを再送信"}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="mt-6 text-center">
            <Link href="/">
              <Button variant="ghost" className="gap-2" data-testid="button-go-dashboard">
                ダッシュボードへ
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
