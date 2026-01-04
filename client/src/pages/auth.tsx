import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

export default function AuthPage() {
  const [, setLocation] = useLocation();
  const { login, register, isLoggingIn, isRegistering } = useAuth();
  const { toast } = useToast();
  const [isLoginMode, setIsLoginMode] = useState(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isLoginMode && password !== confirmPassword) {
      toast({
        title: "エラー",
        description: "パスワードが一致しません",
        variant: "destructive",
      });
      return;
    }

    try {
      if (isLoginMode) {
        await login({ email, password });
        toast({
          title: "ログイン成功",
          description: "ダッシュボードにリダイレクトします",
        });
      } else {
        await register({ email, password, firstName, lastName });
        toast({
          title: "登録完了",
          description: "アカウントが作成されました",
        });
      }
      setLocation("/");
    } catch (error) {
      toast({
        title: "エラー",
        description: error instanceof Error ? error.message : "処理に失敗しました",
        variant: "destructive",
      });
    }
  };

  const isLoading = isLoggingIn || isRegistering;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">
            {isLoginMode ? "ログイン" : "新規登録"}
          </CardTitle>
          <CardDescription>
            {isLoginMode
              ? "受注一元管理システムにログイン"
              : "新しいアカウントを作成"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLoginMode && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="lastName">姓</Label>
                  <Input
                    id="lastName"
                    data-testid="input-lastName"
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="山田"
                    required={!isLoginMode}
                    disabled={isLoading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="firstName">名</Label>
                  <Input
                    id="firstName"
                    data-testid="input-firstName"
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="太郎"
                    required={!isLoginMode}
                    disabled={isLoading}
                  />
                </div>
              </div>
            )}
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
                disabled={isLoading}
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
                placeholder="8文字以上"
                required
                minLength={8}
                disabled={isLoading}
              />
            </div>
            {!isLoginMode && (
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">パスワード確認</Label>
                <Input
                  id="confirmPassword"
                  data-testid="input-confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="パスワードを再入力"
                  required
                  minLength={8}
                  disabled={isLoading}
                />
              </div>
            )}
            <Button
              type="submit"
              data-testid="button-submit"
              className="w-full"
              disabled={isLoading}
            >
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isLoginMode ? "ログイン" : "登録"}
            </Button>
          </form>
          <div className="mt-4 text-center text-sm text-muted-foreground">
            {isLoginMode ? (
              <>
                アカウントをお持ちでない方は{" "}
                <button
                  type="button"
                  data-testid="button-toggle-mode"
                  className="text-primary underline-offset-4 hover:underline"
                  onClick={() => setIsLoginMode(false)}
                  disabled={isLoading}
                >
                  新規登録
                </button>
              </>
            ) : (
              <>
                既にアカウントをお持ちの方は{" "}
                <button
                  type="button"
                  data-testid="button-toggle-mode"
                  className="text-primary underline-offset-4 hover:underline"
                  onClick={() => setIsLoginMode(true)}
                  disabled={isLoading}
                >
                  ログイン
                </button>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
