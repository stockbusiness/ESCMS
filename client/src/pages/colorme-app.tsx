import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { ShoppingBag, ArrowRight, BookOpen, FileText, Mail, ExternalLink, Shield, CheckCircle2, AlertTriangle, RefreshCw, BarChart3, Users, Package } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function ColorMeApp() {
  const params = new URLSearchParams(window.location.search);
  const error = params.get("error");

  const errorMessages: Record<string, string> = {
    missing_params: "認可パラメータが不足しています。再度お試しください。",
    invalid_state: "認可情報が無効です。再度お試しください。",
    nonce_used: "この認可URLは既に使用済みです。再度お試しください。",
    expired: "認可URLの有効期限が切れました。再度お試しください。",
    system_config: "システム設定が不完全です。サポートまでお問い合わせください。",
    token_failed: "アクセストークンの取得に失敗しました。再度お試しください。",
    unknown: "予期しないエラーが発生しました。再度お試しください。",
  };

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-8 w-8 text-primary" />
            <span className="text-xl font-bold" data-testid="text-app-name">ESCMS連携</span>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 py-12">
        <div className="container mx-auto px-4 max-w-2xl space-y-6">

          <div className="text-center space-y-2">
            <h1 className="text-2xl md:text-3xl font-bold" data-testid="text-page-title">ESCMS連携</h1>
            <p className="text-lg text-muted-foreground">
              注文・在庫・顧客データを自動同期。多店舗ECの一元管理を無料で。
            </p>
          </div>

          {error && (
            <Alert variant="destructive" data-testid="alert-error">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                {errorMessages[error] || errorMessages.unknown}
              </AlertDescription>
            </Alert>
          )}

          <Card data-testid="card-app-description">
            <CardHeader>
              <CardTitle className="text-lg">こんなお悩みありませんか？</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted-foreground">
              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                  カラーミーショップとAmazon・楽天など、複数ECの管理画面を毎日行き来している
                </li>
                <li className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                  各モールの売上・在庫・顧客データをExcelに手作業で集計している
                </li>
                <li className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                  在庫切れや売上の変動に気づくのが遅れてしまう
                </li>
              </ul>

              <Separator />

              <p className="font-semibold text-foreground">ESCMS連携でできること</p>
              <ul className="space-y-2">
                <li className="flex items-start gap-2">
                  <RefreshCw className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                  <span><strong>注文データの自動同期</strong> — カラーミーショップの注文を15分間隔で自動取得</span>
                </li>
                <li className="flex items-start gap-2">
                  <Package className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                  <span><strong>在庫の一元管理</strong> — 最大16のECプラットフォームの在庫を一画面で把握</span>
                </li>
                <li className="flex items-start gap-2">
                  <Users className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                  <span><strong>顧客データの統合</strong> — 複数ECに散在する同一顧客を自動で名寄せし、リピーター分析が可能に</span>
                </li>
                <li className="flex items-start gap-2">
                  <BarChart3 className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                  <span><strong>売上分析・利益比較</strong> — プラットフォーム別の売上推移や利益率をリアルタイムで可視化</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                  <span><strong>出荷管理の効率化</strong> — 一括出荷登録、追跡番号のカラーミーショップへの自動反映</span>
                </li>
              </ul>

              <Separator />

              <div className="rounded-lg border bg-muted/40 p-4 space-y-2">
                <p className="font-semibold text-foreground text-xs">導入効果</p>
                <ul className="space-y-1 text-xs">
                  <li>手作業のデータ集計が不要になり、月40時間以上の工数削減が見込めます</li>
                  <li>全チャネル横断の在庫・売上把握で、欠品リスクの早期発見に</li>
                  <li>どのチャネルが最も利益率が高いか一目で分かり、出店戦略の最適化に</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="card-connection-guide">
            <CardHeader>
              <CardTitle className="text-lg">ご利用開始の手順</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-medium">1</span>
                  <div>
                    <p className="font-medium text-foreground">ESCMSの無料アカウントを登録</p>
                    <p className="text-muted-foreground text-xs mt-0.5">メールアドレスで簡単登録。クレジットカードは不要です。</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-medium">2</span>
                  <div>
                    <p className="font-medium text-foreground">ESCMSにログインし「接続管理」を開く</p>
                    <p className="text-muted-foreground text-xs mt-0.5">左サイドバーの「接続管理」メニューからアクセスできます。</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-medium">3</span>
                  <div>
                    <p className="font-medium text-foreground">「ストア追加」→「カラーミーショップ」を選択</p>
                    <p className="text-muted-foreground text-xs mt-0.5">店舗名を入力し、「接続」ボタンをクリックします。</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-medium">4</span>
                  <div>
                    <p className="font-medium text-foreground">カラーミーショップの認可画面でアクセスを許可</p>
                    <p className="text-muted-foreground text-xs mt-0.5">「カラーミーショップで認可する」を押すと、認可画面が表示されます。許可すると自動的に接続が完了し、データの同期が始まります。</p>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="flex flex-col sm:flex-row gap-2 justify-center">
                <a href="/apply">
                  <Button className="w-full sm:w-auto" data-testid="button-register-escms">
                    無料アカウント登録 <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </a>
                <a href="/auth">
                  <Button variant="outline" className="w-full sm:w-auto" data-testid="button-login-escms">
                    ログイン <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </a>
              </div>

              <p className="text-center text-xs text-muted-foreground">
                接続は最短数分で完了します。すべての基本機能を無料でご利用いただけます。
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-app-info">
            <CardHeader>
              <CardTitle className="text-lg">利用権限</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>このアプリは以下のデータにアクセスします：</p>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>商品情報</strong>の読み取り・書き込み</li>
                <li><strong>売上情報</strong>（注文データ）の読み取り・書き込み</li>
              </ul>
              <p className="text-xs mt-2">
                ※ お客様の許可なくデータを変更・削除することはありません
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-links">
            <CardContent className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Link href="/manual">
                  <Button variant="outline" className="w-full justify-start gap-2" data-testid="link-manual">
                    <BookOpen className="h-4 w-4" />
                    マニュアル
                    <ExternalLink className="h-3 w-3 ml-auto" />
                  </Button>
                </Link>
                <Link href="/terms">
                  <Button variant="outline" className="w-full justify-start gap-2" data-testid="link-terms">
                    <FileText className="h-4 w-4" />
                    利用規約
                    <ExternalLink className="h-3 w-3 ml-auto" />
                  </Button>
                </Link>
                <Link href="/privacy">
                  <Button variant="outline" className="w-full justify-start gap-2" data-testid="link-privacy">
                    <Shield className="h-4 w-4" />
                    プライバシーポリシー
                    <ExternalLink className="h-3 w-3 ml-auto" />
                  </Button>
                </Link>
                <Link href="/contact">
                  <Button variant="outline" className="w-full justify-start gap-2" data-testid="link-contact">
                    <Mail className="h-4 w-4" />
                    お問い合わせ
                    <ExternalLink className="h-3 w-3 ml-auto" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          <div className="text-center text-xs text-muted-foreground space-y-1">
            <p>提供: COOLWORKS株式会社</p>
            <p>ご利用で不明点がございましたら、<Link href="/contact" className="underline">こちら</Link>までお問い合わせください</p>
          </div>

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
