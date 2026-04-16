import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { ShoppingBag, ArrowLeft } from "lucide-react";
import { useSeoMeta } from "@/hooks/use-seo-meta";

export default function Privacy() {
  useSeoMeta({
    title: "プライバシーポリシー | ESCMS - EC受注一元管理システム",
    description: "ESCMSのプライバシーポリシーです。お客様の個人情報の取り扱い方針についてご確認いただけます。",
    canonical: "https://escms.work/privacy",
    ogType: "website",
    keywords: "ESCMS,プライバシーポリシー,個人情報保護,EC管理システム",
  });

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

          <h1 className="text-3xl md:text-4xl font-bold mb-2">プライバシーポリシー</h1>
          <p className="text-muted-foreground mb-8">Privacy Policy</p>

          <Card>
            <CardContent className="p-6 space-y-8">
              <section>
                <h2 className="text-lg font-semibold mb-3">1. 基本方針</h2>
                <p className="text-muted-foreground leading-relaxed">
                  COOLWORKS株式会社（以下「当社」といいます。）は、お客様の個人情報の重要性を認識し、
                  個人情報の保護に関する法律（個人情報保護法）その他の関連法令を遵守するとともに、
                  以下のプライバシーポリシーに従って、お客様の個人情報を適切に取り扱います。
                </p>
              </section>

              <section>
                <h2 className="text-lg font-semibold mb-3">2. 個人情報の定義</h2>
                <p className="text-muted-foreground leading-relaxed">
                  本プライバシーポリシーにおいて「個人情報」とは、個人情報保護法第2条第1項に定義される
                  「個人情報」、すなわち生存する個人に関する情報であって、当該情報に含まれる氏名、
                  生年月日その他の記述等により特定の個人を識別することができるもの（他の情報と容易に照合することができ、
                  それにより特定の個人を識別することができることとなるものを含む。）を意味します。
                </p>
              </section>

              <section>
                <h2 className="text-lg font-semibold mb-3">3. 個人情報の収集について</h2>
                <p className="text-muted-foreground leading-relaxed mb-3">
                  当社は、以下の場合に個人情報を収集することがあります：
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-4">
                  <li>お客様がサービスにご登録いただく場合</li>
                  <li>お客様が当社にお問い合わせをされる場合</li>
                  <li>お客様がサービスをご利用になる場合</li>
                  <li>その他当社がサービスを提供する上で必要な場合</li>
                </ul>
              </section>

              <section>
                <h2 className="text-lg font-semibold mb-3">4. 個人情報の利用目的</h2>
                <p className="text-muted-foreground leading-relaxed mb-3">
                  当社は、個人情報を以下の目的で利用いたします：
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-4">
                  <li>サービスの提供・運営のため</li>
                  <li>お客様からのお問い合わせに回答するため</li>
                  <li>サービスの改善・向上のため</li>
                  <li>新サービス・機能の開発のため</li>
                  <li>メンテナンス、重要なお知らせなど必要に応じた連絡のため</li>
                  <li>利用規約に違反したユーザーの特定のため</li>
                  <li>上記の利用目的に付随する目的</li>
                </ul>
              </section>

              <section>
                <h2 className="text-lg font-semibold mb-3">5. 個人情報の第三者提供</h2>
                <p className="text-muted-foreground leading-relaxed">
                  当社は、お客様の同意を得ることなく、第三者に個人情報を提供することはありません。
                  ただし、個人情報保護法その他の法令で認められる場合を除きます。
                </p>
              </section>

              <section>
                <h2 className="text-lg font-semibold mb-3">6. 個人情報の開示</h2>
                <p className="text-muted-foreground leading-relaxed">
                  当社は、お客様ご本人から個人情報の開示を求められたときは、お客様ご本人に対し、
                  遅滞なくこれを開示します。ただし、開示することにより次のいずれかに該当する場合は、
                  その全部または一部を開示しないこともあり、開示しない決定をした場合には、
                  その旨を遅滞なく通知します。
                </p>
              </section>

              <section>
                <h2 className="text-lg font-semibold mb-3">7. 個人情報の訂正および削除</h2>
                <p className="text-muted-foreground leading-relaxed">
                  お客様ご本人から個人情報の訂正・追加・削除の要求をいただいた場合には、
                  遅滞なく必要な調査を行い、その結果に基づき、個人情報の内容の訂正・追加・削除を行います。
                </p>
              </section>

              <section>
                <h2 className="text-lg font-semibold mb-3">8. プライバシーポリシーの変更</h2>
                <p className="text-muted-foreground leading-relaxed">
                  本ポリシーの内容は、法令その他本ポリシーに別段の定めのある事項を除いて、
                  お客様に通知することなく、変更することができるものとします。
                  当社が別途定める場合を除いて、変更後のプライバシーポリシーは、
                  本ウェブサイトに掲載したときから効力を生じるものとします。
                </p>
              </section>

              <section>
                <h2 className="text-lg font-semibold mb-3">9. お問い合わせ窓口</h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  本ポリシーに関するお問い合わせは、下記の窓口までお願いいたします。
                </p>
                <div className="bg-muted/50 p-4 rounded-md">
                  <p className="font-medium">COOLWORKS株式会社</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    〒651-0084<br />
                    兵庫県神戸市中央区磯辺通１丁目１番１８号<br />
                    カサベラ国際プラザビル７０７号室
                  </p>
                </div>
              </section>

              <div className="border-t pt-6 text-sm text-muted-foreground">
                <p>制定日：2022年4月20日</p>
                <p className="mt-2">COOLWORKS株式会社</p>
                <p>代表取締役 田中 智一郎</p>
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
