import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { ShoppingBag, ArrowLeft } from "lucide-react";

function Article({ num, title, children }: { num: string; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-base font-bold border-l-4 border-primary pl-3 py-0.5" id={`art${num}`}>
        第{num}条　{title}
      </h2>
      <div className="text-sm text-muted-foreground leading-relaxed space-y-2 pl-4">
        {children}
      </div>
    </section>
  );
}

function Chapter({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <h2 className="text-lg font-bold text-center bg-muted/50 rounded-lg py-2 px-4 border">
        {title}
      </h2>
      {children}
    </div>
  );
}

function Ol({ items }: { items: string[] }) {
  return (
    <ol className="list-decimal list-inside space-y-1.5">
      {items.map((item, i) => <li key={i}>{item}</li>)}
    </ol>
  );
}

function Ul({ items }: { items: string[] }) {
  return (
    <ul className="list-disc list-inside space-y-1.5">
      {items.map((item, i) => <li key={i}>{item}</li>)}
    </ul>
  );
}

export default function AffiliateTerms() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* ─── ヘッダー ─── */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary">
                <ShoppingBag className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="font-bold text-sm">ESCMS</span>
            </div>
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 py-6 sm:py-10">
        <div className="container mx-auto px-4 max-w-3xl">
          <Link href="/affiliate">
            <Button variant="ghost" size="sm" className="mb-6 gap-2 text-muted-foreground hover:text-foreground" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
              紹介キャンペーンページに戻る
            </Button>
          </Link>

          {/* タイトルブロック */}
          <div className="mb-6 sm:mb-8 space-y-1">
            <p className="text-xs text-muted-foreground font-semibold tracking-widest uppercase">ESCMS 一般紹介キャンペーン</p>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold" data-testid="text-page-title">紹介パートナー規約</h1>
            <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs sm:text-sm text-muted-foreground pt-1">
              <span>制定日：2026年3月19日</span>
              <span>運営：Lumiq Brain合同会社</span>
            </div>
          </div>

          {/* 前文 */}
          <div className="mb-6 sm:mb-8 p-3.5 sm:p-4 rounded-xl border bg-muted/30 text-xs sm:text-sm text-muted-foreground leading-relaxed">
            本規約は、Lumiq Brain合同会社（以下「弊社」）が運営するESCMS一般紹介キャンペーン（以下「本キャンペーン」）に参加する紹介パートナーの皆様に適用される規約です。<br />
            お申し込みの前に必ずお読みいただき、内容にご同意のうえお申し込みください。
          </div>

          <div className="space-y-8 sm:space-y-10">

            {/* ─── 総則 ─── */}
            <Chapter title="総則">
              <Article num="1" title="目的">
                <p>本規約は、弊社が提供するEC運営管理システム「ESCMS」の一般紹介キャンペーンにおいて、紹介パートナーとして活動する個人または法人（以下「パートナー」）と弊社との間の権利義務関係を定めることを目的とします。</p>
              </Article>

              <Article num="2" title="定義">
                <p>本規約において使用する用語の定義は、以下のとおりとします。</p>
                <div className="mt-3 rounded-lg border overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted/50 border-b">
                        <th className="text-left py-2.5 px-4 font-semibold whitespace-nowrap w-40">用語</th>
                        <th className="text-left py-2.5 px-4 font-semibold">定義</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        ["本サービス", "弊社が提供するEC運営管理システム「ESCMS」"],
                        ["パートナー", "本規約に同意のうえ、本キャンペーンに申し込み、弊社が登録を承認した個人または法人"],
                        ["紹介先", "パートナーが本サービスへの資料請求をご案内したEC事業者"],
                        ["成果", "紹介先が資料請求後、弊社との面談・成約を経て、ASP接続完了が確認された状態"],
                        ["ASP接続完了", "紹介先がECモール等のASPと本サービスを接続し、弊社が接続完了を確認した状態"],
                        ["承認", "弊社が成果として認定し、報酬支払いの対象と確定した状態"],
                        ["累計承認件数", "パートナーが本キャンペーン参加開始以降に承認された成果の累計件数（月間リセットなし）"],
                      ].map(([term, def]) => (
                        <tr key={term} className="border-b last:border-0">
                          <td className="py-2.5 px-4 font-medium whitespace-nowrap align-top">{term}</td>
                          <td className="py-2.5 px-4 align-top">{def}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Article>

              <Article num="3" title="規約への同意">
                <Ol items={[
                  "パートナーは、本キャンペーンへの申し込みをもって、本規約の全条項に同意したものとみなします。",
                  "未成年者が申し込む場合は、法定代理人の同意を得たうえで申し込むものとします。",
                ]} />
              </Article>
            </Chapter>

            {/* ─── 申込・登録 ─── */}
            <Chapter title="申込・登録">
              <Article num="4" title="申込と登録">
                <Ol items={[
                  "本キャンペーンへの参加を希望する方は、弊社所定の申込フォームに必要事項を入力し、本規約への同意チェックのうえ送信することで申し込むことができます。",
                  "弊社は、申込内容を審査し、登録の可否を判断します。以下に該当する場合、弊社は登録を拒否または取り消すことができます。",
                ]} />
                <Ul items={[
                  "申込内容に虚偽・誤りがある場合",
                  "反社会的勢力またはそれに関連する者であると判断される場合",
                  "過去に本規約違反により登録を取り消されたことがある場合",
                  "その他弊社が不適切と判断した場合",
                ]} />
                <p>3. 登録完了の通知は、弊社よりメールにて行います。</p>
              </Article>

              <Article num="5" title="登録情報の変更">
                <p>パートナーは、氏名・住所・口座情報など登録情報に変更が生じた場合、速やかに弊社所定の方法にて変更手続きを行うものとします。変更手続きの遅延により生じた損害について、弊社は責任を負いません。</p>
              </Article>
            </Chapter>

            {/* ─── パートナーの役割と禁止事項 ─── */}
            <Chapter title="パートナーの役割と禁止事項">
              <Article num="6" title="パートナーの役割">
                <p>パートナーは、本キャンペーンにおいて以下の役割を担います。</p>
                <Ol items={[
                  "ESCMSに興味を持ちそうなEC事業者へ、資料請求につながるご案内を行うこと",
                  "資料請求後の面談・提案・成約・ASP接続支援は弊社が担当するため、パートナーはこれらを担う必要はありません",
                ]} />
                <p>パートナーは、本サービスの代理人・代理店ではなく、独立した紹介者として活動するものとします。</p>
              </Article>

              <Article num="7" title="禁止事項">
                <p>パートナーは、以下の行為を行ってはなりません。</p>
                <Ul items={[
                  "本サービスについて虚偽または誇大な説明を行うこと",
                  "弊社の許可なく、弊社の商標・ロゴ・名称を使用すること",
                  "自己または関係者を紹介先として申告すること（自己紹介・関係者紹介）",
                  "架空または実在しない企業を紹介先として申告すること",
                  "同一企業を複数回にわたって紹介先として申告すること",
                  "報酬取得を目的として、不正な手段で資料請求を誘導すること",
                  "紹介先に対して不当な勧誘・強引な説得を行うこと",
                  "本キャンペーンの内容・報酬条件を第三者へ無断で開示すること",
                  "その他法令または本規約に違反する行為",
                ]} />
                <p>弊社は、上記禁止行為を発見した場合、当該成果の承認取消・報酬没収・登録取消を行うことができます。</p>
              </Article>
            </Chapter>

            {/* ─── 成果の認定 ─── */}
            <Chapter title="成果の認定">
              <Article num="8" title="成果の認定条件">
                <p>弊社は、以下の条件をすべて満たした場合に、成果として承認します。</p>
                <Ol items={[
                  "パートナーが本キャンペーン参加後に紹介先を申告したこと",
                  "紹介先が資料請求後、弊社との面談・成約を経たこと",
                  "紹介先のASP接続完了を弊社が確認できたこと",
                  "当該紹介先が第9条に定める対象外に該当しないこと",
                ]} />
              </Article>

              <Article num="9" title="対象外となるケース">
                <p>以下に該当する紹介先は、成果承認の対象外となります。</p>
                <Ul items={[
                  "申込時点ですでに本サービスを利用している企業",
                  "申込時点ですでに弊社との商談・接触履歴がある企業",
                  "同一企業に対する重複紹介（他のパートナーまたは同一パートナーによる重複）",
                  "第7条に定める禁止事項に該当する方法により紹介された企業",
                  "その他弊社がキャンペーン趣旨に反すると判断した場合",
                ]} />
              </Article>

              <Article num="10" title="事前確認">
                <p>パートナーは、紹介予定の企業が対象外に該当しないか不安な場合、弊社に事前確認を依頼することができます。また、申込後に対象外の可能性がある企業については、弊社よりパートナーへ確認のご連絡をします（申込後48時間以内を目安）。</p>
              </Article>

              <Article num="11" title="承認の取消">
                <p>一度承認した成果であっても、以下の場合は承認を取り消すことができます。</p>
                <Ul items={[
                  "事後的に対象外事由が判明した場合",
                  "禁止事項への該当が事後的に発覚した場合",
                  "紹介先の申告内容に虚偽があった場合",
                ]} />
                <p>承認取消の場合、対応する報酬は支払い対象外となります。すでに支払い済みの場合は返還を求めることがあります。</p>
              </Article>
            </Chapter>

            {/* ─── 報酬 ─── */}
            <Chapter title="報酬">
              <Article num="12" title="報酬設計">
                <p>弊社は、パートナーに対して以下の報酬を支払います。</p>
                <div className="mt-3 rounded-lg border overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted/50 border-b">
                        <th className="text-left py-2.5 px-4 font-semibold">報酬種別</th>
                        <th className="text-left py-2.5 px-4 font-semibold">条件</th>
                        <th className="text-right py-2.5 px-4 font-semibold">金額</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        ["通常報酬", "ASP接続完了が承認された場合（1件ごと）", "10,000円"],
                        ["累計5件達成ボーナス", "累計承認件数が5件に到達した時点（1回限り）", "10,000円"],
                        ["累計10件達成ボーナス", "累計承認件数が10件に到達した時点（1回限り）", "50,000円"],
                      ].map(([type, cond, amount]) => (
                        <tr key={type} className="border-b last:border-0">
                          <td className="py-2.5 px-4 font-medium align-top">{type}</td>
                          <td className="py-2.5 px-4 align-top">{cond}</td>
                          <td className="py-2.5 px-4 text-right font-bold tabular-nums align-top text-primary">{amount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Ol items={[
                  "累計承認件数は、本キャンペーン参加開始以降の総承認件数を集計します。月間リセットはありません。",
                  "各ボーナスは、該当の累計件数に到達した時点で1回のみ発生します。",
                ]} />
              </Article>

              <Article num="13" title="最低支払額と繰越">
                <Ol items={[
                  "承認済み成果報酬の累計額が15,000円以上となった時点で支払い対象となります。",
                  "承認済み成果報酬の累計額が15,000円未満の場合、当月の報酬支払いは行われず、当該報酬は翌月以降へ繰り越されます。",
                  "繰越報酬は、翌月以降に新たな承認報酬と合算し、累計15,000円以上となった時点で支払い対象となります。",
                ]} />
              </Article>

              <Article num="14" title="支払いサイクルと方法">
                <Ol items={[
                  "報酬の支払いサイクルは、毎月末日締め・翌々月10日払いとします。（例）1月中に承認が確定した成果報酬 → 3月10日にお支払い",
                  "支払いは、パートナーが登録した銀行口座への振込により行います。振込手数料は弊社が負担します。",
                  "10日が金融機関の休業日にあたる場合は、翌営業日に支払います。",
                  "パートナーが登録口座情報を誤って登録した場合、または変更手続きを怠ったことにより支払いができなかった場合、弊社は責任を負いません。",
                ]} />
              </Article>

              <Article num="15" title="報酬の失効">
                <p>以下の条件をすべて満たした場合、繰越残高を含む未払い報酬は失効します。</p>
                <Ol items={[
                  "最終承認日から起算して12か月間、新たな承認成果が発生しないこと",
                  "弊社からの失効予告通知（失効の30日前を目安）に対し、パートナーからの応答がないこと",
                ]} />
                <p>失効した報酬について、弊社はいかなる補償も行いません。</p>
              </Article>

              <Article num="16" title="税務処理">
                <p>報酬にかかる税務処理（所得税・消費税等の申告・納税）はパートナー自身の責任において行うものとします。弊社は、法令に基づき必要な源泉徴収を行う場合があります。</p>
              </Article>
            </Chapter>

            {/* ─── 個人情報・秘密保持 ─── */}
            <Chapter title="個人情報・秘密保持">
              <Article num="17" title="個人情報の取り扱い">
                <Ol items={[
                  "弊社は、パートナーおよび紹介先から取得した個人情報を、以下の目的の範囲内で利用します。",
                ]} />
                <Ul items={[
                  "本キャンペーンの運営・報酬管理",
                  "成果確認および重複チェック",
                  "法令に基づく対応",
                ]} />
                <Ol items={[
                  "弊社は、法令に基づく場合を除き、パートナーの同意なく第三者へ個人情報を提供しません。",
                  "パートナーは、紹介先の企業名・担当者情報等を弊社に提供する際、当該情報の取り扱いについて紹介先の同意を得ていることを保証するものとします。",
                ]} />
              </Article>

              <Article num="18" title="秘密保持">
                <p>パートナーは、本キャンペーンの参加を通じて知り得た以下の情報を、弊社の事前承諾なく第三者へ開示・漏洩してはなりません。</p>
                <Ul items={[
                  "報酬条件・ボーナス設計の詳細",
                  "弊社との商談内容・成約条件",
                  "紹介先の企業情報・商談進捗",
                  "その他弊社が秘密として指定した情報",
                ]} />
                <p>本条の義務は、本キャンペーン終了後も引き続き有効とします。</p>
              </Article>
            </Chapter>

            {/* ─── 登録取消・終了 ─── */}
            <Chapter title="登録取消・終了">
              <Article num="19" title="パートナーによる退会">
                <p>パートナーは、弊社所定の方法により、いつでも本キャンペーンから退会することができます。退会時点で繰越残高が15,000円以上の場合は、翌々月10日の支払いサイクルにて精算します。15,000円未満の繰越残高は、退会と同時に失効します。</p>
              </Article>

              <Article num="20" title="弊社による登録取消">
                <p>弊社は、パートナーが以下のいずれかに該当する場合、事前通知なく登録を取り消すことができます。</p>
                <Ul items={[
                  "本規約の条項に違反した場合",
                  "第7条に定める禁止事項を行った場合",
                  "申込内容に虚偽があったことが判明した場合",
                  "反社会的勢力またはそれに関連する者であることが判明した場合",
                  "その他弊社が継続困難と判断した場合",
                ]} />
                <p>登録取消の場合、承認済みの未払い報酬は弊社の判断により支払いを留保または没収することができます。</p>
              </Article>

              <Article num="21" title="キャンペーンの終了・変更">
                <Ol items={[
                  "弊社は、本キャンペーンをいつでも終了・変更することができます。終了・変更の際は、パートナーへ少なくとも30日前までにメールにて通知します。",
                  "キャンペーン終了時点で承認済みの未払い報酬は、最終支払いサイクルにて精算します（最低支払額の条件は終了時に免除します）。",
                ]} />
              </Article>
            </Chapter>

            {/* ─── 免責・その他 ─── */}
            <Chapter title="免責・その他">
              <Article num="22" title="免責事項">
                <Ol items={[
                  "弊社は、以下について一切の保証を行いません。",
                ]} />
                <Ul items={[
                  "紹介先が必ず成約・ASP接続完了まで進むこと",
                  "パートナーが一定の報酬を得られること",
                  "本サービスの内容・機能・提供条件が変更されないこと",
                ]} />
                <p>2. 弊社の故意または重大な過失による場合を除き、弊社がパートナーに対して負う損害賠償の上限は、当該損害発生前3か月間に弊社がパートナーへ支払った報酬総額を上限とします。</p>
              </Article>

              <Article num="23" title="規約の変更">
                <Ol items={[
                  "弊社は、本規約を変更することができます。変更の際は、弊社ウェブサイトへの掲載またはメールにより、変更内容と変更日を通知します。",
                  "変更日以降に本キャンペーンを継続して利用したパートナーは、変更後の規約に同意したものとみなします。",
                ]} />
              </Article>

              <Article num="24" title="準拠法・管轄">
                <Ol items={[
                  "本規約は日本法に準拠し、日本法に従って解釈されます。",
                  "本規約に関する一切の紛争については、神戸地方裁判所を第一審の専属的合意管轄裁判所とします。",
                ]} />
              </Article>

              <Article num="25" title="協議">
                <p>本規約に定めのない事項または本規約の解釈に疑義が生じた場合は、弊社とパートナーが誠意をもって協議し、解決するものとします。</p>
              </Article>
            </Chapter>

          </div>

          {/* フッター情報 */}
          <div className="mt-10 pt-6 border-t text-center space-y-2">
            <p className="text-sm text-muted-foreground">制定日：2026年3月19日</p>
            <p className="text-sm font-medium">Lumiq Brain合同会社</p>
            <div className="pt-4">
              <Link href="/affiliate">
                <Button variant="outline" size="sm" className="gap-2">
                  <ArrowLeft className="h-4 w-4" />
                  一般紹介キャンペーンページに戻る
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </main>

      {/* ─── フッター ─── */}
      <footer className="border-t py-6 bg-muted/20">
        <div className="max-w-3xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <p>© 2025 ESCMS / Lumiq Brain合同会社</p>
          <div className="flex gap-4">
            <Link href="/privacy"><span className="hover:text-foreground cursor-pointer transition-colors">プライバシーポリシー</span></Link>
            <Link href="/terms"><span className="hover:text-foreground cursor-pointer transition-colors">利用規約</span></Link>
            <Link href="/tokusho"><span className="hover:text-foreground cursor-pointer transition-colors">特定商取引法</span></Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
