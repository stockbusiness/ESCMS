import { useParams } from "wouter";
import { MangaSeriesPage, SeriesConfig } from "@/components/manga-series-page";

const config: SeriesConfig = {
  slug: "law",
  seriesTitle: "マンガでわかる ECと法律",
  seriesDescription: "特定商取引法・景品表示法・個人情報保護法…EC事業者が知っておくべき法律を4コマ漫画でわかりやすく解説。",
  accentClass: "bg-indigo-600",
  accentBg: "bg-indigo-50",
  accentBorder: "border-indigo-200",
  accentText: "text-indigo-600",
  accentHover: "hover:border-indigo-400",
  episodes: [
    {
      id: 1,
      title: "特定商取引法って何？",
      subtitle: "EC事業者が必ず守らなければならない表記義務",
      keywords: "特定商取引法,EC法律,通販法,表記義務,EC規制,ESCMS",
      available: true,
      panels: [
        { img: "/manga/law/ep01p1.png", dialogue: "特商法の表記って\n何を書けばいいの？", title: "「特定商取引法に基づく表記って何を書けばいい？」", desc: "EC事業者は「特定商取引法に基づく表記」ページを必ず設置しなければなりません。会社名・住所・電話番号・返品条件など14項目の記載が義務です。" },
        { img: "/manga/law/ep01p2.png", dialogue: "記載漏れで\n行政指導を受けた！", title: "「記載漏れで行政指導を受けた事業者もいる」", desc: "特商法の表記が不備だと、消費者庁から行政指導・業務改善命令・最悪の場合は業務停止命令を受けるリスクがあります。実際に事業者が処分された事例も。" },
        { img: "/manga/law/ep01p3.png", dialogue: "管理画面から\n簡単に設定完了！", title: "ESCMSの管理画面で特商法表記を簡単設定！", desc: "ESCMSの管理画面から特定商取引法の表記内容を入力するだけで、全ページに自動で表示されます。法律が改正されても管理画面から即座に更新可能。" },
        { img: "/manga/law/ep01p4.png", dialogue: "法律を守ることが\n顧客信頼の基盤！", title: "「法律を守ることが顧客信頼の基盤になる」", desc: "特商法の表記をしっかり整備することで、顧客から信頼されるEC事業者に。法令遵守はコンプライアンスであり、ブランド価値向上にもつながります。" },
      ],
    },
    {
      id: 2,
      title: "景品表示法の落とし穴",
      subtitle: "「最大◯%OFF」の正しい使い方",
      keywords: "景品表示法,EC広告,二重価格,優良誤認,販促規制,ESCMS",
      available: true,
      panels: [
        { img: "/manga/law/ep02p1.png", dialogue: "「最大50%OFF！」\nって書いたら違法に！", title: "「最大50%OFF！」って書いたら違法になった...」", desc: "セールの告知で「最大50%OFF」と書いたが、実際に50%引きの商品は1品だけだった。これは景品表示法の「優良誤認表示」に当たる可能性があります。" },
        { img: "/manga/law/ep02p2.png", dialogue: "二重価格表示にも\n規制があるの？", title: "「二重価格表示も規制があるって知ってた？」", desc: "「定価10,000円→5,000円」という二重価格表示は、根拠のない定価を使うと違法。実際に一定期間販売した実績のある価格でないと使えません。" },
        { img: "/manga/law/ep02p3.png", dialogue: "適法な販促表現の\nチェックリスト！", title: "適法な販促表現のチェックリスト！", desc: "①「最大」「最安」の根拠を明確にする ②二重価格は過去8週間以上の実販売価格を使う ③比較対象を明確にする。ESCMSで販促施策の記録も管理できます。" },
        { img: "/manga/law/ep02p4.png", dialogue: "適切な表現を使えば\n強力な販促になる！", title: "「適法な表現を使いこなせば強力な販促ができる」", desc: "法律を理解した上で適切な表現を使えば、消費者に響く強力な販促メッセージになります。「安さの根拠」を明確にすることが信頼につながります。" },
      ],
    },
    {
      id: 3,
      title: "個人情報は宝であり責任",
      subtitle: "顧客データの正しい管理と利用",
      keywords: "個人情報保護法,個人情報,EC顧客データ,情報漏洩,プライバシー,ESCMS",
      available: true,
      panels: [
        { img: "/manga/law/ep03p1.png", dialogue: "顧客情報が流出したら\nどうなるの？", title: "「顧客情報が流出したらどうなるの？」", desc: "EC事業者は顧客の氏名・住所・クレジットカード情報などの個人情報を扱います。万が一流出した場合、法的責任・損害賠償・信頼失墜という甚大な被害が生じます。" },
        { img: "/manga/law/ep03p2.png", dialogue: "従業員がUSBで\nデータを持ち出した！", title: "「従業員がUSBで顧客データを持ち出していた」", desc: "2024年改正個人情報保護法では、従業員による不正持ち出しも厳しく規制。適切なアクセス権限管理・ログ管理・従業員教育が事業者に求められます。" },
        { img: "/manga/law/ep03p3.png", dialogue: "4段階のロール管理で\nアクセス権限を設定！", title: "ESCMSのロール管理で適切なアクセス権限を設定！", desc: "ESCMSは4段階のロール管理（システム管理者・組織管理者・スタッフ・メンバー）でアクセス権限を厳格に管理。不必要な個人情報へのアクセスを防止します。" },
        { img: "/manga/law/ep03p4.png", dialogue: "情報を守ることが\n最大のブランド資産！", title: "顧客情報を守ることが最大のブランド資産になる」", desc: "個人情報を適切に守る体制が整っているEC事業者は、顧客から深い信頼を得ます。セキュリティへの投資は、ブランド価値向上への最重要投資です。" },
      ],
    },
    {
      id: 4,
      title: "著作権と商標権に注意",
      subtitle: "ブランド品・デザインのEC販売リスク",
      keywords: "著作権,商標権,EC法律,コピーライト,ブランド品,ESCMS",
      available: true,
      panels: [
        { img: "/manga/law/ep04p1.png", dialogue: "メーカーの画像を\nそのまま使っていいの？", title: "「メーカーの商品写真をそのまま使って大丈夫？」", desc: "メーカーや他のECサイトの商品画像を無断で使用すると、著作権侵害になります。「商品写真は自分で撮るもの」が原則。無断転用は法的リスクがあります。" },
        { img: "/manga/law/ep04p2.png", dialogue: "平行輸入品の販売には\n注意が必要！", title: "「平行輸入品の販売には注意が必要です」", desc: "ブランド品の正規輸入品であれば販売可能ですが、偽ブランド品・非正規品は商標権侵害。Amazonでの出品停止・損害賠償請求のリスクがあります。" },
        { img: "/manga/law/ep04p3.png", dialogue: "著作権ステータスを\nESCMSで管理！", title: "ESCMSで商品情報の著作権ステータスを管理！", desc: "商品ごとに画像の権利情報・ブランドの販売許可ステータスをESCMSで管理。「この商品は独自撮影済み」「メーカー許可取得済み」のフラグを設定できます。" },
        { img: "/manga/law/ep04p4.png", dialogue: "権利への配慮が\nモールからの信頼に！", title: "「権利に配慮したEC運営がモールからの信頼を生む」", desc: "著作権・商標権を適切に管理するEC事業者は、モールからも高い評価を受けます。知的財産権への配慮はEC事業の持続性を支える基盤になります。" },
      ],
    },
    {
      id: 5,
      title: "返品・クーリングオフ",
      subtitle: "消費者権利と事業者の正しい対応",
      keywords: "クーリングオフ,返品,EC返品ポリシー,消費者権利,通販返品,ESCMS",
      available: true,
      panels: [
        { img: "/manga/law/ep05p1.png", dialogue: "クーリングオフって\nECにも適用される？", title: "「クーリングオフってECにも適用されるの？」", desc: "クーリングオフは訪問販売・電話勧誘販売が対象。通常のECサイトには適用されませんが、特商法の「通信販売の広告規制」に基づく返品ルールが適用されます。" },
        { img: "/manga/law/ep05p2.png", dialogue: "返品不可でも\n法的に返品できる場合がある！", title: "「返品不可と書いていても法的に返品できる場合がある」", desc: "「一切返品不可」と書いていても、商品が説明と著しく異なる場合・瑕疵がある場合は消費者契約法で返品・返金が認められます。返品規定の設計が重要。" },
        { img: "/manga/law/ep05p3.png", dialogue: "返品対応を\nESCMSで一元管理！", title: "適切な返品ポリシーで顧客満足度を高める！", desc: "法律が求める最低限の返品対応を理解した上で、プラスアルファの顧客フレンドリーな返品ポリシーを設計。ESCMSで全モールの返品対応を一元管理できます。" },
        { img: "/manga/law/ep05p4.png", dialogue: "返品対応の良さが\nリピーター率に直結！", title: "「返品対応の良さがリピーター率に直結する」", desc: "寛大で明確な返品ポリシーは、実は売上を増やします。「返品できる安心感」が購入ハードルを下げ、返品対応の丁寧さがリピーター獲得につながります。" },
      ],
    },
  ],
};

export default function MangaLaw() {
  const params = useParams<{ id?: string }>();
  const episodeId = parseInt(params.id ?? "1", 10) || 1;
  return <MangaSeriesPage config={config} episodeId={episodeId} />;
}
