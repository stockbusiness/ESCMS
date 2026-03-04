import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { ShoppingBag, ArrowRight, BookOpen, FileText, Mail, ExternalLink, Shield } from "lucide-react";
import { Separator } from "@/components/ui/separator";

export default function ColorMeApp() {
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
            <h1 className="text-2xl md:text-3xl font-bold" data-testid="text-page-title">ESCMS連携 アプリ設定</h1>
            <p className="text-muted-foreground">
              カラーミーショップとESCMS（EC統合管理システム）を連携するアプリです
            </p>
          </div>

          <Card data-testid="card-app-description">
            <CardHeader>
              <CardTitle className="text-lg">このアプリについて</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>
                ESCMS連携アプリは、カラーミーショップの注文・商品・顧客データをESCMS（EC統合管理システム）と自動同期するためのアプリです。
              </p>
              <p>以下の機能が利用できます：</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>注文データの自動同期</li>
                <li>商品情報の一元管理</li>
                <li>在庫数の自動連携</li>
                <li>顧客データの統合管理</li>
                <li>複数ECプラットフォームの一括管理</li>
              </ul>
            </CardContent>
          </Card>

          <Card data-testid="card-connection-guide">
            <CardHeader>
              <CardTitle className="text-lg">接続方法</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-medium">1</span>
                  <p className="text-muted-foreground">ESCMSにログインし、「接続管理」ページを開きます</p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-medium">2</span>
                  <p className="text-muted-foreground">「ストア追加」からプラットフォーム「カラーミーショップ」を選択します</p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-medium">3</span>
                  <p className="text-muted-foreground">「接続」ボタンをクリックし、「カラーミーショップで認可する」を押します</p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-medium">4</span>
                  <p className="text-muted-foreground">カラーミーショップの認可画面でアクセスを許可すると、自動的に接続が完了します</p>
                </div>
              </div>

              <Separator />

              <div className="flex justify-center">
                <a href="/auth" target="_blank" rel="noopener noreferrer">
                  <Button data-testid="button-login-escms">
                    ESCMSにログイン <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </a>
              </div>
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
