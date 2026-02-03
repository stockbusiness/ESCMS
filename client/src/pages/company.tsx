import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { ShoppingBag, Building2, Calendar, User, MapPin, ArrowLeft } from "lucide-react";

export default function Company() {
  const businessAreas = [
    { title: "AI開発事業", description: "最先端のAI技術を活用したソリューション開発" },
    { title: "メディア事業", description: "デジタルメディアプラットフォームの運営" },
    { title: "インターネット広告事業", description: "効果的なデジタルマーケティングソリューション" },
    { title: "ゲーム事業", description: "エンターテインメントコンテンツの企画・開発" },
    { title: "抗菌、除菌施工事業", description: "安全で清潔な環境づくりのための施工サービス" },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer">
              <ShoppingBag className="h-8 w-8 text-primary" />
              <span className="text-xl font-bold">ESCMS</span>
            </div>
          </Link>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Link href="/auth">
              <Button data-testid="button-login">ログイン</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 py-12">
        <div className="container mx-auto px-4 max-w-4xl">
          <Link href="/">
            <Button variant="ghost" className="mb-6 gap-2" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
              トップページに戻る
            </Button>
          </Link>

          <h1 className="text-3xl md:text-4xl font-bold mb-2">会社概要</h1>
          <p className="text-muted-foreground mb-8">Company Information</p>

          <Card className="mb-8">
            <CardContent className="p-6 space-y-6">
              <h2 className="text-xl font-semibold border-b pb-2">基本情報</h2>
              
              <div className="grid gap-4">
                <div className="flex items-start gap-4">
                  <Building2 className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm text-muted-foreground">会社名</p>
                    <p className="font-medium">COOLWORKS株式会社</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <Calendar className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm text-muted-foreground">設立</p>
                    <p className="font-medium">2022年4月20日</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <User className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm text-muted-foreground">代表取締役</p>
                    <p className="font-medium">田中 智一郎</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <MapPin className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm text-muted-foreground">所在地</p>
                    <p className="font-medium">
                      〒651-0084<br />
                      兵庫県神戸市中央区磯辺通１丁目１番１８号<br />
                      カサベラ国際プラザビル７０７号室
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <h2 className="text-xl font-semibold border-b pb-2 mb-6">事業内容</h2>
              <div className="grid gap-4">
                {businessAreas.map((area, index) => (
                  <div key={index} className="border-l-2 border-primary pl-4">
                    <h3 className="font-medium">{area.title}</h3>
                    <p className="text-sm text-muted-foreground">{area.description}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <footer className="border-t py-8">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-primary" />
              <span className="font-semibold">ESCMS</span>
            </div>
            <div className="flex flex-wrap justify-center gap-4 text-sm">
              <Link href="/company" className="text-muted-foreground hover:text-foreground">会社概要</Link>
              <Link href="/privacy" className="text-muted-foreground hover:text-foreground">プライバシーポリシー</Link>
              <Link href="/terms" className="text-muted-foreground hover:text-foreground">利用規約</Link>
            </div>
            <p className="text-sm text-muted-foreground">
              © 2026 ESCMS. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
