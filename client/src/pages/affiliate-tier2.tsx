import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  ShoppingBag, ArrowRight, Banknote, Users, Gift, Trophy,
  CircleCheckBig, ChevronRight, Info, XCircle, CheckCircle,
  Layers, Star, Zap,
} from "lucide-react";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-center mb-2.5">
      <span className="inline-block text-xs font-semibold tracking-widest text-amber-600 dark:text-amber-500 uppercase border border-amber-500/30 rounded-full px-4 py-1 bg-amber-50 dark:bg-amber-500/10">
        {children}
      </span>
    </div>
  );
}

export default function AffiliateTier2() {
  const scrollToContact = () => {
    document.getElementById("contact-section")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* ─── ヘッダー ─── */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary">
                <ShoppingBag className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="font-bold text-sm">ESCMS</span>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Badge variant="outline" className="text-xs border-amber-500/50 text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 hidden sm:inline-flex">
              パートナー限定
            </Badge>
          </div>
        </div>
      </header>

      {/* ─── HERO ─── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-amber-50 via-background to-background dark:from-amber-500/5 pt-10 pb-12 sm:pt-16 sm:pb-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <Badge className="mb-4 bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-500/30 hover:bg-amber-100 text-xs font-semibold tracking-wide px-3 py-1" data-testid="badge-hero">
            パートナー様限定・追加報酬制度
          </Badge>
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold leading-tight mb-4 text-foreground" data-testid="text-hero-title">
            2ティア報酬制度
            <br />
            <span className="text-amber-600 dark:text-amber-400">のご案内</span>
          </h1>
          <p className="text-muted-foreground text-sm sm:text-lg max-w-2xl mx-auto mb-2.5 leading-relaxed">
            本資料は、ESCMSキャンペーンに登録済みのパートナー様向けの案内です。
          </p>
          <p className="text-foreground font-semibold text-sm sm:text-base mb-8">
            新しいパートナーを紹介し、その方が初回成果を達成したら
            <span className="text-amber-600 dark:text-amber-400 text-lg sm:text-xl font-bold mx-1.5">5,000円</span>
            追加でお支払いします。
          </p>

          {/* 報酬サマリーカード */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3 max-w-sm sm:max-w-xl mx-auto mb-6">
            {[
              { icon: Banknote, label: "通常報酬", value: "¥10,000/件", sub: "EC事業者紹介" },
              { icon: Users, label: "2ティア報酬", value: "¥5,000/人", sub: "初回成果時1回" },
              { icon: Gift, label: "組み合わせで", value: "最大化可能", sub: "上限件数なし" },
            ].map(({ icon: Icon, label, value, sub }) => (
              <div key={label} className="bg-card border rounded-xl py-3 px-2 sm:py-4 sm:px-3 text-center shadow-sm" data-testid={`card-stat-${label}`}>
                <Icon className="h-4 w-4 sm:h-5 sm:w-5 text-amber-500 mx-auto mb-1" />
                <p className="text-[9px] sm:text-[10px] text-muted-foreground mb-0.5 leading-tight">{label}</p>
                <p className="text-xs sm:text-sm font-bold">{value}</p>
                <p className="text-[9px] sm:text-[10px] text-muted-foreground mt-0.5 hidden sm:block">{sub}</p>
              </div>
            ))}
          </div>

          <p className="text-xs text-muted-foreground">
            <Info className="h-3.5 w-3.5 inline mr-1 align-middle" />
            一般LPには掲載していないパートナー限定の追加報酬制度です。
          </p>
        </div>
      </section>

      {/* ─── 2ティア報酬とは ─── */}
      <section className="py-10 sm:py-16 border-t">
        <div className="max-w-4xl mx-auto px-4">
          <SectionLabel>2ティア報酬とは</SectionLabel>
          <h2 className="text-xl sm:text-2xl font-bold text-center mb-6 sm:mb-10">通常の紹介報酬と組み合わせて<br className="hidden sm:block" />報酬を最大化できます</h2>

          <div className="grid sm:grid-cols-3 gap-3 sm:gap-4">
            {[
              {
                icon: Banknote,
                label: "通常の紹介報酬",
                sub: "EC事業者への紹介",
                value: "ASP接続完了1件 → 10,000円",
                color: "text-primary",
                bg: "bg-primary/10",
              },
              {
                icon: Users,
                label: "2ティア報酬",
                sub: "パートナーへの紹介",
                value: "紹介パートナーの初回成果達成時 → 5,000円",
                color: "text-amber-600 dark:text-amber-400",
                bg: "bg-amber-100 dark:bg-amber-500/15",
              },
              {
                icon: Trophy,
                label: "合計で得られる報酬",
                sub: "両方を組み合わせ",
                value: "両方を組み合わせて報酬を最大化できます",
                color: "text-emerald-600 dark:text-emerald-400",
                bg: "bg-emerald-50 dark:bg-emerald-500/10",
              },
            ].map(({ icon: Icon, label, sub, value, color, bg }) => (
              <Card key={label} className="overflow-hidden" data-testid={`card-type-${label}`}>
                <CardContent className="p-4 sm:p-5">
                  <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center mb-3`}>
                    <Icon className={`h-5 w-5 ${color}`} />
                  </div>
                  <p className={`text-xs font-bold mb-0.5 ${color}`}>{label}</p>
                  <p className="text-[10px] text-muted-foreground mb-2">{sub}</p>
                  <p className="text-sm leading-relaxed font-medium">{value}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ─── 仕組みとSTEP ─── */}
      <section className="py-10 sm:py-16 bg-muted/30 border-t">
        <div className="max-w-4xl mx-auto px-4">
          <SectionLabel>報酬が発生する流れ</SectionLabel>
          <h2 className="text-xl sm:text-2xl font-bold text-center mb-6 sm:mb-10">仕組みと条件</h2>

          <div className="space-y-2.5 sm:space-y-3 max-w-2xl mx-auto">
            {[
              {
                step: "STEP 1",
                title: "専用紹介リンクまたは紹介コードを使って、新しいパートナー候補にキャンペーンを案内する",
                you: true,
              },
              {
                step: "STEP 2",
                title: "紹介された方がキャンペーンに登録する",
                note: "登録時に紹介者として記録されます",
                you: true,
              },
              {
                step: "STEP 3",
                title: "紹介した方（子パートナー）がEC事業者への紹介で初回承認成果を達成する",
                you: false,
              },
              {
                step: "STEP 4",
                title: "あなた（親パートナー）に5,000円が支払われる",
                note: "通常の支払いサイクルに合算",
                you: true,
                highlight: true,
              },
            ].map(({ step, title, note, you, highlight }, i) => (
              <div key={step} className="flex gap-2.5 sm:gap-4 items-start" data-testid={`item-step-${i + 1}`}>
                <div className={`flex-shrink-0 w-16 sm:w-20 text-center rounded-lg py-2 text-[10px] sm:text-xs font-bold ${highlight ? "bg-amber-500 text-white" : you ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground border"}`}>
                  {step}
                </div>
                <div className={`flex-1 border rounded-xl p-3 sm:p-4 ${highlight ? "bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30" : "bg-card"}`}>
                  <p className="text-xs sm:text-sm font-medium leading-relaxed">{title}</p>
                  {note && <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">{note}</p>}
                  {!you && !highlight && <p className="text-[10px] text-primary mt-1 font-medium">子パートナーが対応</p>}
                  {highlight && <p className="text-[10px] text-amber-600 dark:text-amber-400 mt-1 font-bold">2ティア報酬が発生！</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── 報酬条件の詳細 ─── */}
      <section className="py-10 sm:py-16 border-t">
        <div className="max-w-4xl mx-auto px-4">
          <SectionLabel>報酬条件の詳細</SectionLabel>
          <h2 className="text-xl sm:text-2xl font-bold text-center mb-6 sm:mb-10">条件を確認する</h2>

          <div className="grid sm:grid-cols-2 gap-2 sm:gap-4">
            {[
              { label: "報酬金額", value: "5,000円（1人の紹介パートナーにつき1回限り）" },
              { label: "発生タイミング", value: "子パートナーの初回ASP接続完了承認時" },
              { label: "階層制限", value: "1階層のみ。紹介した方がさらに別の方を紹介しても、あなたへの追加報酬は発生しない" },
              { label: "上限", value: "紹介できるパートナー数に上限はない。紹介した人数分だけ2ティア報酬が積み上がる" },
              { label: "支払い", value: "通常報酬と合算して毎月末締め・翌々月10日払い（最低支払額15,000円のルールも同様に適用）" },
            ].map(({ label, value }) => (
              <div key={label} className="p-3.5 sm:p-4 rounded-xl border bg-card" data-testid={`item-condition-${label}`}>
                <div className="flex items-start gap-2">
                  <ChevronRight className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-amber-600 dark:text-amber-400 mb-1">{label}</p>
                    <p className="text-xs sm:text-sm leading-relaxed">{value}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── 対象外 ─── */}
      <section className="py-10 sm:py-16 bg-destructive/5 border-t border-destructive/10">
        <div className="max-w-4xl mx-auto px-4">
          <SectionLabel>対象外となるケース</SectionLabel>
          <h2 className="text-xl sm:text-2xl font-bold text-center mb-2 sm:mb-3">以下のケースは対象外です</h2>
          <p className="text-center text-xs sm:text-sm text-muted-foreground mb-6 sm:mb-8">
            規約違反と判断された場合は報酬没収・登録取消の対象となります。
          </p>
          <div className="grid sm:grid-cols-2 gap-2 sm:gap-3 max-w-2xl mx-auto">
            {[
              "自己紹介（自分自身を子パートナーとして登録すること）",
              "家族・関係者など実質的に同一人物による複数登録",
              "名義を変えた重複アカウントの作成",
              "実態のないアカウントや架空の登録",
              "子パートナーの登録だけで成果がない場合（成果確定まで報酬は発生しない）",
            ].map((item) => (
              <div key={item} className="flex items-start gap-2.5 p-3.5 rounded-xl border bg-card border-destructive/20" data-testid="item-excluded">
                <XCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                <span className="text-xs sm:text-sm leading-relaxed">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── 報酬シミュレーション ─── */}
      <section className="py-10 sm:py-16 border-t">
        <div className="max-w-4xl mx-auto px-4">
          <SectionLabel>報酬シミュレーション</SectionLabel>
          <h2 className="text-xl sm:text-2xl font-bold text-center mb-6 sm:mb-10">2ティアを組み合わせると報酬が積み上がります</h2>

          {/* シミュレーション①: 月間 */}
          <div className="mb-6 sm:mb-8">
            <h3 className="text-sm font-bold text-muted-foreground mb-3 text-center">【例①】月間活動シミュレーション</h3>
            {/* モバイル: カード / デスクトップ: テーブル */}
            <div className="sm:hidden space-y-2">
              {[
                { activity: "EC事業者を2件紹介・承認", reward: "¥20,000", note: "通常報酬" },
                { activity: "新規パートナー3名を紹介・全員初回成果達成", reward: "¥15,000", note: "2ティア報酬（¥5,000×3名）" },
              ].map(({ activity, reward, note }) => (
                <div key={note} className="rounded-xl border bg-card p-4" data-testid={`sim-item-${note}`}>
                  <p className="text-xs text-muted-foreground mb-1">{note}</p>
                  <p className="text-sm font-medium mb-2 leading-relaxed">{activity}</p>
                  <p className="text-base font-bold text-primary tabular-nums">{reward}</p>
                </div>
              ))}
              <div className="rounded-xl border-2 border-amber-400 bg-amber-50 dark:bg-amber-500/10 p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-amber-600 dark:text-amber-400">合計（1サイクル）</p>
                  <p className="text-xs text-muted-foreground">1回の支払いサイクルで受取可能</p>
                </div>
                <p className="text-xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">¥35,000</p>
              </div>
            </div>
            <div className="hidden sm:block overflow-x-auto rounded-xl border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/50 border-b">
                    <th className="text-left py-3 px-4 font-semibold">活動内容</th>
                    <th className="text-right py-3 px-4 font-semibold">報酬</th>
                    <th className="text-left py-3 px-4 font-semibold">備考</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { activity: "EC事業者を2件紹介・承認", reward: "¥20,000", note: "通常報酬" },
                    { activity: "新規パートナー3名を紹介・全員初回成果達成", reward: "¥15,000", note: "2ティア報酬（¥5,000×3名）" },
                  ].map(({ activity, reward, note }) => (
                    <tr key={note} className="border-b last:border-0">
                      <td className="py-3.5 px-4">{activity}</td>
                      <td className="py-3.5 px-4 text-right font-semibold tabular-nums">{reward}</td>
                      <td className="py-3.5 px-4 text-muted-foreground text-xs">{note}</td>
                    </tr>
                  ))}
                  <tr className="bg-amber-50 dark:bg-amber-500/10 border-t-2 border-amber-300 dark:border-amber-500/40">
                    <td className="py-3.5 px-4 font-bold">合計</td>
                    <td className="py-3.5 px-4 text-right font-bold text-amber-600 dark:text-amber-400 text-base tabular-nums">¥35,000</td>
                    <td className="py-3.5 px-4 text-xs text-muted-foreground">1回の支払いサイクルで受取可能</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* シミュレーション②: 累計 */}
          <div>
            <h3 className="text-sm font-bold text-muted-foreground mb-3 text-center">【例②】累計活動シミュレーション</h3>
            <div className="rounded-xl border-2 border-amber-400 bg-amber-50 dark:bg-amber-500/10 p-4 sm:p-6" data-testid="card-sim-total">
              <p className="text-xs sm:text-sm text-muted-foreground mb-4 text-center">累計EC事業者10件承認 ＋ パートナー5名紹介・全員初回成果達成</p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6 text-center">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">通常報酬（累計10件）</p>
                  <p className="text-2xl sm:text-3xl font-bold text-primary tabular-nums">¥160,000</p>
                </div>
                <div className="text-2xl font-bold text-muted-foreground">＋</div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">2ティア報酬（5名分）</p>
                  <p className="text-2xl sm:text-3xl font-bold text-amber-500 tabular-nums">¥25,000</p>
                </div>
                <div className="text-2xl font-bold text-muted-foreground">=</div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">累計合計</p>
                  <p className="text-3xl sm:text-4xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">¥185,000</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── FAQ ─── */}
      <section className="py-10 sm:py-16 bg-muted/30 border-t">
        <div className="max-w-3xl mx-auto px-4">
          <SectionLabel>よくある質問</SectionLabel>
          <h2 className="text-xl sm:text-2xl font-bold text-center mb-5 sm:mb-8">FAQ</h2>
          <Accordion type="single" collapsible className="space-y-2">
            {[
              {
                q: "紹介したパートナーが何件成果を出しても、2ティア報酬は1回だけですか？",
                a: "はい。1人の子パートナーにつき、初回成果時の1回のみです。2件目以降の成果に対して2ティア報酬は発生しません。",
              },
              {
                q: "紹介できるパートナーの人数に上限はありますか？",
                a: "ありません。紹介した人数分だけ2ティア報酬が積み上がります。",
              },
              {
                q: "子パートナーが登録しただけで報酬は発生しますか？",
                a: "発生しません。子パートナーが実際にEC事業者への紹介で初回承認成果を達成した時点で報酬が発生します。",
              },
              {
                q: "2ティア報酬も最低支払額15,000円の対象ですか？",
                a: "はい。通常報酬と合算して累計15,000円以上になった時点で支払い対象となります。支払いサイクルも同じく毎月末締め・翌々月10日払いです。",
              },
              {
                q: "この制度はいつまで続きますか？",
                a: "現時点では終了予定はありませんが、弊社の判断により変更・終了する場合があります。変更・終了の際はメールにてご連絡します。",
              },
            ].map(({ q, a }, i) => (
              <AccordionItem key={i} value={`item-${i}`} className="bg-card border rounded-xl px-1 overflow-hidden" data-testid={`faq-item-${i}`}>
                <AccordionTrigger className="px-4 py-3.5 sm:py-4 text-sm font-medium text-left hover:no-underline [&>svg]:shrink-0">
                  <span className="text-amber-600 dark:text-amber-400 font-bold mr-2 shrink-0">Q.</span>
                  <span className="flex-1 text-left leading-relaxed">{q}</span>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-3.5 sm:pb-4">
                  <div className="flex gap-2">
                    <span className="text-muted-foreground font-bold shrink-0 text-sm">A.</span>
                    <p className="text-sm text-muted-foreground leading-relaxed">{a}</p>
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* ─── CTA ─── */}
      <section id="contact-section" className="py-10 sm:py-16 border-t bg-gradient-to-br from-amber-50 via-background to-background dark:from-amber-500/5">
        <div className="max-w-xl mx-auto px-4 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-500/15 mx-auto mb-4">
            <Users className="h-7 w-7 text-amber-600 dark:text-amber-400" />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold mb-3">新しいパートナーを仲間に増やしてください</h2>
          <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed mb-6 max-w-md mx-auto">
            ESCMSは24機能すべて無料。「無料で使えるツールを紹介するだけで成果報酬が得られる」——この魅力を、ぜひ周囲の発信者・アフィリエイターにも伝えていただけると嬉しいです。
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/affiliate">
              <Button variant="outline" className="w-full sm:w-auto gap-2" data-testid="button-to-lp">
                一般紹介LP（参考用）を見る
              </Button>
            </Link>
            <Link href="/contact">
              <Button className="w-full sm:w-auto bg-amber-500 hover:bg-amber-600 text-white gap-2 shadow-md" data-testid="button-contact">
                ご不明点はお問い合わせ
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
          <p className="text-xs text-muted-foreground mt-4">
            <Info className="h-3.5 w-3.5 inline mr-1 align-middle" />
            ご不明点はいつでも弊社サポートまでご連絡ください。
          </p>
        </div>
      </section>

      {/* ─── フッター ─── */}
      <footer className="border-t py-6 bg-muted/20">
        <div className="max-w-5xl mx-auto px-4 flex flex-col items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary">
              <ShoppingBag className="h-3.5 w-3.5 text-primary-foreground" />
            </div>
            <span className="font-bold text-sm">ESCMS</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
            <Link href="/affiliate"><span className="hover:text-foreground cursor-pointer transition-colors font-medium">一般紹介キャンペーン</span></Link>
            <Link href="/affiliate-terms"><span className="hover:text-foreground cursor-pointer transition-colors">紹介パートナー規約</span></Link>
            <Link href="/privacy"><span className="hover:text-foreground cursor-pointer transition-colors">プライバシーポリシー</span></Link>
            <Link href="/terms"><span className="hover:text-foreground cursor-pointer transition-colors">利用規約</span></Link>
            <Link href="/contact"><span className="hover:text-foreground cursor-pointer transition-colors">お問い合わせ</span></Link>
          </div>
          <p className="text-xs text-muted-foreground">© 2025 ESCMS / Lumiq Brain合同会社</p>
        </div>
      </footer>
    </div>
  );
}
