import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { ShoppingBag, Building2, Calendar, User, MapPin, ArrowLeft, Database, Globe, TrendingUp } from "lucide-react";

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

      <main className="flex-1">
        {/* ブランドストーリー */}
        <section className="relative py-20 md:py-28 overflow-hidden bg-gradient-to-br from-primary/5 via-background to-primary/10">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent" />
          <div className="container mx-auto px-4 max-w-4xl relative">
            <Link href="/">
              <Button variant="ghost" className="mb-8 gap-2" data-testid="button-back">
                <ArrowLeft className="h-4 w-4" />
                トップページに戻る
              </Button>
            </Link>

            <p className="text-sm font-semibold tracking-[0.2em] text-primary uppercase mb-4" data-testid="text-brand-concept-label">
              Brand Story
            </p>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-4 leading-tight" data-testid="text-brand-headline">
              Commerce Data Platform
            </h1>
            <p className="text-xl md:text-2xl text-primary font-medium mb-10" data-testid="text-brand-tagline">
              Unify Your Commerce Data
            </p>

            <div className="mb-12 p-6 rounded-2xl border bg-background/60 backdrop-blur" data-testid="card-brand-concept">
              <p className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-widest">ブランドコンセプト</p>
              <p className="text-lg md:text-xl leading-relaxed font-medium">
                ESCMSは、複数のECプラットフォームに分散したデータを統合し、<br className="hidden md:block" />
                ビジネスの意思決定を支えるコマースデータ基盤です。
              </p>
            </div>

            <div className="space-y-6 text-base md:text-lg leading-relaxed text-muted-foreground" data-testid="text-brand-story">
              <p>
                ECビジネスは成長しています。しかし同時に、運営は複雑になっています。複数のECモール、複数のカート、広告データ、顧客データ、在庫データ。データは様々な場所に分散し、全体像を把握することが難しくなっています。
              </p>
              <p>
                ESCMSは、この課題を解決するために生まれました。ECに関わるデータを統合し、注文・顧客・商品・在庫・売上を一つのデータ基盤に集約します。分散したデータを繋ぎ、ビジネスの意思決定に必要な情報を、いつでも一箇所で確認できる環境を提供します。
              </p>
              <p>
                単なる受注管理ツールではありません。ESCMSが目指すのは、EC事業者が「データを武器にして経営できる」状態をつくること。売上の動向、利益の実態、顧客の行動——それらを横断的に把握し、次の一手を自信を持って打てるようになることです。
              </p>
              <p className="text-foreground font-medium">
                ESCMSは、あなたのビジネスのコマースデータ基盤です。
              </p>
            </div>

            <div className="mt-14 grid md:grid-cols-3 gap-6" data-testid="grid-brand-values">
              <div className="flex flex-col gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Database className="h-5 w-5 text-primary" />
                </div>
                <h3 className="font-semibold">データ統合</h3>
                <p className="text-sm text-muted-foreground">16のECプラットフォームのデータを一元管理。分散した情報を統合し、全体像を把握します。</p>
              </div>
              <div className="flex flex-col gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Globe className="h-5 w-5 text-primary" />
                </div>
                <h3 className="font-semibold">マルチチャネル対応</h3>
                <p className="text-sm text-muted-foreground">Amazon、楽天、Shopifyなど主要プラットフォームをシームレスに接続。チャネルをまたいだ戦略立案を支援します。</p>
              </div>
              <div className="flex flex-col gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-primary" />
                </div>
                <h3 className="font-semibold">意思決定支援</h3>
                <p className="text-sm text-muted-foreground">利益分析・在庫最適化・異常検知。データドリブンな経営判断を、すべての事業者に届けます。</p>
              </div>
            </div>
          </div>
        </section>

        {/* 会社情報 */}
        <section className="py-16 bg-muted/20">
          <div className="container mx-auto px-4 max-w-4xl">
            <h2 className="text-2xl md:text-3xl font-bold mb-2" data-testid="text-company-heading">会社概要</h2>
            <p className="text-muted-foreground mb-8">Company Information</p>

            <Card className="mb-8">
              <CardContent className="p-6 space-y-6">
                <h3 className="text-xl font-semibold border-b pb-2">基本情報</h3>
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
                <h3 className="text-xl font-semibold border-b pb-2 mb-6">事業内容</h3>
                <div className="grid gap-4">
                  {businessAreas.map((area, index) => (
                    <div key={index} className="border-l-2 border-primary pl-4">
                      <h4 className="font-medium">{area.title}</h4>
                      <p className="text-sm text-muted-foreground">{area.description}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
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
              <Link href="/tokusho" className="text-muted-foreground hover:text-foreground">特定商取引法に基づく表記</Link>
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
