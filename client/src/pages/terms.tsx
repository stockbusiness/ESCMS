import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { ShoppingBag, ArrowLeft } from "lucide-react";
import { useSeoMeta } from "@/hooks/use-seo-meta";

export default function Terms() {
  useSeoMeta({
    title: "利用規約 | ESCMS - EC受注一元管理システム",
    description: "ESCMSの利用規約です。サービスのご利用にあたり、本規約をお読みいただき同意の上でご登録ください。",
    canonical: "https://escms.work/terms",
    ogType: "website",
    keywords: "ESCMS,利用規約,EC管理システム,サービス規約",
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

          <h1 className="text-3xl md:text-4xl font-bold mb-2">利用規約</h1>
          <p className="text-muted-foreground mb-8">Terms of Service</p>

          <Card>
            <CardContent className="p-6 space-y-8">
              <section>
                <h2 className="text-lg font-semibold mb-3">第1条（適用）</h2>
                <p className="text-muted-foreground leading-relaxed">
                  本規約は、COOLWORKS株式会社（以下「当社」といいます。）が提供するサービス
                  （以下「本サービス」といいます。）の利用条件を定めるものです。
                  登録ユーザーの皆さま（以下「ユーザー」といいます。）には、
                  本規約に従って、本サービスをご利用いただきます。
                </p>
              </section>

              <section>
                <h2 className="text-lg font-semibold mb-3">第2条（利用登録）</h2>
                <p className="text-muted-foreground leading-relaxed mb-3">
                  1. 本サービスにおいては、登録希望者が本規約に同意の上、当社の定める方法によって利用登録を申請し、
                  当社がこれを承認することによって、利用登録が完了するものとします。
                </p>
                <p className="text-muted-foreground leading-relaxed mb-3">
                  2. 当社は、利用登録の申請者に以下の事由があると判断した場合、
                  利用登録の申請を承認しないことがあり、その理由については一切の開示義務を負わないものとします。
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-4">
                  <li>利用登録の申請に際して虚偽の事項を届け出た場合</li>
                  <li>本規約に違反したことがある者からの申請である場合</li>
                  <li>その他、当社が利用登録を相当でないと判断した場合</li>
                </ul>
              </section>

              <section>
                <h2 className="text-lg font-semibold mb-3">第3条（ユーザーIDおよびパスワードの管理）</h2>
                <p className="text-muted-foreground leading-relaxed mb-2">
                  1. ユーザーは、自己の責任において、本サービスのユーザーIDおよびパスワードを適切に管理するものとします。
                </p>
                <p className="text-muted-foreground leading-relaxed mb-2">
                  2. ユーザーは、いかなる場合にも、ユーザーIDおよびパスワードを第三者に譲渡または貸与し、
                  もしくは第三者と共用することはできません。
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  3. 当社は、ユーザーIDとパスワードの組み合わせが登録情報と一致してログインされた場合には、
                  そのユーザーIDを登録しているユーザー自身による利用とみなします。
                </p>
              </section>

              <section>
                <h2 className="text-lg font-semibold mb-3">第4条（禁止事項）</h2>
                <p className="text-muted-foreground leading-relaxed mb-3">
                  ユーザーは、本サービスの利用にあたり、以下の行為をしてはなりません。
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-4">
                  <li>法令または公序良俗に違反する行為</li>
                  <li>犯罪行為に関連する行為</li>
                  <li>本サービスの内容等、本サービスに含まれる著作権、商標権ほか知的財産権を侵害する行為</li>
                  <li>当社、ほかのユーザー、またはその他第三者のサーバーまたはネットワークの機能を破壊したり、妨害したりする行為</li>
                  <li>本サービスによって得られた情報を商業的に利用する行為</li>
                  <li>当社のサービスの運営を妨害するおそれのある行為</li>
                  <li>不正アクセスをし、またはこれを試みる行為</li>
                  <li>他のユーザーに関する個人情報等を収集または蓄積する行為</li>
                  <li>不正な目的を持って本サービスを利用する行為</li>
                  <li>本サービスの他のユーザーまたはその他の第三者に不利益、損害、不快感を与える行為</li>
                  <li>その他、当社が不適切と判断する行為</li>
                </ul>
              </section>

              <section>
                <h2 className="text-lg font-semibold mb-3">第5条（本サービスの提供の停止等）</h2>
                <p className="text-muted-foreground leading-relaxed mb-3">
                  1. 当社は、以下のいずれかの事由があると判断した場合、ユーザーに事前に通知することなく
                  本サービスの全部または一部の提供を停止または中断することができるものとします。
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-4 mb-3">
                  <li>本サービスにかかるコンピュータシステムの保守点検または更新を行う場合</li>
                  <li>地震、落雷、火災、停電または天災などの不可抗力により、本サービスの提供が困難となった場合</li>
                  <li>コンピュータまたは通信回線等が事故により停止した場合</li>
                  <li>その他、当社が本サービスの提供が困難と判断した場合</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed">
                  2. 当社は、本サービスの提供の停止または中断により、ユーザーまたは第三者が被ったいかなる不利益または損害についても、
                  一切の責任を負わないものとします。
                </p>
              </section>

              <section>
                <h2 className="text-lg font-semibold mb-3">第6条（利用制限および登録抹消）</h2>
                <p className="text-muted-foreground leading-relaxed mb-3">
                  1. 当社は、ユーザーが以下のいずれかに該当する場合には、事前の通知なく、
                  ユーザーに対して、本サービスの全部もしくは一部の利用を制限し、
                  またはユーザーとしての登録を抹消することができるものとします。
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-4 mb-3">
                  <li>本規約のいずれかの条項に違反した場合</li>
                  <li>登録事項に虚偽の事実があることが判明した場合</li>
                  <li>料金等の支払債務の不履行があった場合</li>
                  <li>当社からの連絡に対し、一定期間返答がない場合</li>
                  <li>本サービスについて、最終の利用から一定期間利用がない場合</li>
                  <li>その他、当社が本サービスの利用を適当でないと判断した場合</li>
                </ul>
                <p className="text-muted-foreground leading-relaxed">
                  2. 当社は、本条に基づき当社が行った行為によりユーザーに生じた損害について、一切の責任を負いません。
                </p>
              </section>

              <section>
                <h2 className="text-lg font-semibold mb-3">第7条（保証の否認および免責事項）</h2>
                <p className="text-muted-foreground leading-relaxed mb-2">
                  1. 当社は、本サービスに事実上または法律上の瑕疵（安全性、信頼性、正確性、完全性、有効性、
                  特定の目的への適合性、セキュリティなどに関する欠陥、エラーやバグ、権利侵害などを含みます。）が
                  ないことを明示的にも黙示的にも保証しておりません。
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  2. 当社は、本サービスに起因してユーザーに生じたあらゆる損害について一切の責任を負いません。
                  ただし、本サービスに関する当社とユーザーとの間の契約（本規約を含みます。）が
                  消費者契約法に定める消費者契約となる場合、この免責規定は適用されません。
                </p>
              </section>

              <section>
                <h2 className="text-lg font-semibold mb-3">第8条（サービス内容の変更等）</h2>
                <p className="text-muted-foreground leading-relaxed">
                  当社は、ユーザーに通知することなく、本サービスの内容を変更しまたは本サービスの提供を中止することができるものとし、
                  これによってユーザーに生じた損害について一切の責任を負いません。
                </p>
              </section>

              <section>
                <h2 className="text-lg font-semibold mb-3">第9条（利用規約の変更）</h2>
                <p className="text-muted-foreground leading-relaxed">
                  当社は、必要と判断した場合には、ユーザーに通知することなくいつでも本規約を変更することができるものとします。
                  なお、本規約の変更後、本サービスの利用を開始した場合には、当該ユーザーは変更後の規約に同意したものとみなします。
                </p>
              </section>

              <section>
                <h2 className="text-lg font-semibold mb-3">第10条（個人情報の取扱い）</h2>
                <p className="text-muted-foreground leading-relaxed">
                  当社は、本サービスの利用によって取得する個人情報については、当社「プライバシーポリシー」に従い適切に取り扱うものとします。
                </p>
              </section>

              <section>
                <h2 className="text-lg font-semibold mb-3">第11条（準拠法・裁判管轄）</h2>
                <p className="text-muted-foreground leading-relaxed">
                  本規約の解釈にあたっては、日本法を準拠法とします。
                  本サービスに関して紛争が生じた場合には、当社の本店所在地を管轄する裁判所を専属的合意管轄とします。
                </p>
              </section>

              <div className="border-t pt-6 text-sm text-muted-foreground">
                <p>制定日：2022年4月20日</p>
                <p className="mt-2">COOLWORKS株式会社</p>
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
