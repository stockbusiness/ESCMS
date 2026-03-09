import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { ShoppingBag, CheckCircle2, AlertCircle, Loader2, LogIn, ArrowRight } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export default function ColorMeComplete() {
  const [, setLocation] = useLocation();
  const params = new URLSearchParams(window.location.search);
  const token = params.get("token");

  const { data: user, isLoading: userLoading } = useQuery<{ id: string; email: string; organizationId?: string } | null>({
    queryKey: ["/api/auth/user"],
    retry: false,
  });

  const isLoggedIn = !!user;
  const hasOrg = !!user?.organizationId;

  const linkMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/colorme/install/link", { token });
      return res.json() as Promise<{ success: boolean; storeId: string; storeName: string }>;
    },
    onSuccess: (data) => {
      setTimeout(() => setLocation("/connections"), 3000);
    },
  });

  const [autoLinked, setAutoLinked] = useState(false);
  useEffect(() => {
    if (isLoggedIn && hasOrg && token && !autoLinked && !linkMutation.isPending && !linkMutation.isSuccess && !linkMutation.isError) {
      setAutoLinked(true);
      linkMutation.mutate();
    }
  }, [isLoggedIn, hasOrg, token, autoLinked]);

  if (!token) {
    return (
      <PageLayout>
        <ErrorCard message="トークンが見つかりません。カラーミーショップのアプリストアから再度インストールしてください。" />
      </PageLayout>
    );
  }

  if (userLoading) {
    return (
      <PageLayout>
        <Card className="max-w-md mx-auto" data-testid="card-loading">
          <CardContent className="p-8 text-center">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary mb-4" />
            <p className="text-muted-foreground">読み込み中...</p>
          </CardContent>
        </Card>
      </PageLayout>
    );
  }

  if (!isLoggedIn) {
    return (
      <PageLayout>
        <Card className="max-w-md mx-auto" data-testid="card-login-required">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-2">
              <LogIn className="w-12 h-12 text-primary" />
            </div>
            <CardTitle className="text-xl">ESCMSにログインしてください</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-center">
            <p className="text-sm text-muted-foreground">
              カラーミーショップのアプリ認可が完了しました。
              ESCMSにログインすると、自動的にショップが接続されます。
            </p>
            <p className="text-xs text-muted-foreground">
              ESCMSのアカウントをお持ちでない場合は、先にアカウントを作成してください。
            </p>
            <div className="flex flex-col gap-2">
              <a href={`/auth?redirect=${encodeURIComponent(`/apps/colorme/complete?token=${token}`)}`}>
                <Button className="w-full" data-testid="button-login">
                  ログイン <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </a>
              <a href={`/apply`}>
                <Button variant="outline" className="w-full" data-testid="button-register">
                  新規アカウント登録
                </Button>
              </a>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              このトークンは30分間有効です。ログイン後に自動的にショップが接続されます。
            </p>
          </CardContent>
        </Card>
      </PageLayout>
    );
  }

  if (!hasOrg) {
    return (
      <PageLayout>
        <Card className="max-w-md mx-auto" data-testid="card-no-org">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-2">
              <AlertCircle className="w-12 h-12 text-amber-500" />
            </div>
            <CardTitle className="text-xl">組織の作成が必要です</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-center">
            <p className="text-sm text-muted-foreground">
              ショップを接続するには、先に組織を作成してください。
              組織作成後、このページに戻ると自動的に接続されます。
            </p>
            <Link href="/settings">
              <Button className="w-full" data-testid="button-create-org">
                組織を作成する <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </PageLayout>
    );
  }

  if (linkMutation.isPending) {
    return (
      <PageLayout>
        <Card className="max-w-md mx-auto" data-testid="card-linking">
          <CardContent className="p-8 text-center">
            <Loader2 className="w-10 h-10 animate-spin mx-auto text-primary mb-4" />
            <p className="font-semibold text-lg mb-2">ショップを接続しています...</p>
            <p className="text-sm text-muted-foreground">
              カラーミーショップの情報を取得し、ESCMSに登録しています。
            </p>
          </CardContent>
        </Card>
      </PageLayout>
    );
  }

  if (linkMutation.isSuccess) {
    return (
      <PageLayout>
        <Card className="max-w-md mx-auto" data-testid="card-success">
          <CardContent className="p-8 text-center">
            <CheckCircle2 className="w-14 h-14 text-green-500 mx-auto mb-4" />
            <p className="font-semibold text-xl mb-2">接続が完了しました</p>
            <p className="text-sm text-muted-foreground mb-1">
              「{linkMutation.data.storeName}」がESCMSに接続されました。
            </p>
            <p className="text-sm text-muted-foreground mb-6">
              数秒後に接続管理ページに移動します...
            </p>
            <Link href="/connections">
              <Button data-testid="button-go-connections">
                接続管理ページへ <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </PageLayout>
    );
  }

  if (linkMutation.isError) {
    const errorMessage = (linkMutation.error as any)?.message || "接続に失敗しました";
    return (
      <PageLayout>
        <ErrorCard message={errorMessage} showRetry onRetry={() => { setAutoLinked(false); linkMutation.reset(); }} />
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <Card className="max-w-md mx-auto" data-testid="card-ready">
        <CardContent className="p-8 text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary mb-4" />
          <p className="text-muted-foreground">準備中...</p>
        </CardContent>
      </Card>
    </PageLayout>
  );
}

function PageLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-8 w-8 text-primary" />
            <span className="text-xl font-bold">ESCMS連携</span>
          </div>
          <ThemeToggle />
        </div>
      </header>
      <main className="flex-1 py-12">
        <div className="container mx-auto px-4">
          {children}
        </div>
      </main>
      <footer className="border-t py-6">
        <div className="container mx-auto px-4 text-center text-xs text-muted-foreground">
          &copy; {new Date().getFullYear()} COOLWORKS株式会社 All rights reserved.
        </div>
      </footer>
    </div>
  );
}

function ErrorCard({ message, showRetry, onRetry }: { message: string; showRetry?: boolean; onRetry?: () => void }) {
  return (
    <Card className="max-w-md mx-auto" data-testid="card-error">
      <CardContent className="p-8 text-center">
        <AlertCircle className="w-14 h-14 text-destructive mx-auto mb-4" />
        <p className="font-semibold text-lg mb-2">エラーが発生しました</p>
        <p className="text-sm text-muted-foreground mb-6">{message}</p>
        <div className="flex flex-col gap-2">
          {showRetry && onRetry && (
            <Button onClick={onRetry} data-testid="button-retry">
              再試行
            </Button>
          )}
          <Link href="/apps/colorme">
            <Button variant="outline" className="w-full" data-testid="button-back">
              アプリ設定ページに戻る
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
