import { useEffect, useState } from "react";
import { Link, useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { queryClient } from "@/lib/queryClient";
import { CheckCircle, XCircle, Loader2, ArrowRight } from "lucide-react";

type Status = "loading" | "success" | "already_verified" | "expired" | "error";

export default function VerifyEmailPage() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const token = params.get("token") || "";

  const [status, setStatus] = useState<Status>("loading");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setErrorMessage("トークンが見つかりません");
      return;
    }

    const verify = async () => {
      try {
        const res = await fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`, {
          credentials: "include",
        });
        const data = await res.json();

        if (!res.ok) {
          if (data.expired) {
            setStatus("expired");
          } else {
            setStatus("error");
            setErrorMessage(data.error || "認証に失敗しました");
          }
          return;
        }

        if (data.alreadyVerified) {
          setStatus("already_verified");
        } else {
          setStatus("success");
          queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
        }
      } catch {
        setStatus("error");
        setErrorMessage("通信エラーが発生しました");
      }
    };

    verify();
  }, [token]);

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
        <div className="w-full max-w-md text-center">
          {status === "loading" && (
            <div data-testid="state-verifying">
              <Loader2 className="h-16 w-16 text-blue-500 animate-spin mx-auto mb-6" />
              <h1 className="text-2xl font-bold mb-2">認証中...</h1>
              <p className="text-muted-foreground">メールアドレスを確認しています。しばらくお待ちください。</p>
            </div>
          )}

          {(status === "success" || status === "already_verified") && (
            <div data-testid="state-success">
              <div className="w-20 h-20 bg-green-100 dark:bg-green-950/40 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="h-10 w-10 text-green-600 dark:text-green-400" />
              </div>
              <h1 className="text-2xl font-bold mb-2">
                {status === "already_verified" ? "認証済みです" : "認証完了！"}
              </h1>
              <p className="text-muted-foreground mb-8">
                {status === "already_verified"
                  ? "このメールアドレスはすでに認証済みです。"
                  : "メールアドレスの認証が完了しました。ESCMSをご利用いただけます。"}
              </p>
              <Link href="/">
                <Button size="lg" className="gap-2" data-testid="button-go-dashboard">
                  ダッシュボードへ
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          )}

          {status === "expired" && (
            <div data-testid="state-expired">
              <div className="w-20 h-20 bg-amber-100 dark:bg-amber-950/40 rounded-full flex items-center justify-center mx-auto mb-6">
                <XCircle className="h-10 w-10 text-amber-600 dark:text-amber-400" />
              </div>
              <h1 className="text-2xl font-bold mb-2">リンクの有効期限が切れました</h1>
              <p className="text-muted-foreground mb-8">
                確認リンクの有効期限が切れています。<br />
                ログインして確認メールを再送信してください。
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link href="/auth">
                  <Button variant="outline" data-testid="button-go-login">ログインする</Button>
                </Link>
                <Link href="/verify-email-sent">
                  <Button data-testid="button-go-resend">メールを再送信</Button>
                </Link>
              </div>
            </div>
          )}

          {status === "error" && (
            <div data-testid="state-error">
              <div className="w-20 h-20 bg-red-100 dark:bg-red-950/40 rounded-full flex items-center justify-center mx-auto mb-6">
                <XCircle className="h-10 w-10 text-red-600 dark:text-red-400" />
              </div>
              <h1 className="text-2xl font-bold mb-2">認証に失敗しました</h1>
              <p className="text-muted-foreground mb-8">
                {errorMessage || "無効なリンクです。再度お試しください。"}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link href="/auth">
                  <Button variant="outline" data-testid="button-go-login">ログインする</Button>
                </Link>
                <Link href="/">
                  <Button data-testid="button-go-home">ホームへ</Button>
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
