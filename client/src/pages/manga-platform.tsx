import { useParams } from "wouter";
import { MangaSeriesPage, SeriesConfig } from "@/components/manga-series-page";

const config: SeriesConfig = {
  slug: "platform",
  seriesTitle: "マンガでわかる プラットフォーム比較",
  seriesDescription: "Amazon・楽天・Yahoo!・Shopify…各モールの特徴を4コマ漫画で比較。どこで売るべきかがわかる！",
  accentClass: "bg-purple-600",
  accentBg: "bg-purple-50",
  accentBorder: "border-purple-200",
  accentText: "text-purple-600",
  accentHover: "hover:border-purple-400",
  episodes: [
    {
      id: 1,
      title: "Amazon先輩はこんな人",
      subtitle: "厳格だが集客力は最強のAmazon",
      keywords: "Amazon,Amazon出店,Amazon手数料,Amazon集客,EC比較,ESCMS",
      available: true,
      panels: [
        { img: "/manga/platform/ep01p1.png", dialogue: "Amazon先輩、\n売れるんですよね？", title: "「Amazon先輩、怖そうだけど売れるんですよね？」", desc: "Amazonを「厳格だが実力者の先輩」として擬人化。集客力・品質管理・FBA物流…圧倒的な強みと、厳しい規約という怖さを持ち合わせています。" },
        { img: "/manga/platform/ep01p2.png", dialogue: "規約違反1発で\nアカウント停止だよ", title: "「規約違反1発でアカウント停止になるよ」", desc: "Amazonの強みは集客力と物流インフラ。しかし規約は厳格で、セラーポリシー違反・品質問題・不正レビューは即停止の対象になります。" },
        { img: "/manga/platform/ep01p3.png", dialogue: "FBAで物流も\n全部任せられる！", title: "FBAを使えば物流も全部任せられる！", desc: "FBA（Fulfillment by Amazon）を利用すれば、梱包・発送・返品対応をAmazonが全て代行。プライムバッジで売上も跳ね上がります。" },
        { img: "/manga/platform/ep01p4.png", dialogue: "複数モール並行で\nリスクを分散しよう！", title: "「Amazon一択ではなく、うまく付き合う戦略を」", desc: "Amazonは強力だが依存すると危険。ESCMSで複数モールと並行運営することで、Amazonのリスクをヘッジしながら集客力を最大活用できます。" },
      ],
    },
    {
      id: 2,
      title: "楽天部長のルール",
      subtitle: "複雑だけど熱いファンがいる楽天市場",
      keywords: "楽天市場,楽天出店,楽天手数料,RMS,楽天ポイント,ESCMS",
      available: true,
      panels: [
        { img: "/manga/platform/ep02p1.png", dialogue: "楽天部長は\nルールが多い上司です", title: "「楽天部長は独特のルールが多い上司です」", desc: "楽天市場を「ルールが多いが人情味あふれる部長」として擬人化。複雑なRMS・高めの手数料・独自のHTMLルール…覚えることが多い！" },
        { img: "/manga/platform/ep02p2.png", dialogue: "手数料合計で\n15〜20%かかることも！", title: "「R-SKU料・システム利用料・決済手数料…」", desc: "楽天の手数料体系は複雑。月額固定費・売上ロイヤルティ・R-SKU料・アフィリエイト費用…合計すると15〜20%近くかかるケースも。" },
        { img: "/manga/platform/ep02p3.png", dialogue: "楽天ユーザーの\n購買力と熱量はすごい！", title: "でも楽天ユーザーの購買力と熱量はすごい！", desc: "楽天ポイント経済圏に根ざした熱狂的なファンユーザーが多く、リピート率が高い。「楽天でしか買わない」というユーザー層が確実にいます。" },
        { img: "/manga/platform/ep02p4.png", dialogue: "手数料を計算すれば\n楽天でも黒字になる！", title: "「楽天はコスト計算をしっかりやれば黒字になる」", desc: "ESCMSで楽天の複雑な手数料を全て自動計算。SKUごとの実利益を把握することで、楽天でも確実に黒字化できる商品を見極められます。" },
      ],
    },
    {
      id: 3,
      title: "Yahoo!の大変化",
      subtitle: "PayPayと組んで急成長したYahoo!ショッピング",
      keywords: "Yahoo!ショッピング,Yahoo出店,PayPay,出店無料,ショッピング比較,ESCMS",
      available: true,
      panels: [
        { img: "/manga/platform/ep03p1.png", dialogue: "Yahoo!ショッピングは\n出店無料！本当に？", title: "「Yahoo!ショッピングは出店無料！本当に？」", desc: "Yahoo!ショッピングを「変身した急成長中の同僚」として擬人化。2013年の無料化宣言、そしてPayPay統合で一気にユーザー数が急増しました。" },
        { img: "/manga/platform/ep03p2.png", dialogue: "PayPayとの連携で\nポイント還元が強い！", title: "「PayPayとの連携でポイント還元が強すぎる」", desc: "PayPayボーナスポイント還元・5のつく日セール…ユーザーへの還元施策が充実。低コストで出店できる分、価格競争は起きやすい面もあります。" },
        { img: "/manga/platform/ep03p3.png", dialogue: "Yahoo!広告は\n費用対効果が高い！", title: "Yahoo!広告を活用すれば費用対効果が高い！", desc: "Yahoo!プロモーション広告はAmazon広告より競合が少ない商品カテゴリも多く、低単価でクリックが取れるケースがあります。" },
        { img: "/manga/platform/ep03p4.png", dialogue: "3モール同時管理を\nESCMSで効率化！", title: "「3モール同時管理はESCMSで効率化できる」", desc: "Amazon・楽天・Yahoo!を並行運営する場合、管理コストが3倍になりがち。ESCMSで在庫・注文・商品を一元管理し、3倍の売上を現実に。" },
      ],
    },
    {
      id: 4,
      title: "Shopifyは自由な世界",
      subtitle: "カスタマイズ最強・集客は自前で勝負",
      keywords: "Shopify,自社EC,D2C,Shopify出店,独自ドメイン,ESCMS",
      available: true,
      panels: [
        { img: "/manga/platform/ep04p1.png", dialogue: "Shopifyは自由だけど\n集客は全部自分次第！", title: "「Shopifyは自由だけど、集客は全部自分次第」", desc: "Shopifyを「自由人のフリーランサー」として擬人化。デザイン・機能・料金体系…何でも自分で決められる反面、集客は完全に自力です。" },
        { img: "/manga/platform/ep04p2.png", dialogue: "モールの集客に\n頼れないのは辛い...", title: "「モールの集客に頼れないのは最初は辛い」", desc: "モールなら検索流入・ランキング・セール企画で自然流入がある。Shopifyは独自集客が必要。SNS・SEO・広告…全て自前で構築が必要です。" },
        { img: "/manga/platform/ep04p3.png", dialogue: "手数料ゼロで\n利益率が高い！", title: "でも手数料ゼロ・ブランド世界観は唯一無二！", desc: "Shopifyはモール手数料ゼロで利益率が高い。独自ドメイン・デザイン・CRM…ブランドを育てる独自ECとしては最強のプラットフォームです。" },
        { img: "/manga/platform/ep04p4.png", dialogue: "モール＋Shopifyの\n組み合わせが最強！", title: "「モール＋Shopifyの組み合わせが最強戦略」", desc: "モールで集客・Shopifyでリピーターを育てるハイブリッド戦略がEC成長の王道。ESCMSで全チャネルを一元管理し、相乗効果を最大化できます。" },
      ],
    },
    {
      id: 5,
      title: "全部制覇する戦略",
      subtitle: "マルチプラットフォームで最強のECを作る",
      keywords: "マルチチャネル,複数モール出店,EC戦略,ESCMS,プラットフォーム戦略",
      available: true,
      panels: [
        { img: "/manga/platform/ep05p1.png", dialogue: "4つのモールを\n使いこなせば最強！", title: "「4つのモールを使いこなせれば最強では？」", desc: "Amazon・楽天・Yahoo!・Shopify、それぞれに強みと弱みがある。全てを活用できれば、どのリスクにも耐えられる事業体制が整います。" },
        { img: "/manga/platform/ep05p2.png", dialogue: "4モール管理は\n単純に4倍大変...", title: "「でも4モール管理は単純に4倍大変になる」", desc: "商品登録・在庫管理・受注処理・問い合わせ対応…同じ作業をモールの数だけ繰り返すと、担当者のキャパシティはすぐに限界を迎えます。" },
        { img: "/manga/platform/ep05p3.png", dialogue: "ESCMSで全モールを\n1画面に集約！", title: "ESCMSで全モールを1画面に集約！", desc: "ESCMSはAmazon・楽天・Yahoo!・Shopifyを含む16プラットフォームに対応。在庫・受注・顧客・分析を1つの画面で完全管理できます。" },
        { img: "/manga/platform/ep05p4.png", dialogue: "チャネルが増えても\n管理コストは増えない！", title: "「チャネルが増えても、管理コストは増えない」", desc: "ESCMSを使えば、4モールを同時運営しても1モール分の手間で管理できます。あなたのEC事業を、次のステージへ押し上げましょう。" },
      ],
    },
  ],
};

export default function MangaPlatform() {
  const params = useParams<{ id?: string }>();
  const episodeId = parseInt(params.id ?? "1", 10) || 1;
  return <MangaSeriesPage config={config} episodeId={episodeId} />;
}
