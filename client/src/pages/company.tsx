import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { ShoppingBag, ArrowLeft, Building2, MapPin, User, Briefcase, Mail } from "lucide-react";

export default function Company() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* ヘッダー */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer">
              <ShoppingBag className="h-7 w-7 text-primary" />
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-bold">ESCMS</span>
                <span className="text-xs text-muted-foreground font-medium">by Lumiq Brain</span>
              </div>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link href="/auth">
              <Button size="sm" data-testid="button-login">ログイン</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <div className="container mx-auto px-4 max-w-4xl py-10">
          <Link href="/">
            <Button variant="ghost" size="sm" className="mb-8 gap-2 -ml-2" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
              トップページに戻る
            </Button>
          </Link>

          {/* ① 開発ストーリー */}
          <section className="mb-14" data-testid="section-story">
            <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase mb-3">Development Story</p>
            <h1 className="text-3xl md:text-4xl font-bold mb-6 leading-tight" data-testid="text-story-heading">
              開発ストーリー
            </h1>

            <div className="rounded-2xl border bg-muted/30 p-6 md:p-8 space-y-4 text-base md:text-lg leading-relaxed text-muted-foreground" data-testid="card-story">
              <p className="text-foreground font-medium text-lg">
                私たちLEADMARKはEC支援コンサルとして、複数のモールを横断的に運営してきました。
              </p>
              <p>
                Amazon・楽天・Shopifyなど、モールが増えるたびに管理ツールも増え、受注・在庫・売上をまたいで一元把握することが年々困難になっていきました。Nextengineなど既存の一元管理ツールも試しましたが、使用量に比例する課金モデルの費用負担と、現場の運用感覚とのズレに限界を感じていました。
              </p>
              <p>
                「本当に使いやすいものを、自分たちで作ろう」——そう決断し、Lumiq Brain合同会社と協力して開発したのがESCMSです。16モール対応・フリーミアムモデルという独自の設計思想のもと、現場目線で作り込んでいます。
              </p>
              <p className="text-foreground font-medium">
                自社が毎日使うツールだから、現場で本当に使えるものになっています。
              </p>
            </div>
          </section>

          {/* ② 会社概要 */}
          <section data-testid="section-company">
            <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase mb-3">Company Information</p>
            <h2 className="text-3xl md:text-4xl font-bold mb-6 leading-tight" data-testid="text-company-heading">
              会社概要
            </h2>

            <div className="grid md:grid-cols-2 gap-6">
              {/* 販売会社 */}
              <div className="rounded-2xl border bg-background p-6 space-y-5" data-testid="card-seller">
                <div>
                  <span className="inline-block text-xs font-semibold tracking-widest text-primary bg-primary/10 rounded-full px-3 py-1 mb-3">販売会社</span>
                  <h3 className="text-lg font-bold" data-testid="text-seller-name">株式会社LEADMARK</h3>
                </div>
                <div className="space-y-4 text-sm">
                  <div className="flex items-start gap-3">
                    <User className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">代表取締役</p>
                      <p className="font-medium" data-testid="text-seller-ceo">眞先健太郎</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">所在地</p>
                      <p className="font-medium leading-relaxed" data-testid="text-seller-address">
                        大阪府大阪市中央区南本町2丁目3番12号<br />
                        EDGE本町 THE HUB 大阪本町3F
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Building2 className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">設立</p>
                      <p className="font-medium" data-testid="text-seller-founded">（記載予定）</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Briefcase className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">事業内容</p>
                      <p className="font-medium" data-testid="text-seller-business">SaaSプロダクトの販売・運営・営業支援</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Mail className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">お問い合わせ</p>
                      <p className="font-medium" data-testid="text-seller-contact">（記載予定）</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 開発会社 */}
              <div className="rounded-2xl border bg-background p-6 space-y-5" data-testid="card-developer">
                <div>
                  <span className="inline-block text-xs font-semibold tracking-widest text-primary bg-primary/10 rounded-full px-3 py-1 mb-3">開発会社</span>
                  <h3 className="text-lg font-bold" data-testid="text-developer-name">Lumiq Brain合同会社</h3>
                </div>
                <div className="space-y-4 text-sm">
                  <div className="flex items-start gap-3">
                    <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">所在地</p>
                      <p className="font-medium" data-testid="text-developer-address">兵庫県姫路市</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Briefcase className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">事業内容</p>
                      <p className="font-medium" data-testid="text-developer-business">SaaSプロダクトの企画・開発・データ分析基盤の構築</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 公開前チェック補足 */}
            <div className="mt-6 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-5 py-4 text-sm text-amber-700 dark:text-amber-400" data-testid="notice-pending-items">
              <p className="font-semibold mb-1">📋 記載予定の項目について</p>
              <p>設立年月日・お問い合わせメールアドレスは確定次第更新します。</p>
            </div>
          </section>
        </div>
      </main>

      {/* フッター */}
      <footer className="border-t py-8 mt-10">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-primary" />
              <span className="font-bold">ESCMS</span>
              <span className="text-xs text-muted-foreground">by Lumiq Brain</span>
            </div>
            <div className="flex flex-wrap justify-center gap-4 text-sm">
              <Link href="/company" className="text-muted-foreground hover:text-foreground transition-colors">会社概要</Link>
              <Link href="/privacy" className="text-muted-foreground hover:text-foreground transition-colors">プライバシーポリシー</Link>
              <Link href="/terms" className="text-muted-foreground hover:text-foreground transition-colors">利用規約</Link>
              <Link href="/tokusho" className="text-muted-foreground hover:text-foreground transition-colors">特定商取引法に基づく表記</Link>
              <Link href="/contact" className="text-muted-foreground hover:text-foreground transition-colors">お問い合わせ</Link>
            </div>
            <p className="text-sm text-muted-foreground">
              © 2026 LEADMARK / Lumiq Brain. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
