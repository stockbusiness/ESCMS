import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Shield, ArrowLeft } from "lucide-react";
import { queryClient } from "@/lib/queryClient";

export default function AuthPage() {
  const [, setLocation] = useLocation();
  const { login, isLoggingIn } = useAuth();
  const { toast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpRequired, setTotpRequired] = useState(false);
  const [totpCode, setTotpCode] = useState("");
  const [isVerifyingTotp, setIsVerifyingTotp] = useState(false);

  const redirect = () => {
    const params = new URLSearchParams(window.location.search);
    const redirectTo = params.get("redirect");
    if (redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")) {
      setLocation(redirectTo);
    } else {
      setLocation("/");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "ログインに失敗しました");
      }

      if (data.totpRequired) {
        setTotpRequired(true);
        return;
      }

      queryClient.setQueryData(["/api/auth/me"], data);
      toast({ title: "ログイン成功", description: "ダッシュボードにリダイレクトします" });
      redirect();
    } catch (error) {
      toast({
        title: "エラー",
        description: error instanceof Error ? error.message : "ログインに失敗しました",
        variant: "destructive",
      });
    }
  };

  const handleTotpVerify = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!/^\d{6}$/.test(totpCode)) {
      toast({ title: "エラー", description: "6桁の数字を入力してください", variant: "destructive" });
      return;
    }

    setIsVerifyingTotp(true);
    try {
      const response = await fetch("/api/auth/totp/verify-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ code: totpCode }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "認証に失敗しました");
      }

      queryClient.setQueryData(["/api/auth/me"], data);
      toast({ title: "ログイン成功", description: "ダッシュボードにリダイレクトします" });
      redirect();
    } catch (error) {
      toast({
        title: "エラー",
        description: error instanceof Error ? error.message : "認証に失敗しました",
        variant: "destructive",
      });
      setTotpCode("");
    } finally {
      setIsVerifyingTotp(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">ESCMS</CardTitle>
          <p className="text-xs text-muted-foreground tracking-wide">Ecommerce Strategic Control Management System</p>
          <CardDescription>
            {totpRequired ? "2要素認証コードを入力してください" : "受注一元管理システムにログイン"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!totpRequired ? (
            <>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">メールアドレス</Label>
                  <Input
                    id="email"
                    data-testid="input-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@example.com"
                    required
                    disabled={isLoggingIn}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">パスワード</Label>
                  <Input
                    id="password"
                    data-testid="input-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="パスワード"
                    required
                    disabled={isLoggingIn}
                  />
                </div>
                <Button
                  type="submit"
                  data-testid="button-submit"
                  className="w-full"
                  disabled={isLoggingIn}
                >
                  {isLoggingIn && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  ログイン
                </Button>
              </form>
              <div className="mt-4 space-y-2 text-center text-sm text-muted-foreground">
                <div>
                  <Button
                    variant="ghost"
                    data-testid="link-forgot-password"
                    onClick={() => setLocation("/reset-password")}
                  >
                    パスワードをお忘れですか？
                  </Button>
                </div>
                <div>アカウントをお持ちでない場合は管理者にお問い合わせください</div>
              </div>
            </>
          ) : (
            <form onSubmit={handleTotpVerify} className="space-y-4">
              <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                <Shield className="h-5 w-5 text-primary shrink-0" />
                <p className="text-sm text-muted-foreground">
                  認証アプリ（Google Authenticator等）に表示されている6桁のコードを入力してください
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="totp-code">認証コード</Label>
                <Input
                  id="totp-code"
                  data-testid="input-totp-code"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  required
                  disabled={isVerifyingTotp}
                  className="text-center text-2xl tracking-[0.5em] font-mono"
                  autoComplete="one-time-code"
                  autoFocus
                />
              </div>
              <Button
                type="submit"
                data-testid="button-verify-totp"
                className="w-full"
                disabled={isVerifyingTotp || totpCode.length !== 6}
              >
                {isVerifyingTotp && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                確認
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                data-testid="button-back-to-login"
                onClick={() => {
                  setTotpRequired(false);
                  setTotpCode("");
                  setPassword("");
                }}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                ログイン画面に戻る
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
