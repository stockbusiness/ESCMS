import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { 
  ShoppingBag, 
  TrendingUp, 
  Package, 
  RefreshCw, 
  Shield, 
  BarChart3,
  CheckCircle,
  ArrowRight
} from "lucide-react";
import { SiAmazon, SiShopify, SiWix } from "react-icons/si";

export default function Landing() {
  const features = [
    {
      icon: ShoppingBag,
      title: "マルチチャネル統合",
      description: "Amazon JP、Amazon US、Shopify、WIXの注文を一元管理"
    },
    {
      icon: RefreshCw,
      title: "自動同期",
      description: "15分間隔で全店舗の注文を自動取得・更新"
    },
    {
      icon: Package,
      title: "出荷管理",
      description: "出荷登録と追跡番号の自動連携で効率的な配送管理"
    },
    {
      icon: BarChart3,
      title: "売上分析",
      description: "リアルタイムの売上推移と注文統計をダッシュボードで確認"
    },
    {
      icon: Shield,
      title: "セキュリティ",
      description: "AES-256-GCM暗号化でAPI認証情報を安全に保護"
    },
    {
      icon: TrendingUp,
      title: "業務効率化",
      description: "複数プラットフォームの管理工数を大幅削減"
    }
  ];

  const platforms = [
    { icon: SiAmazon, name: "Amazon JP", color: "text-orange-500" },
    { icon: SiAmazon, name: "Amazon US", color: "text-orange-500" },
    { icon: SiShopify, name: "Shopify", color: "text-green-500" },
    { icon: SiWix, name: "WIX", color: "text-blue-500" }
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-8 w-8 text-primary" />
            <span className="text-xl font-bold">ESCMS</span>
          </div>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Link href="/auth">
              <Button data-testid="button-login">ログイン</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative py-20 md:py-32 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/10" />
          <div className="container mx-auto px-4 relative">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
                EC受注を
                <span className="text-primary">一元管理</span>
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground mb-8 leading-relaxed">
                Amazon、Shopify、WIXなど複数のECプラットフォームの受注を
                一つのダッシュボードで効率的に管理できます
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/auth">
                  <Button size="lg" className="gap-2" data-testid="button-get-started">
                    無料で始める
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="py-16 border-y bg-muted/30">
          <div className="container mx-auto px-4">
            <p className="text-center text-sm text-muted-foreground mb-8">対応プラットフォーム</p>
            <div className="flex flex-wrap justify-center items-center gap-8 md:gap-16">
              {platforms.map((platform) => (
                <div key={platform.name} className="flex items-center gap-2">
                  <platform.icon className={`h-8 w-8 ${platform.color}`} />
                  <span className="font-medium">{platform.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20">
          <div className="container mx-auto px-4">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">主な機能</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                ESCMSは複数のECプラットフォームを統合し、受注管理業務を効率化します
              </p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((feature) => (
                <Card key={feature.title} className="hover-elevate">
                  <CardContent className="p-6">
                    <feature.icon className="h-10 w-10 text-primary mb-4" />
                    <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                    <p className="text-muted-foreground text-sm">{feature.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto">
              <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">ESCMSが選ばれる理由</h2>
              <div className="space-y-6">
                {[
                  "複数ECサイトの受注を一画面で確認・管理",
                  "出荷登録と同時に各プラットフォームへ自動通知",
                  "15分間隔の自動同期で最新データを常に維持",
                  "マルチテナント対応で組織ごとにデータを分離",
                  "役割ベースのアクセス制御でセキュリティを確保"
                ].map((item, index) => (
                  <div key={index} className="flex items-start gap-4">
                    <CheckCircle className="h-6 w-6 text-primary shrink-0 mt-0.5" />
                    <p className="text-lg">{item}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="py-20">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">今すぐ始めましょう</h2>
            <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
              ESCMSで複数ECサイトの受注管理を効率化しませんか？
            </p>
            <Link href="/auth">
              <Button size="lg" className="gap-2" data-testid="button-signup">
                アカウントを作成
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </section>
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
